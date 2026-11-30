#!/usr/bin/env node
// Fails the web build before publication when the export would ship broken asset URLs
// or development-only addresses.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

const outputDir = path.resolve(process.argv[2] ?? "dist/web");
const TEXT_EXTENSIONS = new Set([".css", ".html", ".js", ".json"]);
const FORBIDDEN_REFERENCES = [
  { pattern: "/assets/node_modules/", reason: "package asset URL that static hosting does not upload" },
  { pattern: ".manus.computer", reason: "development sandbox address" },
];

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const fullPath = path.join(dir, name);
    return statSync(fullPath).isDirectory() ? walk(fullPath) : [fullPath];
  });
}

if (!existsSync(path.join(outputDir, "index.html"))) {
  console.error(`[verify-web-export] Missing ${path.join(outputDir, "index.html")}`);
  process.exit(1);
}

const problems = [];
const files = walk(outputDir);

for (const file of files) {
  const relativePath = path.relative(outputDir, file);
  if (relativePath.split(path.sep).includes("node_modules")) {
    problems.push(`${relativePath}: file is inside a node_modules directory`);
  }

  if (!TEXT_EXTENSIONS.has(path.extname(file))) continue;
  const content = readFileSync(file, "utf8");
  for (const { pattern, reason } of FORBIDDEN_REFERENCES) {
    if (content.includes(pattern)) {
      problems.push(`${relativePath}: contains ${pattern} (${reason})`);
    }
  }
}

if (problems.length > 0) {
  console.error("[verify-web-export] Web export is not safe to publish:");
  for (const problem of problems.slice(0, 20)) console.error(`- ${problem}`);
  if (problems.length > 20) console.error(`- ...and ${problems.length - 20} more`);
  process.exit(1);
}

console.log(`[verify-web-export] OK: ${files.length} files checked in ${outputDir}`);
