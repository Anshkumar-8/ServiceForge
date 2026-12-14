// Records the answers of a running backend to the ordered request script (T-09).
//   node parity/record.mjs <baseUrl> <outFile>
// Run it against a FRESHLY STARTED backend (seed data), because the script is stateful.
// Nothing is interpreted: status, the headers that matter and the raw body are stored.
// Today's date is written back as {{today}} so a capture made on one day compares on another.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const HERE = dirname(fileURLToPath(import.meta.url));
export const KEPT_HEADERS = ["content-type", "access-control-allow-origin", "access-control-allow-methods", "access-control-max-age", "vary"];

export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
export const resolve = (text, day) => text.replaceAll("{{today}}", day);
export const unresolve = (text, day) => text.replaceAll(day, "{{today}}");

export async function run(baseUrl, script = JSON.parse(readFileSync(join(HERE, "requests.json"), "utf8"))) {
  const day = today();
  const out = [];
  for (const item of [...script.requests, ...script.cors]) {
    const url = baseUrl + resolve(item.path, day);
    const headers = { ...(item.headers ?? {}) };
    let body;
    if (item.body !== undefined) {
      headers["Content-Type"] = "application/json";
      body = resolve(JSON.stringify(item.body), day);
    }
    const res = await fetch(url, { method: item.method, headers, body });
    const text = await res.text();
    const kept = {};
    for (const name of KEPT_HEADERS) if (res.headers.has(name)) kept[name] = res.headers.get(name);
    let parsed = text;
    try { parsed = text === "" ? "" : JSON.parse(unresolve(text, day)); } catch { parsed = unresolve(text, day); }
    out.push({ id: item.id, method: item.method, path: item.path, ac: item.ac, status: res.status, headers: kept, body: parsed });
  }
  return out;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const [baseUrl, outFile] = process.argv.slice(2);
  if (!baseUrl || !outFile) { console.error("usage: node parity/record.mjs <baseUrl> <outFile>"); process.exit(2); }
  const responses = await run(baseUrl);
  writeFileSync(outFile, JSON.stringify({ recordedAt: new Date().toISOString(), baseUrl, source: "git tag legacy-frozen-v1", count: responses.length, responses }, null, 2) + "\n");
  console.log(`recorded ${responses.length} responses from ${baseUrl} to ${outFile}`);
}
