import Link from "next/link";
import { exportJsonAction } from "@/app/admin/actions";
import { KIND_LABELS, listEntries, type Kind } from "@/lib/store";

export const dynamic = "force-dynamic";

const KINDS: Kind[] = ["model", "agent", "news", "resource"];

export default async function AdminHomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const query = await searchParams;
  const counts = await Promise.all(KINDS.map(async (k) => [k, (await listEntries(k)).length] as const));
  const total = counts.reduce((sum, [, n]) => sum + n, 0);

  return (
    <section>
      {query.synced && (
        <p className="mb-4 rounded-lg border border-open/30 bg-open/10 px-3 py-2 text-[12.5px] text-open">
          {query.synced}
        </p>
      )}
      {query.error && (
        <p className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-[12.5px] text-red-300">
          {query.error}
        </p>
      )}

      <div className="rounded-xl border border-line bg-panel/60 p-5">
        <p className="text-[12.5px] text-muted">
          数据库里共 <span className="text-brand">{total}</span> 条内容。
        </p>
        <p className="mt-2 text-[11.5px] leading-relaxed text-dim">
          本地前台读 SQLite。发布用的是 data/models.json、agents.json、news.json、resources.json。
          自动采集的资讯仍在 data/news.auto.json，不进这次同步。
        </p>
        <form action={exportJsonAction} className="mt-4">
          <button
            type="submit"
            className="rounded-lg border border-brand/40 bg-brand/15 px-4 py-2 text-[13px] text-brand transition hover:bg-brand/25"
          >
            同步到 JSON
          </button>
        </form>
        <p className="mt-2 text-[11.5px] leading-relaxed text-dim">
          按库里的顺序覆盖这四个文件。某一类在库里是空的就跳过，避免还没导入就把种子清掉。命令行同样可以跑 npm run db:export。
        </p>
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {counts.map(([kind, count]) => (
          <Link
            key={kind}
            href={`/admin/${kind}`}
            className="card-hover rounded-xl border border-line bg-panel px-4 py-3.5"
          >
            <div className="flex items-baseline justify-between">
              <span className="text-[13.5px] text-fg/90">{KIND_LABELS[kind]}</span>
              <span className="font-mono text-[12px] text-dim">{count} 条</span>
            </div>
            <p className="mt-1.5 text-[11.5px] text-dim">点击进入列表，逐条编辑</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
