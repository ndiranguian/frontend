// Shows one order: progress, items, totals and the confirm / cancel buttons.
// Used by the order tracking page and the account page.
import { html, on, toast, busy } from "./ui.js";
import { api } from "./api.js";
import { kes, fmtDateTime, STATUS_LABEL, STATUS_CHIP, PAYMENT_LABEL } from "./format.js";

const STEPS = ["Placed", "Confirmed", "Packed", "On the way", "Delivered"];
const STEP_INDEX = { awaitingQuote: 0, quoted: 0, confirmed: 1, packed: 2, dispatched: 3, delivered: 4 };

function statusNote(o) {
  switch (o.status) {
    case "awaitingQuote":
      return html`<p class="note">We are working out your delivery fee from the Uber price. We will contact you on ${o.phone} with your total.</p>`;
    case "quoted":
      return html`<p class="note">Your total is <b>${kes(o.total)}</b>, including ${kes(o.deliveryFee)} delivery. Confirm to go ahead.</p>`;
    case "confirmed":
      return html`<p class="note good">Your order is confirmed. We will call you to confirm the arrival time.</p>`;
    case "packed":
      return html`<p class="note good">Your order is packed and waiting for a rider.</p>`;
    case "dispatched":
      return html`<p class="note good">Your rider is on the way.</p>`;
    case "delivered":
      return html`<p class="note good">Delivered. Thank you for ordering.</p>`;
    case "cancelled":
      return html`<p class="note bad">This order was cancelled.</p>`;
    default:
      return "";
  }
}

export function orderCardHtml(o) {
  const at = STEP_INDEX[o.status];
  const progress = o.status === "cancelled" ? "" : html`<ol class="progress" aria-label="Order progress">
    ${STEPS.map((label, i) => html`<li class="${i < at ? "done" : ""} ${i === at ? "done now" : ""}">${label}</li>`)}
  </ol>`;
  return html`<section class="order-card" data-ref="${o.ref}">
    <div class="order-head">
      <div><p class="eyebrow">Order</p><div class="order-ref">${o.ref}</div></div>
      <span class="chip ${STATUS_CHIP[o.status] || ""}">${STATUS_LABEL[o.status] || o.status}</span>
    </div>
    ${progress}
    ${statusNote(o)}
    <div class="items">
      ${o.items.map(i => html`<div><span>${i.quantity} × ${i.name}</span><span class="mono">${kes(i.lineTotal)}</span></div>`)}
    </div>
    <div class="totals mono">
      <div><span>Subtotal</span><span>${kes(o.subtotal)}</span></div>
      <div><span>Delivery</span><span>${o.deliveryFee == null ? "To be confirmed" : o.deliveryFee === 0 ? "Free" : kes(o.deliveryFee)}</span></div>
      <div class="grand"><span>Total</span><span>${o.total == null ? kes(o.subtotal) + " + delivery" : kes(o.total)}</span></div>
    </div>
    <p class="small">${PAYMENT_LABEL[o.paymentMethod] || o.paymentMethod} · ${o.paymentStatus === "paid" ? "Paid" : "Not paid yet"} · Placed ${fmtDateTime(o.createdAt)}<br>To ${o.address}, ${o.area}</p>
    ${o.canConfirm || o.canCancel ? html`<div class="row">
      ${o.canConfirm ? html`<button class="btn red" type="button" data-confirm>Confirm total</button>` : ""}
      ${o.canCancel ? html`<button class="btn ghost" type="button" data-cancel>Cancel order</button>` : ""}
    </div>` : ""}
  </section>`;
}

// Makes the confirm and cancel buttons work. onUpdate(newOrder) is called after a change.
export function bindOrderActions(root, getOrder, onUpdate) {
  on(root, "click", "[data-confirm]", async (e, btn) => {
    const o = getOrder(btn.closest("[data-ref]").dataset.ref);
    if (!o) return;
    try {
      const updated = await busy(btn, () => api.confirmOrder(o.ref, o.phone));
      toast("Thank you. Your order is confirmed.");
      onUpdate(updated);
    } catch (err) { toast(err.message, "error"); }
  });
  on(root, "click", "[data-cancel]", async (e, btn) => {
    const o = getOrder(btn.closest("[data-ref]").dataset.ref);
    if (!o || !confirm("Cancel order " + o.ref + "?")) return;
    try {
      const updated = await busy(btn, () => api.cancelOrder(o.ref, o.phone));
      toast("Your order was cancelled.");
      onUpdate(updated);
    } catch (err) { toast(err.message, "error"); }
  });
}
