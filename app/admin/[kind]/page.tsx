import Link from "next/link";
import { KIND_LABELS, listEntries } from "@/lib/store";

export const dynamic = "force-dynamic";

const SEARCH_PARAM_MESSAGES: Record<string, (v: string) => string> = {
  saved: (v) => `已保存：${v}`,
  deleted: (v) => `已删除：${v}`,
  error: (v) => `保存失败：${v}`,
};

export default async function AdminKindPage({
  params,
  searchParams,
}: {
  params: Promise<{ kind: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { kind } = await params;
  const query = await searchParams;
  const rows = await listEntries(kind as never);
  const message = Object.entries(query)
    .filter(([k]) => k in SEARCH_PARAM_MESSAGES)
    .map(([k, v]) => SEARCH_PARAM_MESSAGES[k](String(v)))[0];

  if (!["model", "agent", "news", "resource"].includes(kind)) {
    return <p className="text-[13px] text-muted">未知内容类型。</p>;
  }

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[16px] font-medium">
          {KIND_LABELS[kind as keyof typeof KIND_LABELS]} · {rows.length} 条
        </h2>
        <Link
          href={`/admin/${kind}/new`}
          className="rounded-lg border border-brand/40 bg-brand/15 px-3 py-1.5 text-[12.5px] text-brand transition hover:bg-brand/25"
        >
          + 新建
        </Link>
      </div>

      {message && (
        <p className="mt-3 rounded-lg border border-open/30 bg-open/10 px-3 py-2 text-[12.5px] text-open">
          {message}
        </p>
      )}

      <div className="mt-4 overflow-hidden rounded-xl border border-line">
        <table className="w-full text-left text-[12.5px]">
          <thead className="bg-panel text-[11.5px] uppercase tracking-wider text-dim">
            <tr>
              <th className="px-4 py-2.5">标识</th>
              <th className="px-4 py-2.5">标题</th>
              <th className="px-4 py-2.5">日期</th>
              <th className="px-4 py-2.5">更新时间</th>
              <th className="px-4 py-2.5" />
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-line/70 bg-panel-2/40">
                <td className="px-4 py-2.5 font-mono text-[12px] text-muted">{r.slug}</td>
                <td className="px-4 py-2.5 text-fg/90">{r.title || "—"}</td>
                <td className="px-4 py-2.5 font-mono text-[12px] text-dim">{r.date || "—"}</td>
                <td className="px-4 py-2.5 font-mono text-[11.5px] text-dim">
                  {r.updatedAt.toISOString().slice(0, 16).replace("T", " ")}
                </td>
                <td className="px-4 py-2.5 text-right">
                  <Link
                    href={`/admin/${kind}/${r.slug}`}
                    className="text-brand/80 transition hover:text-brand"
                  >
                    编辑
                  </Link>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-dim">
                  还没有数据，先跑一次 npm run db:seed，或点「新建」。
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
