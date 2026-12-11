#!/usr/bin/env node
// Secrets gate (C2). Deterministic regex scan, no LLM involved.
//
// Mode 1 - PreToolUse hook (Claude Code): reads the hook JSON on stdin (fails closed if unreadable), scans the
//   content that is ABOUT to be written (Write: tool_input.content, Edit: tool_input.new_string).
//   Exit 2 = block the write (the file never lands on disk). Exit 0 = allow.
// Mode 2 - baseline: `node secrets-scan-hook.mjs --baseline <file> [<file> ...]`
//   scans files already on disk (for code written before the hook existed). Exit 1 if any hit.
//
// Every scan appends one line to .claude/hook-logs/secrets-scan.log (git-ignored, local).
// The review agent reads that log as evidence; it never re-runs the scan itself.
// Findings print the rule name and line number only, never the matched secret.

import { readFileSync, appendFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, resolve, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const LOG = resolve(ROOT, ".claude", "hook-logs", "secrets-scan.log");

export const RULES = [
  { name: "aws-access-key-id", re: /\b(AKIA|ASIA)[0-9A-Z]{16}\b/ },
  { name: "private-key-block", re: /-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY-----/ },
  { name: "github-token", re: /\bgh[pousr]_[A-Za-z0-9]{36,}\b/ },
  { name: "slack-token", re: /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/ },
  { name: "bearer-token", re: /\bBearer\s+[A-Za-z0-9._~+\/-]{20,}=*/ },
  {
    name: "hardcoded-credential-assignment",
    re: /\b(?:api[_-]?key|secret|password|passwd|token|access[_-]?key)\b["']?\s*[:=]\s*["'][^"'\s]{12,}["']/i,
  },
];

export function scan(text) {
  const hits = [];
  text.split(/\r?\n/).forEach((line, i) => {
    for (const r of RULES) if (r.re.test(line)) hits.push({ rule: r.name, line: i + 1 });
  });
  return hits;
}

function log(result, source, file, hits) {
  try {
    mkdirSync(dirname(LOG), { recursive: true });
    const rules = hits.map((h) => `${h.rule}@${h.line}`).join(",");
    appendFileSync(
      LOG,
      `${new Date().toISOString()} ${result} ${source} ${file}${rules ? " " + rules : ""}\n`
    );
  } catch {
    /* logging must never break the gate */
  }
}

const rel = (p) => relative(ROOT, resolve(p)).replace(/\\/g, "/");

const args = process.argv.slice(2);
if (args[0] === "--baseline") {
  let bad = 0;
  for (const f of args.slice(1)) {
    if (!existsSync(f)) continue;
    const hits = scan(readFileSync(f, "utf8"));
    log(hits.length ? "BLOCKED" : "CLEAN", "baseline", rel(f), hits);
    if (hits.length) {
      bad++;
      console.error(`SECRET FOUND in ${rel(f)}: ${hits.map((h) => `${h.rule} (line ${h.line})`).join(", ")}`);
    }
  }
  console.log(bad ? `baseline: ${bad} file(s) with findings` : "baseline: clean");
  process.exit(bad ? 1 : 0);
}

let raw = "";
try {
  raw = readFileSync(0, "utf8");
} catch {
  console.error("Secrets gate BLOCKED the write: could not read hook input.");
  process.exit(2);
}
let input;
try {
  input = JSON.parse(raw);
} catch {
  // Fail closed: a gate that waves through input it cannot read is not a gate.
  log("BLOCKED", "pretooluse:unparseable", "(unknown)", [{ rule: "unreadable-hook-input", line: 0 }]);
  console.error("Secrets gate BLOCKED the write: hook input was not valid JSON, so it could not be scanned.");
  process.exit(2);
}
const ti = input.tool_input || {};
const content = typeof ti.content === "string" ? ti.content : typeof ti.new_string === "string" ? ti.new_string : "";
const file = ti.file_path ? rel(ti.file_path) : "(unknown)";
const hits = scan(content);
log(hits.length ? "BLOCKED" : "CLEAN", `pretooluse:${input.tool_name || "?"}`, file, hits);
if (hits.length) {
  console.error(
    `Secrets gate BLOCKED the write to ${file}: ${hits
      .map((h) => `${h.rule} (line ${h.line})`)
      .join(", ")}. Remove the secret, read it from an environment variable, and write the file again.`
  );
  process.exit(2);
}
process.exit(0);
