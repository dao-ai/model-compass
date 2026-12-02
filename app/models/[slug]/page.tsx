import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { modelTypeLabels } from "@/data/models";
import { getModel, getModels } from "@/lib/store";
import { formatContext } from "@/lib/format";
import { formatPerMillion, parsePrice } from "@/lib/price";
import { ModelCard, OpennessDot, Tag } from "@/components/model-card";
import { BenchTable, PriceSpecTable } from "@/components/model-matrix";
import { PeerStrip } from "@/components/peer-strip";
import { pickPeers, byNewest } from "@/lib/peers";

export async function generateStaticParams() {
  return (await getModels()).map((m) => ({ slug: m.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const model = await getModel(slug);
  if (!model) return { title: "模型不存在" };
  return {
    title: `${model.name}（${model.vendor}）`,
    description: `${model.vendor} ${modelTypeLabels[model.type]}：${model.summary}`,
  };
}

export default async function ModelDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const model = await getModel(slug);
  if (!model) notFound();

  const models = await getModels();

  // 对比对象：同类型 + 同代（发布日期最接近），与对比页同一套口径
  const peers = pickPeers(models, model, 6);

  const related = models
    .filter(
      (m) =>
        m.slug !== model.slug &&
        m.type === model.type &&
        !peers.some((p) => p.slug === m.slug),
    )
    .sort(byNewest)
    .slice(0, 3);

  // 价格统一按「每百万 tokens」口径展示，与对比页一致；原文（含「约」）保留在悬停提示里
  const priceIn = parsePrice(model.priceIn);
  const priceOut = parsePrice(model.priceOut);

  const meta: { label: string; value: string; title?: string }[] = [
    { label: "厂商", value: model.vendor },
    { label: "类型", value: modelTypeLabels[model.type] },
    { label: "上下文", value: formatContext(model.context) },
    { label: "发布", value: model.releaseDate },
    { label: "最近更新", value: model.updated },
    {
      label: "输入价格",
      value: formatPerMillion(priceIn),
      title: model.priceIn || undefined,
    },
    {
      label: "输出价格",
      value: formatPerMillion(priceOut),
      title: model.priceOut || undefined,
    },
  ];

  return (
    <main className="mx-auto w-full max-w-[1600px] px-6 md:px-10 pb-10 pt-10">
      <Link
        href="/models"
        className="inline-flex items-center gap-1.5 text-[12.5px] text-muted transition hover:text-fg"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        模型库
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_300px]">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-[30px] font-semibold tracking-tight md:text-[36px]">
              {model.name}
            </h1>
            <OpennessDot openness={model.openness} />
          </div>
          <p className="mt-1.5 text-[13px] text-muted">
            {model.vendor} · {modelTypeLabels[model.type]}
          </p>

          <p className="mt-6 max-w-2xl text-[14px] leading-[1.8] text-fg/85">
            {model.summary}
          </p>

          <div className="mt-8">
            <h2 className="text-[13px] uppercase tracking-widest text-dim">
              能力定位
            </h2>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {model.strengths.map((s) => (
                <li
                  key={s}
                  className="flex items-center gap-2.5 rounded-lg border border-line bg-panel px-3 py-2.5 text-[13px] text-fg/85"
                >
                  <span className="h-1 w-1 rounded-full bg-brand" />
                  {s}
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-8">
            <h2 className="text-[13px] uppercase tracking-widest text-dim">标签</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {model.tags.map((t) => (
                <Tag key={t}>{t}</Tag>
              ))}
            </div>
          </div>
        </div>

        <aside className="space-y-4">
          <div className="rounded-xl border border-line bg-panel p-4">
            <div className="text-[12px] uppercase tracking-widest text-dim">
              规格速览
            </div>
            <p className="mt-1.5 text-[11px] text-dim">价格统一折算为每百万 tokens</p>
            <dl className="mt-3 divide-y divide-line/70">
              {meta.map((row) => (
                <div key={row.label} className="flex items-start justify-between gap-4 py-2.5">
                  <dt className="shrink-0 text-[12px] text-dim">{row.label}</dt>
                  <dd
                    className="text-right text-[12.5px] text-fg/90"
                    title={row.title}
                  >
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <a
            href={model.url}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-[13.5px] font-medium text-ink transition hover:bg-brand/85"
          >
            访问官网 <ExternalLink className="h-3.5 w-3.5" />
          </a>

          <p className="px-1 text-[11.5px] leading-relaxed text-dim">
            价格与参数为整理参考值，实际计费可能随批量、缓存命中与地区而异。
          </p>
        </aside>
      </div>

      {peers.length > 0 && (
        <section className="mt-14">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-[16px] font-semibold">同代竞品</h2>
            <Link
              href={`/compare/?m=${[model.slug, ...peers.slice(0, 3).map((p) => p.slug)].join(",")}`}
              className="text-[11.5px] text-muted hover:text-brand"
            >
              把这几个拉到对比页 →
            </Link>
          </div>
          <PeerStrip current={model} peers={peers.slice(0, 5)} />
        </section>
      )}

      {peers.length > 0 && (
        <section className="mt-14">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-[16px] font-semibold">价格与规格对比</h2>
            <span className="text-[11.5px] text-dim">
              同类型 {modelTypeLabels[model.type]}，优先同代型号
            </span>
          </div>
          <PriceSpecTable current={model} peers={peers} />
        </section>
      )}

      {model.benchmarks?.length ? (
        <section className="mt-10">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-[16px] font-semibold">跑分对比</h2>
            <span className="text-[11.5px] text-dim">
              仅显示有明确出处的评测分数
            </span>
          </div>
          <BenchTable current={model} pool={models} />
        </section>
      ) : null}

      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="mb-4 text-[16px] font-semibold">同类模型</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((m) => (
              <ModelCard key={m.slug} model={m} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
