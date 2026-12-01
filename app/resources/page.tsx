import { getResources } from "@/lib/store";

export const metadata = {
  title: "学习资源",
  description: "提示词、RAG、Agent 架构与部署的学习资料，按难度分级。",
};

const typeColor: Record<string, string> = {
  教程: "text-brand border-brand/30 bg-brand/10",
  文档: "text-brand-2 border-brand-2/30 bg-brand-2/10",
  课程: "text-open border-open/30 bg-open/10",
  Prompt: "text-closed border-closed/30 bg-closed/10",
  社区: "text-muted border-line bg-panel-2",
};

export default async function ResourcesPage() {
  const resources = await getResources();
  return (
    <main className="mx-auto w-full max-w-[1600px] px-6 md:px-10 pb-10 pt-14">
      <div className="max-w-2xl">
        <h1 className="text-[28px] font-semibold tracking-tight md:text-[34px]">
          学习资源
        </h1>
        <p className="mt-3 text-[13.5px] leading-relaxed text-muted">
          从会写到会搭：提示词、检索增强、Agent 架构与本地部署，按入门到实战排列。
        </p>
      </div>

      <div className="mt-9 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {resources.map((r) => (
          <a
            key={r.id}
            href={r.url}
            target="_blank"
            rel="noreferrer"
            className="card-hover flex flex-col rounded-xl border border-line bg-panel p-4"
          >
            <div className="flex items-center gap-2">
              <span
                className={`rounded-full border px-2 py-0.5 text-[10.5px] ${
                  typeColor[r.type] ?? typeColor["社区"]
                }`}
              >
                {r.type}
              </span>
              <span className="text-[10.5px] text-dim">{r.level}</span>
            </div>
            <h3 className="mt-3 text-[14.5px] font-medium leading-snug">{r.title}</h3>
            <p className="mt-2 text-[12.5px] leading-relaxed text-muted">{r.summary}</p>
            <div className="mt-auto flex flex-wrap gap-1.5 pt-4">
              {r.tags.map((t) => (
                <span
                  key={t}
                  className="rounded border border-line bg-panel-2 px-1.5 py-0.5 text-[10.5px] text-muted"
                >
                  {t}
                </span>
              ))}
            </div>
          </a>
        ))}
      </div>
    </main>
  );
}
