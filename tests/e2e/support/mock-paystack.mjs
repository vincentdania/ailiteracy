// A local stand-in for the Paystack API, used only by the browser tests.
// The app talks to it when PAYSTACK_API_BASE points here and INTEGRATION_MODE is not "live".
// It implements the two calls the app makes (initialize, verify) plus a hosted
// "checkout page" with buttons for each outcome, and a small control API for tests.
import { createServer } from "node:http";

const port = Number(process.env.MOCK_PAYSTACK_PORT ?? 4010);
const origin = `http://127.0.0.1:${port}`;
/** reference -> { amount, email, callbackUrl, status, id } */
const transactions = new Map();
let nextId = 1000;

const json = (res, status, body) => { res.writeHead(status, { "content-type": "application/json" }); res.end(JSON.stringify(body)); };
const readBody = (req) => new Promise((resolve) => { let raw = ""; req.on("data", (chunk) => { raw += chunk; }); req.on("end", () => resolve(raw)); });
const escape = (text) => String(text).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", origin);
  const parts = url.pathname.split("/").filter(Boolean).map(decodeURIComponent);

  if (req.method === "GET" && url.pathname === "/health") return json(res, 200, { ok: true });

  if (req.method === "POST" && url.pathname === "/transaction/initialize") {
    if (!req.headers.authorization?.startsWith("Bearer sk_test_")) return json(res, 401, { status: false, message: "Invalid key" });
    const body = JSON.parse(await readBody(req));
    if (transactions.has(body.reference)) return json(res, 400, { status: false, message: "Duplicate Transaction Reference" });
    transactions.set(body.reference, { amount: body.amount, email: body.email, callbackUrl: body.callback_url, status: "ongoing", id: nextId++ });
    return json(res, 200, { status: true, message: "Authorization URL created", data: { authorization_url: `${origin}/pay/${encodeURIComponent(body.reference)}`, access_code: "mock", reference: body.reference } });
  }

  if (req.method === "GET" && parts[0] === "transaction" && parts[1] === "verify" && parts[2]) {
    const tx = transactions.get(parts[2]);
    if (!tx) return json(res, 400, { status: false, message: "Transaction reference not found" });
    return json(res, 200, { status: true, message: "Verification successful", data: { id: tx.id, status: tx.status, reference: parts[2], amount: tx.amount, requested_amount: tx.amount, currency: "NGN", paid_at: tx.status === "success" ? new Date().toISOString() : null, channel: "card", gateway_response: tx.status } });
  }

  // Hosted checkout page: one button per outcome.
  if (req.method === "GET" && parts[0] === "pay" && parts[1]) {
    const tx = transactions.get(parts[1]);
    if (!tx) { res.writeHead(404); return res.end("Unknown transaction"); }
    res.writeHead(200, { "content-type": "text/html" });
    return res.end(`<!doctype html><title>Mock Paystack</title><h1>Mock Paystack checkout</h1><p>${escape(tx.email)} pays NGN ${(tx.amount / 100).toFixed(2)}</p>
      ${[["success", "Pay successfully"], ["failed", "Decline payment"], ["abandoned", "Cancel payment"], ["pending", "Pay by transfer (pending)"]].map(([status, label]) => `<form method="post" action="/pay/${encodeURIComponent(parts[1])}/${status}"><button>${label}</button></form>`).join("")}`);
  }
  if (req.method === "POST" && parts[0] === "pay" && parts[1] && parts[2]) {
    const tx = transactions.get(parts[1]);
    if (!tx) { res.writeHead(404); return res.end("Unknown transaction"); }
    tx.status = parts[2];
    const back = new URL(tx.callbackUrl);
    back.searchParams.set("trxref", parts[1]);
    back.searchParams.set("reference", parts[1]);
    res.writeHead(303, { location: back.toString() });
    return res.end();
  }

  // Test control: set a transaction's status (for example, a pending transfer that later succeeds).
  if (req.method === "POST" && parts[0] === "__control" && parts[1]) {
    const tx = transactions.get(parts[1]);
    if (!tx) return json(res, 404, { ok: false });
    Object.assign(tx, JSON.parse(await readBody(req)));
    return json(res, 200, { ok: true, transaction: tx });
  }
  if (req.method === "GET" && parts[0] === "__control" && parts[1]) {
    const tx = transactions.get(parts[1]);
    return tx ? json(res, 200, tx) : json(res, 404, { ok: false });
  }

  json(res, 404, { status: false, message: "Not found" });
}).listen(port, "127.0.0.1", () => console.info(`Mock Paystack on ${origin}`));
