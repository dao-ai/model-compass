/**
 * 资讯排序：来源 + 分类双维度均衡。
 *
 * 策略是「局部换位」，不是重新排池子：
 *   1. 先按日期倒序（时间仍是主序）；
 *   2. 逐条扫描，若同一来源连续超上限（默认 1 条）、或同一分类连续超上限
 *      （默认 2 条），就在后面一个小窗口内找一个能打破重复的条目与之交换。
 * 因为只在窗口内互换位置，日期几乎保持单调，不会出现 11-25 排到 11-30 前面
 * 那种视觉上的错乱；跑几轮直到没有可交换的为止。
 */

type Balanced = { source: string; category?: string; date: string };

type Options = {
  window?: number;
  sourceMaxRun?: number;
  categoryMaxRun?: number;
  passes?: number;
};

function runEndingAt<T>(list: T[], index: number, get: (item: T) => string, cap = 8): number {
  const value = get(list[index]);
  let run = 1;
  for (let i = index - 1; i >= 0 && run < cap; i -= 1) {
    if (get(list[i]) !== value) break;
    run += 1;
  }
  return run;
}

export function balanceItems<T extends Balanced>(
  items: T[],
  { window = 6, sourceMaxRun = 1, categoryMaxRun = 2, passes = 5 }: Options = {},
): T[] {
  const list = [...items].sort((a, b) => b.date.localeCompare(a.date));

  for (let p = 0; p < passes; p += 1) {
    let changed = false;

    for (let i = 1; i < list.length; i += 1) {
      const prev = list[i - 1];
      const sourceRun = runEndingAt(list, i, (x) => x.source);
      const categoryRun = runEndingAt(list, i, (x) => x.category ?? "");

      const needSource = sourceRun > sourceMaxRun;
      const needCategory = categoryRun > categoryMaxRun;
      if (!needSource && !needCategory) continue;

      let pick = -1;
      let pickScore = Number.POSITIVE_INFINITY;

      for (let j = i + 1; j <= Math.min(list.length - 1, i + window); j += 1) {
        const cand = list[j];
        const fixesSource = cand.source !== prev.source;
        const fixesCategory = (cand.category ?? "") !== (prev.category ?? "");
        let score = 0;
        if (needSource && !fixesSource) score += 4;
        if (needCategory && !fixesCategory) score += 1;
        if (score < pickScore) {
          pickScore = score;
          pick = j;
          if (score === 0) break;
        }
      }

      if (pick > -1) {
        [list[i], list[pick]] = [list[pick], list[i]];
        changed = true;
      }
    }

    if (!changed) break;
  }

  return list;
}

/** 只做来源均衡的简写形式 */
export function balanceBySource<T extends { source: string; date: string }>(
  items: T[],
  { maxRun = 1, window = 6 }: { maxRun?: number; window?: number } = {},
): T[] {
  return balanceItems(items as (T & Balanced)[], {
    window,
    sourceMaxRun: maxRun,
    categoryMaxRun: 99,
  }) as T[];
}
