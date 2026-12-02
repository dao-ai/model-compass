import type { Resource } from "@/lib/types";

import raw from "./resources.json";

/** 初始种子数据（JSON，唯一真源）；读取口径见 lib/store.ts */
export const resources = raw as unknown as Resource[];
