const PRODUCT_ID = "yard_owner_pass";
const MAX_BODY_BYTES = 32 * 1024;
const MAX_RECEIPTS = 10;

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
}

function validInput(value) {
  return value && typeof value === "object" &&
    typeof value.userId === "string" && value.userId.length > 0 &&
    value.userId.length <= 256 &&
    Array.isArray(value.receipts) && value.receipts.length <= MAX_RECEIPTS &&
    value.receipts.every((receipt) =>
      receipt && typeof receipt.receiptId === "string" &&
      receipt.receiptId.length > 0 && receipt.receiptId.length <= 2048
    );
}

async function verifyOne(userId, receiptId, env) {
  const secret = env.AMAZON_RVS_SHARED_SECRET;
  if (!secret) throw new Error("RVS_NOT_CONFIGURED");

  const mode = env.AMAZON_RVS_ENV || "production";
  if (mode !== "sandbox" && mode !== "production") throw new Error("RVS_ENV_INVALID");
  const sandbox = mode === "sandbox";
  const prefix = sandbox ? "/sandbox" : "";
  const url = "https://appstore-sdk.amazon.com" + prefix +
    "/version/1.0/verifyReceiptId/developer/" + encodeURIComponent(secret) +
    "/user/" + encodeURIComponent(userId) +
    "/receiptId/" + encodeURIComponent(receiptId);

  const response = await fetch(url, {
    method: "GET",
    headers: { "accept": "application/json" },
    redirect: "error",
    signal: AbortSignal.timeout(8000),
  });

  // Amazon documents 400 as an unknown/invalid receipt and 410 as canceled.
  if (response.status === 400 || response.status === 410) return false;
  if (response.status !== 200) throw new Error("RVS_UPSTREAM_" + response.status);

  const receipt = await response.json();
  return receipt &&
    receipt.receiptId === receiptId &&
    receipt.productId === (env.AMAZON_PRODUCT_ID || PRODUCT_ID) &&
    receipt.productType === "ENTITLED" &&
    receipt.cancelDate === null;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "GET" && url.pathname === "/health") {
      const mode = env.AMAZON_RVS_ENV || "production";
      const ready = Boolean(env.AMAZON_RVS_SHARED_SECRET) &&
        (mode === "production" || mode === "sandbox");
      return json(
        { ok: ready, ready, environment: mode, service: "scrapyard-amazon-rvs" },
        ready ? 200 : 503,
      );
    }
    if (request.method !== "POST" || url.pathname !== "/v1/amazon/verify") {
      return json({ error: "not_found" }, 404);
    }
    const declaredLength = Number(request.headers.get("content-length") || 0);
    if (declaredLength > MAX_BODY_BYTES) return json({ error: "payload_too_large" }, 413);
    if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
      return json({ error: "content_type_must_be_json" }, 415);
    }

    let body;
    try {
      const reader = request.body?.getReader();
      if (!reader) return json({ error: "invalid_json" }, 400);
      const chunks = [];
      let total = 0;
      while (true) {
        const part = await reader.read();
        if (part.done) break;
        total += part.value.byteLength;
        if (total > MAX_BODY_BYTES) {
          await reader.cancel();
          return json({ error: "payload_too_large" }, 413);
        }
        chunks.push(part.value);
      }
      const bytes = new Uint8Array(total);
      let offset = 0;
      for (const chunk of chunks) {
        bytes.set(chunk, offset);
        offset += chunk.byteLength;
      }
      body = JSON.parse(new TextDecoder().decode(bytes));
    } catch (error) {
      if (error instanceof Error && error.message === "PAYLOAD_TOO_LARGE") {
        return json({ error: "payload_too_large" }, 413);
      }
      return json({ error: "invalid_json" }, 400);
    }
    if (!validInput(body)) return json({ error: "invalid_request" }, 400);
    if (!env.AMAZON_RVS_SHARED_SECRET) return json({ error: "verification_unavailable" }, 503);

    try {
      const receiptIds = [...new Set(body.receipts.map((receipt) => receipt.receiptId))];
      const validReceiptIds = [];
      // Sequential calls keep the worker comfortably below Amazon's RVS rate limit.
      for (const receiptId of receiptIds) {
        if (await verifyOne(body.userId, receiptId, env)) validReceiptIds.push(receiptId);
      }
      return json({ verified: true, owned: validReceiptIds.length > 0, validReceiptIds });
    } catch {
      // Fail closed. Never grant an entitlement when RVS is unavailable or misconfigured.
      return json({ error: "verification_unavailable" }, 503);
    }
  },
};

export { validInput, verifyOne };
