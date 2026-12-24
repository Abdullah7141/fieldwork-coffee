import { env } from "cloudflare:workers";
import { products } from "../../../lib/coffee";
const send = (value: unknown, status = 200) =>
  Response.json(value, { status, headers: { "Cache-Control": "no-store" } });
const error = (message: string, status = 400) =>
  send({ error: message }, status);
export async function POST(req: Request) {
  const db = env.DB;
  if (!db) return error("Storage unavailable", 503);
  if (!req.headers.get("content-type")?.includes("application/json"))
    return error("JSON required");
  const body = await req.text();
  if (body.length > 3000) return error("Request too large");
  let data;
  try {
    data = JSON.parse(body);
  } catch {
    return error("Invalid request");
  }
  const { action, id, alias, cart, step, sku, sold, method } = data || {};
  const valid =
    typeof id === "string" &&
    /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(
      id,
    );
  const stock = async () =>
    (await db.prepare("SELECT sku FROM stock WHERE sold=1").all()).results.map(
      (r) => r.sku,
    );
  if (action === "stock") return send(await stock());
  const receipt = () =>
    db.prepare("SELECT * FROM orders WHERE id=?").bind(id).first();
  if (action === "track" && valid)
    return send((await receipt()) || { error: "Receipt not found" });
  if (action === "buy" && valid) {
    if (
      typeof alias !== "string" ||
      !alias.trim() ||
      alias.length > 32 ||
      !Array.isArray(cart) ||
      cart.length !== products.length ||
      !cart.some(Boolean) ||
      !cart.every((n) => Number.isInteger(n) && n >= 0 && n <= 20)
    )
      return error("Check the pickup name and bag quantities.");
    // Sandbox only. No card details or external payment requests.
    if (!["demo-approve", "demo-decline", "pickup"].includes(method))
      return error("Choose a demo payment method.");
    const existing = await receipt();
    if (!existing && method === "demo-decline")
      return error(
        "Test card declined. No order was placed. Try the approval card or choose pickup.",
        402,
      );
    const payment = method === "pickup" ? "pickup" : "demo-paid";
    const items = JSON.stringify(
      products.flatMap((p, i) =>
        cart[i] ? [{ name: p.name, price: p.price, qty: cart[i] }] : [],
      ),
    );
    const total = products.reduce((a, p, i) => a + p.price * cart[i], 0);
    // Check availability and insert atomically. A repeated checkout key returns its original receipt.
    await db
      .prepare(
        "INSERT OR IGNORE INTO orders(id,alias,items,total,created,payment) SELECT ?,?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM stock WHERE sold=1 AND sku IN (" +
          products.map(() => "?").join(",") +
          "))",
      )
      .bind(
        id,
        alias.trim(),
        items,
        total,
        Date.now(),
        payment,
        ...cart.map((q, i) => (q ? i : -1)),
      )
      .run();
    const row = await receipt();
    if (!row)
      return error(
        "A coffee sold out. Remove it from the basket to continue.",
        409,
      );
    if (row.items !== items || row.alias !== alias.trim())
      return error("This order has changed. Check your receipts.", 409);
    return send(row);
  }
  if (["queue", "next", "toggle"].includes(action)) {
    const key = (env as { STAFF_KEY?: string }).STAFF_KEY;
    if (!key || req.headers.get("Authorization") !== "Bearer " + key)
      return error("Enter a valid staff access key.", 403);
    if (action === "next") {
      if (!valid || !Number.isInteger(step) || step < 0 || step > 2)
        return error("Invalid progress");
      const result = await db
        .prepare("UPDATE orders SET step=step+1 WHERE id=? AND step=?")
        .bind(id, step)
        .run();
      if (!result.meta.changes)
        return error("Order changed. Refresh the queue.", 409);
    }
    if (action === "toggle") {
      if (
        !Number.isInteger(sku) ||
        sku < 0 ||
        sku >= products.length ||
        typeof sold !== "boolean"
      )
        return error("Invalid roast");
      await db
        .prepare("INSERT OR REPLACE INTO stock(sku,sold) VALUES(?,?)")
        .bind(sku, +sold)
        .run();
    }
    return send({
      rows: (
        await db
          .prepare(
            "SELECT * FROM orders ORDER BY step=3,created DESC LIMIT 200",
          )
          .all()
      ).results,
      stock: await stock(),
    });
  }
  return error("Invalid request");
}
