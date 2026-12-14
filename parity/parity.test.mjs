// Self-check of the harness (T-AC-4): it replays the recorded legacy run through a stub server
// and must report zero diffs; a deliberately altered stub must be caught. No backend needed.
//   node --test parity/
import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { run, today, resolve } from "./record.mjs";
import { diff, applyAllowed, normalise } from "./run.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const capture = JSON.parse(readFileSync(join(HERE, "captures", "legacy-capture.json"), "utf8"));
const script = JSON.parse(readFileSync(join(HERE, "requests.json"), "utf8"));

// A stub that answers every scripted request with the recorded response, in order.
function stub(mutate = r => r) {
  const queue = capture.responses.map(mutate);
  const day = today();
  const server = createServer((req, res) => {
    req.resume();
    req.on("end", () => {
      const next = queue.shift();
      const text = typeof next.body === "string" ? next.body : JSON.stringify(next.body);
      res.writeHead(next.status, next.headers);
      res.end(resolve(text, day));
    });
  });
  return new Promise(ok => server.listen(0, "127.0.0.1", () => ok({ server, url: `http://127.0.0.1:${server.address().port}` })));
}

test("the script and the capture line up one to one", () => {
  const ids = [...script.requests, ...script.cors].map(r => r.id);
  assert.deepEqual(capture.responses.map(r => r.id), ids);
  assert.ok(ids.length >= 70);
});

test("a stub that replays the recorded legacy run produces zero diffs", async () => {
  const { server, url } = await stub();
  try {
    const actual = await run(url);
    assert.deepEqual(diff(capture.responses, actual), []);
  } finally { server.close(); }
});

test("a changed status is reported", async () => {
  const { server, url } = await stub(r => (r.id === "R03" ? { ...r, status: 500 } : r));
  try {
    const found = diff(capture.responses, await run(url));
    assert.equal(found.length, 1);
    assert.equal(found[0].id, "R03");
    assert.equal(found[0].kind, "status");
  } finally { server.close(); }
});

test("a changed message text is reported, and an allowed diff is explained, not hidden", async () => {
  const { server, url } = await stub(r => (r.id === "R51" ? { ...r, body: { message: "different text" } } : r));
  try {
    const found = diff(capture.responses, await run(url));
    assert.deepEqual(found.map(d => `${d.id}:${d.kind}`), ["R51:body"]);
    const split = applyAllowed(found, [{ id: "R51", kind: "body", reason: "test" }]);
    assert.equal(split.unexplained.length, 0);
    assert.equal(split.explained.length, 1);
  } finally { server.close(); }
});

test("volatile fields are normalised and nothing else", () => {
  assert.deepEqual(normalise({ timestamp: "2026-01-01T10:00:00.1+00:00", message: "x", id: 1 }), { timestamp: "<time>", message: "x", id: 1 });
  assert.equal(normalise({ requestId: "2391b055-9666-4957-a437-2595dadc1c1d" }).requestId, "<uuid>");
  assert.notEqual(normalise({ message: "a" }).message, normalise({ message: "b" }).message);
});
