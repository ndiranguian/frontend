// Account page: who is signed in and their order history.
import { mountLayout } from "../layout.js";
import { api } from "../api.js";
import { signOut, isStaff } from "../session.js";
import { html, render, $ } from "../ui.js";
import { orderCardHtml, bindOrderActions } from "../orderview.js";

const { me } = await mountLayout({ active: "account" });
if (!me) location.replace("login.html?next=account.html");
else {
  $("#who").textContent = me.fullName;
  $("#contact").textContent = [me.phone, me.email].filter(Boolean).join(" · ");
  $("#admin-link").hidden = !isStaff(me);
  $("#signout").addEventListener("click", async () => {
    try { await signOut(); } finally { location.href = "index.html"; }
  });

  let orders = [];
  const box = $("#orders");
  const draw = () => render(box, orders.length
    ? orders.map(orderCardHtml)
    : html`<div class="empty">No orders yet. <a href="shop.html">Browse drinks</a>.</div>`);
  bindOrderActions(box, ref => orders.find(o => o.ref === ref), updated => {
    orders = orders.map(o => (o.ref === updated.ref ? { ...updated, phone: o.phone } : o));
    draw();
  });
  try {
    orders = (await api.myOrders()).map(o => ({ ...o, phone: o.phone || me.phone }));
    draw();
  } catch (e) {
    render(box, html`<div class="note bad">${e.message}</div>`);
  }
}
