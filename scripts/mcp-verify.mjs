// MCP 服务实测：远程的看「能不能连通」，本地的真起一次进程做 MCP 握手并数出工具数。
//
// 用法：
//   node scripts/mcp-verify.mjs                 # 全部测一遍并写 data/mcp-verify-report.json
//   node scripts/mcp-verify.mjs --only=github,context7
//   node scripts/mcp-verify.mjs --no-stdio      # 只测远程可达性（快）
//   node scripts/mcp-verify.mjs --no-remote     # 只测本地包
//   node scripts/mcp-verify.mjs --dry           # 只打印，不写报告
//
// 说明：
//   - 远程服务发一次 MCP initialize 请求，200 或 401/403（需授权）都算「在线」；
//   - 本地包用 npx -y / uvx 起进程，发 initialize → tools/list，记录工具数与耗时；
//   - 需要 API Key 的本地包、需要 Docker 的包直接标 skipped，不假装测过。
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn, spawnSync, execFile } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DATA_FILE = path.join(ROOT, "data", "mcp-servers.json");
const REPORT_FILE = path.join(ROOT, "data", "mcp-verify-report.json");

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const opt = (name) => {
  const hit = args.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : null;
};

const ONLY = opt("only") ? new Set(opt("only").split(",").map((s) => s.trim())) : null;
const NO_STDIO = flag("--no-stdio");
const NO_REMOTE = flag("--no-remote");
const DRY = flag("--dry");
const TODAY = new Date().toISOString().slice(0, 10);

function hasCommand(cmd) {
  const r = spawnSync(cmd, ["--version"], { timeout: 8000, shell: process.platform === "win32" });
  return !r.error && r.status === 0;
}

const HAS_UVX = hasCommand("uvx");
const HAS_DOCKER = hasCommand("docker");
const HAS_NPX = hasCommand("npx");

/** 把 npx 的启动方式定下来：Windows 下直接调 npx-cli.js，避免 .cmd / .ps1 的 shell 引号问题 */
function npxSpawn(pkgArgs) {
  const cli = path.join(path.dirname(process.execPath), "node_modules", "npm", "bin", "npx-cli.js");
  if (fs.existsSync(cli)) {
    return { cmd: process.execPath, args: [cli, ...pkgArgs], shell: false };
  }
  return { cmd: "npx", args: pkgArgs, shell: process.platform === "win32" };
}

function killTree(proc) {
  if (!proc || proc.killed) return;
  try {
    if (process.platform === "win32" && proc.pid) {
      execFile("taskkill", ["/pid", String(proc.pid), "/T", "/F"], () => {});
    } else {
      proc.kill("SIGKILL");
    }
  } catch {
    /* ignore */
  }
}

/** 本地 stdio 包：起进程 → initialize → tools/list */
function verifyStdio(server) {
  return new Promise((resolve) => {
    const started = Date.now();
    const pkg = server.package;
    if (!pkg) return resolve({ mode: "stdio", result: "skipped", detail: "未登记本地包" });
    if (server.auth === "api-key") {
      return resolve({ mode: "stdio", result: "skipped", detail: "需要 API Key，未实测", ms: 0 });
    }

    let cmd;
    let cargs;
    let shell = false;
    if (pkg.registryType === "npm") {
      if (!HAS_NPX) return resolve({ mode: "stdio", result: "skipped", detail: "本机没有 npx，未实测", ms: 0 });
      const s = npxSpawn(["-y", pkg.identifier]);
      cmd = s.cmd;
      cargs = s.args;
      shell = s.shell;
    } else if (pkg.registryType === "pypi") {
      if (!HAS_UVX) return resolve({ mode: "stdio", result: "skipped", detail: "本机没有 uvx，未实测", ms: 0 });
      cmd = "uvx";
      cargs = [pkg.identifier];
    } else {
      if (!HAS_DOCKER) return resolve({ mode: "stdio", result: "skipped", detail: "本机没有 Docker，未实测", ms: 0 });
      cmd = "docker";
      cargs = ["run", "-i", "--rm", pkg.identifier];
    }

    // 占位参数（如 filesystem 的目录）换成真实临时目录
    let tmpDir = null;
    for (const a of server.args ?? []) {
      if (/你的|你的用户名|<.*>/.test(a)) {
        tmpDir = tmpDir || fs.mkdtempSync(path.join(os.tmpdir(), "mcp-verify-"));
        cargs.push(tmpDir);
      } else {
        cargs.push(a);
      }
    }

    let proc;
    try {
      proc = spawn(cmd, cargs, {
        shell,
        env: { ...process.env, ...(server.env ? {} : {}) },
        stdio: ["pipe", "pipe", "pipe"],
      });
    } catch (e) {
      return resolve({ mode: "stdio", result: "fail", detail: `启动失败：${e.message}`, ms: Date.now() - started });
    }

    let buf = "";
    let stderr = "";
    let step = 0; // 0 等 initialize 结果，1 等 tools/list 结果
    let done = false;

    const finish = (out) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      killTree(proc);
      if (tmpDir) {
        try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch { /* ignore */ }
      }
      resolve({ mode: "stdio", ...out, ms: Date.now() - started });
    };

    const timer = setTimeout(() => {
      finish({
        result: "fail",
        detail: `超时 90 秒未完成握手${stderr ? `（stderr: ${stderr.trim().split("\n").slice(-1)[0].slice(0, 80)}）` : ""}`,
      });
    }, 90000);

    const send = (obj) => proc.stdin.write(JSON.stringify(obj) + "\n");

    proc.on("error", (e) => finish({ result: "fail", detail: `无法启动进程：${e.message}` }));
    proc.on("exit", (code) => {
      if (!done) finish({ result: "fail", detail: `进程提前退出（code ${code}）${stderr ? "：" + stderr.trim().split("\n").slice(-1)[0].slice(0, 100) : ""}` });
    });
    proc.stderr.on("data", (d) => { stderr = (stderr + d.toString()).slice(-2000); });

    proc.stdout.on("data", (d) => {
      buf += d.toString();
      let idx;
      while ((idx = buf.indexOf("\n")) >= 0) {
        const line = buf.slice(0, idx).trim();
        buf = buf.slice(idx + 1);
        if (!line) continue;
        let msg;
        try { msg = JSON.parse(line); } catch { continue; }
        if (msg.id === 1 && step === 0) {
          if (msg.error) return finish({ result: "fail", detail: `initialize 返回错误：${JSON.stringify(msg.error).slice(0, 120)}` });
          step = 1;
          send({ jsonrpc: "2.0", method: "notifications/initialized" });
          send({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} });
        } else if (msg.id === 2 && step === 1) {
          if (msg.error) return finish({ result: "fail", detail: `tools/list 返回错误：${JSON.stringify(msg.error).slice(0, 120)}` });
          const tools = msg.result?.tools?.length ?? 0;
          return finish({ result: "ok", detail: `握手成功，工具 ${tools} 个`, tools });
        }
      }
    });

    send({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: {
        protocolVersion: "2025-06-18",
        capabilities: {},
        clientInfo: { name: "model-compass-verify", version: "0.1.0" },
      },
    });
  });
}

/** 只读响应体的前几 KB（最多等 ms 毫秒），避免 SSE 长连接把 res.text() 挂死 */
async function readBodySnippet(res, ms = 5000) {
  const reader = res.body?.getReader?.();
  if (!reader) return "";
  const dec = new TextDecoder();
  let out = "";
  const deadline = Date.now() + ms;
  try {
    while (Date.now() < deadline && out.length < 2000) {
      const r = await Promise.race([
        reader.read(),
        new Promise((resolve) => setTimeout(() => resolve(null), Math.max(0, deadline - Date.now()))),
      ]);
      if (!r || r.done) break;
      out += dec.decode(r.value, { stream: true });
      if (out.includes('"result"') || out.includes("event:")) break;
    }
  } catch {
    /* 读超时或取消都按已读到的内容判断 */
  }
  try {
    reader.cancel();
  } catch {
    /* ignore */
  }
  return out;
}

/** HTTP 头只允许 Latin-1 字符：把配置里的中文占位（如「Bearer <你的 Key>」）换成英文占位，只为测可达性 */
function safeHeaders(headers) {
  const out = {};
  for (const [k, v] of Object.entries(headers ?? {})) {
    out[k] = /[^\x00-\xff]/.test(v) ? "Bearer placeholder" : v;
  }
  return out;
}

/** 远程服务：发一次 initialize，看 HTTP 状态是否在线 */
async function verifyRemote(server) {
  const started = Date.now();
  const url = server.remote.url;
  const body = JSON.stringify({
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: {
      protocolVersion: "2025-06-18",
      capabilities: {},
      clientInfo: { name: "model-compass-verify", version: "0.1.0" },
    },
  });

  let lastErr = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 20000);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: "application/json, text/event-stream",
          ...safeHeaders(server.headers),
        },
        body,
        signal: ctrl.signal,
        redirect: "follow",
      });
      const status = res.status;
      const text = status >= 200 && status < 300 ? await readBodySnippet(res) : "";
      clearTimeout(timer);
      const ms = Date.now() - started;
      if (status >= 200 && status < 300 && (text.includes('"result"') || text.includes("event:"))) {
        return { mode: "remote", result: "ok", detail: `HTTP ${status}，initialize 有响应`, ms };
      }
      if (status === 401 || status === 403) {
        return { mode: "remote", result: "ok", detail: `HTTP ${status}，服务在线，需要授权登录`, ms };
      }
      if ([405, 406, 415].includes(status)) {
        return { mode: "remote", result: "ok", detail: `HTTP ${status}，服务在线（要求特定请求头）`, ms };
      }
      return { mode: "remote", result: "fail", detail: `HTTP ${status}，响应不符合预期`, ms };
    } catch (e) {
      clearTimeout(timer);
      lastErr = e;
      if (attempt === 0) await new Promise((r) => setTimeout(r, 2000));
    }
  }
  return {
    mode: "remote",
    result: "fail",
    detail: `请求失败：${lastErr?.cause?.code || lastErr?.message || lastErr}`,
    ms: Date.now() - started,
  };
}

async function main() {
  const servers = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
  let report = { updatedAt: TODAY, results: {} };
  if (fs.existsSync(REPORT_FILE)) {
    try {
      const old = JSON.parse(fs.readFileSync(REPORT_FILE, "utf8"));
      if (old?.results) report = { updatedAt: old.updatedAt || TODAY, results: old.results };
    } catch { /* 旧报告坏了就重建 */ }
  }

  const rows = [];
  for (const s of servers) {
    if (ONLY && !ONLY.has(s.slug)) continue;
    let r = null;
    if (s.remote && !NO_REMOTE) {
      r = await verifyRemote(s);
    } else if (s.package && !NO_STDIO) {
      r = await verifyStdio(s);
    } else {
      r = { mode: s.remote ? "remote" : "stdio", result: "skipped", detail: "本次未执行", ms: 0 };
    }
    report.results[s.slug] = { ...r, date: TODAY };
    rows.push({ slug: s.slug, mode: r.mode, result: r.result, tools: r.tools ?? "-", ms: r.ms ?? "-", detail: r.detail });
    console.log(`  [${rows.length}/${servers.length}] ${s.slug} → ${r.result}（${r.detail}）`);
  }

  report.updatedAt = TODAY;
  console.table(rows);

  if (!DRY) {
    fs.writeFileSync(REPORT_FILE, JSON.stringify(report, null, 2) + "\n", "utf8");
    console.log(`已写入 ${path.relative(ROOT, REPORT_FILE)}（${rows.length} 条）`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});