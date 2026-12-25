import { Suspense } from "react";
import { getHardware } from "@/lib/store";
import { HardwareExplorer } from "@/components/hardware-explorer";
import { ExplorerSkeleton } from "@/components/content-skeleton";
import { hardwareVerifiedAt } from "@/data/hardware";

export const metadata = {
  title: "智能硬件",
  description:
    "人形机器人、机器狗、无人驾驶、脑机接口、AI 眼镜、无人机、外骨骼，以及 3D 打印与 3D 扫描：按品类与进度查知名智能硬件，看参数、价格与落地到哪一步。",
};

export default async function HardwarePage() {
  const items = await getHardware();
  return (
    <main className="page-shell pb-10 pt-14">
      <div className="max-w-2xl">
        <h1 className="text-display font-semibold tracking-tight">智能硬件</h1>
        <p className="mt-3 text-note leading-relaxed text-muted">
          具身智能与它周边的知名硬件：人形机器人、四足机器狗、自动驾驶、脑机接口，
          以及 AI 眼镜、无人机、外骨骼。每条都标了进度——能量产在售、还在试点，
          还是只在临床与研究阶段。
        </p>
        <p className="mt-2 text-note leading-relaxed text-muted">
          最后一类 3D 打印不算严格意义上的智能硬件，但它是「模型生成的物件」落成实物最直接的一条路：
          从千元级多色桌面机、光固化树脂机，到全彩材料喷射与工业金属机都有收录，看的是成型尺寸、能上几色、
          打出来的件能不能直接拿去用。
        </p>
        <p className="mt-2 text-note leading-relaxed text-muted">
          最后还收了 3D 扫描：把实物扫成网格，是「生成 ↔ 实物」这条路往回走的那半段——
          想改一个真实存在的零件，得先有它的模型。从几百美元的手持机、一体机，到工业级双光源手持机都有收录，
          看的是单帧精度、能扫多大、要不要贴点喷粉。
        </p>
        <p className="mt-2 text-label leading-relaxed text-dim">
          资料核对至 {hardwareVerifiedAt}：价格与产能多为厂商口径，交付量以公开披露为准，
          采购前请以官网与招标文件为最终依据。
        </p>
      </div>

      <div className="mt-9">
        <Suspense fallback={<ExplorerSkeleton />}>
          <HardwareExplorer items={items} />
        </Suspense>
      </div>
    </main>
  );
}
