import type { Resource } from "@/lib/types";

import raw from "./resources.json";

/** 初始种子数据（JSON）。运行时优先读数据库，见 lib/store.ts */
export const resources = raw as unknown as Resource[];
