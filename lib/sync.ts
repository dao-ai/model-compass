/**
 * 把 SQLite 写回 data/*.json。
 *
 * 线上静态构建没有数据库，读的是这些 JSON。后台改动停在库里，
 * 不跑这一步就不会出现在发布结果中。库里某一类是空的时不覆盖文件，
 * 避免还没 seed 就把种子抹掉。
 */
import fs from "node:fs";
import path from "node:path";
import { DB_PATH, prisma } from "@/lib/db";
import type { Kind } from "@/lib/store";

export const JSON_FILES: Record<Kind, string> = {
  model: "models.json",
  agent: "agents.json",
  news: "news.json",
  resource: "resources.json",
};

export type ExportFileResult = {
  kind: Kind;
  file: string;
  count: number;
  skipped: boolean;
};

export async function exportDatabaseToJson(): Promise<ExportFileResult[]> {
  if (!fs.existsSync(DB_PATH)) {
    throw new Error("找不到数据库 prisma/model-compass.db，先运行 npm run db:seed");
  }

  const results: ExportFileResult[] = [];
  for (const kind of Object.keys(JSON_FILES) as Kind[]) {
    const file = JSON_FILES[kind];
    const rows = await prisma.entry.findMany({
      where: { kind },
      orderBy: [{ order: "asc" }, { createdAt: "asc" }],
    });

    if (rows.length === 0) {
      results.push({ kind, file, count: 0, skipped: true });
      continue;
    }

    const items = rows.map((row) => JSON.parse(row.data) as unknown);
    const filePath = path.join(process.cwd(), "data", file);
    fs.writeFileSync(filePath, JSON.stringify(items, null, 2) + "\n", "utf8");
    results.push({ kind, file, count: items.length, skipped: false });
  }
  return results;
}

export function describeExport(results: ExportFileResult[]): string {
  const written = results
    .filter((r) => !r.skipped)
    .map((r) => `${r.file} ${r.count} 条`);
  const skipped = results.filter((r) => r.skipped).map((r) => r.file);
  const parts = [
    written.length ? `已写回 ${written.join("、")}` : "",
    skipped.length ? `未改 ${skipped.join("、")}（库里没有这类数据）` : "",
  ].filter(Boolean);
  return parts.join("。");
}
