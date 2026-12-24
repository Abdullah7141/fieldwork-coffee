import assert from "node:assert/strict";
import { conversation } from "./lib/guide.js";
import { products } from "./lib/coffee.js";
assert.deepEqual(
  ["Light", "Medium", "Dark"].map(
    (r) => products.filter((p) => p.roast === r).length,
  ),
  [3, 2, 3],
);
for (const p of products)
  assert.equal(conversation()("Tell me about " + p.name).product?.name, p.name);
let ask = conversation();
assert.equal(ask("Fruity under $30").product.name, "Daybreak");
const answer = ask("What about 20 cups?");
assert.equal(answer.qty, 2);
assert.match(answer.text, /\$28/);
assert.equal(conversation()("20 cups under $20").product.name, "Night Shift");
assert.equal(conversation()("What can I get for $5?").product, null);
assert.match(conversation()("Tell me about Night Shift").text, /Brazil/);
assert.notEqual(
  conversation()("I like fruity coffee", [0]).product?.name,
  "Daybreak",
);
console.log("Guide checks passed");
if (!process.env.STAFF_KEY) process.exit(0);
const call = async (action, data = {}, staff = false, status = 200) => {
  let r = await fetch(
    "http://127.0.0.1:" + (process.env.PORT || 8793) + "/api/store",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(staff ? { authorization: "Bearer " + process.env.STAFF_KEY } : {}),
      },
      body: JSON.stringify({ action, method: "pickup", ...data }),
    },
  );
  assert.equal(r.status, status, action + " " + r.status);
  return r.json();
};
let id = crypto.randomUUID(),
  order = { id, cart: [2, 0, 0, 0, 0, 0, 0, 0], alias: "River", total: 1 };
await call("queue", {}, false, 403);
await call("buy", { ...order, cart: [-1, 0, 0, 0, 0, 0, 0, 0] }, false, 400);
await call("buy", { ...order, cart: Array(8).fill(0) }, false, 400);
await call("buy", { ...order, cart: [21, 0, 0, 0, 0, 0, 0, 0] }, false, 400);
assert.equal((await call("buy", order)).total, 28);
await call("buy", order);
await call("buy", { ...order, alias: "Other" }, false, 409);
assert.equal(
  (await call("queue", {}, true)).rows.filter((x) => x.id === id).length,
  1,
);
await call("next", { id, step: 0 }, false, 403);
await call("next", { id, step: 1 }, true, 409);
for (const step of [0, 1, 2]) {
  await call("next", { id, step }, true);
  assert.equal((await call("track", { id })).step, step + 1);
}
await call("next", { id, step: 3 }, true, 400);
await call("toggle", { sku: 0, sold: true }, true);
try {
  await call("buy", { ...order, id: crypto.randomUUID() }, false, 409);
} finally {
  await call("toggle", { sku: 0, sold: false }, true);
}
console.log(
  "Checkout, server pricing, identity, availability and queue checks passed",
);

const all = await call("buy", {
  ...order,
  id: crypto.randomUUID(),
  cart: Array(8).fill(1),
});
assert.equal(all.total, 144);
assert.equal(JSON.parse(all.items).length, 8);
await call("toggle", { sku: 7, sold: true }, true);
try {
  await call(
    "buy",
    { ...order, id: crypto.randomUUID(), cart: [0, 0, 0, 0, 0, 0, 0, 1] },
    false,
    409,
  );
} finally {
  await call("toggle", { sku: 7, sold: false }, true);
}
console.log("Eight-item order and last SKU passed");
const attempt = { ...order, id: crypto.randomUUID(), method: "demo-decline" };
await call("buy", attempt, false, 402);
assert.ok((await call("track", { id: attempt.id })).error);
await call("buy", { ...attempt, method: "unknown" }, false, 400);
const pay = { ...attempt, method: "demo-approve" };
const paid = await call("buy", pay);
assert.equal(paid.payment, "demo-paid");
assert.equal(paid.total, 28);
assert.deepEqual(await call("buy", pay), paid);
assert.equal((await call("track", { id: pay.id })).payment, "demo-paid");
const staff = (await call("queue", {}, true)).rows.filter(
  (r) => r.id === pay.id,
);
assert.equal(staff.length, 1);
assert.equal(staff[0].payment, "demo-paid");
assert.equal((await call("track", { id: order.id })).payment, "pickup");
console.log(
  "Mock approval, decline, retry, receipt, staff and pickup checks passed",
);
