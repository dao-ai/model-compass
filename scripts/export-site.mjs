// 导出纯静态站点到 out/，用于发布到 GitHub Pages。
// 站点没有后台、没有数据库：数据全在 data/*.json，构建时直接读，产物就是 HTML。
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const outDir = path.join(process.cwd(), "out");

fs.rmSync(outDir, { recursive: true, force: true });
execSync("npx next build", { stdio: "inherit", env: { ...process.env, NEXT_EXPORT: "1" } });
console.log("\n静态产物：out/");
