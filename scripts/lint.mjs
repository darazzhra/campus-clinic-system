import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, extname } from "node:path";
import { execFileSync } from "node:child_process";

const TARGET_DIRS = ["src", "tests"];
const forbiddenToken = new RegExp(`\\bdebug${"ger"}\\s*;`);
let checkedFiles = 0;

function walk(dir) {
  for (const entry of readdirSync(dir)) {
    const fullPath = join(dir, entry);
    if (statSync(fullPath).isDirectory()) {
      walk(fullPath);
    } else if ([".js", ".mjs"].includes(extname(fullPath))) {
      execFileSync(process.execPath, ["--check", fullPath]);

      const content = readFileSync(fullPath, "utf8");
      if (forbiddenToken.test(content)) {
        throw new Error(`Lint failed: debugger statement found in ${fullPath}`);
      }
      checkedFiles += 1;
    }
  }
}

for (const dir of TARGET_DIRS) {
  walk(dir);
}

console.log(`Lint passed: ${checkedFiles} JavaScript files verified with 0 errors.`);