import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createServer } from "./server.js";
import { requireConfirmation } from "./confirm.js";

const realFetch = globalThis.fetch;
let calls: { url: string; method: string }[] = [];

function stubFetch(status: number, body: unknown) {
  calls = [];
  globalThis.fetch = (async (url: string, init?: { method?: string }) => {
    calls.push({ url: String(url), method: init?.method ?? "GET" });
    return new Response(JSON.stringify(body), { status });
  }) as unknown as typeof fetch;
}
afterEach(() => {
  globalThis.fetch = realFetch;
});

async function connect() {
  const server = createServer("dispatch");
  const client = new Client({ name: "test", version: "0.0.0" });
  const [a, b] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(a), client.connect(b)]);
  return client;
}
const textOf = (r: any) => r.content[0].text as string;

test("requireConfirmation only lets an exact true through", () => {
  assert.equal(requireConfirmation(true, "x"), null);
  assert.equal(requireConfirmation(false, "x")?.isError, true);
  assert.equal(requireConfirmation(undefined, "x")?.isError, true);
});

test("reserve_part without confirmation asks the dispatcher and makes no backend call", async () => {
  stubFetch(201, { id: 1 });
  const client = await connect();
  const r = await client.callTool({ name: "reserve_part", arguments: { sku: "FLT-16", jobId: 1, quantity: 1, confirmed: false } });
  assert.equal(r.isError, true);
  assert.match(textOf(r), /Ask the dispatcher/);
  assert.match(textOf(r), /Reserve 1 x FLT-16 for job 1/);
  assert.equal(calls.length, 0);
});

test("reserve_part with confirmed=true calls POST once", async () => {
  stubFetch(201, { id: 7, sku: "FLT-16", jobId: 1, quantity: 1 });
  const client = await connect();
  const r = await client.callTool({ name: "reserve_part", arguments: { sku: "FLT-16", jobId: 1, quantity: 1, confirmed: true } });
  assert.notEqual(r.isError, true);
  assert.deepEqual(calls, [{ url: "http://localhost:8080/api/parts/FLT-16/reservations", method: "POST" }]);
});

test("release_part without confirmation makes no backend call", async () => {
  stubFetch(200, { id: 7, sku: "FLT-16", jobId: 1, quantity: 1 });
  const client = await connect();
  const r = await client.callTool({ name: "release_part", arguments: { reservationId: 7, confirmed: false } });
  assert.equal(r.isError, true);
  assert.match(textOf(r), /Release reservation 7/);
  assert.equal(calls.length, 0);
});

test("release_part with the confirmed field missing is rejected and makes no backend call", async () => {
  stubFetch(200, {});
  const client = await connect();
  const r = await client.callTool({ name: "release_part", arguments: { reservationId: 7 } });
  assert.equal(r.isError, true);
  assert.equal(calls.length, 0);
});

test("release_part with confirmed=true calls DELETE once", async () => {
  stubFetch(200, { id: 7, sku: "FLT-16", jobId: 1, quantity: 1 });
  const client = await connect();
  const r = await client.callTool({ name: "release_part", arguments: { reservationId: 7, confirmed: true } });
  assert.notEqual(r.isError, true);
  assert.deepEqual(calls, [{ url: "http://localhost:8080/api/reservations/7", method: "DELETE" }]);
});
