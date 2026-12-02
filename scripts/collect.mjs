#!/usr/bin/env node
/**
 * 资讯采集：读取 data/sources.json → 拉取 RSS/Atom → 过滤、去重、归类
 * 输出：data/news.auto.json（供页面合并）+ data/collect-report.json（源健康状态）
 *
 * 用法：
 *   npm run collect            正式采集（写入文件）
 *   npm run collect:dry        只打印结果，不写文件
 *   node scripts/collect.mjs --source=openai,arxiv-cl   只采指定源
 *   node scripts/collect.mjs --limit=3                  每个源最多取几条（调试用）
 */

import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { XMLParser } from "fast-xml-parser";
import { translateMissing } from "./translate.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const AUTO_PATH = path.join(ROOT, "data/news.auto.json");
const REPORT_PATH = path.join(ROOT, "data/collect-report.json");
const CACHE_BUDGET = 60; // 自动条目最多保留多少条

const args = process.argv.slice(2);
const dry = args.includes("--dry");
const only = argValue("--source")
  ?.split(",")
  .map((s) => s.trim())
  .filter(Boolean);
const limit = Number(argValue("--limit") || 0);

function argValue(flag) {
  const hit = args.find((a) => a.startsWith(flag + "="));
  return hit ? hit.split("=").slice(1).join("=") : undefined;
}

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  textNodeName: "#text",
  cdataPropName: "#cdata",
  parseTagValue: false,
  trimValues: true,
});

const UA = {
  bot: "Mozilla/5.0 (compatible; AIHubBot/1.0; +https://example.com/bot)",
  browser:
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
};

const rel = {
  release:
    /(发布|上线|推出|开源|launch|releas|introduc|unveil|announc|available now|preview|升级|更新至)/i,
  tool: /(教程|指南|如何|怎么做|how to|guide|tutorial|workflow|build|使用|配置|实践|tips)/i,
  paper: /(论文|研究|benchmark|paper|arxiv|experiment|study)/i,
};

function clean(raw) {
  if (raw == null) return "";
  let s = typeof raw === "object" ? raw["#cdata"] ?? raw["#text"] ?? "" : String(raw);
  s = s
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(Number(d)))
    .replace(/&[a-z]+;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  return s;
}

/** 去掉中文媒体常见的署名/导语前缀，让摘要直接进入信息 */
function stripBoiler(text) {
  return (text || "")
    .replace(/^.{0,20}发自\s*凹非寺\s*[|｜]?\s*/, "")
    .replace(/量子位\s*[|｜]?\s*公众号\s*QbitAI/gi, "")
    .replace(/^(AI摘要|摘要|编者按|导读)\s*[：:]?\s*/, "")
    .replace(/^(IT之家|InfoQ\s*中文站)\s*\d{1,2}\s*月\s*\d{1,2}\s*日消息[，,、]?\s*/, "")
    .replace(/^\s*[|｜·]\s*/, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function truncate(str, n) {
  if (str.length <= n) return str;
  const cut = str.slice(0, n);
  const at = cut.lastIndexOf(" ");
  return (at > n * 0.55 ? cut.slice(0, at) : cut).trimEnd() + "…";
}

function normalizeLink(link) {
  if (!link) return "";
  try {
    const u = new URL(link);
    u.hash = "";
    ["utm_source", "utm_medium", "utm_campaign", "ref"].forEach((k) =>
      u.searchParams.delete(k),
    );
    return (u.origin + u.pathname.replace(/\/$/, "") + u.search).toLowerCase();
  } catch {
    return link.trim().toLowerCase();
  }
}

function fingerprint(item) {
  const key = normalizeLink(item.link) || item.title.toLowerCase().replace(/\W/g, "");
  return createHash("sha1").update(key).digest("hex").slice(0, 12);
}

function titleKey(title) {
  return title.toLowerCase().replace(/[\s\p{P}\p{S}]/gu, "").slice(0, 24);
}

function pickLink(node) {
  const link = node.link;
  if (typeof link === "string") return link;
  if (Array.isArray(link)) {
    const alt = link.find((l) => !l["@_rel"] || l["@_rel"] === "alternate");
    return alt?.["@_href"] || link[0]?.["@_href"] || "";
  }
  if (link && typeof link === "object") return link["@_href"] || clean(link);
  return clean(node.guid) || clean(node.id) || "";
}

function pickDate(node) {
  const raw =
    node.pubDate ||
    node.published ||
    node.updated ||
    node["dc:date"] ||
    node.date ||
    "";
  const d = new Date(clean(raw));
  return Number.isNaN(d.getTime()) ? new Date() : d;
}

function pickSummary(node) {
  const raw = clean(
    node["summary"] ?? node["description"] ?? node["content:encoded"] ?? node["content"],
  );
  // "点击查看原文" 之类的占位描述交给摘要补全处理
  if (!raw || raw.length < 24) return "";
  if (/^(点击查看原文|查看原文|阅读原文|原文链接)/.test(raw)) return "";
  if (/continue reading|read more|查看全文/i.test(raw) && raw.length < 40) return "";
  return raw;
}

function entriesOf(parsed) {
  const rss = parsed?.rss?.channel?.item;
  const atom = parsed?.feed?.entry;
  const rdf = parsed?.["rdf:RDF"]?.item;
  const list = rss ?? atom ?? rdf ?? [];
  return Array.isArray(list) ? list : [list];
}

function categorize(source, title, summary) {
  if (source.kind === "paper") return "paper";
  const text = `${title} ${summary}`;
  if (rel.release.test(title)) return "release";
  if (rel.tool.test(title) || rel.tool.test(text.slice(0, 120))) return "tool";
  return source.categoryHint || "industry";
}

function matchesKeywords(source, cfg, title, summary) {
  if (!source.requireKeywords) return true;
  const text = (source.titleOnly ? title : `${title} ${summary}`).toLowerCase();
  const titleText = title.toLowerCase();
  const words = [...(cfg.keywords?.en ?? []), ...(cfg.keywords?.zh ?? [])].map((w) =>
    w.toLowerCase(),
  );
  const strong = (cfg.keywords?.strong ?? []).map((w) => w.toLowerCase());

  let hits = 0;
  for (const w of words) if (text.includes(w)) hits += titleText.includes(w) ? 2 : 1;

  const min = source.minKeywordHits ?? 1;
  if (hits < min) return false;
  // 泛词（如单个 AI）不足以判断相关性：要么命中强词，要么命中数够
  const strongHit = strong.some((w) => text.includes(w));
  return strongHit || hits >= 2;
}

/** 源不提供摘要时，回原文抓取 meta description 或首段，避免卡片只有标题 */
const STOPWORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "your", "you", "are", "was",
  "were", "has", "have", "how", "what", "about", "into", "their", "our", "will",
  "can", "its", "more", "than", "when", "they", "not", "all", "but", "one", "new",
]);

function tokens(s) {
  return new Set(
    (s.toLowerCase().match(/[a-z0-9\u4e00-\u9fa5]{3,}/g) ?? []).filter((t) => !STOPWORDS.has(t)),
  );
}

function sharesTopic(title, desc) {
  const a = tokens(title);
  const b = tokens(desc);
  let n = 0;
  for (const t of a) if (b.has(t)) n += 1;
  return n;
}

async function enrichSummary(item) {
  if (item.summary && item.summary.length >= 40) return item;
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), 12_000);
  try {
    const res = await fetch(item.link, {
      signal: ac.signal,
      headers: {
        "user-agent": UA.browser,
        accept: "text/html,*/*",
        "accept-language": "zh-CN,zh;q=0.9,en;q=0.8",
      },
    });
    if (!res.ok) return item;
    const html = (await res.text()).slice(0, 400_000);

    const meta = html.match(
      /<meta[^>]+(?:property|name)=["'](?:og:description|description)["'][^>]+content=["']([^"']+)["']/i,
    );
    const metaDesc = meta ? clean(meta[1]) : "";
    const metaOk =
      metaDesc.length > 40 &&
      sharesTopic(item.title, metaDesc) > 0 &&
      !/cookie|订阅|newsletter/i.test(metaDesc);
    if (metaOk) return { ...item, summary: truncate(stripBoiler(metaDesc), 200) };

    // 站点级 description 往往是套话，退一步取正文第一段
    const NAV_NOISE =
      /Ctrl K|Search models|Datasets|Spaces|Buckets|Pricing|Enterprise|Sign in|Log in|Cookie|订阅|登录|注册/i;
    const paras = [...html.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)]
      .map((m) => clean(m[1]))
      .filter((t) => t.length >= 80 && !NAV_NOISE.test(t))
      .slice(0, 6);
    const scored = paras
      .map((t) => ({ t, score: sharesTopic(item.title, t) }))
      .sort((a, b) => b.score - a.score);
    if (scored.length && scored[0].score > 0) {
      return { ...item, summary: truncate(stripBoiler(scored[0].t), 200) };
    }

    return item;
  } catch {
    return item;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchText(url, attempt = 1, ua = "bot") {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), 20_000);
  try {
    const res = await fetch(url, {
      signal: ac.signal,
      redirect: "follow",
      headers: {
        "user-agent": UA[ua] ?? UA.bot,
        accept: "application/rss+xml, application/atom+xml, application/xml, text/xml, */*",
        "accept-language": "zh-CN,zh;q=0.9,en;q=0.8",
      },
    });
    if (!res.ok) {
      // 5xx / 429 视为临时故障，重试两次
      if ((res.status >= 500 || res.status === 429) && attempt < 3) {
        await new Promise((r) => setTimeout(r, 700 * attempt));
        return fetchText(url, attempt + 1, ua);
      }
      throw new Error(`HTTP ${res.status}`);
    }
    return await res.text();
  } catch (err) {
    const transient =
      err?.name === "AbortError" ||
      /fetch failed|ECONNRESET|ETIMEDOUT|socket hang up/i.test(String(err?.message));
    if (transient && attempt < 3) {
      await new Promise((r) => setTimeout(r, 700 * attempt));
      return fetchText(url, attempt + 1, ua);
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

async function readJson(file, fallback) {
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch {
    return fallback;
  }
}

async function main() {
  const cfg = await readJson(path.join(ROOT, "data/sources.json"), { sources: [] });
  const sources = cfg.sources.filter(
    (s) => s.enabled !== false && (!only || only.includes(s.id)),
  );

  // 已有自动条目 + 手写条目的标题指纹，用于跨次去重
  // 人工条目唯一真源是 data/news.json；news.ts 只是类型 + 字典的薄封装，不含 title 字面量
  const existing = await readJson(AUTO_PATH, { updatedAt: "", items: [] });
  const manual = await readJson(path.join(ROOT, "data/news.json"), []);
  const manualTitles = (Array.isArray(manual) ? manual : [])
    .map((n) => (typeof n.title === "string" ? titleKey(n.title) : ""))
    .filter(Boolean);

  const seen = new Set([...existing.items.map((i) => i.id), ...manualTitles]);
  const report = [];
  const fresh = [];

  for (const source of sources) {
    const started = Date.now();
    try {
      const body = await fetchText(source.url, 1, source.userAgent || "bot");
      const cap = limit || source.maxItems || 6;

      // 适配器：RSS/Atom 与 WordPress REST 两种
      let rows;
      if (source.type === "wp") {
        let data;
        try {
          data = JSON.parse(body);
        } catch {
          throw new Error("不是合法 JSON（接口可能被拦截）");
        }
        if (!Array.isArray(data)) throw new Error("接口未返回数组");
        rows = data.slice(0, cap).map((p) => {
          const excerpt = clean(p.excerpt?.rendered ?? "");
          const body = clean(p.content?.rendered ?? "");
          // 中文站点的摘要常只有一句副标题，正文首段更能说明讲什么
          const summary =
            excerpt.length >= 60 ? excerpt : truncate(body, 220) || excerpt;
          return {
            title: clean(p.title?.rendered ?? ""),
            summary,
            link: p.link ?? "",
            date: (p.date ?? "").slice(0, 10),
          };
        });
      } else {
        if (!/<(rss|feed|rdf:RDF)/i.test(body.slice(0, 2000))) {
          throw new Error("返回的不是 RSS/Atom（可能被反爬拦截）");
        }
        const parsed = parser.parse(body);
        rows = entriesOf(parsed)
          .filter((n) => n && (n.title || n["#text"]))
          .slice(0, cap)
          .map((n) => ({
            title: clean(n.title),
            summary: pickSummary(n),
            link: pickLink(n),
            date: pickDate(n).toISOString().slice(0, 10),
          }));
      }

      let kept = 0;
      let filtered = 0;
      for (const node of rows) {
        const title = node.title;
        const summary = node.summary;
        if (!title) continue;
        if (!matchesKeywords(source, cfg, title, summary)) {
          filtered += 1;
          continue;
        }

        const link = node.link;
        const date = node.date || new Date().toISOString().slice(0, 10);
        const item = {
          id: fingerprint({ title, link }),
          date,
          title: truncate(title, 160),
          category: categorize(source, title, summary),
          source: source.name,
          sourceId: source.id,
          summary: truncate(stripBoiler(summary), 200) || "该源未提供摘要，点原文查看",
          tags: source.tags ?? [],
          link,
          auto: true,
        };

        if (seen.has(item.id) || seen.has(titleKey(title))) {
          continue;
        }
        seen.add(item.id);
        seen.add(titleKey(title));
        fresh.push(item);
        kept += 1;
        if (limit && kept >= limit) break;
      }

      report.push({
        id: source.id,
        name: source.name,
        url: source.url,
        status: rows.length ? "ok" : "empty",
        fetched: rows.length,
        kept,
        filtered,
        ms: Date.now() - started,
      });
    } catch (err) {
      report.push({
        id: source.id,
        name: source.name,
        url: source.url,
        status: "error",
        fetched: 0,
        kept: 0,
        filtered: 0,
        ms: Date.now() - started,
        error: String(err?.message ?? err),
      });
    }
  }

  // 摘要补全：只处理本次新抓且摘要过短的条目，最多 10 条，避免请求过多
  const thin = fresh.filter((i) => !i.summary || i.summary.length < 40).slice(0, 14);
  if (!dry && thin.length) {
    console.log(`\n补抓摘要 ${thin.length} 条…`);
    const queue = [...thin];
    const workers = Array.from({ length: Math.min(3, queue.length) }, async () => {
      while (queue.length) {
        const target = queue.shift();
        const enriched = await enrichSummary(target);
        const idx = fresh.findIndex((i) => i.id === target.id);
        if (idx >= 0) fresh[idx] = enriched;
      }
    });
    await Promise.all(workers);
  }

  const merged = [...fresh, ...existing.items]
    // 历史条目也过一遍清洗，避免旧数据里带着署名与导语
    .map((i) => ({ ...i, date: String(i.date).slice(0, 10), summary: stripBoiler(i.summary) }))
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, CACHE_BUDGET)
    .map(({ sourceId, ...rest }) => ({ ...rest, sourceId }));

  const payload = {
    updatedAt: new Date().toISOString(),
    items: merged,
  };

  // 控制台报告
  console.log(`\n采集 ${sources.length} 个源，新增 ${fresh.length} 条，库存 ${merged.length} 条\n`);
  for (const r of report) {
    const pad = r.name.padEnd(22, " ");
    if (r.status === "error") {
      console.log(`✗ ${pad} ${r.error} / ${r.ms}ms`);
    } else if (r.status === "empty") {
      console.log(`· ${pad} 无更新 / ${r.ms}ms`);
    } else {
      console.log(
        `✓ ${pad} 抓到 ${String(r.fetched).padStart(3)} / 新增 ${String(r.kept).padStart(2)} / 过滤 ${String(r.filtered).padStart(2)} / ${r.ms}ms`,
      );
    }
  }

  if (dry) {
    console.log("\n[dry-run] 未写入文件。样例：");
    console.log(JSON.stringify(fresh.slice(0, 3), null, 2));
    return;
  }

  await writeFile(AUTO_PATH, JSON.stringify(payload, null, 2) + "\n", "utf8");
  await writeFile(
    REPORT_PATH,
    JSON.stringify({ updatedAt: payload.updatedAt, sources: report }, null, 2) + "\n",
    "utf8",
  );
  console.log(`\n已写入 data/news.auto.json（${merged.length} 条）`);

  if (!args.includes("--no-translate")) {
    await translateMissing({ dry: false });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
