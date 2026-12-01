import type { Kind } from "@/lib/store";

export type FieldType = "text" | "textarea" | "number" | "select" | "list";

export type Field = {
  name: string;
  label: string;
  type: FieldType;
  options?: { value: string; label: string }[];
  placeholder?: string;
  help?: string;
  required?: boolean;
  wide?: boolean;
};

const opts = (pairs: [string, string][]) => pairs.map(([value, label]) => ({ value, label }));

export const FIELDS: Record<Kind, Field[]> = {
  model: [
    { name: "slug", label: "slug", type: "text", required: true, help: "URL 标识，小写连字符，如 gpt-5" },
    { name: "name", label: "名称", type: "text", required: true },
    { name: "vendor", label: "厂商", type: "text", required: true },
    {
      name: "type",
      label: "类型",
      type: "select",
      options: opts([
        ["llm", "语言模型"],
        ["multimodal", "多模态"],
        ["image", "图像生成"],
        ["video", "视频生成"],
        ["audio", "语音音频"],
        ["code", "代码模型"],
        ["embedding", "向量检索"],
      ]),
    },
    {
      name: "openness",
      label: "开源状态",
      type: "select",
      options: opts([
        ["open", "开源"],
        ["closed", "闭源"],
      ]),
    },
    { name: "context", label: "上下文（token）", type: "number", help: "不适用留空" },
    { name: "priceIn", label: "输入价格", type: "text", placeholder: "$0.01 / 1K tok" },
    { name: "priceOut", label: "输出价格", type: "text", placeholder: "$0.03 / 1K tok" },
    { name: "releaseDate", label: "发布日期", type: "text", placeholder: "2025-08" },
    { name: "updated", label: "最近更新", type: "text", placeholder: "2025-11" },
    { name: "summary", label: "简介", type: "textarea", wide: true },
    { name: "strengths", label: "优势", type: "list", wide: true, help: "每行一条" },
    { name: "tags", label: "标签", type: "list", wide: true, help: "每行一条或逗号分隔" },
    { name: "url", label: "官网链接", type: "text", wide: true },
  ],
  agent: [
    { name: "slug", label: "slug", type: "text", required: true },
    { name: "name", label: "名称", type: "text", required: true },
    { name: "vendor", label: "厂商", type: "text", required: true },
    {
      name: "category",
      label: "分类",
      type: "select",
      options: opts([
        ["chat", "对话助手"],
        ["coding", "编程开发"],
        ["writing", "写作创作"],
        ["image", "图像创作"],
        ["video", "视频创作"],
        ["audio", "语音音频"],
        ["automation", "自动化 / 工作流"],
        ["research", "研究检索"],
        ["office", "办公协同"],
      ]),
    },
    {
      name: "pricing",
      label: "收费",
      type: "select",
      options: opts([
        ["free", "免费"],
        ["freemium", "免费 + 订阅"],
        ["paid", "订阅制"],
        ["api", "按量 / API"],
      ]),
    },
    { name: "summary", label: "简介", type: "textarea", wide: true },
    { name: "features", label: "能力", type: "list", wide: true, help: "每行一条" },
    { name: "platforms", label: "平台", type: "list", help: "Web / macOS / iOS…" },
    { name: "releaseDate", label: "上线时间", type: "text", placeholder: "2023-03" },
    { name: "tags", label: "标签", type: "list" },
    { name: "url", label: "官网链接", type: "text", wide: true },
  ],
  news: [
    { name: "id", label: "id", type: "text", required: true, help: "唯一标识，如 n-2026-11-25-gemini" },
    { name: "date", label: "日期", type: "text", required: true, placeholder: "2026-11-25" },
    {
      name: "category",
      label: "分类",
      type: "select",
      options: opts([
        ["release", "发布"],
        ["industry", "行业"],
        ["paper", "论文"],
        ["tool", "工具"],
      ]),
    },
    { name: "source", label: "来源", type: "text" },
    { name: "title", label: "标题", type: "text", wide: true, required: true },
    { name: "summary", label: "摘要", type: "textarea", wide: true },
    { name: "link", label: "原文链接", type: "text", wide: true },
    { name: "tags", label: "标签", type: "list", wide: true },
  ],
  resource: [
    { name: "id", label: "id", type: "text", required: true },
    { name: "title", label: "标题", type: "text", required: true },
    {
      name: "type",
      label: "类型",
      type: "select",
      options: opts([
        ["教程", "教程"],
        ["文档", "文档"],
        ["课程", "课程"],
        ["Prompt", "Prompt"],
        ["社区", "社区"],
      ]),
    },
    {
      name: "level",
      label: "难度",
      type: "select",
      options: opts([
        ["入门", "入门"],
        ["进阶", "进阶"],
        ["实战", "实战"],
      ]),
    },
    { name: "summary", label: "简介", type: "textarea", wide: true },
    { name: "url", label: "链接", type: "text", wide: true },
    { name: "tags", label: "标签", type: "list", wide: true },
  ],
};

/** 每种内容的业务主键字段（用于查询和 URL） */
export const SLUG_FIELD: Record<Kind, string> = {
  model: "slug",
  agent: "slug",
  news: "id",
  resource: "id",
};

function toList(value: string): string[] {
  return value
    .split(/[\n,，]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** 从表单解析出实体对象；空值的处理和类型转换都在这里，避免各页重复 */
export function parseForm(kind: Kind, formData: FormData): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const field of FIELDS[kind]) {
    const raw = String(formData.get(field.name) ?? "").trim();
    if (field.type === "list") {
      out[field.name] = toList(raw);
      continue;
    }
    if (field.type === "number") {
      out[field.name] = raw === "" ? null : Number(raw);
      continue;
    }
    out[field.name] = raw === "" ? "" : raw;
  }
  // 资讯没有手填 slug 时用 id
  if (kind === "news") out.id = String(out.id ?? "");
  if (kind === "model" || kind === "agent") out.slug = String(out.slug ?? "");
  return out;
}

/**
 * 用表单结果覆盖旧记录，但留下表单里没有的字段（如模型跑分）。
 * 空文本若原来是 null 或根本没有该键，保持原样，避免同步回 JSON 时把 null 写成 ""。
 */
export function mergePayload(
  kind: Kind,
  parsed: Record<string, unknown>,
  previous: Record<string, unknown> | null,
): Record<string, unknown> {
  const out: Record<string, unknown> = { ...(previous ?? {}) };
  for (const field of FIELDS[kind]) {
    const value = parsed[field.name];
    const prev = previous?.[field.name];
    if ((field.type === "text" || field.type === "textarea") && value === "") {
      if (prev === undefined) continue;
      out[field.name] = prev === null ? null : "";
      continue;
    }
    out[field.name] = value;
  }
  return out;
}

export function emptyPayload(kind: Kind): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const field of FIELDS[kind]) {
    out[field.name] = field.type === "list" ? [] : field.type === "number" ? null : "";
  }
  return out;
}

export function listToText(value: unknown): string {
  return Array.isArray(value) ? value.join("\n") : "";
}
