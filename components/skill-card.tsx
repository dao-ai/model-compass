import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import type { Skill } from "@/lib/types";
import { skillCategoryLabels, skillRiskLabels } from "@/data/skills";
import { formatStars, installKindLabel } from "@/lib/skills";

/** Skill 卡片：一眼看清「能干什么 / 怎么装 / 要不要脚本」 */
export function SkillCard({ skill }: { skill: Skill }) {
  return (
    <Link
      href={`/skills/${skill.slug}`}
      className="card-hover group flex h-full flex-col rounded-xl border border-line bg-panel p-4"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate text-body font-semibold tracking-tight">
            {skill.name}
          </div>
          <div className="mt-0.5 truncate text-label text-muted">
            {skill.author} · {skillCategoryLabels[skill.category]}
          </div>
        </div>
        {skill.official && (
          <span className="shrink-0 rounded-full border border-open/30 bg-open/10 px-2 py-0.5 text-caption text-open">
            官方
          </span>
        )}
      </div>

      <p className="mt-3 line-clamp-2 text-note leading-relaxed text-muted">
        {skill.summary}
      </p>

      <div className="mt-3 grid grid-cols-2 gap-2 border-t border-line/70 pt-3 text-label">
        <div>
          <div className="text-dim">安装</div>
          <div className="mt-0.5 text-fg/90">{installKindLabel(skill)}</div>
        </div>
        <div>
          <div className="text-dim">GitHub Stars</div>
          <div className="mt-0.5 font-mono text-fg/90">{formatStars(skill.stars)}</div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {skill.archived && (
          <span className="rounded-full border border-retired/30 bg-retired/10 px-2 py-0.5 text-caption text-retired">
            已归档
          </span>
        )}
        {skill.starter && (
          <span className="rounded-full border border-brand/30 bg-brand/10 px-2 py-0.5 text-caption text-brand">
            新手首选
          </span>
        )}
        {skill.risk.includes("scripts") && (
          <span
            className="inline-flex items-center gap-1 rounded-full border border-legacy/30 bg-legacy/10 px-2 py-0.5 text-caption text-legacy"
            title="会运行仓库自带的脚本或钩子"
          >
            <ShieldAlert className="h-3 w-3" /> 带脚本
          </span>
        )}
        {skill.risk.includes("network") && (
          <span
            className="rounded-full border border-legacy/30 bg-legacy/10 px-2 py-0.5 text-caption text-legacy"
            title="执行时会访问外部数据源"
          >
            {skillRiskLabels.network}
          </span>
        )}
        {skill.tags.slice(0, 2).map((t) => (
          <span
            key={t}
            className="rounded-full border border-line bg-panel-2 px-2 py-0.5 text-caption text-muted"
          >
            {t}
          </span>
        ))}
      </div>
    </Link>
  );
}