import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/index.mjs";

const env = { AMAZON_RVS_SHARED_SECRET: "test-secret", AMAZON_RVS_ENV: "sandbox" };

function request(body, headers = {}) {
  return new Request("https://worker.test/v1/amazon/verify", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

test("health endpoint reports readiness without disclosing the secret", async () => {
  const response = await worker.fetch(new Request("https://worker.test/health"), env);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    ok: true,
    ready: true,
    environment: "sandbox",
    service: "scrapyard-amazon-rvs",
  });
});

test("health endpoint is not ready when the RVS secret is missing", async () => {
  const response = await worker.fetch(new Request("https://worker.test/health"), {});
  assert.equal(response.status, 503);
  const body = await response.json();
  assert.equal(body.ready, false);
  assert.equal(body.environment, "production");
  assert.equal("secret" in body, false);
});

test("rejects malformed receipt payloads", async () => {
  const response = await worker.fetch(request({ userId: "", receipts: [] }), env);
  assert.equal(response.status, 400);
});

test("rejects oversized bodies and excessive receipt batches", async () => {
  const oversized = new Request("https://worker.test/v1/amazon/verify", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: " ".repeat(33 * 1024),
  });
  const tooLarge = await worker.fetch(oversized, env);
  assert.equal(tooLarge.status, 413);

  const tooMany = await worker.fetch(request({
    userId: "amazon-user",
    receipts: Array.from({ length: 11 }, (_, index) => ({ receiptId: "r" + index })),
  }), env);
  assert.equal(tooMany.status, 400);
});

test("fails closed when the server secret is missing", async () => {
  const response = await worker.fetch(request({ userId: "user-1", receipts: [{ receiptId: "r1" }] }), {});
  assert.equal(response.status, 503);
});

test("grants only a matching, active entitlement receipt", async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  let requestedUrl = "";
  globalThis.fetch = async (url) => {
    requestedUrl = String(url);
    return Response.json({
      receiptId: "r1",
      productId: "yard_owner_pass",
      productType: "ENTITLED",
      cancelDate: null,
    });
  };
  const response = await worker.fetch(request({
    userId: "amazon-user",
    receipts: [{ receiptId: "r1" }],
  }), env);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    verified: true,
    owned: true,
    validReceiptIds: ["r1"],
  });
  assert.match(requestedUrl, /\/sandbox\/version\/1\.0\/verifyReceiptId/);
  assert.match(requestedUrl, /developer\/test-secret/);
});

test("rejects wrong SKU, wrong product type, canceled and mismatched receipts", async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  const cases = [
    { receiptId: "r1", productId: "other", productType: "ENTITLED", cancelDate: null },
    { receiptId: "r1", productId: "yard_owner_pass", productType: "CONSUMABLE", cancelDate: null },
    { receiptId: "r1", productId: "yard_owner_pass", productType: "ENTITLED", cancelDate: 123 },
    { receiptId: "wrong", productId: "yard_owner_pass", productType: "ENTITLED", cancelDate: null },
  ];
  for (const receipt of cases) {
    globalThis.fetch = async () => Response.json(receipt);
    const response = await worker.fetch(request({
      userId: "amazon-user",
      receipts: [{ receiptId: "r1" }],
    }), env);
    assert.equal((await response.json()).owned, false);
  }
});

test("treats Amazon 410 canceled receipts as non-owned", async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  globalThis.fetch = async () => new Response("", { status: 410 });
  const response = await worker.fetch(request({
    userId: "amazon-user",
    receipts: [{ receiptId: "r1" }],
  }), env);
  assert.equal((await response.json()).owned, false);
});

test("fails closed on RVS throttling or upstream errors", async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  globalThis.fetch = async () => new Response("", { status: 429 });
  const response = await worker.fetch(request({
    userId: "amazon-user",
    receipts: [{ receiptId: "r1" }],
  }), env);
  assert.equal(response.status, 503);
});
