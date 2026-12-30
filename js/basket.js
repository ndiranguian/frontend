// The slide-in basket. Opened from the header button; "Checkout" goes to checkout.html.
import { html, render, $, on } from "./ui.js";
import { kes } from "./format.js";
import { cart } from "./cart.js";
import { loadProducts } from "./catalog.js";
import { shapeFor } from "./shapes.js";

let products = [];
let lastFocus = null;

function draw() {
  const body = $("#basket-body");
  const foot = $("#basket-foot");
  if (!body || !foot) return;

  const entries = Object.entries(cart.all())
    .map(([id, qty]) => ({ p: products.find(x => x.id === Number(id)), qty }))
    .filter(x => x.p);

  if (!entries.length) {
    render(body, html`<div class="empty">Your basket is empty.</div>`);
    render(foot, html`<a class="btn red block" href="shop.html">Browse drinks</a>`);
    return;
  }

  const subtotal = entries.reduce((sum, x) => sum + x.p.price * x.qty, 0);
  render(body, entries.map(({ p, qty }) => html`<div class="line-item">
    <div>
      <div class="name">${p.name}</div>
      <div class="spec">${[p.size, kes(p.price) + " each"].filter(Boolean).join(" · ")}</div>
    </div>
    <div class="stepper compact">
      <button type="button" data-dec="${p.id}" aria-label="Remove one ${p.name}">−</button>
      <span>${qty}</span>
      <button type="button" data-inc="${p.id}" aria-label="Add one ${p.name}">+</button>
    </div>
  </div>`));
  render(foot, html`
    <div class="totals mono"><div><span>Subtotal</span><span>${kes(subtotal)}</span></div></div>
    <p class="small">Delivery is worked out at checkout from your area.</p>
    <a class="btn red block" href="checkout.html">Checkout</a>`);
}

export function openBasket() {
  lastFocus = document.activeElement;
  $("#basket-scrim").hidden = false;
  $("#basket").hidden = false;
  $("#basket-close").focus();
}

export function closeBasket() {
  $("#basket-scrim").hidden = true;
  $("#basket").hidden = true;
  if (lastFocus && lastFocus.focus) lastFocus.focus();
}

export async function mountBasket(root) {
  root.innerHTML = `<div class="scrim" id="basket-scrim" hidden></div>
    <aside class="drawer" id="basket" role="dialog" aria-modal="true" aria-labelledby="basket-title" hidden>
      <div class="d-head">
        <h2 class="d-title" id="basket-title">Your basket</h2>
        <button class="icon-btn" id="basket-close" type="button" aria-label="Close basket">✕</button>
      </div>
      <div class="d-body" id="basket-body"></div>
      <div class="d-foot" id="basket-foot"></div>
    </aside>`;

  $("#basket-scrim").addEventListener("click", closeBasket);
  $("#basket-close").addEventListener("click", closeBasket);
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("#basket").hidden) closeBasket(); });

  const body = $("#basket-body");
  const find = id => products.find(p => p.id === id);
  on(body, "click", "[data-inc]", (e, el) => { const p = find(Number(el.dataset.inc)); if (p) cart.set(p.id, cart.qty(p.id) + 1, p.stock); });
  on(body, "click", "[data-dec]", (e, el) => { const p = find(Number(el.dataset.dec)); if (p) cart.set(p.id, cart.qty(p.id) - 1, p.stock); });

  try {
    products = await loadProducts();
    cart.sync(products);
  } catch { /* the basket shows as empty if products cannot be loaded */ }
  draw();
  cart.subscribe(draw);
}

export { shapeFor };
