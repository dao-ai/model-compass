import fs from "node:fs";
import path from "node:path";
const root = process.cwd();
const load = async (f) => {
  const mod = await import(path.join(root, "data", f) + "?" + Date.now());
  return mod;
};
