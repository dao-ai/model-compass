export function formatContext(tokens: number | null): string {
  if (tokens === null) return "—";
  if (tokens >= 1_000_000) {
    const m = tokens / 1_000_000;
    return `${Number.isInteger(m) ? m : m.toFixed(1)}M`;
  }
  return `${Math.round(tokens / 1000)}K`;
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;
}

export function monthLabel(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${d.getFullYear()} 年 ${d.getMonth() + 1} 月`;
}

/**
 * 硬件的「首发 / 节点」允许带说明，如 "2026-09（首批交付）"、"2024（首发）"、"2026-09-16（首批交付）"。
 * 卡片要紧凑、排序要稳定，统一取 YYYY-MM：缺月份按 1 月，晚于月份的精度截到月。
 * 原始字符串仍用于详情页展示。
 */
export function nodeMonth(value: string | null | undefined): string {
  const m = /^(\d{4})(?:-(\d{2}))?/.exec(value ?? "");
  if (!m) return "";
  return `${m[1]}-${m[2] ?? "01"}`;
}
