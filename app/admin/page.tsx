import Link from "next/link";
import { KIND_LABELS, listEntries, type Kind } from "@/lib/store";

export const dynamic = "force-dynamic";

const KINDS: Kind[] = ["model", "agent", "news", "resource"];

export default async function AdminHomePage() {
  const counts = await Promise.all(KINDS.map(async (k) => [k, (await listEntries(k)).length] as const));
  const total = counts.reduce((sum, [, n]) => sum + n, 0);

  return (
    <section>
      <div className="rounded-xl border border-line bg-panel/60 p-5">
        <p className="text-[12.5px] text-muted">
          数据库里共 <span className="text-brand">{total}</span> 条内容。
        </p>
        <p className="mt-2 text-[11.5px] leading-relaxed text-dim">
          前台页面在构建/刷新时读 SQLite；自动采集的资讯仍走文件（data/news.auto.json），
          不受这里改动影响。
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
