/* MedCom Global — clickable Android app preview. Mock data only. */
(() => {
"use strict";

/* ---------------- utils ---------------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const ic = (n, cls = "") => `<span class="ms ${cls}" aria-hidden="true">${n}</span>`;
const inr = n => "₹" + Math.round(n).toLocaleString("en-IN");
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ord = n => n + (["th", "st", "nd", "rd"][(n % 100 - 20) % 10] || ["th", "st", "nd", "rd"][n % 100] || "th");
const pct = b => Math.round((1 - b.price / b.mrp) * 100);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const DAY = 864e5;
const fmtDate = (t, o = { weekday: "short", day: "numeric", month: "short" }) => new Date(t).toLocaleDateString("en-IN", o);
const fmtTime = t => new Date(t).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
const ago = t => { const m = Math.round((Date.now() - t) / 6e4); if (m < 60) return m <= 1 ? "Just now" : m + " min ago"; const h = Math.round(m / 60); if (h < 24) return h + " h ago"; const d = Math.round(h / 24); return d === 1 ? "Yesterday" : d + " days ago"; };

const store = {
  get(k, d) { try { const v = localStorage.getItem("mc_" + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem("mc_" + k, JSON.stringify(v)); } catch {} },
};

const LOGO = `<svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="16" fill="#006A6A"/><path d="M14 20c6-3 12-3 18 1v26c-6-4-12-4-18-1z" fill="#fff"/><path d="M50 20c-6-3-12-3-18 1v26c6-4 12-4 18-1z" fill="#D8F3F1"/><rect x="40" y="9" width="6" height="16" rx="2" fill="#F5B02E"/><rect x="35" y="14" width="16" height="6" rx="2" fill="#F5B02E"/></svg>`;
const GOOGLE = `<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>`;

/* ---------------- state ---------------- */
const DEFAULT_ADDR = [
  { id: "a1", label: "Hostel", name: "Aarav Sharma", phone: "9876543210", line: "Room 214, Hostel Block C, Medical College Campus", city: "New Delhi", state: "Delhi", pin: "110002" },
  { id: "a2", label: "Home", name: "Aarav Sharma", phone: "9876543210", line: "B-42, Sector 15, Near Central Park", city: "Jaipur", state: "Rajasthan", pin: "302017" },
];
const S = {
  auth: store.get("auth", null),
  cart: store.get("cart", []),
  wish: store.get("wish", []),
  orders: store.get("orders", []),
  addr: store.get("addr", DEFAULT_ADDR),
  selAddr: store.get("selAddr", "a1"),
  coupon: store.get("coupon", null),
  pin: store.get("pin", ""),
  read: store.get("read", []),
  recent: store.get("recent", ["Anatomy", "Pharmacology"]),
};
const save = (...ks) => ks.forEach(k => store.set(k, S[k]));
let D = { books: [], categories: [], banners: [], orders: [], notifications: [] };
const book = id => D.books.find(b => b.id === id);
const cat = id => D.categories.find(c => c.id === id);

const COUPONS = {
  MEDCOM10: { label: "10% off your order", calc: sub => Math.min(Math.round(sub * .1), 500) },
  FIRST100: { label: "₹100 off on first order", calc: sub => (sub >= 499 ? 100 : 0), min: 499 },
};
const cartCount = () => S.cart.reduce((a, c) => a + c.qty, 0);
const nItems = n => `${n} ${n === 1 ? "item" : "items"}`;
function totals() {
  const items = S.cart.map(c => ({ ...c, b: book(c.id) })).filter(c => c.b);
  const mrp = items.reduce((a, c) => a + c.b.mrp * c.qty, 0);
  const sub = items.reduce((a, c) => a + c.b.price * c.qty, 0);
  const cp = S.coupon && COUPONS[S.coupon] ? COUPONS[S.coupon].calc(sub) : 0;
  const ship = sub === 0 || sub - cp >= 999 ? 0 : 49;
  return { items, mrp, sub, disc: mrp - sub, cp, ship, total: sub - cp + ship, save: mrp - sub + cp + (ship ? 0 : 0) };
}

/* ----- order status (demo: placed orders advance one step every 20 s) ----- */
const STEPS = ["Placed", "Packed", "Shipped", "Out for delivery", "Delivered"];
const STEP_IC = ["receipt_long", "inventory_2", "local_shipping", "two_wheeler", "home"];
function allOrders() {
  const seed = D.orders.map(o => ({ ...o, placedAt: Date.now() - o.daysAgo * DAY - 3 * 3600e3, seeded: true }));
  return [...S.orders, ...seed];
}
function orderStep(o) {
  if (o.cancelled) return -1;
  if (o.seeded) return o.status;
  return Math.min(4, Math.floor((Date.now() - o.placedAt) / 20000));
}
function stepTime(o, i) {
  if (o.seeded) { const span = o.status === 4 ? 4 : 1.2; return o.placedAt + (i / 4) * span * DAY * (o.status === 4 ? 1 : .8); }
  return o.placedAt + i * 20000;
}
const orderTotal = o => o.total ?? o.items.reduce((a, it) => a + (book(it.id)?.price || 0) * it.qty, 0);
const eta = (from, pin) => { const d = /^11/.test(pin || "") ? 2 : /^[1-4]/.test(pin || "") ? 4 : 6; let t = from + d * DAY; if (new Date(t).getDay() === 0) t += DAY; return t; };

/* ---------------- DOM shell ---------------- */
const app = $("#app"), stage = $("#stage"), navbar = $("#navbar"), snackEl = $("#snack");
const isPhone = () => matchMedia("(max-width:520px),(pointer:coarse) and (max-width:900px)").matches;
document.body.classList.toggle("phone", isPhone());

/* ripple */
app.addEventListener("pointerdown", e => {
  const t = e.target.closest(".rip,.btn,.chip,.icon-btn,.nav-item,.list-row");
  if (!t || reduce) return;
  const r = t.getBoundingClientRect(), s = Math.max(r.width, r.height) * 2.2;
  const sp = document.createElement("span"); sp.className = "ripple";
  sp.style.cssText = `width:${s}px;height:${s}px;left:${e.clientX - r.left - s / 2}px;top:${e.clientY - r.top - s / 2}px`;
  if (getComputedStyle(t).position === "static") t.style.position = "relative";
  t.style.overflow = "hidden"; t.appendChild(sp); setTimeout(() => sp.remove(), 520);
});

/* snackbar */
let snackT;
function snack(msg, action) {
  clearTimeout(snackT);
  const ab = $(".screen.current .actionbar"), bottom = app.getBoundingClientRect().bottom;
  const off = ab ? bottom - ab.getBoundingClientRect().top + 8 : !navbar.classList.contains("hidden") ? bottom - navbar.getBoundingClientRect().top + 8 : 16;
  snackEl.style.setProperty("--sb-off", off + "px");
  snackEl.innerHTML = `<span>${esc(msg)}</span>${action ? `<button type="button">${esc(action.label)}</button>` : ""}`;
  if (action) snackEl.querySelector("button").onclick = () => { hideSnack(); action.fn(); };
  requestAnimationFrame(() => snackEl.classList.add("show"));
  snackT = setTimeout(hideSnack, action ? 4000 : 2600);
}
const hideSnack = () => snackEl.classList.remove("show");

/* bottom sheet */
function sheet({ title, body, foot, mount, onClose }) {
  const scrim = document.createElement("div"); scrim.className = "scrim";
  const el = document.createElement("section"); el.className = "sheet"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", title || "Sheet");
  el.innerHTML = `<div class="handle" aria-hidden="true"><i></i></div>${title ? `<div class="sh-h"><h2 class="title-l">${title}</h2><button class="icon-btn" data-x aria-label="Close">${ic("close")}</button></div>` : ""}<div class="sh-b">${body}</div>${foot ? `<div class="sh-f">${foot}</div>` : ""}`;
  app.append(scrim, el);
  requestAnimationFrame(() => { scrim.classList.add("show"); el.classList.add("show"); });
  let closed = false;
  const close = () => { if (closed) return; closed = true; scrim.classList.remove("show"); el.classList.remove("show"); setTimeout(() => { scrim.remove(); el.remove(); }, 400); onClose && onClose(); document.removeEventListener("keydown", key); };
  const key = e => e.key === "Escape" && close();
  document.addEventListener("keydown", key);
  scrim.onclick = close; el.querySelector("[data-x]")?.addEventListener("click", close);
  // drag to dismiss
  const h = el.querySelector(".handle"); let y0 = null, dy = 0;
  h.addEventListener("pointerdown", e => { y0 = e.clientY; h.setPointerCapture(e.pointerId); el.style.transition = "none"; });
  h.addEventListener("pointermove", e => { if (y0 == null) return; dy = Math.max(0, e.clientY - y0); el.style.transform = `translateY(${dy}px)`; });
  h.addEventListener("pointerup", () => { el.style.transition = ""; el.style.transform = ""; if (dy > 90) close(); y0 = null; dy = 0; });
  mount && mount(el, close);
  el.tabIndex = -1; setTimeout(() => (el.querySelector("input:not([type=checkbox]):not([type=radio])") || el).focus({ preventScroll: true }), 420);
  return close;
}

/* dialog */
function dialog({ title, text, ok = "OK", cancel = "Cancel", danger }) {
  return new Promise(res => {
    const scrim = document.createElement("div"); scrim.className = "scrim";
    const d = document.createElement("div"); d.className = "dialog"; d.setAttribute("role", "alertdialog");
    d.innerHTML = `<h3>${title}</h3><p>${text}</p><div class="acts"><button class="btn text" data-c>${cancel}</button><button class="btn text" data-o style="${danger ? "color:var(--error)" : ""}">${ok}</button></div>`;
    app.append(scrim, d); requestAnimationFrame(() => { scrim.classList.add("show"); d.classList.add("show"); });
    const end = v => { scrim.classList.remove("show"); d.classList.remove("show"); setTimeout(() => { scrim.remove(); d.remove(); }, 250); res(v); };
    scrim.onclick = () => end(false); d.querySelector("[data-c]").onclick = () => end(false); d.querySelector("[data-o]").onclick = () => end(true);
    d.querySelector("[data-o]").focus();
  });
}

/* ---------------- shared components ---------------- */
function cover(b, extra = "") {
  const c = b.cover;
  return `<div class="cover m-${c.motif} ${extra}" style="--c1:${c.c1};--c2:${c.c2}" role="img" aria-label="Cover of ${esc(b.title)}">
    <span class="cv-pub">${esc(b.publisher.split(" ")[0])}</span>
    <span class="cv-title">${esc(b.title)}</span>
    <span class="cv-ed">${b.edition}<sup>${ord(b.edition).replace(/\d+/, "")}</sup></span>
    <span class="cv-auth">${esc(b.author)}</span></div>`;
}
const isWish = id => S.wish.includes(id);
const heartBtn = (id, cls = "") => `<button class="icon-btn heart ${cls} ${isWish(id) ? "on" : ""}" data-wish="${id}" aria-label="${isWish(id) ? "Remove from" : "Save to"} wishlist" aria-pressed="${isWish(id)}">${ic("favorite", isWish(id) ? "fill" : "")}</button>`;
function priceHTML(b) {
  return `<div class="price tnum"><b>${inr(b.price)}</b><s>${inr(b.mrp)}</s><span class="off">${pct(b)}% off</span></div>`;
}
function card(b) {
  return `<article class="bcard">
    <a class="cv-wrap rip" href="#/book/${b.id}" aria-label="${esc(b.title)}">${cover(b)}</a>
    ${heartBtn(b.id)}
    <h3>${esc(b.title)}</h3><div class="au">${esc(b.author)}</div>
    ${b.stock ? priceHTML(b) : `<div class="price tnum"><b>${inr(b.price)}</b></div><span class="oos">Out of stock</span>`}
  </article>`;
}
function litem(b) {
  const inCart = S.cart.some(c => c.id === b.id);
  return `<div class="litem">
    <a href="#/book/${b.id}" class="rip" style="border-radius:4px" aria-label="${esc(b.title)}">${cover(b)}</a>
    <div class="info">
      <a href="#/book/${b.id}"><h3>${esc(b.title)}</h3></a>
      <span class="meta">${esc(b.author)} · ${ord(b.edition)} ed. ${b.year}</span>
      <span class="meta">${esc(b.publisher)}</span>
      <div class="row">${b.stock ? priceHTML(b) : `<span class="oos">Out of stock</span>`}
        ${b.stock ? `<button class="btn ${inCart ? "tonal" : "outlined"} add-mini" data-add="${b.id}">${inCart ? ic("check") + "Added" : "Add"}</button>` : ""}</div>
    </div></div>`;
}
const skCard = () => `<div><div class="sk" style="aspect-ratio:3/4.1;border-radius:12px"></div><div class="sk" style="height:14px;margin-top:10px;width:90%"></div><div class="sk" style="height:12px;margin-top:6px;width:60%"></div><div class="sk" style="height:16px;margin-top:10px;width:50%"></div></div>`;
function emptyState(icon, title, text, btn) {
  return `<div class="empty"><div class="em-ic">${ic(icon)}</div><h2 class="title-l">${title}</h2><p class="body-m muted">${text}</p>${btn ? `<a class="btn filled" href="#${btn[1]}">${btn[0]}</a>` : ""}</div>`;
}
const topbar = (title, { back = true, actions = "", cls = "" } = {}) =>
  `<header class="topbar ${back ? "" : "lead"} ${cls}">${back ? `<button class="icon-btn" data-back aria-label="Back">${ic("arrow_back")}</button>` : ""}<h1 class="t title-l">${title}</h1>${actions}</header>`;
const cartBtn = () => { const n = cartCount(); return `<a class="icon-btn" href="#/cart" aria-label="Cart, ${n} items">${ic("shopping_cart")}${n ? `<span class="badge">${n}</span>` : ""}</a>`; };

function updateBadges() {
  const n = cartCount();
  $$(".nav-item[data-tab=cart] .badge").forEach(e => e.remove());
  if (n) $(".nav-item[data-tab=cart] .nav-ic").insertAdjacentHTML("beforeend", `<span class="badge">${n}</span>`);
  $$('a.icon-btn[href="#/cart"]').forEach(a => a.outerHTML = cartBtn());
}

/* cart + wishlist actions */
function addToCart(id, qty = 1) {
  const c = S.cart.find(x => x.id === id);
  if (c) c.qty = Math.min(10, c.qty + qty); else S.cart.push({ id, qty });
  save("cart"); updateBadges();
  $$(`[data-add="${id}"]`).forEach(b => { b.className = "btn tonal add-mini"; b.innerHTML = ic("check") + "Added"; });
  snack("Added to cart", { label: "View cart", fn: () => go("/cart") });
}
function toggleWish(id) {
  const on = !isWish(id);
  S.wish = on ? [id, ...S.wish] : S.wish.filter(x => x !== id); save("wish");
  $$(`[data-wish="${id}"]`).forEach(b => { b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); b.innerHTML = ic("favorite", on ? "fill" : ""); if (on && !reduce) b.animate([{ transform: "scale(.6)" }, { transform: "scale(1.2)" }, { transform: "scale(1)" }], { duration: 380, easing: "cubic-bezier(.2,0,0,1)" }); });
  snack(on ? "Saved to wishlist" : "Removed from wishlist", on ? { label: "View", fn: () => go("/wishlist") } : { label: "Undo", fn: () => toggleWish(id) });
  if (cur.path === "/wishlist" && !on) setTimeout(() => render(true), 250);
}

/* delegated clicks */
app.addEventListener("click", e => {
  const t = e.target.closest("[data-back],[data-wish],[data-add],[data-go]");
  if (!t) return;
  if (t.dataset.back !== undefined) { e.preventDefault(); back(); }
  else if (t.dataset.wish) { e.preventDefault(); e.stopPropagation(); toggleWish(t.dataset.wish); }
  else if (t.dataset.add) { e.preventDefault(); if (!t.textContent.includes("Added")) addToCart(t.dataset.add); else go("/cart"); }
  else if (t.dataset.go) { e.preventDefault(); go(t.dataset.go); }
});

/* ---------------- router ---------------- */
let stack = [], pendingDir = null, cur = { path: "" }, timers = [];
const parse = () => { const h = location.hash.slice(1) || "/splash"; const [p, q = ""] = h.split("?"); return { path: p, q: new URLSearchParams(q), full: h }; };
function go(path, { replace = false, dir } = {}) {
  if (dir) pendingDir = dir;
  if (replace) { location.replace("#" + path); if (!dir) pendingDir = "fade"; }
  else location.hash = path;
}
function back() { if (stack.length > 1) history.back(); else go(TAB_ROUTES.includes(cur.path) && cur.path !== "/home" ? "/home" : "/home", { replace: true, dir: "back" }); }
const TAB_ROUTES = ["/home", "/categories", "/cart", "/orders", "/profile"];
const ROUTES = [];
const route = (re, fn, meta = {}) => ROUTES.push({ re, fn, meta });

function onRoute() {
  const r = parse();
  if (!["/splash", "/login", "/otp"].includes(r.path) && !S.auth) { go("/login", { replace: true }); return; }
  if (["/login", "/otp"].includes(r.path) && S.auth) { go("/home", { replace: true }); return; }
  const m = ROUTES.map(x => ({ x, m: r.path.match(x.re) })).find(o => o.m);
  if (!m) { go(S.auth ? "/home" : "/login", { replace: true }); return; }
  let dir;
  const tab = TAB_ROUTES.includes(r.path);
  if (pendingDir) {
    dir = pendingDir; pendingDir = null;
    if (tab) stack = [r.full];
    else if (dir === "fade") { if (stack.length) stack[stack.length - 1] = r.full; else stack = [r.full]; }
    else if (dir === "back") { stack.pop(); if (stack[stack.length - 1] !== r.full) stack.push(r.full); }
    else stack.push(r.full);
  }
  else if (cur.path && cur.path.startsWith("/success/") && !TAB_ROUTES.includes(r.path) && !r.path.startsWith("/order/")) { go("/home", { replace: true, dir: "back" }); return; }
  else if (stack.length > 1 && stack[stack.length - 2] === r.full) { dir = "back"; stack.pop(); }
  else if (tab) { dir = stack.length ? "fade" : "none"; stack = [r.full]; }
  else { dir = stack.length ? "fwd" : "none"; stack.push(r.full); }
  if (stack.length > 40) stack = stack.slice(-40);
  cur = { path: r.path, q: r.q, full: r.full, args: m.m.slice(1), meta: m.x.meta, fn: m.x.fn };
  render(false, dir);
}
function render(soft = false, dir = "none") {
  timers.forEach(clearTimeout); timers.forEach(clearInterval); timers = [];
  hideSnack();
  $$(".sheet,.scrim,.dialog").forEach(e => e.remove());
  const view = cur.fn(...cur.args, cur.q);
  const el = document.createElement("div");
  el.className = "screen" + (cur.meta.nav ? " with-nav" : "") + (view.cls ? " " + view.cls : "");
  el.innerHTML = view.html;
  const old = stage.querySelector(".screen.current");
  if (soft && old) { const sc = old.querySelector(".scroll")?.scrollTop || 0; old.replaceWith(el); el.classList.add("current"); const s = el.querySelector(".scroll"); if (s) s.scrollTop = sc; }
  else transition(el, old, reduce ? (old ? "fade" : "none") : dir);
  // nav bar
  navbar.classList.toggle("hidden", !cur.meta.nav);
  $$(".nav-item", navbar).forEach(n => { const on = n.dataset.tab === cur.meta.nav; n.classList.toggle("on", on); on ? n.setAttribute("aria-current", "page") : n.removeAttribute("aria-current"); });
  updateBadges();
  $(".statusbar")?.classList.toggle("on-dark", !!view.dark);
  // raise app bar on scroll
  const sc = el.querySelector(".scroll"), tb = el.querySelector(".topbar");
  if (sc && tb) sc.addEventListener("scroll", () => tb.classList.toggle("raised", sc.scrollTop > 4), { passive: true });
  view.mount && view.mount(el);
}
function transition(el, old, dir) {
  el.classList.add("current"); stage.appendChild(el);
  if (!old) return;
  old.classList.remove("current");
  if (dir === "none") { old.remove(); return; }
  const E = "cubic-bezier(.2,0,0,1)";
  if (dir === "fwd") {
    el.animate([{ transform: "translateX(28%)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 340, easing: E });
    old.animate([{ transform: "none", opacity: 1 }, { transform: "translateX(-12%)", opacity: 0 }], { duration: 260, easing: E, fill: "forwards" }).onfinish = () => old.remove();
  } else if (dir === "back") {
    old.classList.add("leaving");
    el.animate([{ transform: "translateX(-12%)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 320, easing: E });
    old.animate([{ transform: "none", opacity: 1 }, { transform: "translateX(28%)", opacity: 0 }], { duration: 260, easing: E, fill: "forwards" }).onfinish = () => old.remove();
  } else {
    old.classList.add("leaving");
    old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, easing: "linear", fill: "forwards" }).onfinish = () => old.remove();
    el.animate([{ opacity: 0, transform: "scale(.985)" }, { opacity: 0, offset: .3 }, { opacity: 1, transform: "none" }], { duration: 300, easing: E });
  }
}
const later = (fn, ms) => timers.push(setTimeout(fn, ms));
const every = (fn, ms) => timers.push(setInterval(fn, ms));
const loadedOnce = new Set();

/* ======================================================================
   SCREENS
   ====================================================================== */

/* ---- splash ---- */
route(/^\/splash$/, () => ({
  cls: "splash", dark: true,
  html: `<div class="mark">${LOGO}</div><div class="wm">MedCom <span>Global</span></div><div class="tag">Medical books, delivered to your hostel</div><div class="bar"><i></i></div>`,
  mount() { later(() => go(S.auth ? "/home" : "/login", { replace: true }), 1500); },
}));

/* ---- login ---- */
let pendingPhone = "";
route(/^\/login$/, () => {
  const fan = [D.books[0], D.books[15], D.books[2]].map(b => cover(b)).join("");
  return {
    dark: true,
    html: `<div class="scroll">
      <div class="login-art"><div class="brand">${LOGO}MedCom Global</div><div class="fan">${fan}</div></div>
      <div class="pad" style="padding-top:28px">
        <h1 class="headline-s">Sign in to continue</h1>
        <p class="body-m muted" style="margin-top:6px">We'll text a 6-digit code to your mobile number.</p>
        <form id="lf" novalidate style="margin-top:24px">
          <div class="field" id="pf"><span class="pre">+91</span><label for="ph">Mobile number</label><input id="ph" inputmode="numeric" autocomplete="tel-national" maxlength="10" aria-describedby="phh"></div>
          <p class="help" id="phh">Use any 10-digit number starting with 6–9 for this demo</p>
          <button class="btn filled block" id="getotp" style="margin-top:20px" disabled>Get OTP</button>
        </form>
        <div class="or" style="margin:24px 0">or</div>
        <button class="btn gbtn block" id="google">${GOOGLE}Continue with Google</button>
        <p class="body-s muted" style="text-align:center;margin:24px 8px 32px">By continuing you agree to our <a href="#/privacy" style="color:var(--primary);font-weight:600">Terms &amp; Privacy Policy</a></p>
      </div></div>`,
    mount(el) {
      const inp = $("#ph", el), f = $("#pf", el), btn = $("#getotp", el), help = $("#phh", el);
      const valid = v => /^[6-9]\d{9}$/.test(v);
      inp.value = pendingPhone; f.classList.toggle("has", !!inp.value); btn.disabled = !valid(inp.value);
      inp.addEventListener("input", () => { inp.value = inp.value.replace(/\D/g, "").slice(0, 10); f.classList.toggle("has", !!inp.value); f.classList.remove("err"); help.classList.remove("err"); help.textContent = "Use any 10-digit number starting with 6–9 for this demo"; btn.disabled = !valid(inp.value); });
      inp.addEventListener("blur", () => { if (inp.value && !valid(inp.value)) { f.classList.add("err"); help.classList.add("err"); help.textContent = "Enter a valid 10-digit Indian mobile number"; } });
      $("#lf", el).addEventListener("submit", async e => { e.preventDefault(); if (!valid(inp.value)) return; btn.classList.add("loading"); await sleep(650); pendingPhone = inp.value; go("/otp"); });
      $("#google", el).onclick = () => sheet({
        title: "Choose an account",
        body: `<p class="body-m muted" style="margin-bottom:8px">to continue to MedCom Global</p>
          <button class="list-row" data-acc style="padding:8px 0"><span class="avatar" style="width:40px;height:40px;font-size:1rem">A</span><span class="grow"><b class="title-s" style="display:block">Aarav Sharma</b><span class="body-s muted">aarav.demo@gmail.com</span></span></button>
          <button class="list-row" data-acc2 style="padding:8px 0">${ic("person_add")}<span class="grow body-m">Use another account</span></button>`,
        mount(s, close) {
          const done = async () => { close(); S.auth = { name: "Aarav Sharma", phone: "9876543210", email: "aarav.demo@gmail.com", via: "google" }; save("auth"); await sleep(250); go("/home", { replace: true }); later(() => snack("Signed in as Aarav Sharma"), 500); };
          s.querySelector("[data-acc]").onclick = done; s.querySelector("[data-acc2]").onclick = done;
        },
      });
    },
  };
});

/* ---- otp ---- */
route(/^\/otp$/, () => {
  if (!pendingPhone) pendingPhone = "9876543210";
  const masked = pendingPhone.replace(/^(\d{2})\d{5}(\d{3})$/, "$1xxxxx$2");
  return {
    html: `${topbar("")}
      <div class="scroll"><div class="pad">
        <h1 class="headline-s">Enter verification code</h1>
        <p class="body-m muted" style="margin-top:6px">Sent to +91 ${masked} · <button data-back style="color:var(--primary);font-weight:600;min-height:48px">Edit</button></p>
        <div class="otp" id="otp" role="group" aria-label="6-digit code" style="margin-top:20px">${Array.from({ length: 6 }, (_, i) => `<input inputmode="numeric" maxlength="1" aria-label="Digit ${i + 1}" ${i === 0 ? 'autocomplete="one-time-code"' : ""}>`).join("")}</div>
        <p class="help" id="oh" style="padding-left:0;margin-top:8px">Demo: any 6 digits will work</p>
        <button class="btn filled block" id="verify" style="margin-top:24px" disabled>Verify &amp; continue</button>
        <p class="body-m" style="text-align:center;margin-top:20px" id="resend"></p>
      </div></div>`,
    mount(el) {
      const ins = $$("#otp input", el), btn = $("#verify", el), box = $("#otp", el);
      const code = () => ins.map(i => i.value).join("");
      const check = () => { btn.disabled = code().length !== 6; if (code().length === 6) verify(); };
      ins.forEach((inp, i) => {
        inp.addEventListener("input", () => { const v = inp.value.replace(/\D/g, ""); if (v.length > 1) { v.split("").slice(0, 6 - i).forEach((d, k) => ins[i + k].value = d); ins[Math.min(5, i + v.length)].focus(); } else { inp.value = v; if (v && i < 5) ins[i + 1].focus(); } check(); });
        inp.addEventListener("keydown", e => { if (e.key === "Backspace" && !inp.value && i) { ins[i - 1].focus(); ins[i - 1].value = ""; check(); } });
      });
      setTimeout(() => ins[0].focus(), 350);
      let busy = false;
      async function verify() {
        if (busy) return; busy = true; btn.classList.add("loading"); await sleep(700);
        box.classList.add("ok"); await sleep(350);
        S.auth = { name: "Aarav Sharma", phone: pendingPhone, via: "phone" }; save("auth");
        go("/home", { replace: true }); later(() => snack("Phone verified. Welcome to MedCom!"), 450);
      }
      btn.onclick = verify;
      let n = 30; const rs = $("#resend", el);
      const tick = () => { rs.innerHTML = n > 0 ? `<span class="muted">Resend code in 0:${String(n).padStart(2, "0")}</span>` : `<button class="btn text" id="rs">Resend code</button>`; if (!n) $("#rs", el).onclick = () => { n = 30; snack("New code sent"); tick(); }; };
      tick(); every(() => { if (n > 0) { n--; tick(); } }, 1000);
    },
  };
});

/* ---- home ---- */
route(/^\/home$/, () => {
  const first = S.auth.name.split(" ")[0];
  const h = new Date().getHours();
  const greet = h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
  const a = S.addr.find(x => x.id === S.selAddr) || S.addr[0];
  const unread = D.notifications.filter(n => !S.read.includes(n.id)).length;
  const sk = !loadedOnce.has("home");
  const sec = (id, title, see) => `<section class="sec" id="${id}"><div class="sec-h"><h2 class="title-m">${title}</h2><a class="btn text" href="#${see}">See all</a></div><div data-fill></div></section>`;
  return {
    html: `<header class="topbar">
        <div class="logo">${LOGO}<b>MedCom <span>Global</span></b></div>
        <a class="icon-btn" href="#/notifications" aria-label="Notifications${unread ? `, ${unread} unread` : ""}">${ic("notifications")}${unread ? '<span class="dot"></span>' : ""}</a>
        <a class="icon-btn" href="#/wishlist" aria-label="Wishlist">${ic("favorite")}</a>
      </header>
      <div class="scroll">
        <div class="pad" style="padding-top:4px">
          <p class="body-m muted">${greet},</p>
          <h1 class="headline-s" style="margin-top:-2px">${esc(first)}, what are you studying today?</h1>
          <button class="chip lead chip-tap rip" id="deliver" style="border:0;padding-left:0;height:48px;gap:4px;color:var(--on-surface-variant)">${ic("location_on", "sm")}<span class="body-m">Deliver to <b style="color:var(--on-surface)">${esc(a.city)} ${a.pin}</b></span>${ic("expand_more", "sm")}</button>
          <a class="searchbar rip" href="#/search" style="margin-top:4px" aria-label="Search books">${ic("search")}<span class="ph">Search title, author, subject</span><span class="icon-btn" aria-hidden="true">${ic("mic")}</span></a>
        </div>
        <section class="sec" style="margin-top:20px" aria-label="Offers">
          <div class="carousel" id="car">${D.banners.map((b, i) => `<a class="banner ${b.tone} press" href="#${b.go}"><div><h2>${b.title}</h2><p>${b.body}</p></div><span class="go">${b.cta}${ic("arrow_forward", "sm")}</span><div class="art" aria-hidden="true">${cover(D.books[[15, 5, 2][i]])}${cover(D.books[[16, 11, 6][i]])}</div></a>`).join("")}</div>
          <div class="dots" id="dots">${D.banners.map((_, i) => `<i class="${i ? "" : "on"}"></i>`).join("")}</div>
        </section>
        <section class="sec" style="margin-top:20px" aria-label="Streams"><div class="chips">${D.categories.map(c => `<a class="chip stream-chip rip" href="#/category/${c.id}">${ic(c.icon)}${c.name}</a>`).join("")}</div></section>
        ${sec("feat", "Featured", "/search?tag=featured")}
        ${sec("newa", "New arrivals", "/search?tag=new")}
        <section class="sec" id="reco"><div class="sec-h"><h2 class="title-m">Recommended for you</h2><a class="btn text" href="#/search?tag=recommended">See all</a></div><div data-fill></div></section>
        <div style="height:8px"></div>
      </div>`,
    mount(el) {
      const fill = () => {
        const by = t => D.books.filter(b => b.tags.includes(t));
        $("#feat [data-fill]", el).outerHTML = `<div class="rail">${by("featured").map(card).join("")}</div>`;
        $("#newa [data-fill]", el).outerHTML = `<div class="rail">${by("new").slice().reverse().map(card).join("")}</div>`;
        $("#reco [data-fill]", el).outerHTML = `<div class="grid2">${by("recommended").slice(0, 8).map(card).join("")}</div>`;
        if (sk && !reduce) $$(".bcard", el).forEach((c, i) => c.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 360, delay: Math.min(i, 8) * 30, easing: "cubic-bezier(.2,0,0,1)", fill: "backwards" }));
      };
      if (sk) {
        $$("[data-fill]", el).forEach((f, i) => f.outerHTML = `<div data-fill class="${i < 2 ? "rail" : "grid2"}">${skCard().repeat(i < 2 ? 4 : 4)}</div>`);
        loadedOnce.add("home"); later(fill, 650);
      } else fill();
      // carousel dots + autoplay
      const car = $("#car", el), dots = $$("#dots i", el);
      let idx = 0;
      car.addEventListener("scroll", () => { idx = Math.round(car.scrollLeft / (car.firstElementChild.offsetWidth + 10)); dots.forEach((d, i) => d.classList.toggle("on", i === idx)); }, { passive: true });
      if (!reduce) every(() => { const n = (idx + 1) % D.banners.length; car.scrollTo({ left: n * (car.firstElementChild.offsetWidth + 10), behavior: "smooth" }); }, 4500);
      $("#deliver", el).onclick = () => addressSheet(() => render(true));
    },
  };
}, { nav: "home" });
ROUTES[ROUTES.length - 1].meta = { nav: "home" };

function addressSheet(after) {
  sheet({
    title: "Deliver to",
    body: S.addr.map(a => `<label class="check radio" style="align-items:flex-start;padding:8px 0"><input type="radio" name="ad" value="${a.id}" ${a.id === S.selAddr ? "checked" : ""}><span class="box" style="margin-top:3px"></span><span><b class="title-s">${a.label} · ${esc(a.name)}</b><br><span class="body-m muted">${esc(a.line)}, ${esc(a.city)} ${a.pin}</span></span></label>`).join("") +
      `<a class="btn text" href="#/addresses" style="margin-top:8px;padding-left:0">${ic("add")}Add or edit addresses</a>`,
    mount(s, close) { $$("input[name=ad]", s).forEach(r => r.onchange = () => { S.selAddr = r.value; save("selAddr"); setTimeout(() => { close(); after && after(); snack("Delivery address updated"); }, 180); }); },
  });
}

/* ---- categories ---- */
route(/^\/categories$/, () => ({
  html: `${topbar("Categories", { back: false, actions: `<a class="icon-btn" href="#/search" aria-label="Search">${ic("search")}</a>${cartBtn()}` })}
    <div class="scroll">
      <div class="streams">${D.categories.map(c => { const bs = D.books.filter(b => b.category === c.id); return `<a class="stream press rip" href="#/category/${c.id}"><span class="ic">${ic(c.icon)}</span><span><b class="title-m" style="display:block">${c.name}</b><span class="cnt">${c.blurb} · ${bs.length} titles</span></span><span class="mini" aria-hidden="true">${cover(bs[0])}</span></a>`; }).join("")}</div>
      <h2 class="title-m" style="padding:28px 16px 8px">MBBS by subject</h2>
      <div>${cat("mbbs").subjects.map(s => `<a class="subj rip" href="#/category/mbbs?s=${encodeURIComponent(s)}"><span class="body-l">${s}</span><span class="muted body-m" style="display:flex;align-items:center;gap:4px">${D.books.filter(b => b.subject === s).length}${ic("chevron_right", "sm")}</span></a>`).join("")}</div>
    </div>`,
}));
ROUTES[ROUTES.length - 1].meta = { nav: "categories" };

/* ---- category ---- */
route(/^\/category\/(\w+)$/, (id, q) => {
  const c = cat(id); if (!c) return { html: topbar("Not found") + emptyState("search_off", "Category not found", "", ["Go home", "/home"]) };
  const s = q.get("s") || "";
  const list = D.books.filter(b => b.category === id && (!s || b.subject === s));
  const subs = c.subjects.filter(x => D.books.some(b => b.subject === x));
  return {
    html: `${topbar(c.name, { actions: `<a class="icon-btn" href="#/search?cat=${id}" aria-label="Search in ${c.name}">${ic("search")}</a>${cartBtn()}` })}
      <div class="scroll">
        <div class="chips" style="padding-bottom:8px"><a class="chip ${!s ? "on" : ""}" href="#/category/${id}" data-rep>${!s ? ic("check") : ""}All</a>${subs.map(x => `<a class="chip ${s === x ? "on" : ""}" href="#/category/${id}?s=${encodeURIComponent(x)}" data-rep>${s === x ? ic("check") : ""}${x}</a>`).join("")}</div>
        <p class="body-m muted" style="padding:8px 16px">${list.length} ${list.length === 1 ? "book" : "books"}</p>
        ${list.length ? list.map(litem).join("") : emptyState("menu_book", "No books here yet", "New titles for this subject are on the way.", null)}
      </div>`,
    mount(el) { $$("[data-rep]", el).forEach(a => a.onclick = e => { e.preventDefault(); go(a.getAttribute("href").slice(1), { replace: true, dir: "fade" }); }); },
  };
});

/* ---- search ---- */
const PRICE_BANDS = [["Under ₹1,000", 0, 999], ["₹1,000–2,000", 1000, 2000], ["Above ₹2,000", 2001, 1e9]];
const SORTS = [["rel", "Relevance"], ["low", "Price: low to high"], ["high", "Price: high to low"], ["disc", "Biggest discount"], ["new", "Newest edition"]];
let F = { cats: [], authors: [], pubs: [], latest: false, band: null, sort: "rel", tag: "" };
function runSearch(qs) {
  const toks = qs.toLowerCase().split(/\s+/).filter(Boolean);
  let r = D.books.filter(b => {
    const hay = `${b.title} ${b.author} ${b.subject} ${b.publisher} ${cat(b.category).name}`.toLowerCase();
    return toks.every(t => hay.includes(t)) && (!F.tag || b.tags.includes(F.tag)) && (!F.cats.length || F.cats.includes(b.category)) && (!F.authors.length || F.authors.includes(b.author)) && (!F.pubs.length || F.pubs.includes(b.publisher)) && (!F.latest || b.year >= 2026) && (!F.band || (b.price >= PRICE_BANDS[F.band][1] && b.price <= PRICE_BANDS[F.band][2]));
  });
  const k = { low: (a, b) => a.price - b.price, high: (a, b) => b.price - a.price, disc: (a, b) => pct(b) - pct(a), new: (a, b) => b.year - a.year || b.edition - a.edition }[F.sort];
  if (k) r = r.slice().sort(k);
  return r;
}
const fCount = () => F.cats.length + F.authors.length + F.pubs.length + (F.latest ? 1 : 0) + (F.band != null ? 1 : 0);
route(/^\/search$/, q => {
  const qs = q.get("q") || "";
  F.tag = q.get("tag") || "";
  if (q.get("cat") && !F.cats.includes(q.get("cat"))) F.cats = [q.get("cat")];
  const tagName = { featured: "Featured", new: "New arrivals", recommended: "Recommended" }[F.tag];
  return {
    html: `<header class="topbar" style="padding-right:8px"><button class="icon-btn" data-back aria-label="Back">${ic("arrow_back")}</button>
        <form id="sf" role="search" style="flex:1;min-width:0;display:flex;align-items:center;background:var(--sc-high);border-radius:28px;padding:0 4px 0 16px;height:48px"><input class="search-input" id="sq" type="search" enterkeyhint="search" placeholder="${tagName ? "Search in " + tagName : "Search title, author, subject"}" value="${esc(qs)}" aria-label="Search books"><button type="button" class="icon-btn" id="sx" aria-label="Clear search" style="width:40px;height:40px;${qs ? "" : "display:none"}">${ic("close")}</button></form></header>
      <div class="scroll" id="res"></div>`,
    mount(el) {
      const inp = $("#sq", el), res = $("#res", el), x = $("#sx", el);
      let t;
      const draw = (val, skel) => {
        const v = val.trim();
        if (!v && !F.tag && !fCount()) {
          res.innerHTML = `<div class="pad"><h2 class="title-s muted" style="margin:12px 0 10px">Recent searches</h2><div class="chips wrap">${S.recent.map(r => `<button class="chip lead" data-q="${esc(r)}">${ic("history")}${esc(r)}</button>`).join("")}</div>
            <h2 class="title-s muted" style="margin:24px 0 10px">Trending in medical books</h2><div class="chips wrap">${["NEET-PG", "Pathology", "Pharmacology", "Anatomy", "Nursing", "Orthodontics"].map(r => `<button class="chip lead" data-q="${r}">${ic("trending_up")}${r}</button>`).join("")}</div>
            <h2 class="title-s muted" style="margin:24px 0 10px">Browse streams</h2><div class="chips wrap">${D.categories.map(c => `<a class="chip stream-chip" href="#/category/${c.id}">${ic(c.icon)}${c.name}</a>`).join("")}</div></div>`;
          $$("[data-q]", res).forEach(b => b.onclick = () => { inp.value = b.dataset.q; submit(); });
          return;
        }
        if (skel) { res.innerHTML = `<div style="padding:12px 16px">${'<div style="display:flex;gap:14px;margin-bottom:20px"><div class="sk" style="width:72px;height:98px"></div><div style="flex:1"><div class="sk" style="height:16px;width:85%"></div><div class="sk" style="height:12px;width:55%;margin-top:8px"></div><div class="sk" style="height:18px;width:40%;margin-top:22px"></div></div></div>'.repeat(5)}</div>`; return; }
        const r = runSearch(v), n = fCount();
        res.innerHTML = `<div class="chips" style="padding-top:4px">
            <button class="chip lead ${n ? "on" : ""}" id="fbtn">${ic("tune")}Filters${n ? ` · ${n}` : ""}</button>
            <button class="chip" id="sbtn">${SORTS.find(s => s[0] === F.sort)[1]}${ic("arrow_drop_down")}</button>
            ${tagName ? `<button class="chip on" id="tagx">${tagName}${ic("close")}</button>` : ""}
            ${F.cats.map(c => `<button class="chip on" data-rmcat="${c}">${cat(c).name}${ic("close")}</button>`).join("")}</div>
          <p class="body-m muted" style="padding:10px 16px 4px" aria-live="polite">${r.length} ${r.length === 1 ? "result" : "results"}${v ? ` for “${esc(v)}”` : ""}</p>
          ${r.length ? r.map(litem).join("") : emptyState("search_off", "No books match", v ? `Nothing for “${esc(v)}” with these filters. Try a subject like Anatomy, or clear the filters.` : "Try removing a filter.", null) + (n ? `<div style="text-align:center;margin-top:-40px"><button class="btn tonal" id="clr">Clear filters</button></div>` : "")}`;
        $("#fbtn", res).onclick = () => filterSheet(() => draw(inp.value));
        $("#sbtn", res).onclick = () => sortSheet(() => draw(inp.value));
        $("#tagx", res)?.addEventListener("click", () => go("/search" + (v ? "?q=" + encodeURIComponent(v) : ""), { replace: true, dir: "fade" }));
        $$("[data-rmcat]", res).forEach(b => b.onclick = () => { F.cats = F.cats.filter(c => c !== b.dataset.rmcat); draw(inp.value); });
        $("#clr", res)?.addEventListener("click", () => { F = { ...F, cats: [], authors: [], pubs: [], latest: false, band: null }; draw(inp.value); });
      };
      const submit = () => { const v = inp.value.trim(); if (v) { S.recent = [v, ...S.recent.filter(r => r.toLowerCase() !== v.toLowerCase())].slice(0, 6); save("recent"); } inp.blur(); history.replaceState(null, "", "#/search?" + new URLSearchParams({ ...(v && { q: v }), ...(F.tag && { tag: F.tag }) })); stack[stack.length - 1] = location.hash.slice(1); draw(v, true); later(() => draw(v), 420); };
      inp.addEventListener("input", () => { x.style.display = inp.value ? "" : "none"; clearTimeout(t); t = setTimeout(() => draw(inp.value), 220); });
      $("#sf", el).addEventListener("submit", e => { e.preventDefault(); submit(); });
      x.onclick = () => { inp.value = ""; x.style.display = "none"; draw(""); inp.focus(); };
      draw(qs);
      if (!qs && !F.tag) setTimeout(() => inp.focus(), 380);
    },
  };
});
function filterSheet(after) {
  const authors = [...new Set(D.books.map(b => b.author))].slice(0, 8);
  const pubs = [...new Set(D.books.map(b => b.publisher))];
  const T = JSON.parse(JSON.stringify(F));
  const cnt = () => { const s = F; F = T; const n = runSearch($("#sq")?.value || "").length; F = s; return n; };
  sheet({
    title: "Filters",
    body: `<div class="sh-sec"><h4>Stream</h4><div class="chips wrap">${D.categories.map(c => `<button class="chip ${T.cats.includes(c.id) ? "on" : ""}" data-f="cats" data-v="${c.id}">${T.cats.includes(c.id) ? ic("check") : ""}${c.name}</button>`).join("")}</div></div>
      <div class="sh-sec"><h4>Price</h4><div class="chips wrap">${PRICE_BANDS.map((p, i) => `<button class="chip ${T.band === i ? "on" : ""}" data-band="${i}">${T.band === i ? ic("check") : ""}${p[0]}</button>`).join("")}</div></div>
      <div class="sh-sec"><label class="check" style="justify-content:space-between"><span><b class="title-s" style="display:block">Latest editions only</b><span class="body-s muted">2026 and newer</span></span><input type="checkbox" id="lat" ${T.latest ? "checked" : ""}><span class="switch"></span></label></div>
      <div class="sh-sec"><h4>Author</h4>${authors.map(a => `<label class="check"><input type="checkbox" data-f="authors" value="${esc(a)}" ${T.authors.includes(a) ? "checked" : ""}><span class="box">${ic("check")}</span><span class="body-l">${esc(a)}</span></label>`).join("")}</div>
      <div class="sh-sec"><h4>Publisher</h4>${pubs.map(a => `<label class="check"><input type="checkbox" data-f="pubs" value="${esc(a)}" ${T.pubs.includes(a) ? "checked" : ""}><span class="box">${ic("check")}</span><span class="body-l">${esc(a)}</span></label>`).join("")}</div>`,
    foot: `<button class="btn outlined" data-clear>Clear all</button><button class="btn filled" data-apply>Show results</button>`,
    mount(s, close) {
      const upd = () => { const n = cnt(); const b = $("[data-apply]", s); b.textContent = n ? `Show ${n} ${n === 1 ? "result" : "results"}` : "No results"; b.disabled = !n; };
      s.addEventListener("click", e => {
        const c = e.target.closest("button.chip"); if (!c) return;
        if (c.dataset.band != null) { const i = +c.dataset.band; T.band = T.band === i ? null : i; $$("[data-band]", s).forEach(b => { const on = +b.dataset.band === T.band; b.classList.toggle("on", on); b.innerHTML = (on ? ic("check") : "") + PRICE_BANDS[+b.dataset.band][0]; }); }
        else { const v = c.dataset.v, on = !T.cats.includes(v); T.cats = on ? [...T.cats, v] : T.cats.filter(x => x !== v); c.classList.toggle("on", on); c.innerHTML = (on ? ic("check") : "") + cat(v).name; }
        upd();
      });
      $$("input[data-f]", s).forEach(i => i.onchange = () => { const k = i.dataset.f; T[k] = i.checked ? [...T[k], i.value] : T[k].filter(x => x !== i.value); upd(); });
      $("#lat", s).onchange = e => { T.latest = e.target.checked; upd(); };
      $("[data-clear]", s).onclick = () => { Object.assign(T, { cats: [], authors: [], pubs: [], latest: false, band: null }); $$("input", s).forEach(i => i.checked = false); $$("button.chip", s).forEach(b => { b.classList.remove("on"); b.querySelector(".ms")?.remove(); }); upd(); };
      $("[data-apply]", s).onclick = () => { F = T; close(); after(); };
      upd();
    },
  });
}
function sortSheet(after) {
  sheet({
    title: "Sort by",
    body: SORTS.map(([k, l]) => `<label class="check radio"><input type="radio" name="so" value="${k}" ${F.sort === k ? "checked" : ""}><span class="box"></span><span class="body-l">${l}</span></label>`).join(""),
    mount(s, close) { $$("input", s).forEach(r => r.onchange = () => { F.sort = r.value; setTimeout(() => { close(); after(); }, 160); }); },
  });
}

/* ---- book detail ---- */
route(/^\/book\/(\w+)$/, id => {
  const b = book(id); if (!b) return { html: topbar("Not found") + emptyState("menu_book", "Book not found", "It may have been removed.", ["Go home", "/home"]) };
  const inCart = S.cart.some(c => c.id === id);
  const stock = !b.stock ? `<span class="stock out"><i></i>Out of stock</span>` : b.stock <= 5 ? `<span class="stock low"><i></i>Only ${b.stock} left in stock</span>` : `<span class="stock in"><i></i>In stock</span>`;
  const similar = D.books.filter(x => x.id !== id && (x.category === b.category)).slice(0, 8);
  const sk = !loadedOnce.has("b" + id); loadedOnce.add("b" + id);
  const heroBg = `color-mix(in srgb, ${b.cover.c1} 16%, var(--surface))`;
  return {
    html: `<header class="topbar detail-top" id="dt"><button class="icon-btn" data-back aria-label="Back">${ic("arrow_back")}</button><h1 class="t title-m" id="dtt" style="opacity:0;transition:opacity .2s">${esc(b.title)}</h1><button class="icon-btn" id="share" aria-label="Share">${ic("share")}</button>${heartBtn(id)}${cartBtn()}</header>
      <div class="scroll" id="bs">
        <div class="hero" style="--hero:${heroBg};padding-top:calc(72px + var(--sat))">${sk ? `<div class="sk" style="width:168px;aspect-ratio:3/4.1"></div>` : cover(b)}</div>
        <div class="pad" style="padding-top:20px" id="bbody">
          ${sk ? `<div class="sk" style="height:14px;width:40%"></div><div class="sk" style="height:24px;width:90%;margin-top:12px"></div><div class="sk" style="height:24px;width:60%;margin-top:6px"></div><div class="sk" style="height:28px;width:45%;margin-top:20px"></div>` : detailBody(b, stock)}
        </div>
        <section class="sec"><div class="sec-h"><h2 class="title-m">More in ${cat(b.category).name}</h2><a class="btn text" href="#/category/${b.category}">See all</a></div><div class="rail">${similar.map(card).join("")}</div></section>
        <div style="height:24px"></div>
      </div>
      <div class="actionbar">
        <div class="sum"><b class="tnum">${inr(b.price)}</b><small><s>${inr(b.mrp)}</s> · <span class="off">${pct(b)}% off</span></small></div>
        ${!b.stock ? `<button class="btn outlined" id="notify">${ic("notifications")}Notify me</button>` : inCart ? `<a class="btn tonal" href="#/cart">${ic("shopping_cart_checkout")}Go to cart</a>` : `<button class="btn filled" id="addc">${ic("add_shopping_cart")}Add to cart</button>`}
      </div>`,
    mount(el) {
      const sc = $("#bs", el), dt = $("#dt", el), dtt = $("#dtt", el);
      sc.addEventListener("scroll", () => { const r = sc.scrollTop > 220; dt.classList.toggle("raised", r); dtt.style.opacity = r ? 1 : 0; }, { passive: true });
      const wire = () => {
        $("#more", el)?.addEventListener("click", e => { const d = $("#desc", el); d.classList.toggle("clamp"); e.currentTarget.textContent = d.classList.contains("clamp") ? "Read more" : "Show less"; });
        pinWidget($("#pinw", el));
      };
      if (sk) later(() => { $(".hero", el).innerHTML = cover(b); $("#bbody", el).innerHTML = detailBody(b, stock); wire(); if (!reduce) $(".hero .cover", el).animate([{ opacity: 0, transform: "perspective(900px) rotateY(-30deg) translateY(10px)" }, { opacity: 1 }], { duration: 450, easing: "cubic-bezier(.05,.7,.1,1)" }); }, 380);
      else wire();
      $("#addc", el)?.addEventListener("click", e => { addToCart(id); const bt = e.currentTarget; bt.outerHTML = `<a class="btn tonal" href="#/cart">${ic("shopping_cart_checkout")}Go to cart</a>`; });
      $("#notify", el)?.addEventListener("click", e => { e.currentTarget.innerHTML = ic("check") + "We'll notify you"; e.currentTarget.disabled = true; snack("We'll notify you when it's back in stock"); });
      $("#share", el).onclick = async () => { try { if (navigator.share) await navigator.share({ title: b.title, text: `${b.title} on MedCom Global`, url: location.href }); else { await navigator.clipboard?.writeText(location.href); snack("Link copied"); } } catch {} };
    },
  };
});
function detailBody(b, stock) {
  return `<div class="label-m" style="color:var(--primary);text-transform:uppercase">${esc(b.subject)} · ${cat(b.category).name}</div>
    <h1 class="headline-s" style="margin-top:6px;text-wrap:balance">${esc(b.title)}</h1>
    <p class="body-m muted" style="margin-top:4px">by <b style="color:var(--on-surface);font-weight:600">${esc(b.author)}</b></p>
    <div style="display:flex;align-items:center;gap:12px;margin-top:10px;flex-wrap:wrap"><span class="rating tnum">${ic("star", "fill")}${b.rating}<span class="muted" style="font-weight:400;margin-left:4px">(${b.ratings.toLocaleString("en-IN")})</span></span><span class="pill teal">${ord(b.edition)} edition · ${b.year}</span></div>
    <div style="display:flex;align-items:baseline;gap:10px;margin-top:18px" class="tnum"><span class="headline-m" style="font-weight:700">${inr(b.price)}</span><s class="muted body-l">${inr(b.mrp)}</s><span class="pill amber">${pct(b)}% OFF</span></div>
    <p class="body-s muted" style="margin-top:2px">Inclusive of all taxes</p>
    <div style="margin-top:12px">${stock}</div>
    <div class="card tint" style="margin-top:20px" id="pinw"></div>
    <h2 class="title-m" style="margin:24px 0 10px">About this book</h2>
    <p class="desc clamp" id="desc">${esc(b.description)}</p><button class="btn text" id="more" style="padding-left:0;margin-top:2px">Read more</button>
    <h2 class="title-m" style="margin:20px 0 12px">Details</h2>
    <dl class="kv card"><dt>Publisher</dt><dd>${esc(b.publisher)}</dd><dt>Edition</dt><dd>${ord(b.edition)} (${b.year})</dd><dt>ISBN</dt><dd class="tnum">${b.isbn}</dd><dt>Pages</dt><dd class="tnum">${b.pages.toLocaleString("en-IN")}</dd><dt>Binding</dt><dd>${b.binding}</dd><dt>Language</dt><dd>${b.language}</dd></dl>
    <div style="display:flex;gap:16px;margin-top:16px;color:var(--on-surface-variant)" class="body-s"><span style="display:flex;gap:6px;align-items:center">${ic("verified", "sm")}Original edition</span><span style="display:flex;gap:6px;align-items:center">${ic("autorenew", "sm")}7-day returns</span><span style="display:flex;gap:6px;align-items:center">${ic("payments", "sm")}COD available</span></div>`;
}
function pinWidget(box) {
  if (!box) return;
  const draw = () => {
    const p = S.pin;
    box.innerHTML = p ? `<div style="display:flex;align-items:center;gap:12px">${ic("local_shipping")}<div style="flex:1"><b class="title-s">Delivery by ${fmtDate(eta(Date.now(), p))}</b><div class="body-s muted">to ${p} · ${totals().sub >= 999 ? "Free delivery" : "Free above ₹999"}</div></div><button class="btn text" data-ch>Change</button></div>`
      : `<div class="field-row"><div class="field"><label for="pin">Pincode</label><input id="pin" inputmode="numeric" maxlength="6"></div><button class="btn tonal" style="height:56px" data-chk>Check</button></div><p class="help" id="pinh">Check delivery date for your pincode</p>`;
    $("[data-ch]", box)?.addEventListener("click", () => { S.pin = ""; save("pin"); draw(); $("#pin", box).focus(); });
    const inp = $("#pin", box);
    if (inp) {
      inp.addEventListener("input", () => { inp.value = inp.value.replace(/\D/g, "").slice(0, 6); inp.parentElement.classList.toggle("has", !!inp.value); inp.parentElement.classList.remove("err"); });
      const chk = () => { if (!/^[1-8]\d{5}$/.test(inp.value)) { inp.parentElement.classList.add("err"); const h = $("#pinh", box); h.textContent = "Enter a valid 6-digit pincode"; h.classList.add("err"); return; } S.pin = inp.value; save("pin"); draw(); };
      $("[data-chk]", box).onclick = chk; inp.addEventListener("keydown", e => e.key === "Enter" && chk());
    }
  };
  draw();
}

/* ---- cart ---- */
route(/^\/cart$/, () => {
  const t = totals();
  if (!t.items.length) return {
    html: `${topbar("Cart", { back: false })}<div class="scroll" style="display:flex;flex-direction:column">${emptyState("shopping_cart", "Your cart is empty", "Add the books you need for this semester. They'll wait here for you.", ["Browse books", "/categories"])}${S.wish.length ? `<p class="body-m" style="text-align:center;margin-top:-24px"><a href="#/wishlist" style="color:var(--primary);font-weight:600">Move items from your wishlist (${S.wish.length})</a></p>` : ""}</div>`,
  };
  const cp = S.coupon && COUPONS[S.coupon];
  return {
    html: `${topbar(`Cart <span class="muted body-l">(${cartCount()})</span>`, { back: false, actions: `<a class="icon-btn" href="#/wishlist" aria-label="Wishlist">${ic("favorite")}</a>` })}
      <div class="scroll"><div class="pad" style="display:grid;gap:12px;padding-top:4px">
        ${t.items.map(({ b, qty }) => `<div class="citem" data-row="${b.id}">
          <a href="#/book/${b.id}">${cover(b)}</a>
          <div class="info"><a href="#/book/${b.id}"><h3>${esc(b.title)}</h3></a><p class="body-s muted" style="margin-top:2px">${esc(b.author)} · ${ord(b.edition)} ed.</p>
            <div class="price tnum" style="margin-top:6px"><b>${inr(b.price * qty)}</b><s>${inr(b.mrp * qty)}</s><span class="off">${pct(b)}% off</span></div>
            <div style="display:flex;align-items:center;justify-content:space-between;margin-top:10px">
              <div class="stepper" role="group" aria-label="Quantity"><button data-dec="${b.id}" aria-label="Decrease quantity" ${qty <= 1 ? "disabled" : ""}>${ic("remove")}</button><b class="tnum" aria-live="polite">${qty}</b><button data-inc="${b.id}" aria-label="Increase quantity" ${qty >= Math.min(10, b.stock) ? "disabled" : ""}>${ic("add")}</button></div>
              <button class="icon-btn" data-rm="${b.id}" aria-label="Remove ${esc(b.title)}">${ic("delete")}</button>
            </div></div></div>`).join("")}
        <div class="card" style="margin-top:4px">
          <h2 class="title-s" style="margin-bottom:12px;display:flex;gap:8px;align-items:center">${ic("sell", "sm")}Coupons</h2>
          ${cp ? `<div class="coupon-ok">${ic("check_circle", "fill")}<div style="flex:1"><b class="title-s">${S.coupon} applied</b><div class="body-s">${cp.label} · you save ${inr(t.cp)}</div></div><button class="btn text" id="rmcp" style="color:var(--success)">Remove</button></div>`
            : `<div class="field-row"><div class="field"><label for="cpi">Coupon code</label><input id="cpi" autocapitalize="characters" autocomplete="off"></div><button class="btn tonal" style="height:56px" id="apcp">Apply</button></div><p class="help" id="cph">Try <button class="label-l" style="color:var(--primary)" data-cp="MEDCOM10">MEDCOM10</button> or <button class="label-l" style="color:var(--primary)" data-cp="FIRST100">FIRST100</button></p>`}
        </div>
        <div class="card"><h2 class="title-s" style="margin-bottom:12px;display:flex;gap:8px;align-items:center">${ic("local_shipping", "sm")}Delivery</h2><div id="pinw"></div></div>
        <div class="card summary"><h2 class="title-s" style="margin-bottom:6px">Price details</h2>
          <div class="r"><span>Price (${nItems(cartCount())})</span><span class="tnum">${inr(t.mrp)}</span></div>
          <div class="r"><span>Discount</span><span class="tnum off">− ${inr(t.disc)}</span></div>
          ${t.cp ? `<div class="r"><span>Coupon (${S.coupon})</span><span class="tnum off">− ${inr(t.cp)}</span></div>` : ""}
          <div class="r"><span>Delivery</span><span class="tnum">${t.ship ? inr(t.ship) : '<span class="off">FREE</span>'}</span></div>
          <div class="r total"><span>Total</span><span class="tnum">${inr(t.total)}</span></div>
          <div class="save">${ic("savings", "sm")}You save ${inr(t.disc + t.cp)} on this order</div>
          ${t.ship ? `<p class="body-s muted" style="margin-top:10px">Add ${inr(999 - (t.sub - t.cp))} more for free delivery</p>` : ""}
        </div>
      </div><div style="height:16px"></div></div>
      <div class="actionbar" style="margin-bottom:calc(var(--nav-h) + var(--sab))"><div class="sum"><b class="tnum">${inr(t.total)}</b><small>${nItems(cartCount())} · incl. taxes</small></div><a class="btn filled" href="#/checkout">Checkout${ic("arrow_forward")}</a></div>`,
    mount(el) {
      el.querySelector(".scroll").style.paddingBottom = "0";
      el.addEventListener("click", e => {
        const d = e.target.closest("[data-dec],[data-inc],[data-rm],[data-cp]"); if (!d) return;
        if (d.dataset.cp) { const i = $("#cpi", el); i.value = d.dataset.cp; i.parentElement.classList.add("has"); return; }
        const id = d.dataset.dec || d.dataset.inc || d.dataset.rm, it = S.cart.find(c => c.id === id);
        if (d.dataset.dec) it.qty--; else if (d.dataset.inc) it.qty++;
        else {
          const idx = S.cart.indexOf(it); S.cart.splice(idx, 1); save("cart");
          const row = $(`[data-row="${id}"]`, el);
          const fin = () => { render(true); snack("Removed from cart", { label: "Undo", fn: () => { S.cart.splice(idx, 0, it); save("cart"); render(true); } }); };
          if (row && !reduce) row.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateX(-24px)" }], { duration: 200, easing: "cubic-bezier(.3,0,.8,.15)", fill: "forwards" }).onfinish = fin; else fin();
          return;
        }
        save("cart"); render(true);
      });
      $("#rmcp", el)?.addEventListener("click", () => { S.coupon = null; save("coupon"); render(true); snack("Coupon removed"); });
      const ap = $("#apcp", el);
      if (ap) {
        const i = $("#cpi", el);
        i.addEventListener("input", () => { i.value = i.value.toUpperCase().replace(/\s/g, ""); i.parentElement.classList.toggle("has", !!i.value); i.parentElement.classList.remove("err"); });
        const apply = () => {
          const c = COUPONS[i.value], h = $("#cph", el);
          if (!c) { i.parentElement.classList.add("err"); h.className = "help err"; h.textContent = i.value ? `“${i.value}” isn't a valid code. Try MEDCOM10 or FIRST100.` : "Enter a coupon code"; return; }
          if (c.min && totals().sub < c.min) { i.parentElement.classList.add("err"); h.className = "help err"; h.textContent = `${i.value} needs a cart total of ${inr(c.min)} or more`; return; }
          S.coupon = i.value; save("coupon"); render(true); snack(`${i.value} applied`);
        };
        ap.onclick = apply; i.addEventListener("keydown", e => e.key === "Enter" && apply());
      }
      pinWidget($("#pinw", el));
    },
  };
});
ROUTES[ROUTES.length - 1].meta = { nav: "cart" };

/* ---- checkout ---- */
let payMode = "upi";
route(/^\/checkout$/, () => {
  const t = totals();
  if (!t.items.length) return { html: topbar("Checkout") + emptyState("shopping_cart", "Nothing to check out", "Your cart is empty.", ["Browse books", "/home"]) };
  const a = S.addr.find(x => x.id === S.selAddr) || S.addr[0];
  const cod = 0;
  return {
    html: `${topbar("Checkout")}
      <div class="scroll">
        <div class="step-h"><span class="n">1</span><h2 class="title-m">Delivery address</h2></div>
        <div class="pad"><div class="card"><div class="addr">${ic("location_on", "fill")}<div style="flex:1"><b class="title-s">${a.label} · ${esc(a.name)}</b><p class="body-m muted" style="margin-top:2px">${esc(a.line)}, ${esc(a.city)}, ${esc(a.state)} ${a.pin}</p><p class="body-m muted">+91 ${a.phone}</p><p class="body-s" style="margin-top:8px;color:var(--success);font-weight:600">${ic("schedule", "sm")} Arrives by ${fmtDate(eta(Date.now(), a.pin))}</p></div></div>
          <button class="btn outlined block" id="chad" style="margin-top:14px;height:40px">Change address</button></div></div>
        <div class="step-h"><span class="n">2</span><h2 class="title-m">Payment method</h2></div>
        <div class="pad" id="pays">
          ${payOpt("upi", "qr_code_2", "UPI", "Pay with any UPI app", `<div class="chips wrap" style="margin:4px 0 14px">${["Any UPI app", "Scan QR"].map((x, i) => `<button class="chip ${i ? "" : "on"}" data-upi>${i ? "" : ic("check")}${x}</button>`).join("")}</div><div class="field"><label for="upi">UPI ID (optional)</label><input id="upi" placeholder="" autocomplete="off"></div><p class="help">e.g. name@bank. Leave empty to choose an app.</p>`)}
          ${payOpt("card", "credit_card", "Credit / debit card", "Visa, Mastercard, RuPay", `<div class="field"><label for="cn">Card number</label><input id="cn" inputmode="numeric" autocomplete="off"></div><div class="field-row" style="margin-top:12px"><div class="field"><label for="ce">MM / YY</label><input id="ce" inputmode="numeric" maxlength="5"></div><div class="field"><label for="cv">CVV</label><input id="cv" inputmode="numeric" maxlength="3" type="password"></div></div><p class="help">Demo only. Use any 16 digits; nothing is charged.</p>`)}
          ${payOpt("cod", "payments", "Cash on delivery", `Pay ${inr(t.total + cod)} when your books arrive`, `<p class="body-m muted">Keep exact change ready. UPI is also accepted at the door.</p>`)}
        </div>
        <div class="step-h"><span class="n">3</span><h2 class="title-m">Order summary</h2></div>
        <div class="pad"><div class="card summary">
          <div class="thumbs" style="margin:0 0 12px">${t.items.slice(0, 5).map(c => cover(c.b)).join("")}</div>
          <div class="r"><span>Items (${cartCount()})</span><span class="tnum">${inr(t.sub)}</span></div>
          ${t.cp ? `<div class="r"><span>Coupon (${S.coupon})</span><span class="tnum off">− ${inr(t.cp)}</span></div>` : ""}
          <div class="r"><span>Delivery</span><span class="tnum">${t.ship ? inr(t.ship) : '<span class="off">FREE</span>'}</span></div>
          <div class="r total"><span>To pay</span><span class="tnum">${inr(t.total)}</span></div></div>
          <p class="body-s muted" style="margin:14px 4px 24px;display:flex;gap:8px">${ic("lock", "sm")}This is a demo checkout. No real payment is taken.</p></div>
      </div>
      <div class="actionbar"><div class="sum"><b class="tnum">${inr(t.total)}</b><small>${nItems(cartCount())}</small></div><button class="btn filled" id="place">Place order</button></div>`,
    mount(el) {
      const sel = m => { payMode = m; $$(".pay", el).forEach(p => { const on = p.dataset.pay === m; p.classList.toggle("on", on); p.querySelector("input").checked = on; }); };
      sel(payMode);
      $$(".pay input[name=pm]", el).forEach(r => r.onchange = () => sel(r.value));
      $$("[data-upi]", el).forEach(c => c.onclick = () => $$("[data-upi]", el).forEach(x => { const on = x === c; x.classList.toggle("on", on); x.innerHTML = (on ? ic("check") : "") + x.textContent; }));
      $$(".pay .field input", el).forEach(i => i.addEventListener("input", () => { if (i.id === "cn") i.value = i.value.replace(/\D/g, "").slice(0, 16).replace(/(\d{4})(?=\d)/g, "$1 "); if (i.id === "ce") i.value = i.value.replace(/\D/g, "").slice(0, 4).replace(/^(\d{2})(\d)/, "$1/$2"); if (i.id === "cv") i.value = i.value.replace(/\D/g, ""); i.parentElement.classList.toggle("has", !!i.value); i.parentElement.classList.remove("err"); }));
      $("#chad", el).onclick = () => addressSheet(() => render(true));
      $("#place", el).onclick = async e => {
        if (payMode === "upi") { const v = $("#upi", el).value.trim(); if (v && !/^[\w.-]{2,}@[a-z]{2,}$/i.test(v)) { $("#upi", el).parentElement.classList.add("err"); $("#upi", el).focus(); snack("Check your UPI ID, e.g. name@bank"); return; } }
        if (payMode === "card") { const bad = [["cn", /^\d{4} \d{4} \d{4} \d{4}$/], ["ce", /^(0[1-9]|1[0-2])\/\d{2}$/], ["cv", /^\d{3}$/]].filter(([i, r]) => !r.test($("#" + i, el).value)); if (bad.length) { bad.forEach(([i]) => $("#" + i, el).parentElement.classList.add("err")); $("#" + bad[0][0], el).focus(); snack("Fill in the card details to continue"); return; } }
        const ov = document.createElement("div"); ov.className = "processing"; ov.innerHTML = `<div class="spinner"></div><p class="title-m">${payMode === "cod" ? "Placing your order…" : "Confirming payment…"}</p><p class="body-s muted">Don't close the app</p>`;
        el.appendChild(ov); requestAnimationFrame(() => ov.classList.add("show"));
        await sleep(1500);
        const o = { id: "MC" + String(Date.now()).slice(-5), placedAt: Date.now(), items: S.cart.map(c => ({ ...c })), total: t.total, payment: { upi: "UPI", card: "Card", cod: "Cash on Delivery" }[payMode], courier: "SwiftShip Logistics", tracking: "SSL" + String(Math.floor(Math.random() * 1e10)).padStart(10, "7"), addr: { ...a }, coupon: S.coupon };
        S.orders.unshift(o); S.cart = []; S.coupon = null; save("orders", "cart", "coupon");
        stack = ["/home"]; go("/success/" + o.id, { replace: true, dir: "fade" });
      };
    },
  };
});
function payOpt(k, icon, title, sub, more) {
  return `<div class="pay" data-pay="${k}"><label class="check radio"><input type="radio" name="pm" value="${k}"><span class="box"></span><span class="pay-ic">${ic(icon)}</span><span style="flex:1"><b class="title-s" style="display:block">${title}</b><span class="body-s muted">${sub}</span></span></label><div class="more">${more}</div></div>`;
}

/* ---- success ---- */
route(/^\/success\/(\w+)$/, id => {
  const o = allOrders().find(x => x.id === id);
  if (!o) return { html: topbar("Order") + emptyState("receipt_long", "Order not found", "", ["Go home", "/home"]) };
  return {
    cls: "success",
    html: `<svg class="tick" viewBox="0 0 112 112" aria-hidden="true"><circle cx="56" cy="56" r="56"/><path d="M34 58l15 15 30-32"/></svg>
      <h1 class="headline-s">Order placed!</h1>
      <p class="body-m muted">Thank you, ${esc(S.auth.name.split(" ")[0])}. We're packing your books.</p>
      <div class="card"><div style="display:flex;justify-content:space-between"><span class="body-m muted">Order ID</span><b class="title-s tnum">${o.id}</b></div>
        <div style="display:flex;justify-content:space-between;margin-top:8px"><span class="body-m muted">Arriving by</span><b class="title-s">${fmtDate(eta(o.placedAt, o.addr?.pin))}</b></div>
        <div style="display:flex;justify-content:space-between;margin-top:8px"><span class="body-m muted">Paid via</span><b class="title-s">${o.payment}</b></div>
        <div style="display:flex;justify-content:space-between;margin-top:8px"><span class="body-m muted">Amount</span><b class="title-s tnum">${inr(o.total)}</b></div></div>
      <a class="btn filled block" href="#/order/${o.id}" style="margin-top:24px">${ic("local_shipping")}Track order</a>
      <button class="btn text block" data-go="/home" style="margin-top:4px">Continue shopping</button>`,
  };
});

/* ---- orders ---- */
let oFilter = "all";
route(/^\/orders$/, () => {
  const os = allOrders();
  const list = os.filter(o => oFilter === "all" || (oFilter === "active" ? orderStep(o) >= 0 && orderStep(o) < 4 : orderStep(o) === 4));
  return {
    html: `${topbar("My orders", { back: false, actions: cartBtn() })}
      <div class="scroll">
        <div class="chips" style="padding-bottom:12px">${[["all", "All"], ["active", "Active"], ["done", "Delivered"]].map(([k, l]) => `<button class="chip ${oFilter === k ? "on" : ""}" data-of="${k}">${oFilter === k ? ic("check") : ""}${l}</button>`).join("")}</div>
        <div class="pad">${list.length ? list.map(oCard).join("") : emptyState("receipt_long", oFilter === "all" ? "No orders yet" : "Nothing here", oFilter === "all" ? "When you place an order, you can track it here." : "No orders match this filter.", oFilter === "all" ? ["Start shopping", "/home"] : null)}</div>
      </div>`,
    mount(el) {
      $$("[data-of]", el).forEach(b => b.onclick = () => { oFilter = b.dataset.of; render(true); });
      if (S.orders.some(o => orderStep(o) < 4)) every(() => render(true), 10000);
    },
  };
});
ROUTES[ROUTES.length - 1].meta = { nav: "orders" };
function statusPill(o) {
  const s = orderStep(o);
  if (s < 0) return `<span class="pill red">Cancelled</span>`;
  return s === 4 ? `<span class="pill green">${ic("check", "sm")}Delivered</span>` : `<span class="pill ${s >= 2 ? "amber" : "teal"}">${STEPS[s]}</span>`;
}
function oCard(o) {
  const bs = o.items.map(i => book(i.id)).filter(Boolean), s = orderStep(o);
  return `<a class="ocard rip" href="#/order/${o.id}"><div class="top"><div><b class="title-s tnum">#${o.id}</b><div class="body-s muted">${fmtDate(o.placedAt, { day: "numeric", month: "short", year: "numeric" })} · ${bs.length} ${bs.length === 1 ? "book" : "books"}</div></div>${statusPill(o)}</div>
    <div class="thumbs">${bs.slice(0, 4).map(b => cover(b)).join("")}</div>
    <div class="bot"><b class="title-m tnum">${inr(orderTotal(o))}</b><span class="label-l" style="color:var(--primary);display:flex;align-items:center;gap:4px">${s >= 0 && s < 4 ? "Track" : "Details"}${ic("chevron_right", "sm")}</span></div></a>`;
}

/* ---- order detail ---- */
route(/^\/order\/(\w+)$/, id => {
  const o = allOrders().find(x => x.id === id);
  if (!o) return { html: topbar("Order") + emptyState("receipt_long", "Order not found", "", ["My orders", "/orders"]) };
  const s = orderStep(o), bs = o.items.map(i => ({ b: book(i.id), qty: i.qty })).filter(x => x.b);
  const a = o.addr || S.addr[0];
  const head = s < 0 ? ["Cancelled", "Refund, if any, reaches you in 3–5 days"] : s === 4 ? ["Delivered", "on " + fmtDate(stepTime(o, 4))] : [STEPS[s], "Arriving by " + fmtDate(eta(o.placedAt, a.pin))];
  return {
    html: `${topbar("Order #" + o.id, { actions: `<button class="icon-btn" data-go="/support" aria-label="Help">${ic("help")}</button>` })}
      <div class="scroll"><div class="pad" style="display:grid;gap:12px;padding-bottom:24px">
        <div class="card" style="background:${s === 4 ? "var(--success-container)" : s < 0 ? "var(--error-container)" : "var(--primary-container)"};border:0">
          <p class="label-m" style="opacity:.75;text-transform:uppercase">Status</p><h2 class="headline-s">${head[0]}</h2><p class="body-m">${head[1]}</p></div>
        ${s >= 0 ? `<div class="card"><div class="courier"><span class="lg">${ic("local_shipping")}</span><div style="flex:1;min-width:0"><b class="title-s">${o.courier}</b><div class="body-s muted tnum">Tracking ID ${o.tracking}</div></div><button class="icon-btn" id="copy" aria-label="Copy tracking ID">${ic("content_copy")}</button></div>
          <div class="divider" style="margin:16px 0"></div>
          <ol class="timeline">${STEPS.map((st, i) => `<li class="${i < s || s === 4 ? "done" : i === s ? "cur" : "todo"}"><span class="node"><i>${i < s || s === 4 ? ic("check") : ""}</i></span><div class="tx"><b>${st}</b><small>${i <= s ? fmtDate(stepTime(o, i), { day: "numeric", month: "short" }) + ", " + fmtTime(stepTime(o, i)) : i === 4 ? "Expected " + fmtDate(eta(o.placedAt, a.pin)) : "Pending"}</small></div></li>`).join("")}</ol>
          ${!o.seeded && s < 4 ? `<p class="body-s muted" style="margin-top:14px;display:flex;gap:6px">${ic("info", "sm")}Demo: status moves forward every 20 seconds</p>` : ""}</div>` : ""}
        <div class="card"><h3 class="title-s" style="margin-bottom:4px">Items</h3>${bs.map(({ b, qty }) => `<a href="#/book/${b.id}" class="litem" style="padding:12px 0;border:0">${cover(b)}<div class="info"><h3>${esc(b.title)}</h3><span class="meta">Qty ${qty} · ${inr(b.price * qty)}</span></div></a>`).join("")}</div>
        <div class="card"><h3 class="title-s" style="margin-bottom:8px">Delivery address</h3><div class="addr">${ic("location_on")}<p class="body-m muted">${esc(a.name)}<br>${esc(a.line)}, ${esc(a.city)} ${a.pin}</p></div></div>
        <div class="card summary"><h3 class="title-s" style="margin-bottom:4px">Payment</h3><div class="r"><span>Method</span><span>${o.payment}</span></div><div class="r total"><span>Total</span><span class="tnum">${inr(orderTotal(o))}</span></div></div>
        ${s >= 0 && s < 2 ? `<button class="btn outlined block" id="cancel" style="color:var(--error);border-color:var(--outline-variant)">Cancel order</button>` : ""}
        ${s === 4 ? `<button class="btn tonal block" id="again">${ic("replay")}Buy again</button>` : ""}
      </div></div>`,
    mount(el) {
      $("#copy", el)?.addEventListener("click", async () => { try { await navigator.clipboard.writeText(o.tracking); } catch {} snack("Tracking ID copied"); });
      $("#cancel", el)?.addEventListener("click", async () => { if (await dialog({ title: "Cancel this order?", text: "Your books won't be shipped. If you paid online, the refund reaches you in 3–5 days.", ok: "Cancel order", cancel: "Keep order", danger: true })) { const so = S.orders.find(x => x.id === o.id); if (so) { so.cancelled = true; save("orders"); } else o.cancelled = true; render(true); snack("Order cancelled"); } });
      $("#again", el)?.addEventListener("click", () => { o.items.forEach(i => { const c = S.cart.find(x => x.id === i.id); c ? c.qty++ : S.cart.push({ ...i }); }); save("cart"); updateBadges(); snack("Added to cart", { label: "View cart", fn: () => go("/cart") }); });
      if (!o.seeded && s >= 0 && s < 4) every(() => { if (orderStep(o) !== s) { render(true); snack("Status updated: " + STEPS[orderStep(o)]); } }, 2000);
    },
  };
});

/* ---- wishlist ---- */
route(/^\/wishlist$/, () => {
  const bs = S.wish.map(book).filter(Boolean);
  return {
    html: `${topbar("Wishlist", { actions: cartBtn() })}<div class="scroll" style="display:flex;flex-direction:column">${bs.length ? `<p class="body-m muted" style="padding:0 16px 12px">${bs.length} saved ${bs.length === 1 ? "book" : "books"}</p><div class="grid2">${bs.map(b => `<div>${card(b)}${b.stock ? `<button class="btn tonal block add-mini" style="margin-top:10px" data-add="${b.id}">${S.cart.some(c => c.id === b.id) ? ic("check") + "Added" : ic("add_shopping_cart") + "Move to cart"}</button>` : ""}</div>`).join("")}</div><div style="height:24px"></div>` : emptyState("favorite", "No saved books yet", "Tap the heart on any book to save it for later.", ["Explore books", "/home"])}</div>`,
  };
});

/* ---- notifications ---- */
route(/^\/notifications$/, () => {
  const ns = D.notifications.map(n => ({ ...n, t: Date.now() - n.hoursAgo * 3600e3 }));
  const ordNs = S.orders.slice(0, 3).map(o => ({ id: "o" + o.id, type: "order", title: "Order placed", body: `Order ${o.id} is confirmed. We'll text you when it ships.`, t: o.placedAt, go: "/order/" + o.id }));
  const all = [...ordNs, ...ns].sort((a, b) => b.t - a.t);
  const unread = all.filter(n => !S.read.includes(n.id)).length;
  const grp = (l, arr) => arr.length ? `<h2 class="title-s muted" style="padding:16px 16px 6px">${l}</h2>` + arr.map(n => `<button class="notif ${S.read.includes(n.id) ? "" : "unread"}" data-n="${n.id}" data-to="${n.go}"><span class="av ${n.type}">${ic({ order: "local_shipping", offer: "sell", new: "auto_stories" }[n.type])}</span><span style="flex:1;min-width:0"><b class="title-s" style="display:block">${esc(n.title)}</b><span class="body-m muted">${esc(n.body)}</span><span class="body-s muted" style="display:block;margin-top:4px">${ago(n.t)}</span></span>${S.read.includes(n.id) ? "" : '<span class="un" aria-label="Unread"></span>'}</button>`).join("") : "";
  return {
    html: `${topbar("Notifications", { actions: unread ? `<button class="btn text" id="mar">Mark all read</button>` : "" })}<div class="scroll">${grp("Today", all.filter(n => Date.now() - n.t < DAY))}${grp("Earlier", all.filter(n => Date.now() - n.t >= DAY))}<div style="height:24px"></div></div>`,
    mount(el) {
      $("#mar", el)?.addEventListener("click", () => { S.read = all.map(n => n.id); save("read"); render(true); });
      $$("[data-n]", el).forEach(b => b.onclick = () => { if (!S.read.includes(b.dataset.n)) { S.read.push(b.dataset.n); save("read"); } go(b.dataset.to); });
    },
  };
});

/* ---- profile ---- */
route(/^\/profile$/, () => {
  const u = S.auth, ini = u.name.split(" ").map(x => x[0]).slice(0, 2).join("");
  const row = (icon, label, to, extra = "") => `<a class="list-row" href="#${to}">${ic(icon)}<span class="grow body-l">${label}</span>${extra}${ic("chevron_right", "chev")}</a>`;
  const active = allOrders().filter(o => orderStep(o) >= 0 && orderStep(o) < 4).length;
  return {
    html: `${topbar("Profile", { back: false, actions: `<a class="icon-btn" href="#/notifications" aria-label="Notifications">${ic("notifications")}</a>` })}
      <div class="scroll">
        <div class="prof"><span class="avatar">${ini}</span><div style="flex:1;min-width:0"><h2 class="title-l">${esc(u.name)}</h2><p class="body-m muted tnum">+91 ${u.phone.replace(/(\d{5})(\d{5})/, "$1 $2")}</p>${u.email ? `<p class="body-s muted">${esc(u.email)}</p>` : ""}</div><button class="icon-btn" id="edit" aria-label="Edit name">${ic("edit")}</button></div>
        <h3 class="group-h label-l">Shopping</h3>
        ${row("receipt_long", "My orders", "/orders", active ? `<span class="pill teal">${active} active</span>` : "")}
        ${row("favorite", "Wishlist", "/wishlist", S.wish.length ? `<span class="body-m muted">${S.wish.length}</span>` : "")}
        ${row("notifications", "Notifications", "/notifications")}
        <h3 class="group-h label-l">Account</h3>
        ${row("location_on", "Saved addresses", "/addresses", `<span class="body-m muted">${S.addr.length}</span>`)}
        <div class="list-row">${ic("translate")}<span class="grow body-l">Language</span><span class="body-m muted">English</span></div>
        <h3 class="group-h label-l">Help</h3>
        ${row("support_agent", "Help & support", "/support")}
        ${row("shield", "Privacy policy", "/privacy")}
        <button class="list-row" id="logout" style="color:var(--error)"><span class="ms" aria-hidden="true" style="color:var(--error)">logout</span><span class="grow body-l">Log out</span></button>
        <div class="demo-tag">${ic("science")}<div><b>Demo preview</b> · MedCom Global v0.1<br>Mock data only. No real payments, OTPs or deliveries. <button class="label-l" id="reset" style="color:var(--tertiary);text-decoration:underline;text-underline-offset:3px;min-height:32px">Reset demo data</button></div></div>
        <div style="height:24px"></div>
      </div>`,
    mount(el) {
      $("#logout", el).onclick = async () => { if (await dialog({ title: "Log out?", text: "Your cart and wishlist stay saved on this device.", ok: "Log out" })) { S.auth = null; save("auth"); pendingPhone = ""; stack = []; go("/login", { replace: true }); } };
      $("#reset", el).onclick = async () => { if (await dialog({ title: "Reset demo?", text: "Clears login, cart, wishlist, orders and addresses on this device, then restarts the app.", ok: "Reset", danger: true })) { Object.keys(localStorage).filter(k => k.startsWith("mc_")).forEach(k => localStorage.removeItem(k)); location.replace(location.pathname + "#/splash"); location.reload(); } };
      $("#edit", el).onclick = () => sheet({
        title: "Edit profile", body: `<div class="field has" style="margin-top:8px"><label for="nm">Full name</label><input id="nm" value="${esc(u.name)}" autocomplete="name"></div>`,
        foot: `<button class="btn filled" data-sv>Save</button>`,
        mount(s, close) { const i = $("#nm", s); i.addEventListener("input", () => i.parentElement.classList.toggle("has", !!i.value)); $("[data-sv]", s).onclick = () => { const v = i.value.trim(); if (v.length < 2) { i.parentElement.classList.add("err"); return; } S.auth.name = v; save("auth"); close(); render(true); snack("Profile updated"); }; },
      });
    },
  };
});
ROUTES[ROUTES.length - 1].meta = { nav: "profile" };

/* ---- addresses ---- */
route(/^\/addresses$/, () => ({
  html: `${topbar("Saved addresses")}
    <div class="scroll"><div class="pad" style="display:grid;gap:12px">
      ${S.addr.map(a => `<div class="card ${a.id === S.selAddr ? "" : ""}" style="${a.id === S.selAddr ? "border-color:var(--primary);box-shadow:inset 0 0 0 1px var(--primary)" : ""}">
        <div style="display:flex;align-items:center;gap:8px"><span class="pill ${a.id === S.selAddr ? "teal" : "grey"}">${a.label}</span>${a.id === S.selAddr ? '<span class="body-s" style="color:var(--primary);font-weight:600">Default</span>' : ""}</div>
        <p class="title-s" style="margin-top:10px">${esc(a.name)}</p><p class="body-m muted">${esc(a.line)}, ${esc(a.city)}, ${esc(a.state)} ${a.pin}<br>+91 ${a.phone}</p>
        <div style="display:flex;gap:8px;margin-top:10px;margin-left:-12px">${a.id !== S.selAddr ? `<button class="btn text" data-def="${a.id}">Set as default</button>` : ""}<button class="btn text" data-ed="${a.id}">Edit</button>${S.addr.length > 1 ? `<button class="btn text" data-del="${a.id}" style="color:var(--error)">Delete</button>` : ""}</div></div>`).join("")}
      <button class="btn filled" id="addn" style="margin-top:4px">${ic("add")}Add new address</button>
    </div><div style="height:24px"></div></div>`,
  mount(el) {
    el.addEventListener("click", async e => {
      const b = e.target.closest("[data-def],[data-ed],[data-del]"); if (!b) return;
      if (b.dataset.def) { S.selAddr = b.dataset.def; save("selAddr"); render(true); snack("Default address updated"); }
      if (b.dataset.ed) addrForm(S.addr.find(a => a.id === b.dataset.ed));
      if (b.dataset.del && await dialog({ title: "Delete address?", text: "This address will be removed from your account.", ok: "Delete", danger: true })) { S.addr = S.addr.filter(a => a.id !== b.dataset.del); if (S.selAddr === b.dataset.del) S.selAddr = S.addr[0].id; save("addr", "selAddr"); render(true); snack("Address deleted"); }
    });
    $("#addn", el).onclick = () => addrForm(null);
  },
}));
function addrForm(a) {
  const v = a || { label: "Hostel", name: S.auth.name, phone: S.auth.phone, line: "", city: "", state: "", pin: "" };
  const f = (id, l, val, extra = "") => `<div class="field ${val ? "has" : ""}" style="margin-top:14px"><label for="${id}">${l}</label><input id="${id}" value="${esc(val)}" ${extra}></div>`;
  sheet({
    title: a ? "Edit address" : "New address",
    body: `<div class="chips wrap" style="margin-top:4px">${["Hostel", "Home", "Work"].map(x => `<button class="chip ${v.label === x ? "on" : ""}" data-lb="${x}">${v.label === x ? ic("check") : ""}${x}</button>`).join("")}</div>
      ${f("an", "Full name", v.name, 'autocomplete="name"')}${f("ap", "Mobile number", v.phone, 'inputmode="numeric" maxlength="10"')}${f("al", "House, building, street", v.line, 'autocomplete="street-address"')}
      <div class="field-row">${f("apn", "Pincode", v.pin, 'inputmode="numeric" maxlength="6"')}${f("ac", "City", v.city)}</div>${f("as", "State", v.state)}<p class="help" id="aerr"></p>`,
    foot: `<button class="btn filled" data-sv>${a ? "Save changes" : "Save address"}</button>`,
    mount(s, close) {
      let lb = v.label;
      $$("[data-lb]", s).forEach(c => c.onclick = () => { lb = c.dataset.lb; $$("[data-lb]", s).forEach(x => { const on = x === c; x.classList.toggle("on", on); x.innerHTML = (on ? ic("check") : "") + x.dataset.lb; }); });
      $$("input", s).forEach(i => i.addEventListener("input", () => { if (["ap", "apn"].includes(i.id)) i.value = i.value.replace(/\D/g, ""); i.parentElement.classList.toggle("has", !!i.value); i.parentElement.classList.remove("err"); }));
      $("#apn", s).addEventListener("change", e => { const p = e.target.value; if (/^11/.test(p) && !$("#ac", s).value) { $("#ac", s).value = "New Delhi"; $("#as", s).value = "Delhi"; $$("#ac,#as", s).forEach(i => i.parentElement.classList.add("has")); } });
      $("[data-sv]", s).onclick = () => {
        const val = id => $("#" + id, s).value.trim();
        const bad = [["an", val("an").length >= 2], ["ap", /^[6-9]\d{9}$/.test(val("ap"))], ["al", val("al").length >= 5], ["apn", /^[1-8]\d{5}$/.test(val("apn"))], ["ac", val("ac").length >= 2], ["as", val("as").length >= 2]].filter(x => !x[1]);
        if (bad.length) { bad.forEach(([id]) => $("#" + id, s).parentElement.classList.add("err")); const h = $("#aerr", s); h.className = "help err"; h.textContent = "Please fill in the highlighted fields"; $("#" + bad[0][0], s).focus(); return; }
        const n = { id: a ? a.id : "a" + Date.now(), label: lb, name: val("an"), phone: val("ap"), line: val("al"), pin: val("apn"), city: val("ac"), state: val("as") };
        S.addr = a ? S.addr.map(x => x.id === a.id ? n : x) : [...S.addr, n];
        if (!a) S.selAddr = n.id;
        save("addr", "selAddr"); close(); render(true); snack(a ? "Address updated" : "Address saved and set as default");
      };
    },
  });
}

/* ---- support ---- */
route(/^\/support$/, () => ({
  html: `${topbar("Help & support")}
    <div class="scroll">
      <div class="pad" style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:8px">
        ${[["chat", "Chat", "chat"], ["call", "Call us", "call"], ["mail", "Email", "mail"]].map(([i, l, k]) => `<button class="card tint press rip" data-c="${k}" style="display:grid;place-items:center;gap:6px;padding:16px 8px;min-height:88px">${ic(i)}<span class="label-l">${l}</span></button>`).join("")}
      </div>
      <p class="body-s muted" style="padding:4px 16px 12px">We reply within 2 hours, 9 am to 9 pm, all days.</p>
      <h2 class="title-m" style="padding:12px 16px 4px">Common questions</h2>
      ${[["When will my order arrive?", "Delhi & NCR in 2–3 days, metro cities in 3–5 days, and the rest of India in 5–7 working days after dispatch. You'll get tracking details by SMS."], ["Are the books original editions?", "Yes. Every book is sourced from the publisher or an authorised distributor and comes sealed."], ["Can I return a book?", "Unused books in original condition can be returned within 7 days of delivery. Damaged or wrong books are replaced free."], ["Is Cash on Delivery available?", "Yes, on most pincodes for orders up to ₹10,000."], ["Do you have bulk discounts for colleges?", "Yes. Write to us with your book list and quantities and we'll send a quote within a day."]].map(([q, a]) => `<details class="faq"><summary>${q}${ic("expand_more")}</summary><p>${a}</p></details>`).join("")}
      <div style="height:24px"></div>
    </div>`,
  mount(el) { $$("[data-c]", el).forEach(b => b.onclick = () => snack({ chat: "Chat opens in the full app", call: "Calling support… (demo)", mail: "Opening email to support@medcom.example" }[b.dataset.c])); },
}));

/* ---- privacy ---- */
route(/^\/privacy$/, () => ({
  html: `${topbar("Privacy policy")}
    <div class="scroll"><article class="prose">
      <p class="body-s" style="margin-bottom:8px">Demo text for preview · Last updated ${fmtDate(Date.now(), { day: "numeric", month: "long", year: "numeric" })}</p>
      <h3>What we collect</h3><p>Your name, mobile number, email (if you sign in with Google), delivery addresses and order history. We don't store card details; payments are handled by a certified payment gateway.</p>
      <h3>How we use it</h3><ul><li>To deliver your orders and send tracking updates</li><li>To show books relevant to your course and year</li><li>To prevent fraud and keep your account secure</li></ul>
      <h3>Sharing</h3><p>We share your address and phone number only with the courier delivering your order. We never sell your data.</p>
      <h3>Your choices</h3><p>You can edit your profile and addresses at any time, turn off offer notifications, or ask us to delete your account by writing to support.</p>
      <h3>Contact</h3><p>privacy@medcom.example</p>
    </article></div>`,
}));

/* ---------------- boot ---------------- */
// set meta for routes declared without (route fn third arg isn't used for meta in some above)
async function boot() {
  try {
    const [books, categories, banners, orders, notifications] = await Promise.all(["books", "categories", "banners", "orders", "notifications"].map(n => fetch(`data/${n}.json`).then(r => { if (!r.ok) throw new Error(n); return r.json(); })));
    D = { books, categories, banners, orders, notifications };
  } catch (e) {
    stage.innerHTML = `<div class="screen current">${emptyState("wifi_off", "Couldn't load the store", "Check your connection and try again.", null)}<div style="text-align:center;margin-top:-40px"><button class="btn filled" onclick="location.reload()">Retry</button></div></div>`;
    return;
  }
  if (!location.hash || location.hash === "#/") location.replace("#/splash");
  else if (location.hash !== "#/splash") { sessionStorage.setItem("mc_deep", location.hash.slice(1)); location.replace("#/splash"); }
  // attach after the replace's own hashchange has been queued, so splash renders once
  setTimeout(() => { window.addEventListener("hashchange", onRoute); onRoute(); }, 0);
}
// honour deep links after splash
const _go = go;
const origSplash = ROUTES[0].fn;
ROUTES[0].fn = () => { const v = origSplash(); const m = v.mount; v.mount = el => { const deep = sessionStorage.getItem("mc_deep"); if (deep && S.auth) { sessionStorage.removeItem("mc_deep"); later(() => { go("/home", { replace: true }); setTimeout(() => deep !== "/home" && _go(deep), 60); }, 1500); } else m(el); }; return v; };

/* tab clicks */
$$(".nav-item", navbar).forEach(n => n.addEventListener("click", e => { e.preventDefault(); const to = "/" + n.dataset.tab; if (cur.path === to) { $(".screen.current .scroll")?.scrollTo({ top: 0, behavior: "smooth" }); return; } go(to); }));

/* live clock in the desktop status bar */
const clk = $("#clock"); const tick = () => clk && (clk.textContent = new Date().toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: false })); tick(); setInterval(tick, 15000);

if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
boot();
})();
