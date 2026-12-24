import { Suspense } from "react";
import { getAgents } from "@/lib/store";
import { AgentsExplorer } from "@/components/agents-explorer";
import { ExplorerSkeleton } from "@/components/content-skeleton";

export const metadata = {
  title: "Agent 库",
  description: "按场景与产品形态查找可直接使用的 AI Agent 与工具：自主 Agent、Agent 平台 / 编排、开发框架 / SDK、AI 工具 / 助手。",
};

export default async function AgentsPage() {
  const agents = await getAgents();
  return (
    <main className="page-shell pb-10 pt-14">
      <div className="max-w-2xl">
        <h1 className="text-display font-semibold tracking-tight">
          Agent 与工具
        </h1>
        <p className="mt-3 text-note leading-relaxed text-muted">
          这里收的是「能直接用的产品」，不是基座模型。除了按场景筛选，还按产品形态区分
          <span className="text-fg">自主 Agent</span>、<span className="text-fg">Agent 平台 / 编排</span>、
          <span className="text-fg">开发框架 / SDK</span> 与 <span className="text-fg">AI 工具 / 助手</span>——
          看清谁在主导流程，再决定要不要接进你的工作流。
        </p>
      </div>

      <div className="mt-9">
        <Suspense
          fallback={<ExplorerSkeleton />}
        >
          <AgentsExplorer agents={agents} />
        </Suspense>
      </div>
    </main>
  );
}
