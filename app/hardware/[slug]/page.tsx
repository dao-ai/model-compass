import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import {
  hardwareCategoryLabels,
  hardwareStatusLabels,
} from "@/data/hardware";
import { getHardware, getHardwareItem } from "@/lib/store";
import { HardwareCard, HardwareStatusBadge } from "@/components/hardware-card";
import { Tag } from "@/components/model-card";

export async function generateStaticParams() {
  return (await getHardware()).map((h) => ({ slug: h.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const item = await getHardwareItem(slug);
  if (!item) return { title: "硬件不存在" };
  return {
    title: `${item.name}（${item.vendor}）`,
    description: `${item.vendor} ${hardwareCategoryLabels[item.category]}：${item.summary.slice(0, 80)}`,
  };
}

export default async function HardwareDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const item = await getHardwareItem(slug);
  if (!item) notFound();

  const all = await getHardware();
  const related = all
    .filter((h) => h.slug !== item.slug && h.category === item.category)
    .slice(0, 3);

  const meta: { label: string; value: string }[] = [
    { label: "厂商", value: item.vendor },
    { label: "品类", value: hardwareCategoryLabels[item.category] },
    { label: "形态", value: item.form },
    { label: "进度", value: hardwareStatusLabels[item.status] },
    { label: "首发 / 节点", value: item.releaseDate ?? "未公开" },
    { label: "核对月份", value: item.updated },
  ];

  return (
    <main className="page-shell pb-10 pt-10">
      <Link
        href="/hardware"
        className="inline-flex items-center gap-1.5 text-note text-muted transition hover:text-fg"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        智能硬件
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_300px]">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-display font-semibold tracking-tight">
              {item.name}
            </h1>
            <HardwareStatusBadge status={item.status} />
          </div>
          <p className="mt-1.5 text-note text-muted">
            {item.vendor} · {hardwareCategoryLabels[item.category]} · {item.form}
          </p>

          {item.image ? (
            <figure className="mt-6">
              <div className="overflow-hidden rounded-xl border border-line bg-ink">
                <Image
                  src={item.image}
                  alt={`${item.name} 产品图`}
                  width={1000}
                  height={667}
                  priority
                  sizes="(max-width: 1024px) 100vw, 760px"
                  className="h-auto w-full"
                />
              </div>
              <figcaption className="mt-2 text-caption text-dim">
                产品图：{item.imageCredit ?? item.vendor}
                ，用于介绍与识别，版权归原厂或原权利人所有
              </figcaption>
            </figure>
          ) : null}

          <p className="mt-6 max-w-2xl text-body leading-[1.8] text-fg/85">
            {item.summary}
          </p>

          {/* 硬件最先看的是「多少钱、到哪一步」：放在首屏主栏，别塞进 300px 侧栏 */}
          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-line bg-panel p-4">
              <div className="text-label uppercase tracking-widest text-dim">
                参考价
              </div>
              <div className="mt-1.5 text-title font-semibold leading-snug tracking-tight text-fg">
                {item.price ?? "未公布"}
              </div>
              <div className="mt-1 text-caption text-dim">
                厂商公开口径，未含选配与项目报价
              </div>
            </div>
            <div className="rounded-xl border border-line bg-panel p-4">
              <div className="text-label uppercase tracking-widest text-dim">
                当前进度
              </div>
              <div className="mt-1.5 text-title font-semibold tracking-tight text-fg">
                {hardwareStatusLabels[item.status]}
              </div>
              <div className="mt-1 text-caption text-dim">
                {item.releaseDate
                  ? `首发 / 关键节点：${item.releaseDate}`
                  : "首发时间未公开"}
              </div>
            </div>
          </div>

          <div className="mt-8">
            <h2 className="text-section font-semibold tracking-tight">关键规格</h2>
            <dl className="mt-3 grid gap-2 sm:grid-cols-2">
              {item.specs.map((s) => (
                <div
                  key={s.label}
                  className="rounded-lg border border-line bg-panel px-3 py-2.5"
                >
                  <dt className="text-label text-dim">{s.label}</dt>
                  <dd className="mt-0.5 text-note text-fg/90">{s.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="mt-8">
            <h2 className="text-section font-semibold tracking-tight">看点</h2>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {item.highlights.map((h) => (
                <li
                  key={h}
                  className="flex items-center gap-2.5 rounded-lg border border-line bg-panel px-3 py-2.5 text-note text-fg/85"
                >
                  <span className="h-1 w-1 shrink-0 rounded-full bg-brand" />
                  {h}
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-8">
            <h2 className="text-section font-semibold tracking-tight">标签</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {item.tags.map((t) => (
                <Tag key={t}>{t}</Tag>
              ))}
            </div>
          </div>
        </div>

        <aside className="space-y-4">
          <div className="rounded-xl border border-line bg-panel p-4">
            <div className="text-label uppercase tracking-widest text-dim">
              规格速览
            </div>
            <p className="mt-1.5 text-caption text-dim">
              按厂商公开资料与公开报道整理
            </p>
            <dl className="mt-3 divide-y divide-line/70">
              {meta.map((row) => (
                <div
                  key={row.label}
                  className="flex items-start justify-between gap-4 py-2.5"
                >
                  <dt className="shrink-0 text-label text-dim">{row.label}</dt>
                  <dd className="text-right text-note text-fg/90">{row.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <a
            href={item.url}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-note font-medium text-ink transition hover:bg-brand/85"
          >
            查看官方页面 <ExternalLink className="h-3.5 w-3.5" />
          </a>

          {item.sources?.length ? (
            <div className="rounded-xl border border-line bg-panel p-4">
              <div className="text-label uppercase tracking-widest text-dim">
                数据出处
              </div>
              <ul className="mt-2.5 space-y-2">
                {item.sources.map((s) => (
                  <li key={s.url}>
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-label leading-relaxed text-muted underline decoration-line underline-offset-2 transition hover:text-brand"
                    >
                      {s.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <p className="px-1 text-label leading-relaxed text-dim">
            价格与产能多为厂商口径，交付量以公开披露为准；下单或招标前请回官网核对。
          </p>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="mt-16">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-section font-semibold">
              同类{hardwareCategoryLabels[item.category]}
            </h2>
            <Link
              href={`/hardware?category=${item.category}`}
              className="text-label text-muted hover:text-brand"
            >
              看全部同类 →
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((h) => (
              <HardwareCard key={h.slug} item={h} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
