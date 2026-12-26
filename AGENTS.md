# 项目约定：模型罗盘 Model Compass

> 本文件前半是**人写的项目约定**；文末两段托管块（nextjs-agent-rules / nextjs-agent-upgrade）由 `next dev` 生成并维护，只会改写块内内容。**别在本文件里手写那两个 HTML 注释标记的原样文本**：Next 按字符串查找块边界，会把示例当成真的块起点，把中间的正文当成块内容整段替换掉（本文件踩过这个坑，67 行被吃成 19 行）。框架文档随包内置在 `node_modules/next/dist/docs/`，升级 Next 后自动与版本对齐，不需要再跑 codemod 下载。

## 这是什么

汇总大模型、AI Agent 产品、MCP 服务、Skills 与行业资讯的**中文资料站**。纯静态：没有后台、没有数据库，`data/*.json` 是唯一数据源，构建时烤进 HTML。

## 技术栈与版本

- **Next.js 16.5.x（App Router）** + TypeScript 5 + Tailwind CSS 4 + **React 19.3**
- 打包器：**Turbopack 默认**（`next dev` / `next build` 都不用再传 `--turbopack`）；没有 webpack 配置，别加，加了构建会直接失败
- 交互组件用 `fuse.js` 搜索、`lucide-react` 图标、`html-to-image` 导出对比图、`pinyin-pro` 拼音排序、`recharts` 画图表（约定见下文「图表：Recharts」）
- 框架 API 以 `node_modules/next/dist/docs/`（随包内置、版本匹配）为准；本机旧版 `.next-docs/` 已删，不要再引用
- 16 的几处硬约束：请求 API（`params`/`searchParams`/`cookies`/`headers`）**只能 await**；`next lint` 已移除，本项目的 lint 脚本改成了 `npm run typecheck`；`revalidateTag` 需要第二个 `cacheLife` 参数；本项目**没开** `cacheComponents`、`reactCompiler`，不要顺手打开
- UI 原子组件用 **shadcn/ui**（Radix + cva）：组件在 `components/ui/`，配置在 `components.json`，语义变量已映射到本项目 token（见下文「UI 组件：shadcn/ui」）

## 常用命令

```bash
npm run dev                 # http://localhost:3000（Turbopack，产物在 .next/dev）
npm run build               # 生产构建（Turbopack + 类型检查 + 静态生成，325 个页面）
npm run typecheck           # tsc --noEmit（代替已移除的 next lint）
npm run start               # 启动生产服务
NEXT_EXPORT=1 npx next build   # 静态导出，产物在 out/（GitHub Pages 实际用这个）
npm run collect             # 采集资讯 → data/news.auto.json
npm run mcp:refresh         # 刷新 MCP 服务元数据
npm run skills:refresh      # 刷新 Skills 星数等
npm run export:site         # 导出站点
```

## 改代码时的不变式

1. **数据只改 `data/*.json`**：新增模型/Agent/MCP/Skill 都是改 JSON，页面自动带出来；不要在页面里硬编码条目。
2. **不引入后端**：不要加数据库、API 路由做写入、服务端会话。站要能 `output: "export"` 直接出静态站。
3. **子路径部署**：Pages 挂在 `/<repo>/` 下，内部链接和静态资源必须能带 `NEXT_BASE_PATH` 前缀，别写死根路径 `/xxx`。
4. **筛选/排序在客户端**：列表页的筛选、排序、URL 回写都由 `*-explorer.tsx` 承担，加筛选条件时同步改 URL 参数，保证可分享、可回退。
5. **中文文案为主**：界面文案、数据字段描述统一简体中文；英文资讯的中文译稿在 `data/news.zh.json`。
6. **内容是给人看的**：新增条目要写清"能干什么/怎么装/多少钱"，面向小白，不要堆术语。

## 硬件配图规范

`public/hardware/` 下的图**全部是 1000×667、RGB、webp quality 88**，文件名等于条目 `slug`，`data/hardware.json` 里写 `image: "/hardware/<slug>.webp"`。新增硬件条目不配图等于卡片开天窗，必须补。

### 来源降级链（按顺序试，前一级拿到合格图就停）

1. **厂商官方产品页 / 官方商店**的 `og:image` 或商品主图——型号最准。
2. **厂商官方区域站**——同一产品在不同区域站（`fanucamerica.com` / `fanuc.eu` / `store.ultimaker.com`）的图尺寸可能差一个量级，一处小图另一处可能是原图。
3. **厂商官方新闻稿 / press 库**——常带 3000px 原图。
4. 以上都小于 **800px** 时，才降级用官方授权经销商或行业媒体的产品图，但 `imageCredit` 仍写**厂商名**，不写媒体名。

**不要用**：带水印的图、带文字标注的促销图、多产品拼图、AI 生成的「示意图」。产品图要对得上具体型号，同系列不同型号外观一致时可用，但必须在 `imageCredit` 只写厂商名、不写具体型号。

### 处理算法

统一走 `scripts/hardware-image.py`，不要每次手搓：

```
python scripts/hardware-image.py  slug=原图路径 [slug=原图路径 ...]
```

它取四边采样点的中位数作背景色 → 与背景色差 > 28 的像素为前景、求 bbox → 主体按高度缩放到 633px（预留 2.5% 边）→ 居中贴到同色画布 → 存 webp 88。**背景不均匀时自动切换成整图 cover 缩放 + 居中裁切**（判据是四边像素标准差 ≥ 6）。

### 已踩过的坑

- **原图背景是渐变时，不能「提取主体贴纯色画布」**：边缘会出现肉眼可见的矩形接缝（UR20 的米白渐变背景踩过）。这类图必须走 cover，背景连续，代价是上下各切掉一点留白。
- **1:1 方形原图配 3:2 画幅**：主体高度往往超过 667 能容纳的比例，走 bbox 方案会被留白挤小、走 cover 方案会切底座。先看 bbox 高宽比，接近或超过 3:2 就直接 cover。
- **`one.robotics.abb.com` 的 medias 接口按尺寸生成**：`<尺寸>-<文件名>.jpg?context=<base64>` 里的 base64 锁死了尺寸和文件名，改尺寸前缀会 400。拿不到大图时接受最小可用尺寸，别硬试。

## UI 组件：shadcn/ui

写任何界面之前先看 `components/ui/` 有没有现成的；没有就 `npx shadcn@latest add <name>` 再按本节改写，不要回退到手搓 `<button>` / `<select>` / Chip / 抽屉 / 骨架屏。

- **语义变量不另起一套**：`app/globals.css` 的 `@theme` 把 shadcn 的 `background / foreground / card / popover / accent / border / input / ring / destructive` 映射到本项目的 `ink / fg / panel / panel-2 / line / brand / retired`。深浅色由 `data-theme` 驱动，`dark:` 变体已改绑 `[data-theme="dark"] *`，不是 `.dark` 类。
- **`--color-muted` 在本项目是「文字灰」**，与 shadcn 的「灰底」撞名：灰底一律写 `accent`（= panel-2），不要写 `bg-muted`，文字仍用 `text-muted`。
- **依赖形态**：统一 `radix-ui` 元包（用 `Slot.Root`，不是 `Slot`），不要再装 `@radix-ui/react-*` 分包；配套 `class-variance-authority`、`tailwind-merge`、`clsx`、`tw-animate-css`、`cmdk`。
- **字号**：`text-caption / label / note / body / section / title / display / hero` 已在 `lib/utils.ts` 的 `extendTailwindMerge` 登记为 font-size。**新增字号 token 必须同步登记**，否则 twMerge 把它当文字色删掉，组件字号会静默回退到 16px。
- **描边**：`* { border-color: var(--color-line) }` 必须留在 `@layer base`；写成 unlayered 会压掉所有 `border-line/60`、`hover:border-brand/30` 这类工具类。
- **图标**：调用方只写 `data-icon="inline-start|inline-end"`，不要给图标加 `size-4`、`mr-2`——尺寸与间距由 Button 基类负责。
- **CLI 的两个坑**：① 生成的代码可能是 `import { cn } from "cn"`，会把 npm 上的 `cn` 包装进依赖，落地后改回 `@/lib/utils` 并 `npm uninstall cn`；② `add command` 会连带生成 `dialog.tsx`，本项目只用内联 Command，不用 `CommandDialog`，已删，别加回来。
- **Radix Select（2.5.1）的坑**：`SelectValue` 不读选中项做回填，必须显式传 children（`<SelectValue>{当前标签}</SelectValue>`），否则渲染成空框。
- **新增组件落地后先调排版**：`npx shadcn@latest add <name>` 生成的默认 `text-sm` / `md:text-sm` / `rounded-md` 要按本项目 token 改成 `text-caption|label|note|body` 与 `rounded-lg|xl`，默认字号会直接破坏上面那套 7 级体系。
- **Command 的读屏名走 `label`，不是 `aria-label`**：`shouldFilter={false}` 让过滤仍走自己的 `pool`。cmdk 1.1.1 的 `CommandList` 在源码里是 `label = "Suggestions"` 之后又硬写 `"aria-label": label`，所以直接传 `aria-label` 会被覆盖成英文；**要传 `label`**（`<CommandList label="可加入对比的模型">`）。根节点的 `<Command label="…">` 会渲染一个 `.sr-only` 隐藏 label，输入框的 `aria-labelledby` 指向它，两处都要给中文，否则读屏念的是空名字。
- **Skeleton 的底色与适用范围**：加载态用 `components/content-skeleton.tsx` 的 `ExplorerSkeleton` / `NewsSkeleton`（与真实布局同构），Skeleton 底色是 `bg-fg/10` 而不是 `bg-panel-2`（后者在深色下与卡片几乎同色，看不出在加载）。`CollectFreshness` 这类「挂载后才算出来的相对时间」不要套 Skeleton：首帧渲染的是 SSR 一致的绝对时间，加占位块只会多闪一下。

### 已收敛的位置（别退回手写）

| 位置 | 现在用什么 |
|---|---|
| 5 处原生 `<select>`（models / agents / mcp / skill explorer） | `Select` |
| 6 处筛选胶囊 `Chip` | `ToggleGroup` + `Toggle`（单选时 `onValueChange` 要判空） |
| 卡片与详情页的标签 | `Badge`（default / brand / brand2 / outline / open / closed / retired / legacy） |
| 移动端导航抽屉 | `Sheet`（必须有 `SheetTitle`，`bg-panel` 不要用 `bg-ink`；遮罩用 `bg-black/50`） |
| 安装面板的客户端切换 | `Tabs`（`skill-install.tsx`、`mcp-install.tsx`） |
| 复制按钮 | `components/copy-button.tsx`，全站唯一实现 |
| 原生 `title` 提示（图标按钮、风险徽章） | `Tooltip`；`TooltipProvider` 只在 `app/layout.tsx` 挂一层 |
| 对比页「搜模型加入」 | `Command`（`shouldFilter={false}`，过滤仍走自己的 `pool`） |
| 列表 / 资讯页 Suspense fallback | `components/content-skeleton.tsx` |
| 列表分页 | `components/pagination-nav.tsx`（页码 + 上一页/下一页）+ `components/ui/pagination.tsx`（shadcn 原语） |

### 有意不换的

首页 Hero、`compare-board` 的对比表、`theme-toggle` 的 `data-theme` 机制、卡片外层 `.card-hover`。表格里的来源 / 原始值提示也保留原生 `title`——气泡会遮挡相邻单元格。

### 体积成本（实测，别为它回退）

`e9e3eed`（引入前）→ `c73b119`（引入后）逐页对比首屏 JS：`/models` 1000→1158、`/agents` 1140→1299、`/compare` 693→823、`/skills` 603→761、`/mcp` 599→757、`/news` 586→720、`/` 与 `/resources` 571→688（单位 KB，未压缩）；chunks 总量 1259→1482。

- 增量 117–159 KB，gzip 后约 +42–57 KB（实测压缩比约 36%）。
- 分档能看出按页拆分是有效的：只用 Tooltip/Button 的静态页 +117，用 Select/ToggleGroup 的列表页 +158，用 Command 的对比页 +130。**不要为了省这点体积把组件换回手写。**
- 想再压，动的是 `app/layout.tsx` 里那个全局 `TooltipProvider`（它把 radix 的浮层基础带进每个页面），不是各页组件。

## 图表：Recharts

图表统一用 `recharts`（3.11.x，React 19 可用）。全站目前只有首页「新增模型时间曲线」一张，加新图表照它的拆法来，**别回退到手绘 SVG**——自绘要自己算坐标、字号按 viewBox 缩放，窄屏还得再写一套几何。

- **分三层**：`lib/timeline.ts` 出数据（厂商归属、按月补齐空月、纵轴取整都在这里）；`components/model-timeline-chart.tsx` 是**服务端**组件，只做聚合；`components/timeline-chart-view.tsx` 带 `"use client"`，只做渲染。
- **别把整份数据丢进客户端**：`models.json` 有 130KB，客户端只该拿到聚合后的 30 来个 `MonthPoint`。图表组件的参数是 `MonthPoint[]`，不是 `Model[]`。
- **颜色写 `var(--color-*)`**（`brand` / `brand-2` / `open` / `line` / `dim` / `panel`）：深浅色由 `data-theme` 换变量值，SVG 属性跟着变。不要抄死十六进制，也不要在 JS 里 `getComputedStyle` 取值，否则切主题时图不跟着变。
- **`ResponsiveContainer` 的父级必须有确定高度**（现为 `h-[260px] md:h-[320px]`）。父级高度靠内容撑开时它量到 0，图直接不出现。
- **静态导出只出空盒子**：图元在挂载后才画，`out/index.html` 里只有一个带 `initialDimension` 尺寸的 `.recharts-wrapper`。所以高度必须写死（避免塌陷），也别补 Skeleton——它挂载后立刻有内容，补了只会多闪一下。
- **`isAnimationActive={false}`**：每次进首页重播入场动画没意义，静态站上也更稳。
- **气泡和图例自己写**：`<Tooltip content={...}>` 用项目 token 拼 HTML（`bg-panel` + `border-line` + `text-label`）；虚线系列在 Recharts 自带图例里画不成虚线，所以 `SERIES` 带 `dashed` 标记，图例用 `repeating-linear-gradient` 拼出虚线色块。
- **体积**：recharts 单独一个 chunk，未压缩 410KB / gzip 115KB，**只进首页**（`/models`、`/compare`、`/news`、`/agents` 都不加载它）；首页首屏 JS 因此是 1119KB 未压缩 / 343KB gzip。这个代价认了，但**别把图表组件引到列表页**。

## 本机构建的几个坑

- **构建前先归档旧产物**：把 `.next`、`out` **移动**到 `/tmp` 或改名备份，**不要删除**——Next 清理旧目录会触发本机的批量删除保护而构建失败。
- **Windows 下没有 Bash**：命令一律用 PowerShell，不要用 heredoc；脚本先落成 `.py`/`.mjs` 再执行。
- **`deploy.ps1 -Include` 要吃数组**：参数类型是 `string[]`，在命令行传 `-Include "a.tsx,b.tsx"` 不会被拆分，脚本会报「待提交文件不存在」。要么用 `-All`，要么在 PowerShell 里写成 `-Include @("a.tsx","b.tsx")`。
- **本机直连 github.com 会超时或连接重置**：需要代理 `127.0.0.1:7897`；代理不通时先试直连一次，仍失败就如实报错，不要解析残缺响应。

## 改完怎么验

1. `npm run dev`，改动页面的 console 不能有报错（Next 会把浏览器报错转发到终端）。
2. 首页、对应列表页、详情页各点一遍，筛选与排序仍可用。
3. 涉及数据结构的改动，再跑一次 `npm run build`（或 `NEXT_EXPORT=1 npx next build`）确认静态生成通过。

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
