# 模型罗盘 · Model Compass

汇总大模型、AI Agent 产品与行业动态的中文资料站。Next.js 15（App Router）+ TypeScript + Tailwind CSS 4。

## 快速开始

```bash
npm install      # 已安装可跳过
npm run dev      # 开发：http://localhost:3000
npm run build    # 生产构建（会做类型检查 + 静态生成）
npm run start    # 启动生产服务
```

## 目录结构

```
app/
  layout.tsx              全局布局：导航 + 页脚 + 元信息
  page.tsx                首页：Hero / 搜索 / 热门模型 / Agent / 对比入口 / 动态
  models/page.tsx         模型库（筛选 + 搜索，客户端交互）
  models/[slug]/page.tsx  模型详情（SSG，build 时生成全部页面）
  agents/page.tsx         Agent 库（按场景 + 付费模式筛选）
  agents/[slug]/page.tsx  Agent 详情
  news/page.tsx           资讯时间线（按月分组，?cat= 分类筛选）
  compare/page.tsx        模型对比（最多 4 个并排）
  resources/page.tsx      学习资源
  submit/page.tsx         收录标准与提交说明
components/
  site-nav.tsx / site-footer.tsx
  model-card.tsx / agent-card.tsx      卡片与 Tag、开源状态点
  models-explorer.tsx / agents-explorer.tsx   列表页交互
  compare-board.tsx                    对比面板
data/
  models.json        51 个模型（含价格、上下文、标签、部分跑分 benchmarks）
  agents.json        30 个 Agent 产品
  news.json          人工资讯条目
  news.auto.json     采集器产出（每 12 小时更新）
  news.zh.json       英文资讯的中文译稿字典
  resources.json     学习资源
  sources.json       采集源配置
lib/
  types.ts       全部数据结构定义
  format.ts      上下文长度、日期格式化
  store.ts       读 data/*.json 的薄封装（页面只依赖这里）
  price.ts       价格归一成「每百万 tokens」
  peers.ts       同代竞品口径（详情页与对比页共用）
  news.ts        人工 + 自动资讯合并，按日期倒序
```

## 资讯自动采集

```
data/sources.json        源配置：url、kind、关键词门槛、每源条数、启停
scripts/collect.mjs      采集器：拉取 → 关键词过滤 → 归类 → 去重 → 写文件
data/news.auto.json      自动条目（采集产物，可提交进 git）
data/collect-report.json 每个源的成功/失败/无更新与耗时
lib/news.ts              人工条目 + 自动条目合并，按日期倒序
app/sources/page.tsx     采集源健康状态页
.github/workflows/collect.yml  每天 08:10 / 20:10 自动跑批并提交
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
8. 单源失败不影响其他源，失败会记进 report 并在 /sources 页面显示

## 怎么新增一条数据

1. 直接改 `data/models.json` / `data/agents.json`，追加一个对象，字段照抄现有条目；
   `slug` 用英文短横线命名，它同时是详情页 URL。
2. 存盘后 dev 刷新就能看到，`npm run build` 会自动为新条目生成详情页，不用改页面代码。
3. 发布：`.\deploy.ps1 -Message "add: xxx" -Include "data/models.json"`。
4. 新增类型/场景时，同步更新 `data/models.ts`（字典所在处）里的 `modelTypeLabels` / `categoryLabels`，
   筛选器会自动多出一个按钮。

## 设计约定

- 暗色优先：`--color-ink` 打底，`--color-panel` 承载卡片，`--color-brand` 只用于强调。
- 每个卡片只放能帮助决策的信息：定位、关键规格、标签，不放营销语。
- 价格一律标注「参考值」，避免被当成实时报价。

## 下一步（可选）

- 接更多厂商 changelog 源，扩大自动资讯覆盖
- 模型数据刷新：部分条目的 `updated` 还停在 2025 年（带「上一代」标签），只有 13/51 有跑分
- 搜索换 Fuse.js 或 Meilisearch，支持模糊与拼音
- 移动端导航：`site-nav.tsx` 在小屏隐藏了菜单，缺汉堡入口
- 绑自有域名 + CDN（现已部署在 GitHub Pages：`dao-ai.github.io/model-compass`）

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
- Agent：`data/agents.json`
- 人工资讯：`data/news.json`；采集产物 `data/news.auto.json`；英文源中译稿 `data/news.zh.json`
- 资源：`data/resources.json`；采集源：`data/sources.json`
- 字典（类型名、场景名）：`data/models.ts`、`data/agents.ts`

约定：价格一律按「原始写法 + 每百万折算」双轨呈现，不做汇率换算；跑分只收有出处（榜单/模型卡/发布页）
的数值，来源字符串与时间写在 `source` / `asOf` 里，页面悬停可见。
