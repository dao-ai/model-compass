export type ModelType =
  | "llm"
  | "multimodal"
  | "image"
  | "video"
  | "3d"
  | "robotics"
  | "audio"
  | "code"
  | "embedding";

export interface BenchmarkScore {
  /** 榜单/评测名，如 MMLU-Pro、GPQA Diamond、LMArena Elo */
  name: string;
  /** 分数或 Elo；量程见 unit */
  score: number;
  /** 量程与单位，如 "%"、"Elo"、"0-1" */
  unit?: string;
  /** 数据出处（厂商页 / 榜单），用于核对 */
  source?: string;
  /** 数据日期，形如 2026-09 */
  asOf?: string;
}

export interface Model {
  slug: string;
  name: string;
  vendor: string;
  type: ModelType;
  openness: "open" | "closed";
  /** 上下文窗口，单位 token；不适用时为 null */
  context: number | null;
  /** 输入价格，按厂商定价单位原样记录，如 "$0.01 / 1K tok" */
  priceIn: string | null;
  priceOut: string | null;
  releaseDate: string;
  updated: string;
  tags: string[];
  summary: string;
  strengths: string[];
  url: string;
  /** 已核实的跑分；没有可靠来源就留空，页面不显示该区块 */
  benchmarks?: BenchmarkScore[];
}

export type AgentCategory =
  | "chat"
  | "coding"
  | "writing"
  | "image"
  | "video"
  | "audio"
  | "automation"
  | "research"
  | "office";

/** 产品形态：区分自主 Agent 与其邻近的编排平台、开发框架、AI 工具 */
export type AgentKind = "agent" | "platform" | "framework" | "tool";

export type Pricing = "free" | "freemium" | "paid" | "api";

export interface AgentProduct {
  slug: string;
  name: string;
  vendor: string;
  category: AgentCategory;
  kind: AgentKind;
  pricing: Pricing;
  summary: string;
  features: string[];
  platforms: string[];
  releaseDate: string;
  tags: string[];
  url: string;
}

export type NewsCategory = "release" | "industry" | "paper" | "tool";

export interface NewsItem {
  id: string;
  date: string;
  title: string;
  category: NewsCategory;
  source: string;
  summary: string;
  tags: string[];
  link?: string;
  /** 来源 RSS 源 id（自动采集条目） */
  sourceId?: string;
  /** true = 采集脚本自动抓取，false/undefined = 人工维护 */
  auto?: boolean;
  /** 中文译稿（英文来源条目由 data/news.zh.json 提供） */
  titleZh?: string;
  summaryZh?: string;
}

export type SourceStatus = "ok" | "empty" | "error";

export interface SourceReport {
  id: string;
  name: string;
  url: string;
  status: SourceStatus;
  fetched: number;
  kept: number;
  filtered: number;
  ms: number;
  error?: string;
}

export interface CollectReport {
  updatedAt: string;
  sources: SourceReport[];
}

export type McpCategory =
  | "dev"
  | "docs"
  | "search"
  | "browser"
  | "data"
  | "design"
  | "office"
  | "cloud"
  | "media"
  | "biz"
  | "utility";

export type McpAuth = "none" | "optional" | "api-key" | "oauth";

/** read-only：只查不改；read-write：会改动你的数据（页面上给醒目提示） */
export type McpAccess = "read-only" | "read-write";

export interface McpPackage {
  /** npm / pypi / oci */
  registryType: "npm" | "pypi" | "oci";
  /** 包名，如 @upstash/context7-mcp、ghcr.io/github/github-mcp-server */
  identifier: string;
}

export interface McpServer {
  slug: string;
  name: string;
  publisher: string;
  /** 官方 MCP Registry 全名，用于回查；没有上架则为 null */
  registryName: string | null;
  /** 上架版本（2026-12 查询时） */
  version: string;
  category: McpCategory;
  /** 一句话：它能帮你干什么 */
  summary: string;
  useCases: string[];
  transport: ("http" | "stdio")[];
  package?: McpPackage;
  remote?: { url: string };
  /** 远程调用需要的请求头（如 Authorization: Bearer <Key>） */
  headers?: Record<string, string>;
  /** 本地启动需要额外传的参数（如 filesystem 要授权的目录） */
  args?: string[];
  /** 本地启动需要的环境变量占位 */
  env?: Record<string, string>;
  auth: McpAuth;
  access: McpAccess;
  official: boolean;
  /** 新手首选 */
  starter: boolean;
  setupNote?: string;
  tags: string[];
  repo: string;
  website: string;
  /** 以下为 scripts/mcp-refresh.mjs 自动刷新的字段，人工不填 */
  stars?: number;
  /** 仓库最近一次推送日期 */
  repoPushedAt?: string;
  archived?: boolean;
}

/** scripts/mcp-verify.mjs 的实测结果（data/mcp-verify-report.json） */
export interface McpVerifyResult {
  mode: "remote" | "stdio";
  result: "ok" | "fail" | "skipped";
  detail: string;
  tools?: number;
  ms?: number;
  date: string;
}

export interface McpVerifyReport {
  updatedAt: string;
  results: Record<string, McpVerifyResult>;
}

export type SkillCategory =
  | "docs"
  | "coding"
  | "design"
  | "writing"
  | "research"
  | "marketing"
  | "meta";

/** scripts：会运行仓库里的脚本 / 钩子；network：会访问外部数据源 */
export type SkillRisk = "scripts" | "network";

export interface SkillInstallAlt {
  label: string;
  command: string;
}

export interface SkillInstall {
  /** skills-cli：用 npx skills add 装；custom：用仓库自己的安装命令 */
  via: "skills-cli" | "custom";
  /** skills-cli 的来源，默认与 repo 相同 */
  source?: string;
  /** 只装指定子技能时传给 --skill 的名字 */
  skill?: string;
  /** 额外参数，如 --all */
  extraArgs?: string;
  /** custom 方式的主命令（可多行） */
  command?: string;
  /** 是否默认全局安装（-g）；默认 true */
  global?: boolean;
  alt?: SkillInstallAlt[];
  note?: string;
}

export interface Skill {
  slug: string;
  name: string;
  /** owner/repo */
  repo: string;
  author: string;
  official: boolean;
  /** 新手首选 */
  starter: boolean;
  category: SkillCategory;
  /** 一句话：它能帮你干什么 */
  summary: string;
  useCases: string[];
  /** 示例触发话术：照这样跟 AI 说就会命中 */
  triggers: string[];
  install: SkillInstall;
  compatibility: string[];
  risk: SkillRisk[];
  tags: string[];
  /** 以下为 GitHub 自动字段，由 scripts/skills-refresh.mjs 写入，人工不填 */
  stars?: number;
  repoPushedAt?: string;
  starsAsOf?: string;
  archived?: boolean;
  verifiedAt: string;
}

export type HardwareCategory =
  | "humanoid"
  | "quadruped"
  | "robotaxi"
  | "bci"
  | "glasses"
  | "drone"
  | "exoskeleton"
  | "service"
  | "dexterity"
  | "wearable"
  | "logistics"
  | "medical"
  | "agri"
  | "home"
  | "industrial"
  | "airlogistics"
  | "inspection"
  | "firefighting"
  | "uavinfra"
  | "print3d"
  | "3dscan";

/** 进度口径：能买到 / 已进产线 / 已开订 / 还在临床 */
export type HardwareStatus =
  | "mass"
  | "pilot"
  | "preorder"
  | "research"
  /** 已停售 / 项目搁置，保留在库里是为了讲清楚它为什么没成 */
  | "archived";

export interface HardwareSpec {
  label: string;
  value: string;
}

export interface HardwareSource {
  label: string;
  url: string;
}

export interface Hardware {
  slug: string;
  name: string;
  vendor: string;
  category: HardwareCategory;
  status: HardwareStatus;
  /** 形态，如「双足全尺寸」「四足消费级」「植入式（硬膜外）」 */
  form: string;
  /** 一两段能看懂的介绍：它是什么、现在到哪一步了 */
  summary: string;
  highlights: string[];
  specs: HardwareSpec[];
  /** 价格原样记录，未公开就写未公开，不折算 */
  price: string | null;
  /** 首发或首个关键节点；不确定时为 null，页面不猜 */
  releaseDate: string | null;
  /** 最近核对月份 */
  updated: string;
  tags: string[];
  url: string;
  /** 关键数据的出处，详情页逐条列出 */
  sources?: HardwareSource[];
  /** 产品图，站内相对路径（public/hardware/<slug>.webp，3:2）；没有就退回纯文字卡片 */
  image?: string;
  /** 图片署名，详情页图下小字 */
  imageCredit?: string;
}

export interface Resource {
  id: string;
  title: string;
  type: "教程" | "文档" | "课程" | "Prompt" | "社区";
  level: "入门" | "进阶" | "实战";
  summary: string;
  url: string;
  tags: string[];
}
