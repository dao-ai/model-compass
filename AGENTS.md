# 项目约定：模型罗盘 Model Compass

> 本文件前半是**人写的项目约定**；文末两段托管块（nextjs-agent-rules / nextjs-agent-upgrade）由 `next dev` 生成并维护，只会改写块内内容。**别在本文件里手写那两个 HTML 注释标记的原样文本**：Next 按字符串查找块边界，会把示例当成真的块起点，把中间的正文当成块内容整段替换掉（本文件踩过这个坑，67 行被吃成 19 行）。框架文档随包内置在 `node_modules/next/dist/docs/`，升级 Next 后自动与版本对齐，不需要再跑 codemod 下载。

## 这是什么

汇总大模型、AI Agent 产品、MCP 服务、Skills 与行业资讯的**中文资料站**。纯静态：没有后台、没有数据库，`data/*.json` 是唯一数据源，构建时烤进 HTML。

## 技术栈与版本

- **Next.js 16.5.x（App Router）** + TypeScript 5 + Tailwind CSS 4 + **React 19.3**
- 打包器：**Turbopack 默认**（`next dev` / `next build` 都不用再传 `--turbopack`）；没有 webpack 配置，别加，加了构建会直接失败
- 交互组件用 `fuse.js` 搜索、`lucide-react` 图标、`html-to-image` 导出对比图、`pinyin-pro` 拼音排序
- 框架 API 以 `node_modules/next/dist/docs/`（随包内置、版本匹配）为准；本机旧版 `.next-docs/` 已删，不要再引用
- 16 的几处硬约束：请求 API（`params`/`searchParams`/`cookies`/`headers`）**只能 await**；`next lint` 已移除，本项目的 lint 脚本改成了 `npm run typecheck`；`revalidateTag` 需要第二个 `cacheLife` 参数；本项目**没开** `cacheComponents`、`reactCompiler`，不要顺手打开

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

## 本机构建的两个坑

- **构建前先归档旧产物**：把 `.next`、`out` **移动**到 `/tmp` 或改名备份，**不要删除**——Next 清理旧目录会触发本机的批量删除保护而构建失败。
- **Windows 下没有 Bash**：命令一律用 PowerShell，不要用 heredoc；脚本先落成 `.py`/`.mjs` 再执行。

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
