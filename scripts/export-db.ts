import { describeExport, exportDatabaseToJson } from "../lib/sync";

async function main() {
  const results = await exportDatabaseToJson();
  console.log(describeExport(results));
  if (results.every((r) => r.skipped)) process.exitCode = 1;
}

main();
