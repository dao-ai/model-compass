# 模型罗盘 · Model Compass

汇总大模型、AI Agent 产品与行业动态的中文资料站。Next.js 16（App Router，Turbopack）+ React 19 + TypeScript + Tailwind CSS 4。

## 快速开始

```bash
npm install      # 已安装可跳过
npm run dev      # 开发：http://localhost:3000
npm run build    # 生产构建（会做类型检查 + 静态生成）
npm run start    # 启动生产服务
```

静态导出（GitHub Pages 实际用的产物）：

```bash
NEXT_EXPORT=1 npx next build   # 生成 out/
```

> 本机构建前先把 `.next` / `out` **移动归档到 /tmp（不要删除）**：Next 清理旧产物时会触发环境的批量删除保护而失败。

## 目录结构

```
app/
  layout.tsx              全局布局：导航 + 页脚 + 深浅主题 + 元信息
  page.tsx                首页：Hero / 搜索 / 厂商与形态快捷入口 / 新增模型时间曲线 / 模型速览 / Agent / 对比入口 / 动态 / 数据说明
  models/page.tsx         模型库（筛选 + 搜索 + 排序，客户端交互）
  models/[slug]/page.tsx  模型详情（SSG：价格卡 + 跑分 + 价格规格对比 + 竞品）
  agents/page.tsx         Agent 库（场景 + 形态 + 付费模式筛选、排序）
  agents/[slug]/page.tsx  Agent 详情
  mcp/page.tsx            MCP 服务：三步上手 + 新手首选 + 筛选列表（新手向「照着装就能用」）
  mcp/[slug]/page.tsx     MCP 服务详情：能干什么 + 安装配置 Tab（Claude Desktop / Cursor / Cline / VS Code，一键复制）
  mcp/guide/page.tsx      MCP 上手指南：是什么、怎么装、各客户端配置位置、安全与 FAQ
  skills/page.tsx         热门 Skills：三步上手 + 新手首选 + 筛选列表
  skills/[slug]/page.tsx  Skill 详情：能干什么 + 触发话术 + 安装命令 Tab（Claude Code / Codex / Cursor / Gemini CLI）+ 安全提示
  news/page.tsx           资讯时间线（按月分组，?cat= / ?src= / ?order= 筛选）
  compare/page.tsx        模型对比（最多 4 个并排，可导出 PNG）
  resources/page.tsx      学习资源
  sources/page.tsx        采集源健康状态 + 跑批时效提示
  sitemap.ts / robots.ts / opengraph-image.tsx / not-found.tsx   SEO 与 404
components/
  site-nav.tsx / site-footer.tsx          桌面导航与页脚
  mobile-nav.tsx / theme-toggle.tsx       移动端汉堡导航、深浅主题切换
  model-card.tsx / agent-card.tsx         同构卡片（Tag、开源状态点、两格数据）
  models-explorer.tsx / agents-explorer.tsx   列表页交互（筛选 / 排序 / URL 回写）
  mcp-card.tsx / mcp-explorer.tsx         MCP 服务卡片与列表筛选（用途 / 免 Key / 排序）
  mcp-install.tsx                         MCP 安装配置面板（客户端 Tab + 一键复制）
  skill-card.tsx / skill-explorer.tsx     Skill 卡片与列表筛选（分类 / 纯文本 / 排序）
  skill-install.tsx                       Skill 安装面板（客户端 Tab + 其他安装方式，一键复制）
  compare-board.tsx / model-matrix.tsx / peer-strip.tsx   对比面板与竞品条
  news-view.tsx / collect-freshness.tsx  资讯时间线、采集超时提示
data/
  models.json        106 个模型（价格、上下文、标签；带出处的跑分）
  agents.json        158 个 Agent / AI 工具产品（含四级形态标签）
  mcp-servers.json   25 个 MCP 服务（元数据取自官方 MCP Registry，2026-12 查询）
  skills.json        20 个热门 Agent Skills（官方 + 社区高星，2026-12-18 核对；Stars 每周一自动刷新）
  news.json          人工资讯条目
  news.auto.json     采集器产出（配置每天 08:10 / 20:10 跑批）
  news.zh.json       英文资讯的中文译稿字典
  collect-report.json 每个源的成功 / 失败 / 耗时
  resources.json     学习资源
  sources.json       采集源配置（12 个源，8 启用 / 4 停用）
  *.ts               类型与字典（models / agents / resources / news / mcp）
lib/
  types.ts       全部数据结构定义
  format.ts      上下文长度、日期格式化
  price.ts       价格归一成「每百万 tokens」
  store.ts       读 data/*.json 的薄封装（页面只依赖这里）
  peers.ts       同代竞品口径（详情页与对比页共用）
  news.ts        人工 + 自动资讯合并、均衡版与统计
  balance.ts     来源 / 分类均衡排序（news-view 与首页共用）
  mcp.ts         MCP 安装配置生成（远程优先，否则 npm→npx / pypi→uvx / oci→docker），四个客户端同一份数据推导
  skills.ts      Skills 安装命令生成（npx skills add 按客户端拼参数；custom 技能直接用数据里的命令）
  site.ts        站点常量（SITE_ORIGIN 等，SEO 基建）
```

## MCP 服务（/mcp）

面向新手：「照着装就能用」。每个服务给一句话说明、能干什么、以及按客户端生成的配置 JSON（复制粘贴即可）。

- 数据真源 `data/mcp-servers.json`，字段见 `lib/types.ts` 的 `McpServer`；字典在 `data/mcp.ts`。
- 配置不手写：`lib/mcp.ts` 的 `buildConfig(server, client)` 从同一条数据推导四种客户端（Claude Desktop / Cursor / Cline / VS Code）的写法。有 `remote` 就远程优先（Claude Desktop 走 `mcp-remote` 桥接），否则按 `package.registryType` 生成本地命令（npm→npx、pypi→uvx、oci→docker）。
- 新增一个服务：往 `data/mcp-servers.json` 追加一个对象，`category` 取 `dev / docs / search / browser / data / design / office / cloud / media / biz / utility`，`access: "read-write"` 的会在卡片和详情页自动打「可读写」警示，`starter: true` 的进首页「新手先装这几个」。
- 元数据来源：官方 MCP Registry 公开 API `https://registry.modelcontextprotocol.io/v0.1/servers?search=…&version=latest`（免 key，只读）。页面底部标注资料核对月份 `mcpVerifiedAt`（`data/mcp.ts`）。

### 数据维护脚本

```bash
node scripts/mcp-refresh.mjs                 # dry-run：对比版本 / GitHub Stars / 最近提交差异
node scripts/mcp-refresh.mjs --write         # 写回 version / stars / repoPushedAt / archived（只改这 4 个自动字段）
node scripts/mcp-refresh.mjs --search 浏览器  # 在 Registry 搜候选服务，供人工挑新条目
node scripts/mcp-verify.mjs                  # 实测：远程发一次 initialize 看是否在线，本地包起进程做握手并数工具数
node scripts/mcp-verify.mjs --only=github,context7
node scripts/mcp-verify.mjs --no-stdio       # 只测远程可达（快）
```

- 实测结果写 `data/mcp-verify-report.json`（`{ updatedAt, results: { slug: { mode, result: ok|fail|skipped, detail, tools?, ms?, date } } }`），详情页侧栏「自动实测」读它；需要 API Key 的本地包、本机缺 uvx / Docker 的包标 `skipped`，不冒充测过。
- 本地跑 `mcp-refresh` 可先 `$env:GITHUB_TOKEN = gh auth token`（GitHub 匿名额度只有 60 次/小时，21 个仓库刚好够用但紧）。
- `.github/workflows/mcp-refresh.yml` 每周一 09:20 自动跑 refresh + verify 并提交数据；`deploy-pages.yml` 的 `workflow_run` 已跟随它重新部署。
- 字段映射：`stars` / `repoPushedAt` / `archived` 只由脚本写；`version` 由 Registry 自动刷新；`summary` / `useCases` / `tags` / `remote` 等是人工编目，脚本只报告不覆盖。

## 热门 Skills（/skills）

给 AI 装一套做事的流程和本领（`SKILL.md` + 可选脚本）。面向新手：「能干什么 / 怎么触发 / 怎么装」。

- 数据真源 `data/skills.json`，字段见 `lib/types.ts` 的 `Skill`；字典与核对日期在 `data/skills.ts`。
- 大多数技能用开源 skills CLI 安装：`lib/skills.ts` 的 `buildSkillCommand(skill, client)` 按客户端拼出 `npx skills add <repo> --skill <name> -g -a <agent>`。
- 少数技能有作者自己的安装方式（插件市场 / 专用 CLI），数据里写 `install.via: "custom"` 并列出 `command` 与 `alt`。
- `risk` 标 `scripts`（会运行仓库脚本或钩子）/ `network`（访问外部数据源），卡片与详情页会给醒目提示；空数组即纯文本。
- 新增一个 Skill：往 `data/skills.json` 追加对象，`slug` 即详情页 URL；`stars` / `repoPushedAt` / `starsAsOf` / `archived` 记录 GitHub 公开数据，由脚本刷新；`summary` / `useCases` / `triggers` 为人工编目，不交给脚本覆盖。

### 数据维护脚本

```bash
node scripts/skills-refresh.mjs                    # dry-run：对比 Stars / 最近提交 / 归档状态
node scripts/skills-refresh.mjs --write            # 写回 stars / repoPushedAt / starsAsOf / archived
node scripts/skills-refresh.mjs --only=pdf,humanizer  # 只刷新指定 slug
```

- 本地跑可先 `$env:GITHUB_TOKEN = gh auth token`（匿名额度 60 次/小时，20 条里只有 15 个不同仓库，够用但紧）。
- `.github/workflows/skills-refresh.yml` 每周一 09:40 自动跑 refresh 并提交 `data/skills.json`；`deploy-pages.yml` 的 `workflow_run` 已跟随它重新部署。

## 资讯自动采集

```
data/sources.json        源配置：url、kind、关键词门槛、每源条数、启停
scripts/collect.mjs      采集器：拉取 → 关键词过滤 → 归类 → 去重 → 写文件
data/news.auto.json      自动条目（采集产物，可提交进 git）
data/collect-report.json 每个源的成功/失败/无更新与耗时
lib/news.ts              人工条目 + 自动条目合并、均衡版与统计
app/sources/page.tsx     采集源健康状态页
.github/workflows/collect.yml  每天 08:10 / 20:10 自动跑批并提交
.github/workflows/deploy-pages.yml  push 或 collect-news 完成后重新发布 Pages
                                   （采集由 GITHUB_TOKEN 推送，不会触发 push 事件，故需 workflow_run 跟随）
```

```bash
npm run collect:dry                                  # 只打印不写文件
node scripts/collect.mjs --source=openai --limit=3   # 只跑指定源 / 限制条数
npm run collect && npm run build                     # 正式采集并重建
```

采集器做的事：

1. 20 秒超时 + 对 5xx / 429 / 网络错误重试两次（DeepMind 这类源偶发 503，实测重试后即可）
2. 关键词门槛：中文源要求多条命中或命中强词，避免“AI 一词就入库”的噪声
3. 归类规则：源类型为论文则进「论文」，标题含发布/上线词进「发布」，含教程/实践进「工具」
4. 去重：URL 归一化 + 标题指纹（跨次、跨源、与人工条目标题都比对）
5. 适配器：RSS/Atom 与 WordPress REST（`type: "wp"`，量子位用这条，直接拿正文首段做摘要）
6. 摘要补全：源不提供摘要时回原文取 meta description 或正文首段，并过滤导航、cookie、署名等套话
7. UA 策略：`userAgent: "browser"` 用于只认浏览器 UA 的站点（InfoQ 中文站），其余默认带 Bot 标识
8. 单源失败不影响其他源，失败会记进 report 并在 /sources 页面显示；跑批超时会由 `components/collect-freshness.tsx` 在页面上标黄 / 标红提示

## 怎么新增一条数据

1. 直接改 `data/models.json` / `data/agents.json`，追加一个对象，字段照抄现有条目；
   `slug` 用英文短横线命名，它同时是详情页 URL。
2. 存盘后 dev 刷新就能看到，`npm run build` 会自动为新条目生成详情页，不用改页面代码。
3. 发布：`.\deploy.ps1 -Message "add: xxx" -Include "data/models.json"`。
4. 新增类型 / 场景时同步更新字典：模型类型 `modelTypeLabels` 在 `data/models.ts`，场景 `categoryLabels` 与形态 `kindLabels` 在 `data/agents.ts`；
   筛选器会自动多出一个按钮。新增 Agent 产品必须填 `kind` 字段。

## 设计约定

- 深浅双主题：默认深色（`app/layout.tsx` 的 `data-theme="dark"`），`app/globals.css` 用 CSS 变量切换；`theme-toggle.tsx` 把选择存 localStorage，首屏有防闪烁脚本。
- 色彩：`--color-ink` 打底，`--color-panel` 承载卡片，`--color-brand` 只用于强调；状态用语义色 `--color-retired` / `--color-legacy`，跟随主题变化，不用硬编码的 Tailwind 常量色。
- 字号只用 7 级语义 token（`caption / label / note / body / section / title / display`）＋ 首页 Hero 专用的 `hero`，不写任意 px；容器统一 `.page-shell`（1280px）/ `.page-prose`（768px）。
- 可访问性：全局 `:focus-visible` 焦点环、表格 `scope` 与 `sr-only` caption、`prefers-reduced-motion`；卡片 hover 只在 `@media (hover: hover)` 生效，避免触屏点击后粘住。
- 每个卡片只放能帮助决策的信息：定位、关键规格、标签，不放营销语；模型卡与 Agent 卡结构同构。
- 价格一律标注「整理参考值」，按「原始写法 + 每百万 tokens 折算」双轨呈现，并提示以厂商官网为准，避免被当成实时报价。
- UI 原子组件用 shadcn/ui（Radix + cva），放 `components/ui/`，类名合并走 `lib/utils.ts` 的 `cn()`。**语义变量不另起一套**：`app/globals.css` 的 `@theme` 里把 `--color-background/foreground/card/popover/accent/border/input/ring/destructive` 映射到本项目的 `ink/fg/panel/panel-2/line/brand/retired`，所以 shadcn 组件天然跟随 `data-theme` 深浅切换，`dark:` 变体绑定的是 `[data-theme="dark"]` 而非 `.dark` 类。
  - 陷阱：本项目 `--color-muted` 是「文字灰」，与 shadcn 的「灰底」语义冲突，组件里的 `bg-muted` 一律换成 `bg-accent`（即 panel-2），文字仍用 `text-muted`。
  - 新增组件：`npx shadcn@latest add <name>`（本机网络可达），落地后按项目 token 调一遍字号（`text-caption/label/note/body`）与圆角（`rounded-lg/xl`），不要引入 `md:text-sm` 这类会破坏字号体系的默认值；CLI 生成的 `import { cn } from "cn"` 是坏的，务必改回 `@/lib/utils`，并把装进来的 npm `cn` 包卸掉。
  - 图标：调用方写 `data-icon="inline-start|inline-end"`，不要再给图标加 `size-4`、`mr-2`，尺寸与间距由 Button 基类（`[&_svg:not([class*='size-'])]:size-4` + `gap-2`）负责。
  - 字号 token 与 `tailwind-merge`：`text-label` 这类自定义字号会被 twMerge 误判成文字色删掉，`lib/utils.ts` 已用 `extendTailwindMerge` 把 caption/label/note/body/section/title/display/hero 登记进 font-size 分组。**新增字号 token 时要同步登记**，否则组件字号会静默回退到 16px。
  - 描边：`* { border-color }` 默认色必须写在 `@layer base` 里。写成 unlayered 会压掉所有 `@layer utilities` 的边框色，导致 `border-line/60`、`hover:border-brand/30`、`data-[state=on]:border-brand/40` 全部失效。
  - 复制按钮统一用 `components/copy-button.tsx`（Button outline/sm + Tooltip），不要再在页面里手写 `navigator.clipboard` 与本地 `CopyButton`。
  - 对比页的选择器用 `components/ui/command.tsx`（cmdk），`shouldFilter={false}` 让过滤仍走自己的 `pool`（要匹配厂商与标签、按新一代排序，cmdk 的模糊匹配不认这些）。cmdk 1.1.1 把 listbox 的 `aria-label` 写死成 `"Suggestions"`，传 `CommandList` 的 `aria-label` 也覆盖不掉；中文上下文靠输入框的 `aria-label` 与外层「已选 n/4」提供。
  - `npx shadcn@latest add command` 会连带生成 `components/ui/dialog.tsx`（给 `CommandDialog` 用）。本项目只用内联形态，已删掉 dialog 与 `CommandDialog` 导出，别再把它们加回来。
  - 加载态统一用 `components/content-skeleton.tsx` 的 `ExplorerSkeleton` / `NewsSkeleton`（结构与真实布局同构），替代以前那个 `h-40 animate-pulse` 大灰条。`Skeleton` 的底色是 `bg-fg/10` 而非 `bg-panel-2`——后者在深色主题下和卡片几乎同色，看不出在加载。
  - `CollectFreshness` 这类「挂载后才算出来的相对时间」不要套 Skeleton：它首帧渲染的是 SSR 一致的绝对时间，加占位块只会多闪一下。
  - Tooltip 的 `TooltipProvider` 只在 `app/layout.tsx` 挂一层（`delayDuration={300}`），页面里直接写 `<Tooltip>` 即可。长按/密集表格里的数值提示（`compare-board`、`model-matrix` 的来源与原始值）仍保留原生 `title`：气泡会遮挡相邻单元格，读数反而更慢。

## Agent 与工具的边界口径

`/agents` 收的是「能直接用的产品」，不是基座模型；覆盖从自主 Agent 到单步生成工具的完整光谱，用 `kind` 字段分四级，**场景（`category`）回答「干什么」，形态（`kind`）回答「谁在主导流程」**：

| 形态 | 判定标准 | 典型例子 | 数量 |
|---|---|---|---|
| `agent` 自主 Agent | 给目标即可自主规划、多步执行、调用工具并交付结果，人在关键节点验收 | Codex、Manus、Claude Duet、Fin、Aider | 83 |
| `platform` Agent 平台 / 编排 | 用于搭建、编排、部署或治理 Agent 与工作流；本身不直接替你完成某一类具体业务 | Dify、Copilot Studio、Make、Agentforce、Vapi | 36 |
| `framework` 开发框架 / SDK | 供开发者写代码构建 Agent 的开源库、运行时或协议栈，需要二次开发 | LangGraph、Google ADK、Pydantic AI、OpenAI Agents SDK、LiveKit Agents | 12 |
| `tool` AI 工具 / 助手 | 单步或短链生成、编辑、问答与补全，每一步由人发起和把控，不构成自主闭环 | ChatGPT、Claude、Slack AI、Midjourney、剪映、Notion AI | 27 |

判定优先级：先看是否有「目标 → 自主拆解 → 调用工具/环境反馈 → 交付」闭环；只有闭环才算 `agent`。有闭环但主要价值是给他人搭 Agent / 跑 Agent 的算 `platform`；需要写代码才能跑起来的是 `framework`；其余归 `tool`。同一厂商的产品线按实际入口拆开，例如 ChatGPT（`tool`）与 ChatGPT agent（`agent`）、Copilot Studio（`platform`）与 Microsoft 365 Copilot（`tool`）、Canva 魔力工作室（`tool`）与 Cora（`agent`）。数量统计截至 2026-12-23。

## 近期已完成

- 设计系统三期：对比度 / 语义色 / 键盘焦点 / 容器统一 → 字号体系与内容层级 → 筛选器、卡片密度、对比表移动端与 a11y
- 移动端汉堡导航、深浅主题切换（记住选择）、采集超时提示、SEO 基建（sitemap / robots / OG）
- 筛选状态回写 URL、排序下拉、`?pricing=` 恢复、Agent 写作类目与 2026 新品
- 补齐 16 个开源 Agent：OpenClaw / Hermes Agent / NanoClaw / AstrBot / OpenHands / OpenManus / OpenCode / AutoGPT / CrewAI / Browser Use / GPT Researcher / Open WebUI / LobeChat / Flowise / Open Interpreter / MetaGPT
- 再补 12 个国产与 2026 新品：百度搭子 DuMate / 秒哒 / 百度一镜 / 腾讯 CodeBuddy / Qoder / 讯飞星辰 Cowork / 阶跃 Amoo / Gemini agent / Claude Duet / Perplexity Comet / ChatGPT Space / Microsoft Agent 365
- 2026-12 中旬补录 4 个 Agent：NAVER Bird / Instinct / Claude Managed Agents / SuperNori，并更新 Muse（印度、阿联酋落地与定价）与 OpenAI dots（12-02 起 Plus 可用）
- 再补 3 个企业侧 Agent：Giga Envoy（零售卖场购物 Agent）/ gaiia agent（运营商后台）/ Kaltura Event Concierge（活动会议）
- 12 月下旬再补 3 个模型：GPT-Ada（OpenAI Voyager 计划首个模型）/ ZDTaichu5.1-4B（紫东太初开源具身基座）/ LFM3-1.7B（Liquid AI 端侧 Agent 模型，256K 上下文）
- 再补 6 个新发布 Agent：Cora（Canva 设计 Agent）/ InfiniteWatch（保险 Agent 间协作）/ Pi Roam（开源自托管智能体 OS）/ Shell（Shopify 商家建站）/ Infinite Agents（金融合规）/ Catch-Up（短视频工作室）
- 补漏 11 个历史标杆 Agent：Codex / Agentforce / Antigravity / Replit Agent / Bolt.new / v0 / AutoGLM / Jules（12-31 停用）/ ServiceNow AI Agents / Copilot Studio / ChatGPT for Financial Services
- 再扩 18 个小众与垂直 Agent：Kiro / Amazon Q Developer / 通义灵码 / Sierra / Decagon / Fin / Harvey / Legora / Hebbia / Glean Agents / Atlassian Rovo / Zapier Agents / HubSpot Breeze Agents / Vapi / Synthesia Video Agents / Lindy / RAGFlow / OpenAI AgentKit（Agent Builder 已关停）
- 按方向系统补漏 30 个：ChatGPT agent / Augment Code / Goose / Junie / CodeRabbit / Figma Make / Google ADK / LangGraph / AutoGen / smolagents / OpenAI Agents SDK / Mastra / Microsoft 365 Copilot / WPS 灵犀 / Dia / Genspark / UiPath Agents / Microsoft Security Copilot / Cortex Analyst / Databricks Genie / Zendesk AI Agents / Freddy AI Agent / 11x Alice / CoCounsel / OpenEvidence DeepConsult / Paradox Olivia / Retell AI / LiveKit Agents / HeyGen Video Agent / Firefly AI Assistant
- 工具 vs Agent 边界整理：151 条全部标注 `kind`（自主 Agent 79 / 平台 35 / 框架 11 / 工具 26），列表新增形态筛选与 `?kind=` 回写，卡片、详情页与 README 同步口径
- 按四级口径补录此前没收的 7 项并重新判定形态：Slack AI（`tool`）/ Make（`platform`）/ Pydantic AI（`framework`）/ Aider、Runway Agent、OpusClip（Agent Opus）、NVIDIA NOCA（`agent`）（151→158）
- 搜索升级：`lib/search.ts` 统一模型库与 Agent 库检索，支持拼音全拼/首字母与拼写模糊容错，精确命中优先、保持默认排序
- 知识库同步：`docs/30_Resources/AI-Agent` 从 71 条补齐到 158 条并加入四级形态分布，导出脚本改为动态统计与当日日期

## 下一步（可选）

- 接更多厂商 changelog 源，扩大自动资讯覆盖；4 个停用源里有 2 个因反爬需自建 RSSHub 路由
- 模型数据刷新：**20/106** 个模型 `updated` 停在 2025 年，**60/106** 有带出处的跑分（image / video / audio / code / embedding 五类暂无统一基准）
- 采集调度实测常有延迟 / 漏跑，可继续观察稳定性；翻译 API 未配置时新增英文条目会回落显示原文；Hugging Face Blog 源在部分网络环境下偶发 `fetch failed`
- 绑自有域名 + CDN（现已部署在 GitHub Pages：`dao-ai.github.io/model-compass`）

### 数据精度口径

- `releaseDate` 按可得的一手资料保留 `YYYY-MM` 或 `YYYY` 两种精度：仅到年份的条目（如 `xiezuocat: 2020`、`ibiling: 2023`）表示未考据到确切月份，不做臆测补全；筛选与排序按字符串时间序处理，两种精度可混排。

### 资讯排序：来源 + 分类均衡

`components/news-view.tsx`（客户端）默认用 `lib/balance.ts` 的 `balanceItems()`：先按日期倒序，再逐条扫描，
同一来源连续超上限（`sourceMaxRun: 1`）或同一分类连续超上限（`categoryMaxRun: 2`）时，
在后续 `window`（默认 6）条内找一个能打破重复的条目交换位置，跑几轮直到稳定。
只做局部换位，日期基本保持单调；均衡模式下每个来源内部仍严格按时间倒序。
加 `?order=time` 切回纯时间序，页面上有「来源均衡 / 纯时间序」按钮。

首页「最新动态」取均衡版的前 4 条。

调参：`sourceMaxRun` 控制同源连续上限（改 2 允许成对），`categoryMaxRun` 控制同分类上限，
`window` 是让位搜索范围（越大越均衡，日期偏移也越大）。

## 数据存放：data/*.json 就是真源

站点没有后台、没有数据库：`data/*.json` 是唯一数据源，`lib/store.ts` 只是薄封装，
构建时把 JSON 直接烤进 HTML。改 JSON → 刷新 dev 就能看到 → 跑 `deploy.ps1` 上线，中间不需要任何「同步」步骤。

- 模型：`data/models.json`（价格、上下文、标签、有出处的跑分 `benchmarks`）
- Skills：`data/skills.json`（仓库、分类、触发话术、安装方式、风险标记、Stars）
- Agent：`data/agents.json`
- 人工资讯：`data/news.json`；采集产物 `data/news.auto.json`；英文源中译稿 `data/news.zh.json`
- 资源：`data/resources.json`；采集源：`data/sources.json`
- 字典（类型名、场景名）：`data/models.ts`、`data/agents.ts`

约定：价格一律按「原始写法 + 每百万折算」双轨呈现，不做汇率换算；跑分只收有出处（榜单/模型卡/发布页）
的数值，来源字符串与时间写在 `source` / `asOf` 里，页面悬停可见。
