/**
 * 英文资讯条目自动中译
 *
 * 用法：被 scripts/collect.mjs 在抓取完成后调用；也可单独跑 `node scripts/translate.mjs`。
 * 依赖环境变量（OpenAI 兼容接口）：
 *   TRANSLATE_BASE_URL  默认 https://api.openai.com/v1
 *   TRANSLATE_API_KEY   必填，缺失则整步跳过
 *   TRANSLATE_MODEL     默认 gpt-4o-mini
 *   TRANSLATE_MAX       单次最多翻多少条，默认 20
 *
 * 产物：data/news.zh.json（按条目 id 索引的译稿字典）。未翻成功的条目保持原文，页面自动回落。
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const AUTO_PATH = path.join(ROOT, "data/news.auto.json");
const ZH_PATH = path.join(ROOT, "data/news.zh.json");

const BASE_URL = (process.env.TRANSLATE_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
const API_KEY = process.env.TRANSLATE_API_KEY || "";
const MODEL = process.env.TRANSLATE_MODEL || "gpt-4o-mini";
const MAX_ITEMS = Number(process.env.TRANSLATE_MAX || 20);
const BATCH = 6;

const CJK = /[\u4e00-\u9fa5]/;
const needZ = (s) => s && !CJK.test(s);

async function readJson(file, fallback) {
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch {
    return fallback;
  }
}

async function chat(messages) {
  const res = await fetch(`${BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${API_KEY}`,
    },
    body: JSON.stringify({
      model: MODEL,
      temperature: 0.2,
      messages,
    }),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`翻译接口 ${res.status} ${text.slice(0, 200)}`);
  }
  const data = await res.json();
  return data.choices?.[0]?.message?.content ?? "";
}

function parseJsonArray(raw) {
  const text = raw.trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  const start = text.indexOf("[");
  const end = text.lastIndexOf("]");
  if (start === -1 || end === -1) throw new Error("返回不是 JSON 数组");
  return JSON.parse(text.slice(start, end + 1));
}

const SYSTEM = `你是 AI 领域中文编辑，为英文技术资讯写中文译稿。要求：
1) titleZh：忠实、通顺的中文标题，保留专有名词原文（如 GPT-6、Gemini 4 Neon、arXiv id）。
2) summaryZh：一到两句话的中文要点，覆盖原文摘要的关键信息，不添加原文没有的内容、不评价。
3) 只输出 JSON 数组，元素形如 {"id":"…","titleZh":"…","summaryZh":"…"}，不要多余文字。
4) arXiv 类摘要信息有限时，就按已有信息写一句即可。`;

export async function translateMissing({ dry = false, verbose = true } = {}) {
  const auto = await readJson(AUTO_PATH, null);
  if (!auto?.items?.length) {
    if (verbose) console.log("\n[中译] 没有采集数据，跳过");
    return 0;
  }
  const dict = await readJson(ZH_PATH, { items: {} });
  dict.items = dict.items || {};

  const pending = auto.items
    .filter((n) => needZ(n.title) && !dict.items[n.id]?.titleZh)
    .slice(0, MAX_ITEMS);

  if (!pending.length) {
    if (verbose) console.log("\n[中译] 英文条目都已有译稿，跳过");
    return 0;
  }
  if (!API_KEY) {
    if (verbose)
      console.log(`\n[中译] 待译 ${pending.length} 条，但未配置 TRANSLATE_API_KEY，跳过`);
    return 0;
  }

  let done = 0;
  for (let i = 0; i < pending.length; i += BATCH) {
    const batch = pending.slice(i, i + BATCH);
    try {
      const raw = await chat([
        { role: "system", content: SYSTEM },
        {
          role: "user",
          content: JSON.stringify(
            batch.map((n) => ({ id: n.id, title: n.title, summary: n.summary, source: n.source })),
          ),
        },
      ]);
      for (const row of parseJsonArray(raw)) {
        if (!row?.id || dict.items[row.id]) continue;
        dict.items[row.id] = {
          titleZh: String(row.titleZh || "").trim(),
          summaryZh: String(row.summaryZh || "").trim(),
        };
        done++;
      }
      if (verbose) console.log(`[中译] 批次 ${i / BATCH + 1}: 成功 ${batch.length - (batch.length - done)} / ${batch.length}`);
    } catch (err) {
      if (verbose) console.log(`[中译] 批次失败：${err.message}`);
    }
  }

  if (!done) {
    if (verbose) console.log("[中译] 本轮没有新增译稿");
    return 0;
  }

  dict.updatedAt = new Date().toISOString().slice(0, 10);
  if (!dry) {
    await writeFile(ZH_PATH, JSON.stringify(dict, null, 2) + "\n", "utf8");
  }
  if (verbose) console.log(`[中译] 新增 ${done} 条译稿${dry ? "（dry-run 未写入）" : ""}`);
  return done;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  translateMissing({ dry: process.argv.includes("--dry") }).catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
