import type { Model } from "@/lib/types";

/**
 * 种子数据（data/models.json 是唯一真源）。
 * 价格与参数为整理参考值，上线前请按厂商官网逐条核对。
 */
import raw from "./models.json";

/** 初始种子数据（JSON）；读取口径见 lib/store.ts */
export const models = raw as unknown as Model[];

export const modelTypeLabels: Record<Model["type"], string> = {
  llm: "语言模型",
  multimodal: "多模态",
  image: "图像生成",
  video: "视频生成",
  "3d": "3D 生成",
  robotics: "机器人",
  audio: "语音",
  code: "代码专用",
  embedding: "向量模型",
};

export const modelTypeOptions = Object.entries(modelTypeLabels).map(
  ([value, label]) => ({ value: value as Model["type"], label }),
);
