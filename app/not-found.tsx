import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-6xl flex-col items-center justify-center px-5 text-center">
      <p className="font-mono text-[12px] tracking-widest text-dim">404</p>
      <h1 className="mt-3 text-[24px] font-semibold">这条记录还不存在</h1>
      <p className="mt-2 text-[13px] text-muted">
        可能链接过期，或者这个模型尚未收录。
      </p>
      <div className="mt-6 flex gap-3">
        <Link
          href="/models"
          className="rounded-lg bg-brand px-4 py-2 text-[13px] font-medium text-ink"
        >
          浏览模型库
        </Link>
        <Link
          href="/"
          className="rounded-lg border border-line px-4 py-2 text-[13px] text-muted hover:text-fg"
        >
          返回首页
        </Link>
      </div>
    </main>
  );
}
