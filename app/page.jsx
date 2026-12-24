"use client";
import { useState as state, useEffect, useRef } from "react";
import {
  Heart,
  ShoppingBag,
  Sun,
  MessageCircle,
  Store,
  ReceiptText,
  X,
  Plus,
  Minus,
  SlidersHorizontal,
  CreditCard,
  CircleCheck,
} from "lucide-react";
import { products as P } from "../lib/coffee";
import Guide from "./guide";
import CoffeeSchool from "./coffee-school";
const names = ["Received", "Preparing", "Ready", "Collected"],
  zero = P.map(() => 0);
const drinks = [
  "a latte in a forest green cup",
  "a heart-topped latte and almonds",
  "an espresso in black porcelain",
  "an iced coffee and a fresh apricot",
  "a double espresso with cloves",
  "a cappuccino with apple and hazelnuts",
  "an iced coffee and blueberries",
  "an espresso with dark chocolate",
];
function Art({ i, fav, toggle }) {
  const product = P[i];
  return (
    <div className="art">
      <img
        src={
          "/coffees/" + product.name.toLowerCase().replaceAll(" ", "-") + ".jpg"
        }
        alt={product.name + " whole beans beside " + drinks[i]}
        width={619}
        height={619}
        loading={i < 4 ? "eager" : "lazy"}
      />
      <button
        className="heart"
        aria-label={"Save " + P[i].name}
        aria-pressed={fav}
        onClick={toggle}
      >
        <Heart size={20} fill={fav ? "currentColor" : "none"} />
      </button>
    </div>
  );
}
export async function api(action, data = {}, key = "") {
  const res = await fetch("/api/store", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(key ? { Authorization: "Bearer " + key } : {}),
    },
    body: JSON.stringify({ action, ...data }),
  });
  const r = await res
    .json()
    .catch(() => ({ error: "Store unavailable. Please reload." }));
  if (r.error || !res.ok) throw Error(r.error || "Request failed");
  return r;
}
function read(k, f) {
  try {
    return JSON.parse(localStorage.getItem("fw:" + k)) ?? f;
  } catch {
    return f;
  }
}
function save(k, v) {
  try {
    localStorage.setItem("fw:" + k, JSON.stringify(v));
  } catch {}
}
export default function Shop() {
  const [cart, C] = state(zero),
    [fav, F] = state([]),
    [panel, D] = state(""),
    [roast, R] = state("All"),
    [ix, I] = state(0),
    [out, O] = state([]),
    [alias, A] = state(""),
    [receipt, T] = state(null),
    [err, E] = state(""),
    [method, setMethod] = state("demo-approve"),
    [busy, B] = state(false),
    [key, K] = state(""),
    [queue, Q] = state(null),
    [filter, L] = state("All"),
    [offline, N] = state(false),
    [history, H] = state([]);
  const dialog = useRef(),
    lock = useRef(false),
    id = useRef(null);
  const stock = () =>
    api("stock")
      .then(O)
      .catch(() => {});
  useEffect(() => {
    const prior = read("cart", zero);
    C(zero.map((_, i) => prior[i] ?? 0));
    F(read("favorites", []));
    H(read("history", []));
    id.current = read("id", null);
    const params = new URLSearchParams(location.search);
    if (P.map((_, i) => String(i)).includes(params.get("pick"))) {
      I(Number(params.get("pick")));
      D("Coffee details");
    } else if (params.get("orders") === "1") D("Orders");
    const net = () => {
      N(!navigator.onLine);
      if (navigator.onLine) stock();
    };
    net();
    window.addEventListener("online", net);
    window.addEventListener("offline", net);
    if ("serviceWorker" in navigator)
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    return () => {
      window.removeEventListener("online", net);
      window.removeEventListener("offline", net);
    };
  }, []);
  useEffect(() => {
    if (panel) {
      dialog.current.showModal();
      dialog.current.querySelector(".panel")?.scrollTo(0, 0);
    } else dialog.current.close();
  }, [panel]);
  function open(s) {
    if (lock.current && !s) return;
    E("");
    D(s);
    if (s === "Basket") stock();
    if (s === "Staff" && key) admin("queue");
  }
  function change(i, n, show = false) {
    const next = cart.map((v, j) =>
      j === i ? Math.max(0, Math.min(20, v + n)) : v,
    );
    C(next);
    save("cart", next);
    id.current = null;
    save("id", null);
    if (show) open("Basket");
  }
  function favorite(i) {
    const list = fav.includes(i) ? fav.filter((j) => i !== j) : [...fav, i];
    F(list);
    save("favorites", list);
  }
  async function run(fn) {
    if (lock.current) return;
    lock.current = true;
    B(true);
    E("");
    try {
      await fn();
    } catch (e) {
      E(e.message);
      stock();
    } finally {
      lock.current = false;
      B(false);
    }
  }
  function buy(e) {
    e.preventDefault();
    run(async () => {
      id.current ??= crypto.randomUUID();
      save("id", id.current);
      const r = await api("buy", { cart, alias, method, id: id.current });
      const list = [r.id, ...history.filter((x) => x !== r.id)].slice(0, 10);
      H(list);
      save("history", list);
      T(r);
      C(zero);
      save("cart", zero);
      save("id", null);
      id.current = null;
      A("");
      open("Pickup");
    });
  }
  function track(id) {
    run(async () => {
      T(await api("track", { id }));
      open("Pickup");
    });
  }
  function admin(action, data = {}, token = key) {
    run(async () => {
      const res = await api(action, data, token);
      K(token);
      Q(res.rows);
      O(res.stock);
    });
  }
  const count = cart.reduce((a, n) => a + n, 0),
    total = P.reduce((a, p, i) => a + p.price * cart[i], 0);
  const art = (i) => (
    <Art i={i} fav={fav.includes(i)} toggle={() => favorite(i)} />
  );
  const add = (i) => (
    <button
      className="outline"
      disabled={out.includes(i) || cart[i] >= 20}
      onClick={() => change(i, 1, true)}
    >
      {out.includes(i)
        ? "Sold out"
        : cart[i] >= 20
          ? "Basket limit reached"
          : "Add to basket"}{" "}
      <Plus size={17} />
    </button>
  );
  const lines = (r) =>
    JSON.parse(r.items).map((x) => (
      <div className="row" key={x.name}>
        <span>
          {x.qty} × {x.name}
        </span>
        <b>${x.price * x.qty}</b>
      </div>
    ));
  const p = P[ix],
    controls = (
      <>
        <button onClick={() => open("Saved")}>
          <Heart size={20} />
          Saved{fav.length ? " (" + fav.length + ")" : ""}
        </button>
        <button onClick={() => open("Orders")}>
          <ReceiptText size={20} />
          Orders
        </button>
      </>
    );
  return (
    <>
      <nav>
        <a href="#" className="brand">
          <Sun size={35} strokeWidth={2.5} />
          Fieldwork
        </a>
        <div className="line hide">
          <a href="#shop">Shop coffee</a>
          <a href="#pickup">Pickup</a>
          <a href="#learn">Coffee 101</a>
        </div>
        <div className="line">
          <div className="line hide">{controls}</div>
          <button className="pill" onClick={() => open("Basket")}>
            <ShoppingBag size={18} />
            Basket ({count})
          </button>
        </div>
      </nav>
      {offline && (
        <div className="notice">
          Offline · Browse saved coffees. Connect to check availability or place
          an order.
        </div>
      )}
      <main>
        <div className="hero">
          <div className="copy">
            <div className="eyebrow">Fieldwork Coffee Roasters</div>
            <h1>
              Find your
              <br />
              <em>daily brew.</em>
            </h1>
            <p>
              Eight single-origin coffees, from bright and fruity to deep and
              chocolatey. Pick up a bag for your next cup.
            </p>
            <div className="line">
              <a className="solid" href="#shop">
                Shop coffee
              </a>
              <button className="link" onClick={() => open("Brew Guide")}>
                Help me choose
              </button>
            </div>
          </div>
          <div className="photo">
            <img
              alt="A cream Daybreak bag with a forest green cup of latte on a sunlit orange counter"
              src="/daybreak.jpg"
            />
          </div>
        </div>
        <a href="#learn" className="learnShortcut">
          Coffee 101 · Origins, brewing &amp; tasting
        </a>
        <section className="shop" id="shop">
          <div className="row">
            <h2>Our coffees</h2>
            <div className="tabs">
              {["All", "Light", "Medium", "Dark"].map((x) => (
                <button
                  key={x}
                  aria-pressed={roast === x}
                  className={roast === x ? "on" : ""}
                  onClick={() => R(x)}
                >
                  {x}
                </button>
              ))}
            </div>
          </div>
          <div className="cards" data-roast={roast}>
            {P.map(
              (p, i) =>
                (roast === "All" || roast === p.roast) && (
                  <article key={i}>
                    {art(i)}
                    <div className="row">
                      <h3>
                        <button
                          style={{ padding: 0, letterSpacing: "inherit" }}
                          onClick={() => {
                            I(i);
                            open("Coffee details");
                          }}
                        >
                          {p.name}
                        </button>
                      </h3>
                      <b>${p.price}</b>
                    </div>
                    <p>
                      {p.origin} · {p.roast} roast · {p.grams} g<br />
                      {p.notes}
                    </p>
                    {add(i)}
                  </article>
                ),
            )}
          </div>
        </section>
        <CoffeeSchool
          showCoffee={(name) => {
            I(P.findIndex((p) => p.name === name));
            open("Coffee details");
          }}
        />
        <div className="info" id="pickup">
          <h3>Pickup at Fieldwork</h3>
          <p>
            This is a portfolio demo. Reserve whole beans with a fictional name,
            then follow your order here. No real pickup or payment.
          </p>
        </div>
      </main>
      <footer>
        <b>Fieldwork Coffee Roasters</b>
        <button onClick={() => open("Staff")}>
          <SlidersHorizontal size={18} /> Staff
        </button>
        <button onClick={() => open("Install")}>Install app</button>
        <span />
      </footer>
      <button className="guide pill" onClick={() => open("Brew Guide")}>
        <MessageCircle />
        Brew Guide
      </button>
      <div className="mobile">
        <a href="#shop">
          <Store size={20} />
          Shop
        </a>
        {controls}
        <button onClick={() => open("Brew Guide")}>
          <MessageCircle size={20} />
          Guide
        </button>
        <button onClick={() => open("Basket")}>
          <ShoppingBag size={20} />
          Bag ({count})
        </button>
      </div>
      <dialog
        ref={dialog}
        aria-label={panel}
        onCancel={(e) => {
          e.preventDefault();
          open("");
        }}
        className={panel === "Staff" ? "wide" : ""}
      >
        <div className="head row">
          <h3>{panel}</h3>
          <button disabled={busy} aria-label="Close" onClick={() => open("")}>
            <X />
          </button>
        </div>
        {err && (
          <div role="alert" className="notice">
            {err}
          </div>
        )}
        {panel === "Brew Guide" ? (
          <Guide {...{ out, cart, change }} />
        ) : (
          <div className="panel">
            {panel === "Install" && (
              <p>
                Open this site in Safari on iPhone or Chrome on Android. From
                Share or the browser menu choose Add to Home Screen or Install
                app. Open it online once before browsing offline.
              </p>
            )}
            {panel === "Coffee details" && (
              <div className="stack">
                {art(ix)}
                <h3>
                  {p.name} · ${p.price}
                </h3>
                <p>
                  {p.origin} · {p.grams} g · {p.roast} roast
                </p>
                <p>
                  {p.description} Try it with {p.method.toLowerCase()}.
                </p>
                {add(ix)}
              </div>
            )}
            {panel === "Saved" &&
              (fav.length ? (
                fav.map((i) => (
                  <div key={i} className="item stack">
                    {art(i)}
                    <b>
                      {P[i].name} · ${P[i].price}
                    </b>
                    {add(i)}
                  </div>
                ))
              ) : (
                <p>Tap a heart to save a coffee on this device.</p>
              ))}
            {panel === "Basket" &&
              (count ? (
                <form
                  className="stack"
                  onSubmit={(e) => {
                    e.preventDefault();
                    setMethod("demo-approve");
                    open("Checkout");
                  }}
                >
                  {P.map(
                    (p, i) =>
                      cart[i] > 0 && (
                        <div key={i} className="item">
                          <div className="row">
                            <b>{p.name}</b>
                            <b>${cart[i] * p.price}</b>
                          </div>
                          <div className="row">
                            <span>
                              {out.includes(i)
                                ? "Sold out · remove"
                                : p.grams + " g per bag"}
                            </span>
                            <div className="line">
                              <button
                                type="button"
                                aria-label={"Remove one " + p.name}
                                disabled={busy}
                                onClick={() => change(i, -1)}
                              >
                                <Minus size={17} />
                              </button>
                              {cart[i]}
                              <button
                                type="button"
                                aria-label={"Add one " + p.name}
                                disabled={busy || cart[i] >= 20}
                                onClick={() => change(i, 1)}
                              >
                                <Plus size={17} />
                              </button>
                            </div>
                          </div>
                        </div>
                      ),
                  )}
                  <div className="row">
                    <b>Basket total</b>
                    <h3>${total}</h3>
                  </div>
                  <div className="note">
                    Demo only · No charge or real pickup. Use a nickname staff
                    can call out. No address needed. Your receipt stays on this
                    device.
                  </div>
                  <label>
                    Name for pickup
                    <input
                      required
                      maxLength={32}
                      value={alias}
                      placeholder="e.g. River"
                      disabled={busy}
                      onChange={(e) => A(e.target.value)}
                    />
                  </label>
                  <button
                    className="solid"
                    disabled={
                      busy ||
                      offline ||
                      out.some((i) => cart[i]) ||
                      !alias.trim()
                    }
                  >
                    Continue to checkout · ${total}
                  </button>
                  <button type="button" onClick={() => open("")}>
                    Continue shopping
                  </button>
                </form>
              ) : (
                <p>Your basket is empty.</p>
              ))}
            {panel === "Checkout" && (
              <form className="stack" onSubmit={buy}>
                <div className="row">
                  <strong>Pickup for {alias}</strong>
                  <button
                    className="link"
                    type="button"
                    disabled={busy}
                    onClick={() => open("Basket")}
                  >
                    Edit basket
                  </button>
                </div>
                {P.map(
                  (p, i) =>
                    cart[i] > 0 && (
                      <div className="row" key={p.name}>
                        <span>
                          {cart[i]} × {p.name}
                        </span>
                        <span>${cart[i] * p.price}</span>
                      </div>
                    ),
                )}
                <div className="row paymentTotal">
                  <b>Total · USD</b>
                  <h3>${total}</h3>
                </div>
                <fieldset className="choices">
                  <legend>Payment method</legend>
                  {[
                    [
                      "demo-approve",
                      "Test card •••• 4242",
                      "Simulate approval",
                    ],
                    ["demo-decline", "Test card •••• 0002", "Simulate decline"],
                    [
                      "pickup",
                      "Pay at pickup",
                      "Reserve without online payment",
                    ],
                  ].map(([value, title, caption]) => (
                    <label className="payOption" key={value}>
                      <input
                        type="radio"
                        name="method"
                        disabled={busy}
                        checked={method === value}
                        onChange={() => {
                          setMethod(value);
                          E("");
                        }}
                      />
                      <span>
                        <b>{title}</b>
                        <br />
                        <small>{caption}</small>
                      </span>
                      {value === "pickup" ? <Store /> : <CreditCard />}
                    </label>
                  ))}
                </fieldset>
                <div className="note">
                  Demo checkout only. No real money, card details or pickup
                  required.
                </div>
                <button
                  className="solid"
                  disabled={busy || offline || out.some((i) => cart[i])}
                >
                  {busy
                    ? "Processing…"
                    : method === "pickup"
                      ? "Reserve for pickup"
                      : "Simulate payment · $" + total}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => open("Basket")}
                >
                  Cancel and return to basket
                </button>
              </form>
            )}
            {panel === "Orders" &&
              (history.length ? (
                history.map((x) => (
                  <div className="row item" key={x}>
                    <b>#{x.slice(0, 8)}</b>
                    <button className="outline" onClick={() => track(x)}>
                      View receipt
                    </button>
                  </div>
                ))
              ) : (
                <p>No demo orders on this device yet.</p>
              ))}
            {panel === "Pickup" && receipt && (
              <div className="stack">
                <span>
                  Demo order #{receipt.id.slice(0, 8)} · {receipt.alias}
                </span>
                <h3>{names[receipt.step]}</h3>
                <progress
                  style={{ width: "100%", accentColor: "#164331" }}
                  value={receipt.step + 1}
                  max="4"
                />
                {lines(receipt)}
                <b>Total · ${receipt.total}</b>
                <div className="paymentResult">
                  {receipt.payment === "demo-paid" ? (
                    <>
                      <CircleCheck />{" "}
                      <span>
                        <b>Demo payment approved</b>
                        <br />
                        <small>
                          Test card •••• 4242 · USD ${receipt.total}
                        </small>
                      </span>
                    </>
                  ) : (
                    <>
                      <Store />
                      Pay at pickup · Demo
                    </>
                  )}
                </div>
                <p>
                  No payment taken. This simulated order is available under
                  Orders.
                </p>
                <button
                  className="outline"
                  disabled={busy}
                  onClick={() => track(receipt.id)}
                >
                  Refresh status
                </button>
              </div>
            )}
            {panel === "Staff" &&
              (!queue ? (
                <form
                  className="stack"
                  onSubmit={(e) => {
                    e.preventDefault();
                    admin("queue", {}, e.target.elements.token.value.trim());
                  }}
                >
                  <label>
                    Staff access key
                    <input
                      name="token"
                      type="password"
                      required
                      autoComplete="off"
                    />
                  </label>
                  <button disabled={busy} className="solid">
                    Open queue
                  </button>
                </form>
              ) : (
                <div className="stack">
                  <div className="row">
                    <b>
                      {queue.filter((r) => r.step < 3).length} active · $
                      {queue.reduce((a, r) => r.total + a, 0)} demo value
                    </b>
                    <button className="link" onClick={() => admin("queue")}>
                      Refresh
                    </button>
                    <button
                      className="link"
                      disabled={busy}
                      onClick={() => {
                        Q(null);
                        K("");
                        L("All");
                      }}
                    >
                      Sign out
                    </button>
                  </div>
                  <b>Availability · select to toggle</b>
                  <div className="tabs">
                    {P.map((p, i) => (
                      <button
                        key={i}
                        disabled={busy}
                        onClick={() =>
                          admin("toggle", { sku: i, sold: !out.includes(i) })
                        }
                      >
                        {p.name} · {out.includes(i) ? "Sold out" : "In stock"}
                      </button>
                    ))}
                  </div>
                  <h3>Order queue</h3>
                  <div className="tabs">
                    {["All", ...names].map((n) => (
                      <button
                        key={n}
                        className={filter === n ? "on" : ""}
                        onClick={() => L(n)}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                  {!queue.some(
                    (r) => filter === "All" || names[r.step] === filter,
                  ) && <p>No matching orders.</p>}
                  {queue
                    .filter((r) => filter === "All" || names[r.step] === filter)
                    .map((r) => (
                      <div key={r.id} className="staffcard stack">
                        <div className="row">
                          <b>
                            {r.alias} · #{r.id.slice(0, 8)}
                          </b>
                          <span className="tag">{names[r.step]}</span>
                        </div>
                        <small>{new Date(r.created).toLocaleString()}</small>
                        {lines(r)}
                        <b>
                          {r.payment === "demo-paid"
                            ? "Paid · simulated"
                            : "Pay at pickup · demo"}
                        </b>
                        <div className="row">
                          <b>${r.total}</b>
                          {r.step < 3 && (
                            <button
                              disabled={busy}
                              className="pill"
                              onClick={() =>
                                admin("next", { id: r.id, step: r.step })
                              }
                            >
                              Mark {names[r.step + 1].toLowerCase()}
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                </div>
              ))}
          </div>
        )}
      </dialog>
    </>
  );
}
