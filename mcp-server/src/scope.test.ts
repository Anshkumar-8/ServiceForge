import { test } from "node:test";
import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createServer } from "./server.js";
import { parseScope, WRITE_TOOLS } from "./scope.js";

async function toolNames(scope: "read" | "dispatch"): Promise<string[]> {
  const server = createServer(scope);
  const client = new Client({ name: "test", version: "0.0.0" });
  const [a, b] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(a), client.connect(b)]);
  const { tools } = await client.listTools();
  await client.close();
  return tools.map((t) => t.name).sort();
}

test("scope defaults to read when unset or empty", () => {
  assert.equal(parseScope(undefined), "read");
  assert.equal(parseScope(""), "read");
  assert.equal(parseScope(" READ "), "read");
});

test("dispatch scope is accepted", () => {
  assert.equal(parseScope("dispatch"), "dispatch");
});

test("unknown scope throws instead of granting write access", () => {
  assert.throws(() => parseScope("admin"), /invalid SERVICEFORGE_SCOPE/);
  assert.throws(() => parseScope("write"), /invalid SERVICEFORGE_SCOPE/);
});

test("read scope is the B3 surface: 3 read-only tools and no write tool", async () => {
  const names = await toolNames("read");
  assert.deepEqual(names, ["get_jobs", "get_part_stock", "get_technician_availability"]);
  for (const w of WRITE_TOOLS) assert.ok(!names.includes(w), `${w} must not be registered in read scope`);
  assert.ok(!names.includes("list_reservations"));
});

test("dispatch scope is the write surface only: list_reservations, reserve_part, release_part", async () => {
  const names = await toolNames("dispatch");
  assert.deepEqual(names, ["list_reservations", "release_part", "reserve_part"]);
});
