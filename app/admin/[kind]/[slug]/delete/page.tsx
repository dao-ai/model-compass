import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle } from "lucide-react";
import { deleteEntryAction } from "@/app/admin/actions";
import { KIND_LABELS, getEntry, type Kind } from "@/lib/store";

export const dynamic = "force-dynamic";

const KINDS: Kind[] = ["model", "agent", "news", "resource"];

export default async function DeleteEntryPage({
  params,
}: {
  params: Promise<{ kind: string; slug: string }>;
}) {
  const { kind, slug } = await params;
  if (!KINDS.includes(kind as Kind)) notFound();
  const k = kind as Kind;

  const entry = await getEntry(k, slug);
  if (!entry) notFound();

  return (
    <section className="max-w-xl">
      <div className="rounded-xl border border-red-500/25 bg-red-500/5 p-5">
        <p className="flex items-center gap-2 text-[13.5px] text-red-300">
          <AlertTriangle className="h-4 w-4" />
          确认删除这条{KIND_LABELS[k]}？
        </p>
        <p className="mt-2 text-[12.5px] leading-relaxed text-muted">
          「{entry.title || entry.slug}」会从数据库移除，前台页面随后刷新。
          种子 JSON 里仍有旧副本，需要时可在列表里点「新建」重新录入，或运行 npm run db:seed -- --force 全量覆盖。
        </p>

        <form action={deleteEntryAction} className="mt-4 flex items-center gap-3">
          <input type="hidden" name="kind" value={k} />
          <input type="hidden" name="slug" value={entry.slug} />
          <button
            type="submit"
            name="intent"
            value="delete"
            className="rounded-lg border border-red-500/40 bg-red-500/15 px-4 py-2 text-[13px] text-red-300 transition hover:bg-red-500/25"
          >
            确认删除
          </button>
          <Link
            href={`/admin/${k}/${entry.slug}`}
            className="rounded-lg border border-line bg-panel px-4 py-2 text-[13px] text-muted transition hover:text-fg"
          >
            返回编辑
          </Link>
        </form>
      </div>
    </section>
  );
}
