// 给 data/mcp-servers.json 里的条目刷新「版本号 / GitHub Stars / 最近提交」。
//
// 用法：
//   node scripts/mcp-refresh.mjs              # 只打印差异（dry-run）
//   node scripts/mcp-refresh.mjs --write      # 把刷新结果写回 data/mcp-servers.json
//   node scripts/mcp-refresh.mjs --no-github  # 只查官方 Registry，不调 GitHub API
//   node scripts/mcp-refresh.mjs --search 浏览器  # 在 Registry 搜候选服务，供手工挑新条目
//
// 数据源（都是公开只读）：
//   官方 MCP Registry  https://registry.modelcontextprotocol.io/v0.1/servers?search=…&version=latest
//   GitHub REST API     https://api.github.com/repos/{owner}/{repo}（设了 GITHUB_TOKEN 额度从 60/h 升到 1000/h）
//
// 脚本只改 version / stars / repoPushedAt / archived 四个自动字段；
// summary / useCases / tags 等中文编目字段是人工维护的，不会被覆盖。
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DATA_FILE = path.join(ROOT, "data", "mcp-servers.json");
const REGISTRY = "https://registry.modelcontextprotocol.io/v0.1/servers";

const args = process.argv.slice(2);
const WRITE = args.includes("--write");
const NO_GITHUB = args.includes("--no-github");
const SEARCH_IDX = args.indexOf("--search");
const SEARCH_TERM = SEARCH_IDX >= 0 ? args[SEARCH_IDX + 1] : null;

const TOKEN = process.env.GITHUB_TOKEN || "";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getJson(url, { timeoutMs = 30000, headers = {} } = {}) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": "model-compass-mcp-refresh", Accept: "application/json", ...headers },
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      if (res.status === 404) return { status: 404, data: null };
      if (res.status === 429 || res.status >= 500) {
        if (attempt < 2) {
          await sleep(1200 * (attempt + 1));
          continue;
        }
        return { status: res.status, data: null, error: `HTTP ${res.status}` };
      }
      const data = await res.json();
      return { status: res.status, data };
    } catch (e) {
      clearTimeout(timer);
      if (attempt < 2) {
        await sleep(1200 * (attempt + 1));
        continue;
      }
      return { status: 0, data: null, error: e?.message || String(e) };
    }
  }
  return { status: 0, data: null, error: "unreachable" };
}

function parseRepo(repoUrl) {
  if (!repoUrl) return null;
  const m = repoUrl.match(/github\.com\/([^/]+)\/([^/#?]+)/i);
  if (!m) return null;
  return { owner: m[1], name: m[2].replace(/\.git$/, "") };
}

/** 在 Registry 按全名精确查一个服务 */
async function lookupRegistry(registryName) {
  const q = encodeURIComponent(registryName);
  const r = await getJson(`${REGISTRY}?search=${q}&version=latest&limit=50`);
  if (!r.data?.servers) return null;
  const hit = r.data.servers.find((it) => it.server?.name === registryName);
  if (!hit) return null;
  return {
    version: hit.server.version ?? null,
    status: hit._meta?.["io.modelcontextprotocol/registry/official"]?.status ?? "active",
    packages: (hit.server.packages ?? []).map((p) => ({
      registryType: p.registryType,
      identifier: p.identifier,
    })),
    remotes: (hit.server.remotes ?? []).map((r2) => r2.url),
  };
}

function normalizeSemver(v) {
  return String(v ?? "").replace(/^v/i, "").trim();
}

async function main() {
  // ── 候选搜索模式：不碰数据文件，只打印结果 ──
  if (SEARCH_TERM) {
    const r = await getJson(`${REGISTRY}?search=${encodeURIComponent(SEARCH_TERM)}&version=latest&limit=40`);
    if (!r.data?.servers) {
      console.error("查询失败：", r.error || r.status);
      process.exit(1);
    }
    const rows = r.data.servers
      .filter((it) => it._meta?.["io.modelcontextprotocol/registry/official"]?.status === "active")
      .map((it) => {
        const s = it.server;
        const remote = s.remotes?.length ? `远程×${s.remotes.length}` : "本地";
        const pkg = s.packages?.[0] ? `${s.packages[0].registryType}:${s.packages[0].identifier}` : "-";
        return {
          全名: s.name,
          版本: s.version,
          远程: remote,
          包: pkg,
          仓库: s.repository?.url || "",
          标题: (s.title || "").slice(0, 30),
          描述: (s.description || "").replace(/\s+/g, " ").slice(0, 70),
        };
      });
    console.table(rows.slice(0, 25));
    console.log(`\n候选 ${rows.length} 条（只列 active 的前 25 条）。挑好后按 README「MCP 服务」一节追加到 data/mcp-servers.json。`);
    return;
  }

  // ── 刷新模式 ──
  const servers = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
  const diffs = [];
  let regOk = 0;
  let ghOk = 0;
  let failed = 0;

  for (const s of servers) {
    // 1) 官方 Registry：版本 / 是否下架 / 包与远程地址核对
    if (s.registryName) {
      const info = await lookupRegistry(s.registryName);
      await sleep(120);
      if (!info) {
        diffs.push({ slug: s.slug, field: "registry", from: s.registryName, to: "未找到（可能已下架）" });
        failed++;
      } else {
        regOk++;
        if (info.version && normalizeSemver(info.version) !== normalizeSemver(s.version)) {
          diffs.push({ slug: s.slug, field: "version", from: s.version, to: info.version });
          if (WRITE) s.version = info.version;
        }
        if (info.status && info.status !== "active") {
          diffs.push({ slug: s.slug, field: "status", from: "active", to: info.status });
        }
        // 远程地址核对：只报告，不自动改（远程地址通常由人工选定）
        // 自家 URL 带查询参数（如 ?exaApiKey=…）时只比 base 部分
        const base = (u) => String(u).split("?")[0].replace(/\/$/, "");
        const registeredBases = info.remotes.map(base);
        if (s.remote && info.remotes.length && !registeredBases.includes(base(s.remote.url))) {
          diffs.push({
            slug: s.slug,
            field: "remote.url",
            from: s.remote.url,
            to: info.remotes[0] + (info.remotes.length > 1 ? ` 等 ${info.remotes.length} 个` : ""),
          });
        }
      }
    }

    // 2) GitHub：Stars / 最近提交 / 是否归档
    if (!NO_GITHUB) {
      const repo = parseRepo(s.repo || s.website);
      if (repo) {
        const headers = TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {};
        const r = await getJson(`https://api.github.com/repos/${repo.owner}/${repo.name}`, { headers });
        await sleep(120);
        if (r.data && typeof r.data.stargazers_count === "number") {
          ghOk++;
          const stars = r.data.stargazers_count;
          const pushedAt = String(r.data.pushed_at || "").slice(0, 10);
          const archived = Boolean(r.data.archived);
          if (s.stars !== stars) {
            diffs.push({ slug: s.slug, field: "stars", from: s.stars ?? "-", to: stars });
            if (WRITE) s.stars = stars;
          }
          if (pushedAt && s.repoPushedAt !== pushedAt) {
            diffs.push({ slug: s.slug, field: "repoPushedAt", from: s.repoPushedAt ?? "-", to: pushedAt });
            if (WRITE) s.repoPushedAt = pushedAt;
          }
          if (archived && !s.archived) {
            diffs.push({ slug: s.slug, field: "archived", from: false, to: true });
            if (WRITE) s.archived = true;
          } else if (!archived && s.archived) {
            diffs.push({ slug: s.slug, field: "archived", from: true, to: false });
            if (WRITE) delete s.archived;
          }
        } else {
          failed++;
        }
      }
    }
  }

  console.log(`Registry 命中 ${regOk} · GitHub 命中 ${ghOk} · 失败 ${failed}`);
  if (diffs.length === 0) {
    console.log("没有差异，数据已是最新。");
  } else {
    console.table(diffs);
  }

  if (WRITE) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(servers, null, 2) + "\n", "utf8");
    console.log(`已写回 ${path.relative(ROOT, DATA_FILE)}（${diffs.length} 处变更）`);
  } else if (diffs.length > 0) {
    console.log("这是 dry-run，加 --write 才会写回文件。");
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});