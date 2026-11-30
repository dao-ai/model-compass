export default function SubmitPage() {
  return (
    <main className="mx-auto max-w-2xl px-5 pb-10 pt-14">
      <h1 className="text-[28px] font-semibold tracking-tight md:text-[34px]">
        提交收录
      </h1>
      <p className="mt-3 text-[13.5px] leading-relaxed text-muted">
        收录标准：模型需已公开可用（有 API 或可下载权重），Agent 产品需能独立完成真实任务。
        提交时请附官网链接与一句定位说明。
      </p>

      <div className="mt-8 space-y-4 rounded-xl border border-line bg-panel p-5">
        <Row label="收录对象" value="模型 / Agent 产品 / 工具 / 学习资源" />
        <Row label="需提供" value="名称、厂商、官网链接、上线时间、一句话定位" />
        <Row label="审核要点" value="是否真实可用、是否有官网、定价是否公开可查" />
        <Row label="更新频率" value="每月复核一次，价格变动优先更新" />
      </div>

      <p className="mt-6 text-[12px] leading-relaxed text-dim">
        本站为人工整理的模型索引，提交入口接后台后可改为在线表单；当前可先通过站点管理员登记。
      </p>
    </main>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1 border-b border-line/70 pb-3 last:border-0 last:pb-0 sm:flex-row sm:gap-6">
      <span className="w-20 shrink-0 text-[12px] text-dim">{label}</span>
      <span className="text-[13px] text-fg/85">{value}</span>
    </div>
  );
}
