import Link from "next/link";
import { Suspense } from "react";
import { MessageSquareText, PackagePlus, Terminal } from "lucide-react";
import { getSkills } from "@/lib/store";
import { skillsVerifiedAt } from "@/data/skills";
import { SkillCard } from "@/components/skill-card";
import { SkillExplorer } from "@/components/skill-explorer";
import { ExplorerSkeleton } from "@/components/content-skeleton";

export const metadata = {
  title: "热门 Skills",
  description:
    "给 AI 装一套做事的流程和本领：精选热门 Agent Skills，中文说明能干什么、怎么触发、一行命令装进 Claude Code / Codex / Cursor，照着装就能用。",
};

const steps = [
  {
    icon: Terminal,
    title: "1 · 有个用 Agent 的客户端",
    desc: "Claude Code、Codex、Cursor、Gemini CLI 等都行，任选一个你已经在用的。",
  },
  {
    icon: PackagePlus,
    title: "2 · 复制命令装进客户端",
    desc: "大多数 Skills 用 npx skills add 一行装好；详情页按客户端给了现成命令。",
  },
  {
    icon: MessageSquareText,
    title: "3 · 直接用自然语言提任务",
    desc: "不用记命令，照详情页里的「触发话术」说一句，AI 会自动调用对应的 Skill。",
  },
];

export default async function SkillsPage() {
  const skills = await getSkills();
  const starters = skills.filter((s) => s.starter);
  const textOnlyCount = skills.filter((s) => s.risk.length === 0).length;

  return (
    <main className="pb-10">
      <section className="relative overflow-hidden">
        <div className="glow pointer-events-none absolute inset-x-0 top-0 h-[320px]" />
        <div className="relative page-shell pt-14 md:pt-16">
          <div className="inline-flex items-center gap-2 rounded-full border border-line bg-panel/60 px-3 py-1 text-label text-muted">
            <span className="h-1.5 w-1.5 rounded-full bg-brand" />
            Skills · 已收录 {skills.length} 个（{textOnlyCount} 个纯文本不带脚本）
          </div>
          <h1 className="mt-5 max-w-3xl text-display font-semibold leading-[1.15] tracking-tight">
            热门 Skills，
            <span className="bg-gradient-to-r from-brand to-brand-2 bg-clip-text text-transparent">
              给 AI 装上一套做事流程
            </span>
          </h1>
          <p className="mt-4 max-w-2xl text-body leading-relaxed text-muted">
            MCP 是给 AI 接工具和数据，Skill 是教 AI 一套做事的
            <strong className="font-medium text-fg/90">流程和本领</strong>
            （一个 <span className="font-mono text-fg/85">SKILL.md</span> 加可选脚本）。
            这里挑好当下最热门的 Skills，写清它
            <strong className="font-medium text-fg/90">能干什么</strong>、
            <strong className="font-medium text-fg/90">怎么触发</strong>、
            <strong className="font-medium text-fg/90">怎么装</strong>，复制命令粘贴到终端就行。
          </p>
          <div className="mt-4 flex flex-wrap gap-3 text-note">
            <a href="#skills" className="text-muted hover:text-fg">
              直接看全部 Skills ↓
            </a>
          </div>
        </div>
      </section>

      {/* 三步上手 */}
      <section className="page-shell mt-10">
        <div className="grid gap-3 md:grid-cols-3">
          {steps.map((s) => (
            <div key={s.title} className="rounded-xl border border-line bg-panel p-4">
              <s.icon className="h-4 w-4 text-brand" />
              <div className="mt-2.5 text-body font-medium">{s.title}</div>
              <p className="mt-1 text-note leading-relaxed text-muted">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 新手首选 */}
      {starters.length > 0 && (
        <section className="page-shell mt-12">
          <div className="mb-4">
            <h2 className="text-section font-semibold tracking-tight">新手先装这几个</h2>
            <p className="mt-1 text-note text-muted">
              装完马上用得上、门槛最低，先用这几个体验一下 Skill 是什么感觉
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {starters.map((s) => (
              <SkillCard key={s.slug} skill={s} />
            ))}
          </div>
        </section>
      )}

      {/* 全部 Skills */}
      <section className="page-shell mt-14">
        <div className="mb-5">
          <h2 className="text-section font-semibold tracking-tight">全部 Skills</h2>
          <p className="mt-1 text-note text-muted">
            按用途筛选，或直接搜「PDF / 写作 / 图表 / 去 AI 味」这类词
          </p>
        </div>
        <Suspense
          fallback={<ExplorerSkeleton />}
        >
          <SkillExplorer skills={skills} />
        </Suspense>

        <p className="mt-8 text-caption leading-relaxed text-dim">
          资料核对 {skillsVerifiedAt}（来自各项目 GitHub 仓库公开说明与 skills.sh 安装方式），Stars 与最近提交会变化，以仓库为准。
          收录不代表推荐；带「带脚本」标记的 Skill 会运行仓库里的脚本，装之前先看一眼详情页的安全提示。
        </p>
      </section>
    </main>
  );
}