import { test } from "node:test";
import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createServer } from "./server.js";
import { buildBrief, BRIEF_MAX_BYTES, BRIEF_URI, CATALOG_URI } from "./resources.js";
import { prepJobDispatchText } from "./prompts.js";

async function connect(scope: "read" | "dispatch") {
  const server = createServer(scope);
  const client = new Client({ name: "test", version: "0.0.0" });
  const [a, b] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(a), client.connect(b)]);
  return client;
}

test("read scope lists the two resources and the prep-job-dispatch prompt", async () => {
  const client = await connect("read");
  const { resources } = await client.listResources();
  assert.deepEqual(resources.map((r) => r.uri).sort(), [BRIEF_URI, CATALOG_URI].sort());
  const { prompts } = await client.listPrompts();
  assert.deepEqual(prompts.map((p) => p.name), ["prep-job-dispatch"]);
  await client.close();
});

test("write surface has no resources and no prompt", async () => {
  const client = await connect("dispatch");
  assert.ok(client.getServerCapabilities()?.resources === undefined);
  assert.ok(client.getServerCapabilities()?.prompts === undefined);
  await client.close();
});

test("prompt returns workflow text for a job and rejects a non-numeric id", async () => {
  const client = await connect("read");
  const r = await client.getPrompt({ name: "prep-job-dispatch", arguments: { jobId: "2" } });
  const text = (r.messages[0].content as { text: string }).text;
  assert.match(text, /job 2/);
  assert.match(text, /CMP-CLUTCH/);
  assert.match(text, /explicit yes/);
  await assert.rejects(client.getPrompt({ name: "prep-job-dispatch", arguments: { jobId: "abc" } }));
  await client.close();
});

test("prompt text has no side effect: it names no write call without a human yes", () => {
  assert.match(prepJobDispatchText(1), /Never reserve on your own/);
});

const day = "2026-12-17";
const mkJob = (id: number, start: string, status = "SCHEDULED") => ({
  id, technicianId: 1, customerName: "Acme Corp", startTime: `${day}T${start}:00`, endTime: `${day}T${start.replace(/^\d\d/, "16")}:00`, status,
});

test("brief keeps only open afternoon jobs of today and their reservations", () => {
  const now = new Date(2026, 11, 17, 10, 0);
  const brief = buildBrief([mkJob(1, "09:00"), mkJob(2, "14:00"), mkJob(3, "15:00", "CANCELLED")], [
    { id: 1, sku: "FLT-16", jobId: 2, quantity: 1 },
    { id: 2, sku: "FLT-16", jobId: 1, quantity: 1 },
  ], now) as { jobs: { id: number }[]; reservations: { id: number }[] };
  assert.deepEqual(brief.jobs.map((j) => j.id), [2]);
  assert.deepEqual(brief.reservations.map((r) => r.id), [1]);
});

test("brief stays under 2 KB even with many jobs", () => {
  const now = new Date(2026, 11, 17, 10, 0);
  const jobs = Array.from({ length: 80 }, (_, i) => mkJob(i + 1, "13:00"));
  const reservations = jobs.map((j) => ({ id: j.id, sku: "CAP-40UF", jobId: j.id, quantity: 2 }));
  const brief = buildBrief(jobs, reservations, now);
  assert.ok(Buffer.byteLength(JSON.stringify(brief)) <= BRIEF_MAX_BYTES);
  assert.equal((brief as { truncated?: boolean }).truncated, true);
});
