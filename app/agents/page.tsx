import { Suspense } from "react";
import { getAgents } from "@/lib/store";
import { AgentsExplorer } from "@/components/agents-explorer";

export const metadata = {
  title: "Agent 库",
  description: "按场景查找可直接使用的 AI Agent 与工具：对话助手、编程开发、研究检索、图像、视频、语音、办公协同、自动化工作流。",
};

export default async function AgentsPage() {
  const agents = await getAgents();
  return (
    <main className="mx-auto w-full max-w-[1600px] px-6 md:px-10 pb-10 pt-14">
      <div className="max-w-2xl">
        <h1 className="text-[28px] font-semibold tracking-tight md:text-[34px]">
          Agent 与工具
        </h1>
        <p className="mt-3 text-[13.5px] leading-relaxed text-muted">
          这里收的是「能直接用的产品」，不是基座模型。按场景筛选，看清它的定位、
          付费方式和常见用法，再决定要不要接进你的流程。
        </p>
      </div>

      <div className="mt-9">
        <Suspense
          fallback={<div className="h-40 animate-pulse rounded-xl border border-line bg-panel" />}
        >
          <AgentsExplorer agents={agents} />
        </Suspense>
      </div>
    </main>
  );
}
