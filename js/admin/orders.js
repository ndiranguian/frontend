// Admin orders: list, quote the delivery fee, move an order along, mark paid.
import { mountAdmin } from "./shell.js";
import { api } from "../api.js";
import { html, render, $, on, toast, busy, copyText } from "../ui.js";
import { kes, fmtDateTime, STATUS_LABEL, STATUS_CHIP, PAYMENT_LABEL } from "../format.js";

const { isAdmin } = await mountAdmin({ active: "orders" });

const state = { status: "", q: "", selected: null };
let rows = [];
let current = null;

// What staff may do next. The server repeats these rules.
const NEXT = {
  awaitingQuote: [],
  quoted: [["confirmed", "Confirm by phone"]],
  confirmed: [["packed", "Mark packed"]],
  packed: [["dispatched", "Mark dispatched"]],
  dispatched: [["delivered", "Mark delivered"]],
  delivered: [],
  cancelled: []
};

const statusSel = $("#f-status");
Object.entries(STATUS_LABEL).forEach(([k, v]) => statusSel.insertAdjacentHTML("beforeend", `<option value="${k}">${v}</option>`));

function showError(e) { $("#err").textContent = e.message; $("#err").hidden = false; }

async function loadList() {
  $("#err").hidden = true;
  try {
    rows = await api.admin.orders({ status: state.status || undefined, q: state.q || undefined });
    drawList();
  } catch (e) { showError(e); }
}

function drawList() {
  render($("#list"), rows.length ? html`<div class="table-wrap"><table>
    <thead><tr><th>Order</th><th>Customer</th><th>Status</th><th class="num">Total</th></tr></thead>
    <tbody>${rows.map(r => html`<tr data-id="${r.id}" class="clickable">
      <td><button class="linklike" type="button" data-open="${r.id}">${r.ref}</button><br><span class="small">${fmtDateTime(r.createdAt)}</span></td>
      <td>${r.customerName}<br><span class="small">${r.area}</span></td>
      <td><span class="chip ${STATUS_CHIP[r.status] || ""}">${STATUS_LABEL[r.status] || r.status}</span></td>
      <td class="num">${r.total == null ? kes(r.subtotal) + " +" : kes(r.total)}</td></tr>`)}</tbody>
  </table></div>` : html`<div class="empty">No orders match.</div>`);
}

function quoteMessage(o) {
  return `Hi ${o.customerName}, your Drinkapp order ${o.ref}: drinks ${kes(o.subtotal)} + delivery ${kes(o.deliveryFee)} = ${kes(o.total)}. Reply YES to confirm, or open the tracking page to confirm.`;
}

function drawDetail() {
  const o = current;
  if (!o) { render($("#detail"), html`<p class="small">Select an order to see its details.</p>`); return; }
  const canQuote = o.status === "awaitingQuote" || o.status === "quoted";
  const next = NEXT[o.status] || [];
  const canCancel = !["delivered", "cancelled"].includes(o.status);
  render($("#detail"), html`
    <div class="order-head"><div><p class="eyebrow">Order</p><div class="order-ref">${o.ref}</div></div>
      <span class="chip ${STATUS_CHIP[o.status] || ""}">${STATUS_LABEL[o.status] || o.status}</span></div>
    <div><b>${o.customerName}</b><br>${o.phone}<br><span class="small">${o.address}, ${o.area}</span>${o.notes ? html`<br><span class="small">Note: ${o.notes}</span>` : ""}</div>
    <div class="items">${o.items.map(i => html`<div><span>${i.quantity} × ${i.name}</span><span class="mono">${kes(i.lineTotal)}</span></div>`)}</div>
    <div class="totals mono">
      <div><span>Subtotal</span><span>${kes(o.subtotal)}</span></div>
      <div><span>Delivery</span><span>${o.deliveryFee == null ? "Not quoted" : o.deliveryFee === 0 ? "Free" : kes(o.deliveryFee)}</span></div>
      <div class="grand"><span>Total</span><span>${o.total == null ? "-" : kes(o.total)}</span></div></div>
    <p class="small">${PAYMENT_LABEL[o.paymentMethod]} · ${o.paymentStatus === "paid" ? "Paid" : "Not paid"}</p>
    ${canQuote ? html`<form class="quote-box" id="quote-form">
      <label for="q-fee"><b>Delivery fee from Uber (KSh)</b></label>
      <input id="q-fee" type="number" min="0" max="100000" step="1" inputmode="numeric" value="${o.deliveryFee ?? ""}">
      <button class="btn red" type="submit" id="q-save">${o.status === "quoted" ? "Update quote" : "Send quote"}</button>
      ${o.status === "quoted" ? html`<div class="copy-text" id="q-text">${quoteMessage(o)}</div><button class="btn ghost small-btn" type="button" id="q-copy">Copy message for SMS or WhatsApp</button>` : ""}
    </form>` : ""}
    <div class="actions">
      ${next.map(([s, label]) => html`<button class="btn" type="button" data-status="${s}">${label}</button>`)}
      ${o.status !== "cancelled" ? html`<button class="btn ghost" type="button" data-pay="${o.paymentStatus === "paid" ? "unpaid" : "paid"}">${o.paymentStatus === "paid" ? "Mark unpaid" : "Mark paid"}</button>` : ""}
      ${canCancel ? html`<button class="btn danger" type="button" data-status="cancelled">Cancel order</button>` : ""}
    </div>`);
}

async function open(id) {
  try { current = await api.admin.order(id); drawDetail(); } catch (e) { showError(e); }
}

function applyUpdate(o) {
  current = o;
  rows = rows.map(r => (r.id === o.id ? { ...r, ...o } : r));
  drawList(); drawDetail();
}

on($("#list"), "click", "[data-open]", (e, b) => open(Number(b.dataset.open)));
const detail = $("#detail");
detail.addEventListener("submit", async e => {
  if (e.target.id !== "quote-form") return;
  e.preventDefault();
  const fee = Number($("#q-fee").value);
  if ($("#q-fee").value === "" || !Number.isFinite(fee) || fee < 0) { toast("Enter the delivery fee, or 0 if free.", "error"); return; }
  try { applyUpdate(await busy($("#q-save"), () => api.admin.quote(current.id, Math.round(fee)))); toast("Quote saved."); }
  catch (err) { toast(err.message, "error"); }
});
on(detail, "click", "#q-copy", async () => { toast((await copyText($("#q-text").textContent)) ? "Copied." : "Select the text and copy it.", "info"); });
on(detail, "click", "[data-status]", async (e, b) => {
  const s = b.dataset.status;
  if (s === "cancelled" && !confirm("Cancel order " + current.ref + "? Stock goes back on the shelf.")) return;
  try { applyUpdate(await busy(b, () => api.admin.setStatus(current.id, s))); } catch (err) { toast(err.message, "error"); }
});
on(detail, "click", "[data-pay]", async (e, b) => {
  try { applyUpdate(await busy(b, () => api.admin.setPayment(current.id, b.dataset.pay))); } catch (err) { toast(err.message, "error"); }
});

statusSel.addEventListener("change", () => { state.status = statusSel.value; loadList(); });
let t;
$("#f-q").addEventListener("input", e => { clearTimeout(t); t = setTimeout(() => { state.q = e.target.value.trim(); loadList(); }, 300); });

loadList();
// live.js tells us the moment an order arrives or changes. The slower timer is only a safety net.
window.addEventListener("drinkapp:orders-changed", loadList);
setInterval(() => { if (!document.hidden) loadList(); }, 60000);
