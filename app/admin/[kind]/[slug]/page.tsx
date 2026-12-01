import Link from "next/link";
import { notFound } from "next/navigation";
import { Save } from "lucide-react";
import { AdminForm } from "@/components/admin-form";
import { emptyPayload } from "@/lib/fields";
import { KIND_LABELS, getEntry, getResources, getModels, getManualNews, getAgents, type Kind } from "@/lib/store";


export const dynamic = "force-dynamic";

const KINDS: Kind[] = ["model", "agent", "news", "resource"];

export default async function AdminEditPage({
  params,
  searchParams,
}: {
  params: Promise<{ kind: string; slug: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { kind, slug: rawSlug } = await params;
  const query = await searchParams;
  if (!KINDS.includes(kind as Kind)) notFound();
  const k = kind as Kind;

  if (rawSlug === "new") {
    return (
      <section>
        <h2 className="text-[16px] font-medium">新建{KIND_LABELS[k]}</h2>
        <p className="mt-1.5 text-[12.5px] text-muted">标识（slug / id）必须唯一，它同时是详情页地址。</p>
        <div className="mt-5 rounded-xl border border-line bg-panel/60 p-5">
          <AdminForm kind={k} payload={emptyPayload(k)} mode="new" />
        </div>
      </section>
    );
  }

  const entry = await getEntry(k, rawSlug);
  if (!entry) {
    // 库里没有时，看种子数据能不能对上，方便一键搬运到库
    const seed = await findSeed(k, rawSlug);
    if (!seed) notFound();
    return (
      <section>
        <h2 className="text-[16px] font-medium">导入到库：{rawSlug}</h2>
        <p className="mt-1.5 text-[12.5px] text-muted">
          这条目前只存在于种子 JSON，保存后即写入数据库。
        </p>
        <div className="mt-5 rounded-xl border border-line bg-panel/60 p-5">
          <AdminForm kind={k} payload={seed} mode="new" />
        </div>
      </section>
    );
  }

  const payload = JSON.parse(entry.data) as Record<string, unknown>;

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href={`/admin/${k}`} className="text-[12px] text-dim transition hover:text-brand">
            ← 返回{KIND_LABELS[k]}列表
          </Link>
          <h2 className="mt-1.5 text-[16px] font-medium">
            {entry.title || rawSlug}
            <span className="ml-2 font-mono text-[12px] text-dim">{entry.slug}</span>
          </h2>
        </div>
        <Link
          href={`/admin/${k}/${entry.slug}/delete`}
          className="rounded-lg border border-line bg-panel px-3 py-1.5 text-[12px] text-muted transition hover:border-red-500/40 hover:text-red-400"
        >
          删除
        </Link>
      </div>

      {query.error && (
        <p className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-[12.5px] text-red-300">
          {query.error}
        </p>
      )}

      <div className="mt-5 rounded-xl border border-line bg-panel/60 p-5">
        <AdminForm kind={k} payload={payload} mode="edit" />
      </div>

      <p className="mt-4 flex items-center gap-1.5 text-[11.5px] text-dim">
        <Save className="h-3 w-3" />
        最后更新 {entry.updatedAt.toISOString().slice(0, 16).replace("T", " ")}
      </p>
    </section>
  );
}

async function findSeed(kind: Kind, slug: string): Promise<Record<string, unknown> | null> {
  const list =
    kind === "model"
      ? await getModels()
      : kind === "agent"
        ? await getAgents()
        : kind === "news"
          ? await getManualNews()
          : await getResources();
  const hit = (list as unknown as Record<string, unknown>[]).find((item) => {
    const key = (item.slug ?? item.id) as string;
    return key === slug;
  });
  return hit ?? null;
}
