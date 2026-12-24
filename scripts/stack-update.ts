#!/usr/bin/env bun
// check and apply dependency updates across the stack.
//
// runs bun update, expo install --fix, and cargo update (for tauri),
// then prints a summary. does not commit, review changes before committing.
//
// usage: bun scripts/stack-update.ts
import { execSync } from "node:child_process";

function run(cmd: string, label: string) {
  console.log(`\n=== ${label} ===`);
  try {
    const out = execSync(cmd, { encoding: "utf8", stdio: "pipe" });
    console.log(out.trim() || "(no output)");
  } catch (e) {
    // SAFETY: execSync with stdio: "pipe" rejects with an Error carrying
    // string stdout/stderr buffers when encoding is set.
    const err = e as Error & { stdout?: string; stderr?: string };
    console.error(err.stdout?.trim() || "");
    console.error(err.stderr?.trim() || err.message);
  }
}

run("bun update", "Bun dependencies");
run("bunx expo install --fix", "Expo compatibility");
run("cd src-tauri && cargo update", "Rust/Tauri dependencies");

console.log("\nDone. Review changes with git diff before committing.");
