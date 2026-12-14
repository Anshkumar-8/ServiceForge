// Parity harness (T-10): replay the recorded request script against a base URL and diff the
// answers against a recorded legacy run. Exit 0 = no unexplained diff, 1 = diffs, 2 = usage.
//   node parity/run.mjs <targetBaseUrl> [capture.json] [--allow parity/allowed-diffs.json]
//
// What is compared: status, the kept headers and the body. What is normalised, and only this:
//   - timestamps in ISO form (body fields "timestamp" and "createdAt"), because they change per request
//   - UUIDs that the server generates (the sku reserve route makes its own requestId)
// An "allowed diff" is a person-approved, named exception (for example the single ADR-011 text change).
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { run } from "./record.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const ISO = /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})/;
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g;
const VOLATILE_KEYS = new Set(["timestamp", "createdAt"]);

export function normalise(value, key) {
  if (typeof value === "string") {
    if (VOLATILE_KEYS.has(key) && (ISO.test(value) || value.includes("{{today}}"))) return "<time>";
    return value.replace(UUID, "<uuid>");
  }
  if (Array.isArray(value)) return value.map(v => normalise(v));
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, normalise(v, k)]));
  return value;
}

// Header names compared except those a newer framework may legitimately reorder (vary).
const COMPARE_HEADERS = ["content-type", "access-control-allow-origin", "access-control-allow-methods", "access-control-max-age"];

export function diff(recorded, actual) {
  const out = [];
  const byId = new Map(actual.map(r => [r.id, r]));
  for (const want of recorded) {
    const got = byId.get(want.id);
    if (!got) { out.push({ id: want.id, kind: "missing", detail: "no answer from the target" }); continue; }
    if (want.status !== got.status) out.push({ id: want.id, kind: "status", detail: `${want.method} ${want.path}: legacy ${want.status}, target ${got.status}` });
    for (const h of COMPARE_HEADERS) {
      if ((want.headers[h] ?? null) !== (got.headers[h] ?? null)) out.push({ id: want.id, kind: "header", detail: `${h}: legacy ${JSON.stringify(want.headers[h] ?? null)}, target ${JSON.stringify(got.headers[h] ?? null)}` });
    }
    const a = JSON.stringify(normalise(want.body));
    const b = JSON.stringify(normalise(got.body));
    if (a !== b) out.push({ id: want.id, kind: "body", detail: `${want.method} ${want.path}:\n    legacy ${a.slice(0, 300)}\n    target ${b.slice(0, 300)}` });
  }
  return out;
}

export function applyAllowed(diffs, allowed) {
  const ok = new Map(allowed.map(a => [`${a.id}:${a.kind}`, a]));
  return { unexplained: diffs.filter(d => !ok.has(`${d.id}:${d.kind}`)), explained: diffs.filter(d => ok.has(`${d.id}:${d.kind}`)).map(d => ({ ...d, reason: ok.get(`${d.id}:${d.kind}`).reason })) };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const args = process.argv.slice(2);
  const allowIdx = args.indexOf("--allow");
  const allowFile = allowIdx >= 0 ? args.splice(allowIdx, 2)[1] : null;
  const [baseUrl, captureFile = join(HERE, "captures", "legacy-capture.json")] = args;
  if (!baseUrl) { console.error("usage: node parity/run.mjs <targetBaseUrl> [capture.json] [--allow allowed-diffs.json]"); process.exit(2); }
  const capture = JSON.parse(readFileSync(captureFile, "utf8"));
  const actual = await run(baseUrl);
  const allowed = allowFile ? JSON.parse(readFileSync(allowFile, "utf8")) : [];
  const { unexplained, explained } = applyAllowed(diff(capture.responses, actual), allowed);
  for (const d of explained) console.log(`explained  ${d.id} ${d.kind}: ${d.reason}`);
  for (const d of unexplained) console.log(`DIFF       ${d.id} ${d.kind}: ${d.detail}`);
  console.log(`parity: ${capture.responses.length} recorded, ${unexplained.length} unexplained diff(s), ${explained.length} explained`);
  process.exit(unexplained.length ? 1 : 0);
}
