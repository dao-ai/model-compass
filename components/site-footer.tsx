import Link from "next/link";

const cols = [
  {
    title: "浏览",
    items: [
      { label: "模型库", href: "/models" },
      { label: "Agent 库", href: "/agents" },
      { label: "模型对比", href: "/compare" },
      { label: "最新资讯", href: "/news" },
    ],
  },
  {
    title: "分类",
    items: [
      { label: "语言模型", href: "/models?type=llm" },
      { label: "图像生成", href: "/models?type=image" },
      { label: "视频生成", href: "/models?type=video" },
      { label: "语音模型", href: "/models?type=audio" },
    ],
  },
  {
    title: "关于",
    items: [
      { label: "学习资源", href: "/resources" },
      { label: "采集源状态", href: "/sources" },
      { label: "提交收录", href: "/submit" },
      { label: "数据说明", href: "/#data-note" },
      { label: "后台录入", href: "/admin" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-line/80 bg-panel/40">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <div className="text-[15px] font-semibold">模型罗盘 <span className="ml-1 text-xs font-normal text-dim">Model Compass</span></div>
          <p className="mt-3 max-w-xs text-[13px] leading-relaxed text-muted">
            收录主流大模型、Agent 产品与 AI 动态，给做产品、做内容、做技术的人一个可以查的地方。
          </p>
          <p className="mt-4 text-[12px] text-dim">
            数据整理自公开信息，仅供检索参考。
          </p>
        </div>
        {cols.map((c) => (
          <div key={c.title}>
            <div className="text-[12px] uppercase tracking-widest text-dim">
              {c.title}
            </div>
            <ul className="mt-3 space-y-2">
              {c.items.map((it) => (
                <li key={it.label}>
                  <Link
                    href={it.href}
                    className="text-[13px] text-muted transition hover:text-fg"
                  >
                    {it.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-line/60 py-5 text-center text-[12px] text-dim">
        © {new Date().getFullYear()} 模型罗盘 · Model Compass · Next.js + Tailwind CSS
      </div>
    </footer>
  );
}
