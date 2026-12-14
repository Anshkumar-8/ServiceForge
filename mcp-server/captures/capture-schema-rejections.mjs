// T-22: capture what an MCP client receives for invalid tool arguments (AC-3.4, A-13).
// In-process (InMemoryTransport): no network port is opened and no backend is needed.
// Usage (from mcp-server/): node captures/capture-schema-rejections.mjs <out.json>
// It imports ../dist/server.js and the SDK/zod resolved next to it, so the same file is run
// unchanged against the legacy tag (copied into a worktree) and against the upgraded server.
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

// Point any accidental backend call at a closed port; validation failures never reach it.
process.env.SERVICEFORGE_BASE_URL = "http://127.0.0.1:1";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const req = createRequire(join(root, "package.json"));
const { Client } = await import("@modelcontextprotocol/sdk/client/index.js");
const { InMemoryTransport } = await import("@modelcontextprotocol/sdk/inMemory.js");
const { createServer } = await import("../dist/server.js");

const cases = [
  // get_jobs (no arguments)
  ["get_jobs", "unknown argument scope", { scope: "dispatch" }],
  ["get_jobs", "arguments is a string-valued field junk", { junk: 5 }],
  // get_technician_availability
  ["get_technician_availability", "no arguments", undefined],
  ["get_technician_availability", "missing technicianId", { start: "2026-12-02T14:00:00", end: "2026-12-02T16:00:00" }],
  ["get_technician_availability", "missing start", { technicianId: 1, end: "2026-12-02T16:00:00" }],
  ["get_technician_availability", "missing end", { technicianId: 1, start: "2026-12-02T14:00:00" }],
  ["get_technician_availability", "technicianId wrong type (string)", { technicianId: "1", start: "2026-12-02T14:00:00", end: "2026-12-02T16:00:00" }],
  ["get_technician_availability", "technicianId 0", { technicianId: 0, start: "2026-12-02T14:00:00", end: "2026-12-02T16:00:00" }],
  ["get_technician_availability", "technicianId 1.5", { technicianId: 1.5, start: "2026-12-02T14:00:00", end: "2026-12-02T16:00:00" }],
  ["get_technician_availability", "start tomorrow", { technicianId: 1, start: "tomorrow", end: "2026-12-02T16:00:00" }],
  ["get_technician_availability", "technicianId 0 and start tomorrow", { technicianId: 0, start: "tomorrow", end: "2026-12-02T16:00:00" }],
  ["get_technician_availability", "start wrong type (number)", { technicianId: 1, start: 5, end: "2026-12-02T16:00:00" }],
  ["get_technician_availability", "unknown argument scope (otherwise valid)", { technicianId: 1, start: "2026-12-02T14:00:00", end: "2026-12-02T16:00:00", scope: "dispatch" }],
  // get_part_stock
  ["get_part_stock", "sku wrong type (number)", { sku: 5 }],
  ["get_part_stock", "sku empty", { sku: "" }],
  ["get_part_stock", "sku blank", { sku: "   " }],
  ["get_part_stock", "unknown argument scope", { scope: "dispatch" }],
  // list_reservations
  ["list_reservations", "jobId wrong type (string)", { jobId: "x" }],
  ["list_reservations", "jobId 0", { jobId: 0 }],
  ["list_reservations", "sku wrong type (number)", { sku: 5 }],
  ["list_reservations", "unknown argument scope", { scope: "dispatch" }],
  // reserve_part
  ["reserve_part", "no arguments", undefined],
  ["reserve_part", "missing confirmed", { sku: "FLT-16", jobId: 1, quantity: 1 }],
  ["reserve_part", "missing sku", { jobId: 1, quantity: 1, confirmed: true }],
  ["reserve_part", "quantity wrong type (string)", { sku: "FLT-16", jobId: 1, quantity: "2", confirmed: true }],
  ["reserve_part", "quantity 0", { sku: "FLT-16", jobId: 1, quantity: 0, confirmed: true }],
  ["reserve_part", "jobId 0", { sku: "FLT-16", jobId: 0, quantity: 1, confirmed: true }],
  ["reserve_part", "confirmed wrong type (string)", { sku: "FLT-16", jobId: 1, quantity: 1, confirmed: "yes" }],
  ["reserve_part", "unknown argument scope (confirmed false)", { sku: "FLT-16", jobId: 1, quantity: 1, confirmed: false, scope: "dispatch" }],
  // release_part
  ["release_part", "no arguments", undefined],
  ["release_part", "missing reservationId", { confirmed: true }],
  ["release_part", "missing confirmed", { reservationId: 1 }],
  ["release_part", "reservationId wrong type (string)", { reservationId: "1", confirmed: true }],
  ["release_part", "reservationId 0", { reservationId: 0, confirmed: true }],
  ["release_part", "confirmed wrong type (number)", { reservationId: 1, confirmed: 1 }],
  ["release_part", "unknown argument scope (confirmed false)", { reservationId: 1, confirmed: false, scope: "dispatch" }],
  // not a registered tool
  ["no_such_tool", "unknown tool name", {}],
];

const server = createServer("dispatch");
const client = new Client({ name: "capture-client", version: "0.0.0" });
const [a, b] = InMemoryTransport.createLinkedPair();
await Promise.all([server.connect(a), client.connect(b)]);

const results = [];
for (const [tool, label, args] of cases) {
  const entry = { tool, case: label, arguments: args === undefined ? null : args };
  try {
    const r = await client.callTool({ name: tool, arguments: args });
    entry.outcome = "result";
    entry.isError = r.isError === true;
    entry.text = (r.content ?? []).map((c) => c.text).join("\n");
  } catch (e) {
    entry.outcome = "protocol-error";
    entry.code = e.code ?? null;
    entry.message = e.message;
  }
  results.push(entry);
}

const sdkVersion = JSON.parse(readFileSync(join(root, "node_modules/@modelcontextprotocol/sdk/package.json"), "utf8")).version;
const zodVersion = req("zod/package.json").version;
const out = { sdk: sdkVersion, zod: zodVersion, node: process.version, cases: results };
writeFileSync(process.argv[2], JSON.stringify(out, null, 2) + "\n");
console.error(`wrote ${results.length} cases to ${process.argv[2]} (sdk ${sdkVersion}, zod ${zodVersion})`);
await client.close();
