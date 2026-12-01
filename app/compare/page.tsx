import { getModels } from "@/lib/store";
import { CompareBoard } from "@/components/compare-board";

export const metadata = {
  title: "模型对比",
  description: "一次并排对比最多 4 个模型的厂商、上下文、价格与能力定位。",
};

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ m?: string }>;
}) {
  const models = await getModels();
  const { m } = await searchParams;
  const initial = (m ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => models.some((x) => x.slug === s))
    .slice(0, 4);
  return (
    <main className="mx-auto w-full max-w-[1600px] px-6 md:px-10 pb-10 pt-14">
      <div className="max-w-2xl">
        <h1 className="text-[28px] font-semibold tracking-tight md:text-[34px]">
          模型对比
        </h1>
        <p className="mt-3 text-[13.5px] leading-relaxed text-muted">
          选最多 4 个模型，按同一套维度并排看。先看上下文和价格是否符合场景，
          再看能力标签与定位描述。
        </p>
      </div>

      <div className="mt-9">
        <CompareBoard models={models} initial={initial} />
      </div>
    </main>
  );
}
