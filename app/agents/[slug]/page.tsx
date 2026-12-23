import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { agentsVerifiedAt, categoryLabels, kindLabels, kindNotes, pricingLabels } from "@/data/agents";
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
    description: `${categoryLabels[agent.category]} · ${kindLabels[agent.kind]} · ${pricingLabels[agent.pricing]}：${agent.summary}`,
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
    <main className="page-shell pb-10 pt-10">
      <Link
        href="/agents"
        className="inline-flex items-center gap-1.5 text-note text-muted transition hover:text-fg"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Agent 库
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_300px]">
        <div>
          <h1 className="text-display font-semibold tracking-tight">
            {agent.name}
          </h1>
          <p className="mt-1.5 text-note text-muted">
            {agent.vendor} · {categoryLabels[agent.category]} ·{" "}
            {kindLabels[agent.kind]} · {pricingLabels[agent.pricing]}
          </p>

          <p className="mt-6 max-w-2xl text-body leading-[1.8] text-fg/85">
            {agent.summary}
          </p>

          <div className="mt-8">
            <h2 className="text-section font-semibold tracking-tight">核心功能</h2>
            <ul className="mt-3 space-y-2">
              {agent.features.map((f) => (
                <li
                  key={f}
                  className="flex items-start gap-2.5 text-note text-fg/85"
                >
                  <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-brand" />
                  {f}
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-8">
            <h2 className="text-section font-semibold tracking-tight">标签</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {agent.tags.map((t) => (
                <Tag key={t}>{t}</Tag>
              ))}
            </div>
          </div>
        </div>

        <aside className="space-y-4">
          <div className="rounded-xl border border-line bg-panel p-4">
            <div className="text-label uppercase tracking-widest text-dim">基本信息</div>
            <dl className="mt-3 divide-y divide-line/70">
              {[
                { label: "厂商", value: agent.vendor },
                { label: "场景", value: categoryLabels[agent.category] },
                { label: "形态", value: kindLabels[agent.kind] },
                { label: "付费", value: pricingLabels[agent.pricing] },
                { label: "平台", value: agent.platforms.join(" / ") },
                { label: "上线", value: agent.releaseDate },
                { label: "资料核对", value: agentsVerifiedAt },
              ].map((row) => (
                <div key={row.label} className="flex items-start justify-between gap-4 py-2.5">
                  <dt className="shrink-0 text-label text-dim">{row.label}</dt>
                  <dd className="text-right text-note text-fg/90">{row.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <a
            href={agent.url}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-note font-medium text-ink transition hover:bg-brand/85"
          >
            访问官网 <ExternalLink className="h-3.5 w-3.5" />
          </a>

          <p className="px-1 text-label leading-relaxed text-dim">
            {kindLabels[agent.kind]}：{kindNotes[agent.kind]}
          </p>
          <p className="px-1 text-label leading-relaxed text-dim">
            产品形态与功能持续迭代，本页信息按公开资料整理，请以官网为准。
          </p>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="mt-16">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-section font-semibold">同类产品</h2>
            <Link
              href={`/agents?category=${encodeURIComponent(agent.category)}`}
              className="text-label text-muted hover:text-brand"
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
