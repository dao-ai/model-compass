import { getResources } from "@/lib/store";
import { Badge } from "@/components/ui/badge";

export const metadata = {
  title: "学习资源",
  description: "提示词、RAG、Agent 架构与部署的学习资料，按难度分级。",
};

const typeVariant: Record<string, "brand" | "brand2" | "open" | "closed" | "default"> = {
  教程: "brand",
  文档: "brand2",
  课程: "open",
  Prompt: "closed",
  社区: "default",
};

export default async function ResourcesPage() {
  const resources = await getResources();
  return (
    <main className="page-shell pb-10 pt-14">
      <div className="max-w-2xl">
        <h1 className="text-display font-semibold tracking-tight">
          学习资源
        </h1>
        <p className="mt-3 text-note leading-relaxed text-muted">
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
              <Badge variant={typeVariant[r.type] ?? "default"}>{r.type}</Badge>
              <span className="text-caption text-dim">{r.level}</span>
            </div>
            <h3 className="mt-3 text-body font-medium leading-snug">{r.title}</h3>
            <p className="mt-2 text-note leading-relaxed text-muted">{r.summary}</p>
            <div className="mt-auto flex flex-wrap gap-1.5 pt-4">
              {r.tags.map((t) => (
                <Badge key={t}>{t}</Badge>
              ))}
            </div>
          </a>
        ))}
      </div>
    </main>
  );
}
