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
  models.ts      24 个模型的类型化数据 + 类型/标签字典
  agents.ts      18 个 Agent 产品 + 场景/定价字典
  news.ts        资讯条目
  resources.ts   学习资源
lib/
  types.ts       全部数据结构定义
  format.ts      上下文长度、日期格式化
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

1. 在 `data/models.ts`（或 `agents.ts`）里追加一个对象，字段照抄现有条目；
   `slug` 用英文短横线命名，它同时是详情页 URL。
2. 保存后 `npm run build` 会自动为新条目生成详情页，无需改任何页面代码。
3. 新增类型/场景时，记得同步更新 `modelTypeLabels` / `categoryLabels` 字典，
   筛选器会自动多出一个按钮。

## 设计约定

- 暗色优先：`--color-ink` 打底，`--color-panel` 承载卡片，`--color-brand` 只用于强调。
- 每个卡片只放能帮助决策的信息：定位、关键规格、标签，不放营销语。
- 价格一律标注「参考值」，避免被当成实时报价。

## 下一步（可选）

- 数据从本地 TS 迁到 SQLite/Postgres + Prisma，加后台录入表单
- 接采集脚本（厂商 changelog / RSS）自动更新 `news`
- 搜索换 Fuse.js 或 Meilisearch，支持模糊与拼音
- 部署 Vercel，绑定域名；如需国内访问可换阿里云/腾讯云静态托管 + CDN

### 资讯排序：来源 + 分类均衡

`app/news/page.tsx` 默认用 `lib/balance.ts` 的 `balanceItems()`：先按日期倒序，再逐条扫描，
同一来源连续超上限（`sourceMaxRun: 1`）或同一分类连续超上限（`categoryMaxRun: 2`）时，
在后续 `window`（默认 6）条内找一个能打破重复的条目交换位置，跑几轮直到稳定。
只做局部换位，日期基本保持单调；均衡模式下每个来源内部仍严格按时间倒序。
加 `?order=time` 切回纯时间序，页面上有「来源均衡 / 纯时间序」按钮。

首页「最新动态」取均衡版的前 4 条。

调参：`sourceMaxRun` 控制同源连续上限（改 2 允许成对），`categoryMaxRun` 控制同分类上限，
`window` 是让位搜索范围（越大越均衡，日期偏移也越大）。

## 数据层：SQLite + Prisma

内容不再写死在 TS 文件里，改为存进 SQLite（`prisma/model-compass.db`），页面通过 `lib/store.ts` 异步读库。
`data/*.json` 只是初始化种子，同时也是「库读不到」时的兜底，所以忘了 seed 也不会白屏。

```
prisma/schema.prisma   # 单张 Entry 表：kind(内容类型) + slug + title + date + order + data(JSON)
scripts/seed-db.mjs    # 把 data/*.json 灌进库，重复执行会跳过已有条目
lib/db.ts              # Prisma 客户端，用绝对路径连库，避免 CLI/运行时的相对路径不一致
lib/store.ts           # 读库 + 兜底种子；saveEntry / deleteEntry / listEntries
lib/fields.ts          # 各类内容有哪些字段、表单怎么渲染、表单怎么解析
```

首次使用：

```
npm run db:push     # 建表（改 schema 后也要跑）
npm run db:seed     # 导入种子；加 -- --force 会用 JSON 覆盖已改条目（慎用）
npm run db:studio   # 想直接看表就用这个
```

### 后台录入

访问 `/admin`：选内容类型 → 列表 → 逐条编辑。表单字段由 `lib/fields.ts` 生成，
保存走 Server Action 写库并 `revalidatePath` 刷新前台，删除有独立确认页。

- 一条记录 = 一个实体，`data` 列存整段 JSON，所以加字段不用改表结构，改 `lib/fields.ts` 就行。
- 自动采集的资讯仍在文件里（`data/news.auto.json`），不进库，避免采集脚本和后台抢同一张表。
- 部署到公网前记得加访问控制（当前后台没有鉴权，只适合本地/内网）。

## 数据存储：SQLite + Prisma

前台数据不再直接读 `data/*.json`，而是读数据库（`prisma/model-compass.db`），JSON 只在库为空时兜底。

```
prisma/schema.prisma   # 一张 Entry 表：kind/slug/title/date/order/data(JSON)
lib/db.ts              # PrismaClient 单例，用绝对路径连库
lib/store.ts           # 读写封装：getModels() / getEntry() / saveEntry() / deleteEntry()
scripts/seed-db.mjs    # 把 data/*.json 灌进库（幂等）
```

首次运行：

```bash
npm install          # postinstall 会自动 prisma generate
npm run db:push      # 建表
npm run db:seed      # 灌种子数据（58 条）
npm run build
```

`Entry` 用「宽表 + JSON 列」而不是给每种内容建一张表：模型、Agent、资讯、资源的字段差异太大，
拆表会让后台表单和查询都要写四套；把业务属性整体存 JSON，只把 `kind/slug/title/date/order`
这些查询与排序需要的列拆出来，一套读写逻辑覆盖四种内容。

## 后台录入

访问 `/admin`：按类型列出条目，点进任意一条即可表单编辑，保存后写入数据库并 `revalidatePath`
刷新前台（站点是静态生成，刷新后按需重建对应页面）。删除是两步：先跳转确认页，再点「确认删除」，
不会误删。

新增条目：`/admin/<kind>/new`，填 slug（资讯/资源填 id）即可创建。

字段定义集中在 `lib/fields.ts`，每种内容一张字段表（类型、下拉选项、是否多行、列表字段按行拆分）。
要加字段：先在 `lib/types.ts` 补类型，再在 `lib/fields.ts` 加一行，表单与解析自动生效。
