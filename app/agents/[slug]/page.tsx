import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { agentsVerifiedAt, categoryLabels, pricingLabels } from "@/data/agents";
import { getAgent, getAgents } from "@/lib/store";
import { AgentCard } from "@/components/agent-card";
import { Tag } from "@/components/model-card";

export async function generateStaticParams() {
  return (await getAgents()).map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const agent = await getAgent(slug);
  if (!agent) return { title: "产品不存在" };
  return {
    title: `${agent.name}（${agent.vendor}）`,
    description: `${categoryLabels[agent.category]} · ${pricingLabels[agent.pricing]}：${agent.summary}`,
  };
}

export default async function AgentDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const agent = await getAgent(slug);
  if (!agent) notFound();

  const agents = await getAgents();
  const related = agents
    .filter((a) => a.slug !== agent.slug && a.category === agent.category)
    .slice(0, 3);

  return (
    <main className="mx-auto w-full max-w-[1600px] px-6 md:px-10 pb-10 pt-10">
      <Link
        href="/agents"
        className="inline-flex items-center gap-1.5 text-[12.5px] text-muted transition hover:text-fg"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Agent 库
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_300px]">
        <div>
          <h1 className="text-[30px] font-semibold tracking-tight md:text-[36px]">
            {agent.name}
          </h1>
          <p className="mt-1.5 text-[13px] text-muted">
            {agent.vendor} · {categoryLabels[agent.category]} ·{" "}
            {pricingLabels[agent.pricing]}
          </p>

          <p className="mt-6 max-w-2xl text-[14px] leading-[1.8] text-fg/85">
            {agent.summary}
          </p>

          <div className="mt-8">
            <h2 className="text-[13px] uppercase tracking-widest text-dim">核心功能</h2>
            <ul className="mt-3 space-y-2">
              {agent.features.map((f) => (
                <li
                  key={f}
                  className="flex items-start gap-2.5 text-[13px] text-fg/85"
                >
                  <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-brand" />
                  {f}
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-8">
            <h2 className="text-[13px] uppercase tracking-widest text-dim">标签</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {agent.tags.map((t) => (
                <Tag key={t}>{t}</Tag>
              ))}
            </div>
          </div>
        </div>

        <aside className="space-y-4">
          <div className="rounded-xl border border-line bg-panel p-4">
            <div className="text-[12px] uppercase tracking-widest text-dim">基本信息</div>
            <dl className="mt-3 divide-y divide-line/70">
              {[
                { label: "厂商", value: agent.vendor },
                { label: "场景", value: categoryLabels[agent.category] },
                { label: "付费", value: pricingLabels[agent.pricing] },
                { label: "平台", value: agent.platforms.join(" / ") },
                { label: "上线", value: agent.releaseDate },
                { label: "资料核对", value: agentsVerifiedAt },
              ].map((row) => (
                <div key={row.label} className="flex items-start justify-between gap-4 py-2.5">
                  <dt className="shrink-0 text-[12px] text-dim">{row.label}</dt>
                  <dd className="text-right text-[12.5px] text-fg/90">{row.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <a
            href={agent.url}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-[13.5px] font-medium text-ink transition hover:bg-brand/85"
          >
            访问官网 <ExternalLink className="h-3.5 w-3.5" />
          </a>

          <p className="px-1 text-[11.5px] leading-relaxed text-dim">
            产品形态与功能持续迭代，本页信息按公开资料整理，请以官网为准。
          </p>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="mt-16">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-[16px] font-semibold">同类产品</h2>
            <Link
              href={`/agents?category=${encodeURIComponent(agent.category)}`}
              className="text-[11.5px] text-muted hover:text-brand"
            >
              查看全部{categoryLabels[agent.category]}产品 →
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((a) => (
              <AgentCard key={a.slug} agent={a} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
