import Fuse from "fuse.js";
import { pinyin } from "pinyin-pro";

export interface SearchFields {
  name: string;
  vendor: string;
  summary: string;
  tags: string;
  extra: string;
}

interface SearchDoc<T> {
  item: T;
  core: string;
  wide: string;
  name: string;
  vendor: string;
  tags: string;
  summary: string;
  extra: string;
  pinyinCore: string;
}

const CJK = /[\u3400-\u9fff]/;

function fullPinyin(text: string): string {
  return pinyin(text, { toneType: "none", type: "array", nonZh: "consecutive" })
    .join(" ")
    .toLowerCase();
}

function initials(text: string): string {
  return pinyin(text, {
    toneType: "none",
    type: "array",
    pattern: "first",
    nonZh: "consecutive",
  })
    .join("")
    .toLowerCase();
}

function phoneticOf(text: string, spaced: string): string {
  return [spaced.replace(/\s+/g, ""), spaced, initials(text)].join(" ");
}

const keys = [
  { name: "name", weight: 8 },
  { name: "vendor", weight: 4 },
  { name: "tags", weight: 3 },
  { name: "extra", weight: 2 },
  { name: "summary", weight: 1 },
];

/**
 * 为一组条目建立「精确（含拼音）+ 模糊容错」检索器。
 * 中文查询只搜原文；ASCII 查询同时搜原文与名称/厂商/标签的拼音全拼、首字母。
 * 精确命中按「核心字段 → 摘要」两档排序，保持列表默认顺序；
 * 没有精确命中时才走 Fuse 对原文做模糊召回，避免拼音噪声。
 */
export function createSearcher<T extends { slug: string }>(
  items: T[],
  fieldsOf: (item: T) => SearchFields,
): (kw: string, filtered: T[]) => T[] {
  const docs: SearchDoc<T>[] = items.map((item) => {
    const f = fieldsOf(item);
    const coreText = [f.name, f.vendor, f.tags, f.extra].join(" ");
    const coreSpaced = fullPinyin(coreText);
    const pinyinCore = phoneticOf(coreText, coreSpaced);
    return {
      item,
      name: f.name,
      vendor: f.vendor,
      tags: f.tags,
      summary: f.summary,
      extra: f.extra,
      pinyinCore,
      core: [coreText, ...(CJK.test(coreText) ? [pinyinCore] : [])]
        .join(" ")
        .toLowerCase(),
      wide: f.summary.toLowerCase(),
    };
  });

  const make = (threshold: number) =>
    new Fuse(docs, {
      keys,
      threshold,
      ignoreLocation: true,
      includeScore: true,
      shouldSort: true,
      minMatchCharLength: 1,
    });
  const strict = make(0.2);
  const loose = make(0.4);

  return (kw: string, filtered: T[]): T[] => {
    const q = kw.trim().toLowerCase();
    if (!q) return filtered;
    if (filtered.length === 0) return [];

    const allowed = new Set(filtered.map((x) => x.slug));
    const isZh = CJK.test(q);
    const coreHits: T[] = [];
    const wideHits: T[] = [];
    for (const d of docs) {
      if (!allowed.has(d.item.slug)) continue;
      if (isZh ? d.core.includes(q) : d.core.includes(q) || d.pinyinCore.includes(q)) {
        coreHits.push(d.item);
      } else if (d.wide.includes(q)) {
        wideHits.push(d.item);
      }
    }
    if (coreHits.length > 0 || wideHits.length > 0) return [...coreHits, ...wideHits];

    // 无精确命中时做模糊容错；1–2 字符查询收紧阈值，避免泛匹配
    const fuse = q.length >= 3 ? loose : strict;
    return fuse
      .search(q)
      .map((r) => r.item.item)
      .filter((x) => allowed.has(x.slug));
  };
}
