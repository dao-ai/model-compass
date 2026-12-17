import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  KeyRound,
  ShieldAlert,
  Wrench,
} from "lucide-react";
import { MCP_CLIENTS } from "@/lib/mcp";

export const metadata = {
  title: "MCP 上手指南",
  description:
    "3 分钟搞懂 MCP 是什么、怎么给 Cursor / Claude Desktop / Cline / VS Code 装上第一个 MCP 服务，以及新手最容易踩的坑。",
};

const faqs = [
  {
    q: "装上以后怎么用？要背命令吗？",
    a: "不用。重启客户端后，直接用大白话说你要干什么（比如「帮我看看我这个仓库最近的提交」「用最新文档写一段 Next.js 的代码」），AI 会自己决定要不要调用对应的工具。也可以在支持的工具列表里看到已接入的服务。",
  },
  {
    q: "提示找不到 npx / uvx / docker？",
    a: "说明本机缺少对应的运行时：npx 需要装 Node.js，uvx 需要装 uv（Python），docker 需要装 Docker Desktop。不想装环境的话，优先挑详情页显示「远程服务」的那些，直接填地址就能用。",
  },
  {
    q: "配好了但客户端里没亮绿灯？",
    a: "按顺序检查：① JSON 格式是否完整（多一个逗号都会失败）；② 保存后有没有彻底重启客户端（Claude Desktop 要从托盘退出）；③ 本地运行的看命令行能不能跑起来；④ 需要 Key 的是否把占位符换成了真实 Key。",
  },
  {
    q: "远程服务和本地运行有什么区别？",
    a: "远程服务是别人托管好的地址，客户端填 URL 就行，不用装环境，通常走网页授权登录；本地运行是在你自己电脑上开一个进程，数据处理都在本地，但需要先装 Node.js / Python / Docker。",
  },
  {
    q: "同一个服务能装好几个吗？",
    a: "可以，配置里每个服务是独立一项，想接几个接几个。但工具装太多会占上下文，也会让 AI 挑花眼，建议按当前任务只留必要的 2～4 个。",
  },
];

export default function McpGuidePage() {
  return (
    <main className="page-prose pb-16 pt-10">
      <Link
        href="/mcp"
        className="inline-flex items-center gap-1.5 text-note text-muted transition hover:text-fg"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        MCP 服务
      </Link>

      <h1 className="mt-6 text-display font-semibold tracking-tight">MCP 上手指南</h1>
      <p className="mt-3 text-body leading-relaxed text-muted">
        第一次接触 MCP 的话，看完这一页就够了：MCP 是什么、怎么装第一个、出问题怎么排查。
      </p>

      {/* 是什么 */}
      <section className="mt-10">
        <h2 className="text-title font-semibold tracking-tight">MCP 是什么？</h2>
        <p className="mt-4 text-body leading-[1.9] text-fg/85">
          MCP（Model Context Protocol）可以理解成{" "}
          <strong className="font-medium text-fg">给 AI 用的 USB-C 接口</strong>。
          以前你想让 AI 读你的 Notion、查你的 GitHub、看你的数据库，每个工具都要单独对接；
          有了 MCP 这个统一接口，AI 客户端（Cursor、Claude Desktop 等）只要接上对应的{" "}
          <strong className="font-medium text-fg">MCP 服务</strong>，就多了一项能用的工具。
        </p>
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          {[
            { title: "MCP 客户端", desc: "你用的 AI 工具：Cursor、Claude Desktop、Cline、VS Code…" },
            { title: "MCP 服务", desc: "提供一项具体能力的「插件」：读 Notion、搜网页、查数据库…" },
            { title: "配置", desc: "一段 JSON，告诉客户端去哪找这个服务。一站一页，复制就能用。" },
          ].map((c) => (
            <div key={c.title} className="rounded-xl border border-line bg-panel p-4">
              <div className="text-body font-medium">{c.title}</div>
              <p className="mt-1 text-note leading-relaxed text-muted">{c.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 三步 */}
      <section className="mt-12">
        <h2 className="text-title font-semibold tracking-tight">三步装好第一个</h2>
        <ol className="mt-4 space-y-4">
          {[
            {
              icon: BookOpen,
              title: "挑一个服务",
              desc: (
                <>
                  去{" "}
                  <Link href="/mcp" className="text-brand hover:text-brand/80">
                    MCP 服务列表
                  </Link>{" "}
                  选一个「新手首选」，或者翻详情页看「它能帮你做什么」是否符合你的需求。
                </>
              ),
            },
            {
              icon: Wrench,
              title: "复制配置到自己客户端",
              desc: "在服务详情页的「怎么装」里选你用的客户端，点复制，粘贴到对应的配置文件或面板。各客户端的位置见下一节。",
            },
            {
              icon: ArrowRight,
              title: "重启客户端，直接开聊",
              desc: "重启后跟 AI 说「用 xx 工具帮我……」。远程服务第一次使用会弹出网页授权，按提示登录即可。",
            },
          ].map((s, i) => (
            <li key={s.title} className="flex gap-4 rounded-xl border border-line bg-panel p-4">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand/15 text-note font-semibold text-brand">
                {i + 1}
              </div>
              <div>
                <div className="text-body font-medium">{s.title}</div>
                <p className="mt-1 text-note leading-relaxed text-muted">{s.desc}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* 客户端位置 */}
      <section className="mt-12">
        <h2 className="text-title font-semibold tracking-tight">各客户端的配置文件在哪</h2>
        <div className="mt-4 overflow-hidden rounded-xl border border-line bg-panel">
          {MCP_CLIENTS.map((c) => (
            <div key={c.id} className="border-b border-line/70 p-4 last:border-b-0">
              <div className="text-body font-medium">{c.label}</div>
              <div className="mt-1.5 font-mono text-label leading-relaxed text-brand">
                {c.where}
              </div>
              <p className="mt-1.5 text-note text-muted">{c.note}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-label leading-relaxed text-dim">
          不同客户端写法略有差异（比如 VS Code 的顶层键是 <span className="font-mono">servers</span>，
          其它是 <span className="font-mono">mcpServers</span>），所以别手动抄——在每个服务详情页里
          选好客户端直接复制即可。
        </p>
      </section>

      {/* 安全 */}
      <section className="mt-12">
        <h2 className="text-title font-semibold tracking-tight">安全提醒（新手最容易忽视）</h2>
        <ul className="mt-4 space-y-3">
          {[
            {
              icon: ShieldAlert,
              title: "「可读写」的服务先小范围试",
              desc: "详情页标了「可读写」的，接入后 AI 可能改动你的数据（建任务、改表、发内容）。先用测试项目或只读账号，确认可靠再接正式数据。",
            },
            {
              icon: KeyRound,
              title: "Key 只填在本地配置里",
              desc: "把配置里的 <你的 Key> 换成真实值即可，别把带 Key 的配置文件发到群里或提交进 Git 仓库。",
            },
            {
              icon: Wrench,
              title: "只授权需要的范围",
              desc: "像 Filesystem 这种要指定目录的服务，只给具体某个文件夹，不要给整个磁盘。",
            },
            {
              icon: BookOpen,
              title: "工具不是越多越好",
              desc: "每个接入的工具都会占上下文，装太多反而让 AI 犯迷糊。按任务留 2～4 个常用的就够。",
            },
          ].map((item) => (
            <li key={item.title} className="flex gap-3.5 rounded-xl border border-line bg-panel p-4">
              <item.icon className="mt-0.5 h-4 w-4 shrink-0 text-legacy" />
              <div>
                <div className="text-body font-medium">{item.title}</div>
                <p className="mt-1 text-note leading-relaxed text-muted">{item.desc}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* FAQ */}
      <section className="mt-12">
        <h2 className="text-title font-semibold tracking-tight">常见问题</h2>
        <div className="mt-4 divide-y divide-line/70 overflow-hidden rounded-xl border border-line bg-panel">
          {faqs.map((f) => (
            <div key={f.q} className="p-4">
              <div className="text-body font-medium">{f.q}</div>
              <p className="mt-1.5 text-note leading-relaxed text-muted">{f.a}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="mt-12">
        <Link
          href="/mcp"
          className="inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-3 text-body font-medium text-ink transition hover:bg-brand/85"
        >
          去看 MCP 服务 <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </main>
  );
}