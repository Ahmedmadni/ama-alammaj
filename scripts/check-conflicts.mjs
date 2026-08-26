import { readFileSync } from "node:fs";
import { extname } from "node:path";
import { execFileSync } from "node:child_process";

const textExtensions = new Set([
  "",
  ".css",
  ".html",
  ".js",
  ".json",
  ".jsx",
  ".md",
  ".mjs",
  ".sql",
  ".svg",
  ".ts",
  ".tsx",
  ".txt",
  ".yml",
  ".yaml",
]);
const marker = /^(<<<<<<< .+|=======|>>>>>>> .+)$/m;
const trackedFiles = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" })
  .split("\0")
  .filter(Boolean);

const conflicts = [];
for (const file of trackedFiles) {
  if (!textExtensions.has(extname(file).toLowerCase())) continue;
  const source = readFileSync(file, "utf8");
  if (marker.test(source)) conflicts.push(file);
}

if (conflicts.length > 0) {
  console.error("Unresolved merge markers found in:");
  conflicts.forEach((file) => console.error(`- ${file}`));
  process.exitCode = 1;
} else {
  console.log(`✓ no unresolved merge markers in ${trackedFiles.length} tracked files`);
}
