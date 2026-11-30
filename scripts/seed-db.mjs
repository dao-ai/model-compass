// 把种子 JSON 灌进 SQLite。可反复执行：已存在的条目会跳过。
// 用法：npm run db:seed      首次
//      npm run db:seed -- --force   用 JSON 覆盖已改过的条目（谨慎）
import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

const dbPath = path.join(process.cwd(), "prisma", "model-compass.db");
const prisma = new PrismaClient({ datasources: { db: { url: `file:${dbPath}` } } });

const MAP = [
  { kind: "model", file: "models.json" },
  { kind: "agent", file: "agents.json" },
  { kind: "news", file: "news.json" },
  { kind: "resource", file: "resources.json" },
];

const force = process.argv.includes("--force");

function titleOf(kind, item) {
  return kind === "news" ? item.title : (item.name ?? item.title ?? "");
}
function dateOf(kind, item) {
  if (kind === "news") return item.date ?? "";
  if (kind === "model" || kind === "agent") return item.releaseDate ?? "";
  return "";
}
function slugOf(kind, item) {
  return kind === "news" || kind === "resource" ? (item.id ?? item.slug) : item.slug;
}

let created = 0;
let skipped = 0;

for (const { kind, file } of MAP) {
  const items = JSON.parse(fs.readFileSync(path.join("data", file), "utf8"));
  for (const [index, item] of items.entries()) {
    const slug = String(slugOf(kind, item) ?? "");
    if (!slug) continue;
    const id = `${kind}:${slug}`;
    const exists = await prisma.entry.findUnique({ where: { id } });
    if (exists && !force) {
      skipped += 1;
      continue;
    }
    await prisma.entry.upsert({
      where: { id },
      create: {
        id,
        kind,
        slug,
        title: titleOf(kind, item),
        date: dateOf(kind, item),
        order: index,
        data: JSON.stringify(item),
      },
      update: {
        title: titleOf(kind, item),
        date: dateOf(kind, item),
        order: index,
        data: JSON.stringify(item),
      },
    });
    created += 1;
  }
}

console.log(`seed 完成：写入 ${created} 条，跳过 ${skipped} 条已有记录`);
await prisma.$disconnect();
