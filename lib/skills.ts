/**
 * Skills 安装命令生成。
 *
 * 大多数技能都能用开源的 skills CLI（npx skills add）装进 70+ 客户端；
 * 少数技能有自己的插件市场或专用安装器，数据里 via: "custom" 时直接展示仓库给的命令。
 */
import type { Skill } from "@/lib/types";

export type SkillClientId = "claude-code" | "codex" | "cursor" | "gemini-cli" | "project";

export interface SkillClientMeta {
  id: SkillClientId;
  label: string;
  /** 全局安装时的技能目录 */
  dir: string;
  note: string;
}

export const SKILL_CLIENTS: SkillClientMeta[] = [
  {
    id: "claude-code",
    label: "Claude Code",
    dir: "~/.claude/skills/",
    note: "全局装进用户目录，所有项目可用；重开 Claude Code 后直接描述任务或输入技能名。",
  },
  {
    id: "codex",
    label: "Codex",
    dir: "~/.agents/skills/",
    note: "全局装进用户目录，所有项目可用；重开 Codex 后直接描述任务即可。",
  },
  {
    id: "cursor",
    label: "Cursor",
    dir: "~/.agents/skills/",
    note: "全局装进用户目录，所有项目可用；在 Cursor Agent 里直接描述任务。",
  },
  {
    id: "gemini-cli",
    label: "Gemini CLI",
    dir: "~/.agents/skills/",
    note: "全局装进用户目录，所有项目可用；重开 Gemini CLI 后直接描述任务。",
  },
  {
    id: "project",
    label: "只装当前项目",
    dir: ".agents/skills/（Claude Code 为 .claude/skills/）",
    note: "跟随项目走，可以提交进仓库给团队共用；去掉 -g 并让 CLI 自动识别客户端。",
  },
];

export function skillSource(skill: Skill): string {
  return skill.install.source ?? skill.repo;
}

/** 生成某个客户端 / 安装范围下的 skills CLI 命令 */
export function buildSkillCommand(skill: Skill, client: SkillClientId): string {
  const parts = ["npx", "skills", "add", skillSource(skill)];
  if (skill.install.skill) parts.push("--skill", skill.install.skill);
  if (skill.install.extraArgs) parts.push(skill.install.extraArgs);
  if (client === "project") return parts.join(" ");
  const global = skill.install.global !== false;
  if (global) parts.push("-g");
  parts.push("-a", client);
  return parts.join(" ");
}

/** 卡片上的安装方式标签 */
export function installKindLabel(skill: Skill): string {
  return skill.install.via === "skills-cli" ? "npx skills 一键装" : "专用安装命令";
}

export function formatStars(stars?: number): string {
  if (typeof stars !== "number") return "—";
  if (stars >= 10000) return `${(stars / 1000).toFixed(1)}k`;
  return stars.toLocaleString("en-US");
}