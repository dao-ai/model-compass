import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, MessageSquareText, ShieldAlert } from "lucide-react";
import { getSkill, getSkills } from "@/lib/store";
import {
  skillCategoryLabels,
  skillRiskHints,
  skillRiskLabels,
  skillsVerifiedAt,
} from "@/data/skills";
import { installKindLabel } from "@/lib/skills";
import { SkillCard } from "@/components/skill-card";
import { SkillInstall } from "@/components/skill-install";
import { Tag } from "@/components/model-card";

export async function generateStaticParams() {
  return (await getSkills()).map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const skill = await getSkill(slug);
  if (!skill) return { title: "Skill 不存在" };
  return {
    title: `${skill.name} Skill · 怎么装`,
    description: `${skillCategoryLabels[skill.category]}：${skill.summary}`,
  };
}

export default async function SkillDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const skill = await getSkill(slug);
  if (!skill) notFound();

  const skills = await getSkills();
  const related = skills
    .filter((s) => s.slug !== skill.slug && s.category === skill.category)
    .slice(0, 3);

  const repoUrl = `https://github.com/${skill.repo}`;
  const riskLabels = skill.risk.map((r) => skillRiskLabels[r]);

  return (
    <main className="page-shell pb-10 pt-10">
      <Link
        href="/skills"
        className="inline-flex items-center gap-1.5 text-note text-muted transition hover:text-fg"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        热门 Skills
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_300px]">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-display font-semibold tracking-tight">{skill.name}</h1>
            {skill.official && (
              <span className="rounded-full border border-open/30 bg-open/10 px-2 py-0.5 text-caption text-open">
                官方
              </span>
            )}
            {skill.starter && (
              <span className="rounded-full border border-brand/30 bg-brand/10 px-2 py-0.5 text-caption text-brand">
                新手首选
              </span>
            )}
          </div>
          <p className="mt-1.5 text-note text-muted">
            {skill.author} · {skillCategoryLabels[skill.category]} ·{" "}
            <span className="font-mono">{skill.repo}</span>
          </p>

          <p className="mt-6 max-w-2xl text-body leading-[1.8] text-fg/85">
            {skill.summary}
          </p>

          <div className="mt-8">
            <h2 className="text-section font-semibold tracking-tight">它能帮你做什么</h2>
            <ul className="mt-3 space-y-2">
              {skill.useCases.map((u) => (
                <li key={u} className="flex items-start gap-2.5 text-note text-fg/85">
                  <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-brand" />
                  {u}
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-9">
            <h2 className="text-section font-semibold tracking-tight">这样跟它说</h2>
            <p className="mt-1.5 text-note text-muted">
              不用背命令，装上之后照下面这样说，AI 会自动判断要不要用这个 Skill
            </p>
            <ul className="mt-3 space-y-2">
              {skill.triggers.map((t) => (
                <li
                  key={t}
                  className="flex items-start gap-2.5 rounded-lg border border-line/70 bg-panel/60 px-3.5 py-2.5 text-note text-fg/90"
                >
                  <MessageSquareText className="mt-0.5 h-4 w-4 shrink-0 text-brand/80" />
                  <span>「{t}」</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-9">
            <h2 className="text-section font-semibold tracking-tight">怎么装</h2>
            {skill.install.via === "skills-cli" ? (
              <p className="mt-2 text-note leading-relaxed text-muted">
                {installKindLabel(skill)}：选你用的客户端，复制命令到终端执行，按提示确认即可。
                需要本机有 Node.js（20+，推荐 22+）和 npx。
              </p>
            ) : (
              <p className="mt-2 text-note leading-relaxed text-muted">
                这个 Skill 不走统一的 npx skills 命令，用作者提供的安装方式，按你用的客户端选一条复制执行。
              </p>
            )}

            <div className="mt-4">
              <SkillInstall skill={skill} />
            </div>

            {skill.install.note && (
              <p className="mt-3 rounded-lg border border-line/70 bg-panel/50 px-4 py-3 text-note leading-relaxed text-muted">
                <span className="font-medium text-fg/90">注意：</span>
                {skill.install.note}
              </p>
            )}
          </div>

          {skill.risk.length > 0 && (
            <div className="mt-8 flex items-start gap-3 rounded-xl border border-legacy/30 bg-legacy/5 p-4">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-legacy" />
              <div className="text-note leading-relaxed text-fg/85">
                <p>
                  <span className="font-medium text-legacy">
                    这个 Skill 标了「{riskLabels.join("、")}」。
                  </span>
                  装之前建议先打开仓库看一眼脚本内容，别在不信任的来源上直接跑。
                </p>
                <ul className="mt-2 space-y-1 text-muted">
                  {skill.risk.map((r) => (
                    <li key={r}>
                      · <span className="text-fg/85">{skillRiskLabels[r]}</span>：{skillRiskHints[r]}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          <div className="mt-8">
            <h2 className="text-section font-semibold tracking-tight">标签</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {skill.tags.map((t) => (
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
                { label: "作者", value: skill.author },
                { label: "分类", value: skillCategoryLabels[skill.category] },
                { label: "安装方式", value: installKindLabel(skill) },
                { label: "风险标记", value: riskLabels.length ? riskLabels.join("、") : "纯文本" },
                ...(typeof skill.stars === "number"
                  ? [{ label: "GitHub Stars", value: skill.stars.toLocaleString("en-US") }]
                  : []),
                ...(skill.repoPushedAt
                  ? [{ label: "仓库最近提交", value: skill.repoPushedAt }]
                  : []),
                ...(skill.starsAsOf
                  ? [{ label: "Stars 数据日期", value: skill.starsAsOf }]
                  : []),
                { label: "资料核对", value: skillsVerifiedAt },
              ].map((row) => (
                <div key={row.label} className="flex items-start justify-between gap-4 py-2.5">
                  <dt className="shrink-0 text-label text-dim">{row.label}</dt>
                  <dd className="text-right text-note text-fg/90">{row.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          {skill.archived && (
            <div className="mt-4 rounded-xl border border-retired/30 bg-retired/5 p-4 text-note leading-relaxed text-fg/85">
              <span className="font-medium text-retired">仓库已归档：</span>
              作者已停止维护，建议换用同类 Skills 里的其他选项。
            </div>
          )}

          <div className="rounded-xl border border-line bg-panel p-4">
            <div className="text-label uppercase tracking-widest text-dim">兼容客户端</div>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {skill.compatibility.map((c) => (
                <span
                  key={c}
                  className="rounded-full border border-line bg-panel-2 px-2 py-0.5 text-caption text-muted"
                >
                  {c}
                </span>
              ))}
            </div>
            <p className="mt-2.5 text-caption leading-relaxed text-dim">
              只要支持 Agent Skills 规范的客户端，一般都能通过 skills CLI 安装。
            </p>
          </div>

          <a
            href={repoUrl}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-note font-medium text-ink transition hover:bg-brand/85"
          >
            查看源码仓库 <ExternalLink className="h-3.5 w-3.5" />
          </a>

          <p className="px-1 text-label leading-relaxed text-dim">
            本页信息按仓库公开说明与 skills.sh 整理，Stars 与版本会持续更新，请以仓库为准。
          </p>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="mt-16">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-section font-semibold">同类 Skills</h2>
            <Link
              href={`/skills?category=${encodeURIComponent(skill.category)}#skills`}
              className="text-label text-muted hover:text-brand"
            >
              查看全部{skillCategoryLabels[skill.category]} →
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((s) => (
              <SkillCard key={s.slug} skill={s} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}