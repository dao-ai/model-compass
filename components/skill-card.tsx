import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import type { Skill } from "@/lib/types";
import { skillCategoryLabels, skillRiskLabels } from "@/data/skills";
import { formatStars, installKindLabel } from "@/lib/skills";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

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
        {skill.official && <Badge variant="open">官方</Badge>}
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
        {skill.archived && <Badge variant="retired">已归档</Badge>}
        {skill.starter && <Badge variant="brand">新手首选</Badge>}
        {skill.risk.includes("scripts") && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Badge variant="legacy">
                <ShieldAlert data-icon="inline-start" /> 带脚本
              </Badge>
            </TooltipTrigger>
            <TooltipContent>会运行仓库自带的脚本或钩子</TooltipContent>
          </Tooltip>
        )}
        {skill.risk.includes("network") && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Badge variant="legacy">{skillRiskLabels.network}</Badge>
            </TooltipTrigger>
            <TooltipContent>执行时会访问外部数据源</TooltipContent>
          </Tooltip>
        )}
        {skill.tags.slice(0, 2).map((t) => (
          <Badge key={t}>{t}</Badge>
        ))}
      </div>
    </Link>
  );
}
