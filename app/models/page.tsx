import { Suspense } from "react";
import { getModels } from "@/lib/store";
import { ModelsExplorer } from "@/components/models-explorer";

export const metadata = {
  title: "模型库",
  description: "按类型、厂商与开源状态筛选大模型，查看上下文、价格与能力标签。",
};

export default async function ModelsPage() {
  const models = await getModels();
  return (
    <main className="mx-auto w-full max-w-[1600px] px-6 md:px-10 pb-10 pt-14">
      <div className="max-w-2xl">
        <h1 className="text-[28px] font-semibold tracking-tight md:text-[34px]">
          模型库
        </h1>
        <p className="mt-3 text-[13.5px] leading-relaxed text-muted">
          覆盖语言、多模态、图像、视频、语音与向量模型。上下文与价格仅作参考，
          调用前请以厂商定价页为准。
        </p>
      </div>

      <div className="mt-9">
        <Suspense
          fallback={<div className="h-40 animate-pulse rounded-xl border border-line bg-panel" />}
        >
          <ModelsExplorer models={models} />
        </Suspense>
      </div>
    </main>
  );
}
