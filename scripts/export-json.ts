import fs from "node:fs";
import path from "node:path";
import { models } from "../data/models";
import { agents } from "../data/agents";
import { news } from "../data/news";
import { resources } from "../data/resources";

const root = process.cwd();
const targets: Record<string, unknown> = {
  "models.json": models,
  "agents.json": agents,
  "news.json": news,
  "resources.json": resources,
};

for (const [file, data] of Object.entries(targets)) {
  const filePath = path.join(root, "data", file);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2) + "\n", "utf8");
  console.log(file, Array.isArray(data) ? data.length : "?");
}
