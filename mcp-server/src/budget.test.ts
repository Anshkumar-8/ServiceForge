import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createServer } from "./server.js";
import { CallBudget, parseMaxCalls, DEFAULT_MAX_CALLS, MAX_REPEAT_FAILURES } from "./budget.js";

const realFetch = globalThis.fetch;
let fetchCount = 0;
afterEach(() => {
  globalThis.fetch = realFetch;
});
function stub(status: number, body: unknown) {
  fetchCount = 0;
  globalThis.fetch = (async () => {
    fetchCount++;
    return new Response(JSON.stringify(body), { status });
  }) as unknown as typeof fetch;
}
async function connect(budget: CallBudget) {
  const server = createServer("dispatch", budget);
  const client = new Client({ name: "test", version: "0.0.0" });
  const [a, b] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(a), client.connect(b)]);
  return client;
}
const textOf = (r: any) => r.content[0].text as string;

test("MAX_CALLS defaults to 100 and rejects bad values", () => {
  assert.equal(parseMaxCalls(undefined), DEFAULT_MAX_CALLS);
  assert.equal(parseMaxCalls(""), DEFAULT_MAX_CALLS);
  assert.equal(parseMaxCalls("25"), 25);
  for (const bad of ["0", "-3", "abc", "2.5"]) assert.throws(() => parseMaxCalls(bad), /invalid MAX_CALLS/);
});

test("soft warning fires once at 80%, on the warn channel only", () => {
  const warnings: string[] = [];
  const b = new CallBudget(10, (m) => warnings.push(m));
  for (let i = 0; i < 7; i++) b.begin(`k${i}`);
  assert.equal(warnings.length, 0);
  b.begin("k7"); // 8th call = 80%
  b.begin("k8");
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /8 of 10 calls used/);
});

test("hard stop: call 101 of 100 is refused and never reaches the backend", async () => {
  stub(200, []);
  const client = await connect(new CallBudget(100, () => {}));
  for (let i = 0; i < 100; i++) await client.callTool({ name: "list_reservations", arguments: {} });
  assert.equal(fetchCount, 100);
  const r = await client.callTool({ name: "list_reservations", arguments: {} });
  assert.equal(r.isError, true);
  assert.match(textOf(r), /Call budget used \(100 calls/);
  assert.equal(fetchCount, 100);
});

test("the same failing call is stopped after 3 attempts", async () => {
  stub(409, { message: "insufficient stock for CMP-CLUTCH: requested 2, available 1" });
  const client = await connect(new CallBudget(100, () => {}));
  const args = { sku: "CMP-CLUTCH", jobId: 1, quantity: 2, confirmed: true };
  for (let i = 0; i < MAX_REPEAT_FAILURES; i++) {
    const r = await client.callTool({ name: "reserve_part", arguments: args });
    assert.match(textOf(r), /insufficient stock/);
  }
  const r4 = await client.callTool({ name: "reserve_part", arguments: args });
  assert.match(textOf(r4), /already failed 3 times/);
  assert.equal(fetchCount, 3);
});

test("a different call is not blocked by another call's failures", async () => {
  stub(409, { message: "nope" });
  const client = await connect(new CallBudget(100, () => {}));
  const bad = { sku: "A", jobId: 1, quantity: 1, confirmed: true };
  for (let i = 0; i < 4; i++) await client.callTool({ name: "reserve_part", arguments: bad });
  const other = await client.callTool({ name: "reserve_part", arguments: { ...bad, jobId: 2 } });
  assert.match(textOf(other), /nope/);
});

test("a success clears the failure count for that call", () => {
  const b = new CallBudget(100, () => {});
  b.begin("k"); b.failed("k"); b.begin("k"); b.failed("k");
  b.succeeded("k");
  b.begin("k"); b.failed("k"); b.begin("k"); b.failed("k");
  assert.equal(b.begin("k"), null); // only 2 failures since the success
});
