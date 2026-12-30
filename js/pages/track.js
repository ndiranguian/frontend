// Order tracking by order number + phone. Also opens straight after checkout.
import { mountLayout } from "../layout.js";
import { api } from "../api.js";
import { html, render, $, busy } from "../ui.js";
import { STORAGE } from "../config.js";
import { orderCardHtml, bindOrderActions } from "../orderview.js";

await mountLayout({ active: "track" });

let order = null;
let timer = null;
const out = $("#order-out");
const msg = $("#t-msg");

function show(o, phone) {
  order = { ...o, phone };
  render(out, orderCardHtml(order));
  clearInterval(timer);
  // Refresh while the order is still moving.
  if (!["delivered", "cancelled"].includes(order.status)) {
    timer = setInterval(async () => {
      try { show(await api.trackOrder(order.ref, phone), phone); } catch { /* keep showing the last state */ }
    }, 30000);
  }
}

async function lookup(ref, phone) {
  msg.textContent = "";
  try {
    show(await busy($("#t-submit"), () => api.trackOrder(ref, phone)), phone);
  } catch (e) {
    out.innerHTML = "";
    msg.textContent = e.message;
  }
}

bindOrderActions(out, () => order, updated => show(updated, order.phone));

$("#track-form").addEventListener("submit", e => {
  e.preventDefault();
  const ref = $("#t-ref").value.trim();
  const phone = $("#t-phone").value.trim();
  if (!ref || !phone) { msg.textContent = "Enter your order number and phone number."; return; }
  lookup(ref, phone);
});

const params = new URLSearchParams(location.search);
let last = null;
try { last = JSON.parse(sessionStorage.getItem(STORAGE.lastOrder) || "null"); } catch { /* ignore */ }
const ref = params.get("ref") || (last && last.ref) || "";
$("#t-ref").value = ref;
if (last && last.ref === ref) {
  $("#t-phone").value = last.phone;
  lookup(ref, last.phone);
}
