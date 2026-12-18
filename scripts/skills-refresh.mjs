// 给 data/skills.json 里的条目刷新「GitHub Stars / 最近提交 / 是否归档」。
//
// 用法：
//   node scripts/skills-refresh.mjs             # 只打印差异（dry-run）
//   node scripts/skills-refresh.mjs --write     # 把刷新结果写回 data/skills.json
//   node scripts/skills-refresh.mjs --only=pdf,humanizer  # 只刷指定 slug
//
// 数据源：GitHub REST API https://api.github.com/repos/{owner}/{repo}
//   （设了 GITHUB_TOKEN 额度从 60/h 升到 1000/h；同一仓库的多个技能只查一次）
//
// 脚本只改 stars / repoPushedAt / starsAsOf / archived 四个自动字段；
// summary / useCases / triggers / install 等人工编目字段不会被覆盖。
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DATA_FILE = path.join(ROOT, "data", "skills.json");

const args = process.argv.slice(2);
const WRITE = args.includes("--write");
const ONLY = (args.find((a) => a.startsWith("--only=")) ?? "").slice("--only=".length);
const ONLY_SET = ONLY ? new Set(ONLY.split(",").map((s) => s.trim()).filter(Boolean)) : null;
const TOKEN = process.env.GITHUB_TOKEN || "";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** 今天的日期（北京时间），作为 starsAsOf */
function todayCst() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  return parts;
}

async function getRepo(repo) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 30000);
    try {
      const headers = {
        "User-Agent": "model-compass-skills-refresh",
        Accept: "application/vnd.github+json",
        ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}),
      };
      const res = await fetch(`https://api.github.com/repos/${repo}`, {
        headers,
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      if (res.status === 404) return { ok: false, error: "HTTP 404（仓库不存在或已改名）" };
      if (res.status === 429 || res.status >= 500) {
        if (attempt < 2) {
          await sleep(1200 * (attempt + 1));
          continue;
        }
        return { ok: false, error: `HTTP ${res.status}` };
      }
      if (!res.ok) return { ok: false, error: `HTTP ${res.status}` };
      const data = await res.json();
      return {
        ok: true,
        stars: data.stargazers_count,
        pushedAt: String(data.pushed_at || "").slice(0, 10),
        archived: Boolean(data.archived),
      };
    } catch (e) {
      clearTimeout(timer);
      if (attempt < 2) {
        await sleep(1200 * (attempt + 1));
        continue;
      }
      return { ok: false, error: e?.message || String(e) };
    }
  }
  return { ok: false, error: "unreachable" };
}

async function main() {
  const skills = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
  const today = todayCst();
  const cache = new Map();
  const diffs = [];
  let ok = 0;
  let failed = 0;

  for (const s of skills) {
    if (ONLY_SET && !ONLY_SET.has(s.slug)) continue;
    if (!s.repo || !/^[\w.-]+\/[\w.-]+$/.test(s.repo)) {
      failed++;
      diffs.push({ slug: s.slug, field: "repo", from: s.repo ?? "-", to: "仓库格式无效，跳过" });
      continue;
    }

    if (!cache.has(s.repo)) {
      cache.set(s.repo, await getRepo(s.repo));
      await sleep(120);
    }
    const r = cache.get(s.repo);
    if (!r.ok || typeof r.stars !== "number") {
      failed++;
      diffs.push({ slug: s.slug, field: "repo", from: s.repo, to: `查询失败：${r.error ?? "未知错误"}` });
      continue;
    }
    ok++;

    if (s.stars !== r.stars) {
      diffs.push({ slug: s.slug, field: "stars", from: s.stars ?? "-", to: r.stars });
      if (WRITE) s.stars = r.stars;
    }
    if (r.pushedAt && s.repoPushedAt !== r.pushedAt) {
      diffs.push({ slug: s.slug, field: "repoPushedAt", from: s.repoPushedAt ?? "-", to: r.pushedAt });
      if (WRITE) s.repoPushedAt = r.pushedAt;
    }
    if (WRITE && s.starsAsOf !== today) {
      s.starsAsOf = today;
    }
    if (r.archived && !s.archived) {
      diffs.push({ slug: s.slug, field: "archived", from: false, to: true });
      if (WRITE) s.archived = true;
    } else if (!r.archived && s.archived) {
      diffs.push({ slug: s.slug, field: "archived", from: true, to: false });
      if (WRITE) delete s.archived;
    }
  }

  console.log(`GitHub 命中 ${ok} 条 · 失败 ${failed} 条（${new Set(skills.map((s) => s.repo)).size} 个仓库）`);
  if (diffs.length === 0) {
    console.log("没有差异，数据已是最新。");
  } else {
    console.table(diffs);
  }

  if (WRITE) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(skills, null, 2) + "\n", "utf8");
    console.log(`已写回 ${path.relative(ROOT, DATA_FILE)}（${diffs.length} 处变更，starsAsOf=${today}）`);
  } else if (diffs.length > 0) {
    console.log("这是 dry-run，加 --write 才会写回文件。");
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});