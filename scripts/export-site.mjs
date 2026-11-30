// 导出纯静态站点到 out/，用于发布预览。
// 后台（/admin，依赖 server actions 与 SQLite）不参与导出，导出期间临时移出 app/。
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const stashRoot = path.join(root, ".export-stash");
const paths = [
  [path.join(root, "app", "admin"), path.join(stashRoot, "admin")],
  [path.join(root, "components", "admin-form.tsx"), path.join(stashRoot, "admin-form.tsx")],
];
const outDir = path.join(root, "out");

const moved = [];
for (const [from, to] of paths) {
  if (fs.existsSync(from)) {
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.rmSync(to, { recursive: true, force: true });
    fs.renameSync(from, to);
    moved.push([from, to]);
  }
}

try {
  fs.rmSync(outDir, { recursive: true, force: true });
  execSync("npx next build", { stdio: "inherit", env: { ...process.env, NEXT_EXPORT: "1" } });
  console.log("\n静态产物：out/");
} finally {
  for (const [from, to] of moved.reverse()) {
    fs.mkdirSync(path.dirname(from), { recursive: true });
    fs.renameSync(to, from);
  }
  fs.rmSync(stashRoot, { recursive: true, force: true });
  console.log(`已恢复 ${moved.length} 项开发文件`);
}
