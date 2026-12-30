// The basket. Kept in localStorage as { productId: quantity }.
// Prices are never stored here: the server prices every order.
import { STORAGE } from "./config.js";

const listeners = new Set();

function read() {
  try {
    const obj = JSON.parse(localStorage.getItem(STORAGE.cart) || "{}");
    const out = {};
    for (const [k, v] of Object.entries(obj)) {
      const id = Number(k), q = Number(v);
      if (Number.isInteger(id) && id > 0 && Number.isInteger(q) && q > 0 && q < 100) out[id] = q;
    }
    return out;
  } catch {
    return {};
  }
}

let items = read();

function save() {
  try { localStorage.setItem(STORAGE.cart, JSON.stringify(items)); } catch { /* private mode: keep in memory */ }
  listeners.forEach(fn => fn());
}

export const cart = {
  all: () => ({ ...items }),
  qty: id => items[id] || 0,
  count: () => Object.values(items).reduce((a, b) => a + b, 0),
  set(id, qty, max = 99) {
    const q = Math.max(0, Math.min(max, 99, Math.floor(qty)));
    if (q > 0) items[id] = q; else delete items[id];
    save();
  },
  add(id, max = 99) { this.set(id, (items[id] || 0) + 1, max); },
  clear() { items = {}; save(); },
  // Drop products that no longer exist and cap quantities to the stock on hand.
  sync(products) {
    const byId = new Map(products.map(p => [p.id, p]));
    let changed = false;
    for (const [k, q] of Object.entries(items)) {
      const p = byId.get(Number(k));
      if (!p || p.stock <= 0) { delete items[k]; changed = true; }
      else if (q > p.stock) { items[k] = p.stock; changed = true; }
    }
    if (changed) save();
  },
  subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }
};

window.addEventListener("storage", e => {
  if (e.key === STORAGE.cart) { items = read(); listeners.forEach(fn => fn()); }
});
