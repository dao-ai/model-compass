import { ImageResponse } from "next/og";
import { SITE_NAME } from "@/lib/site";

// 静态导出要求：Metadata Route 必须显式声明为 force-static
export const dynamic = "force-static";

export const alt = "模型罗盘 · 模型 / Agent / AI 动态";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** 构建时生成的静态 OG 图，不依赖运行时数据 */
export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 80,
          background: "#08080a",
          color: "#eceef2",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 14,
              background: "#6ee7ff",
              display: "flex",
            }}
          />
          <div style={{ display: "flex", fontSize: 44, fontWeight: 600 }}>{SITE_NAME}</div>
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            marginTop: 40,
            fontSize: 64,
            fontWeight: 700,
            lineHeight: 1.25,
          }}
        >
          <div style={{ display: "flex" }}>把模型、Agent 和 AI 动态</div>
          <div style={{ display: "flex", color: "#6ee7ff" }}>收进一个地方</div>
        </div>
        <div style={{ marginTop: 32, fontSize: 26, color: "#8d919c" }}>
          可查 · 可比的中文 AI 选型索引
        </div>
      </div>
    ),
    size,
  );
}
