// Checkout: delivery details, payment choice and the order summary.
// The server prices the order and decides the delivery fee; this page only shows what to expect.
import { mountLayout } from "../layout.js";
import { loadProducts } from "../catalog.js";
import { api } from "../api.js";
import { html, render, $, on, busy } from "../ui.js";
import { cart } from "../cart.js";
import { STORAGE } from "../config.js";
import { kes } from "../format.js";
import { deliveryFor, freeNote, hoursLabel } from "../rules.js";

const { settings, me } = await mountLayout({ active: "checkout" });

let products = [];
try {
  products = await loadProducts();
  cart.sync(products);
} catch (e) {
  $("#load-error").textContent = e.message;
  $("#load-error").hidden = false;
}

const PAY_HINT = {
  mpesa: "We send an M-Pesa request to your phone once your total is confirmed.",
  card: "We contact you to arrange card payment once your total is confirmed.",
  cash: "Pay the rider when your order arrives."
};

const el = {
  name: $("#f-name"), phone: $("#f-phone"), area: $("#f-area"), address: $("#f-address"),
  notes: $("#f-notes"), age: $("#f-age"), msg: $("#form-msg")
};

// Prefill from the signed-in account and the area chosen on the home page.
if (me) { el.name.value = me.fullName || ""; el.phone.value = me.phone || ""; }
try { el.area.value = localStorage.getItem(STORAGE.area) || ""; } catch { /* ignore */ }

function lines() {
  return Object.entries(cart.all())
    .map(([id, qty]) => ({ p: products.find(x => x.id === Number(id)), qty }))
    .filter(x => x.p);
}

function drawSummary() {
  const entries = lines();
  $("#empty").hidden = entries.length > 0;
  $("#checkout").hidden = entries.length === 0;
  if (!entries.length) return;

  const subtotal = entries.reduce((s, x) => s + x.p.price * x.qty, 0);
  const area = el.area.value.trim();
  const d = deliveryFor(settings, area, subtotal);

  render($("#summary-items"), entries.map(({ p, qty }) => html`<div class="line-item">
    <div><div class="name">${p.name}</div><div class="spec">${p.size || ""} ${p.size ? "·" : ""} ${kes(p.price)} each</div></div>
    <div class="stepper compact">
      <button type="button" data-dec="${p.id}" aria-label="Remove one ${p.name}">−</button><span>${qty}</span>
      <button type="button" data-inc="${p.id}" aria-label="Add one ${p.name}">+</button>
    </div></div>`));

  const deliveryText = d.free ? "Free" : area ? "Confirmed before dispatch" : "Enter your area";
  render($("#summary-totals"), html`
    <div><span>Subtotal</span><span>${kes(subtotal)}</span></div>
    <div><span>Delivery</span><span>${deliveryText}</span></div>
    <div class="grand"><span>Total</span><span>${d.free ? kes(subtotal) : kes(subtotal) + " + delivery"}</span></div>`);

  const notes = [];
  if (settings && settings.minOrder != null && subtotal < settings.minOrder) {
    notes.push(html`<p class="note">The minimum order is ${kes(settings.minOrder)}. Add ${kes(settings.minOrder - subtotal)} more.</p>`);
  }
  if (settings && settings.freeOver != null && !d.free) {
    notes.push(html`<p class="note">Add ${kes(settings.freeOver - subtotal)} more for free delivery.</p>`);
  }
  if (settings && settings.blockWhenClosed && settings.isOpenNow === false) {
    notes.push(html`<p class="note bad">We are closed right now. ${hoursLabel(settings.hours) || ""}. You can order when we open.</p>`);
  }
  render($("#summary-notes"), notes);

  $("#area-hint").textContent = d.free
    ? (d.byArea ? "Delivery to this area is free." : "Delivery is free for this order.")
    : (freeNote(settings) ? freeNote(settings) + " Elsewhere the fee follows the Uber price and we confirm it before dispatch." : "The fee follows the Uber price and we confirm it before dispatch.");
}

function payMethod() {
  const checked = document.querySelector('input[name="pay"]:checked');
  return checked ? checked.value : "mpesa";
}
function drawPayHint() { $("#pay-hint").textContent = PAY_HINT[payMethod()] || ""; }

on(document, "click", "[data-inc]", (e, b) => { const p = products.find(x => x.id === Number(b.dataset.inc)); if (p) cart.set(p.id, cart.qty(p.id) + 1, p.stock); });
on(document, "click", "[data-dec]", (e, b) => { const p = products.find(x => x.id === Number(b.dataset.dec)); if (p) cart.set(p.id, cart.qty(p.id) - 1, p.stock); });
el.area.addEventListener("input", () => { try { localStorage.setItem(STORAGE.area, el.area.value.trim()); } catch { /* ignore */ } drawSummary(); });
document.querySelectorAll('input[name="pay"]').forEach(r => r.addEventListener("change", drawPayHint));
cart.subscribe(drawSummary);

$("#order-form").addEventListener("submit", async e => {
  e.preventDefault();
  el.msg.textContent = "";
  const entries = lines();
  const phone = el.phone.value.replace(/[\s-]+/g, "");
  let error = "";
  if (!entries.length) error = "Your basket is empty.";
  else if (settings && settings.blockWhenClosed && settings.isOpenNow === false) error = "We are closed right now. " + (hoursLabel(settings.hours) || "") + ".";
  else if (!el.name.value.trim()) error = "Enter your name.";
  else if (!/^(?:\+?254|0)[17]\d{8}$/.test(phone)) error = "Enter a Kenyan phone number, like 0712 345 678.";
  else if (!el.area.value.trim()) error = "Enter your estate or area.";
  else if (!el.address.value.trim()) error = "Enter your street, building and house number.";
  else if (!el.age.checked) error = "You must confirm you are 18 or over.";
  if (error) { el.msg.textContent = error; return; }

  try {
    const created = await busy($("#submit"), () => api.createOrder({
      customerName: el.name.value.trim(),
      phone: el.phone.value.trim(),
      address: el.address.value.trim(),
      area: el.area.value.trim(),
      notes: el.notes.value.trim() || null,
      paymentMethod: payMethod(),
      ageConfirmed: true,
      items: entries.map(x => ({ productId: x.p.id, quantity: x.qty }))
    }));
    try { sessionStorage.setItem(STORAGE.lastOrder, JSON.stringify({ ref: created.ref, phone: el.phone.value.trim() })); } catch { /* ignore */ }
    cart.clear();
    location.href = "track.html?ref=" + encodeURIComponent(created.ref);
  } catch (err) {
    el.msg.textContent = err.message;
  }
});

drawPayHint();
drawSummary();
