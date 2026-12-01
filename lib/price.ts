export type ParsedPrice =
  | { kind: "token"; currency: "USD" | "CNY"; perMillion: number; raw: string }
  | { kind: "other"; label: string; raw: string };

/**
 * 把价格字符串归一成「每百万 tokens」，来源写法很杂（千/百万、$ / ¥、按张/按秒/订阅），
 * 无法归一的保持原文，不做汇率换算。
 */
export function parsePrice(input?: string | null): ParsedPrice {
  if (!input) return { kind: "other", label: "未公布", raw: "" };
  const raw = input.trim();
  const m = raw.match(/([$¥￥])\s*(\d+(?:\.\d+)?)\s*\/\s*(千|百万|[0-9]+[kK]|[0-9]+[mM])\s*tokens/i);
  if (m) {
    const cur = m[1] === "$" ? "USD" : "CNY";
    const unit = m[3];
    const num = Number(m[2]);
    const perMillion =
      /千|[0-9]+[kK]/i.test(unit) ? num * 1000 : num; // 百万 / M 直接就是每百万
    return {
      kind: "token",
      currency: cur,
      perMillion: Math.round(perMillion * 100) / 100,
      raw,
    };
  }
  return { kind: "other", label: raw.replace(/^约\s*/, "").replace(/\s*起$/, ""), raw };
}

export function formatPerMillion(p: ParsedPrice): string {
  if (p.kind === "other") return p.label;
  const symbol = p.currency === "USD" ? "$" : "¥";
  const n = p.perMillion;
  return `${symbol}${n >= 1 ? n.toFixed(2).replace(/\.00$/, "") : n} / 百万`;
}

/** 同币种下用于条形图的相对宽度；跨币种不做换算，直接按数值示意 */
export function priceScale(p: ParsedPrice, max: number): number {
  if (p.kind !== "token") return 0;
  if (!max) return 0;
  return Math.max(2, Math.round((p.perMillion / max) * 100));
}
