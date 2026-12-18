import type { Skill, SkillCategory, SkillRisk } from "@/lib/types";
import raw from "./skills.json";

/** 整批 Skills 资料核对日期 */
export const skillsVerifiedAt = "2026-12-18";

/** 唯一真源：data/skills.json；读取口径见 lib/store.ts */
export const skills = raw as unknown as Skill[];

export const skillCategoryLabels: Record<SkillCategory, string> = {
  docs: "办公文档",
  coding: "编程开发",
  design: "设计与前端",
  writing: "写作与内容",
  research: "调研与搜索",
  marketing: "营销增长",
  meta: "造 Skill / MCP",
};

export const skillCategoryOptions = Object.entries(skillCategoryLabels).map(
  ([value, label]) => ({ value: value as SkillCategory, label }),
);

export const skillRiskLabels: Record<SkillRisk, string> = {
  scripts: "带脚本",
  network: "会联网",
};

export const skillRiskHints: Record<SkillRisk, string> = {
  scripts: "会运行仓库自带的脚本或钩子，能读取/改写你本机的文件",
  network: "执行时会访问外部网站或数据源",
};