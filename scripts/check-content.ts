/**
 * Checks every question file in content/items: format, answer keys, word counts,
 * reading level, near-duplicates. Errors make the command fail.
 */
import { checkAll } from "../src/lib/content/checks";
import { loadStage } from "../src/lib/content/files";

const files = await loadStage("items");
const issues = checkAll(files);
for (const issue of issues) {
  console.log(`${issue.level.toUpperCase()}  ${issue.id ?? issue.file}  ${issue.message}`);
}
const errors = issues.filter((issue) => issue.level === "error").length;
console.log(`\n${files.length} files, ${errors} errors, ${issues.length - errors} warnings.`);
process.exitCode = errors > 0 ? 1 : 0;
