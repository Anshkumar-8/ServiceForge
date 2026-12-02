import { test } from "node:test";
import assert from "node:assert/strict";
import { callBackend, mapHttpError, ToolError } from "./client.js";

const fakeFetch = (status: number, body: unknown) =>
  (async () =>
    new Response(body === undefined ? "" : JSON.stringify(body), { status })) as unknown as typeof fetch;

test("409 keeps the backend's actionable message", () => {
  assert.equal(
    mapHttpError(409, { message: "insufficient stock for CMP-CLUTCH: requested 2, available 1" }),
    "insufficient stock for CMP-CLUTCH: requested 2, available 1"
  );
});

test("404 keeps the unknown-sku message", () => {
  assert.match(mapHttpError(404, { message: "unknown sku 'CMP-XX'; known skus are A, B" }), /unknown sku 'CMP-XX'/);
});

test("400 tells the model to fix the arguments", () => {
  assert.match(mapHttpError(400, { message: "quantity must be at least 1" }), /invalid request: quantity must be at least 1/);
});

test("500 never leaks a stack trace and says what happened", () => {
  const msg = mapHttpError(500, { message: "NullPointerException at com.x.Y" });
  assert.match(msg, /unexpected error \(HTTP 500\)/);
});

test("a 409 response becomes a ToolError with the backend message", async () => {
  await assert.rejects(
    callBackend("/x", { method: "POST", body: {} }, fakeFetch(409, { message: "insufficient stock for FLT-16: requested 9, available 5" })),
    (e: unknown) => e instanceof ToolError && /requested 9, available 5/.test(e.message)
  );
});

test("connection failure gives the 'is it up' message, not a raw error", async () => {
  const down = (async () => {
    throw new TypeError("fetch failed");
  }) as unknown as typeof fetch;
  await assert.rejects(
    callBackend("/api/jobs", {}, down),
    (e: unknown) => e instanceof ToolError && /did not respond; is mvn spring-boot:run up\?/.test(e.message)
  );
});

test("a 200 body is returned parsed", async () => {
  assert.deepEqual(await callBackend("/api/parts", {}, fakeFetch(200, [{ sku: "A" }])), [{ sku: "A" }]);
});
