// Admin dashboard: sales, visits and which products move.
import { mountAdmin } from "./shell.js";
import { api } from "../api.js";
import { html, render, $, on } from "../ui.js";
import { kes, num, todayNairobi, addDays, PAYMENT_LABEL, STATUS_LABEL, MOVEMENT_LABEL, MOVEMENT_CHIP } from "../format.js";
import { barChart, moneyAxis } from "./charts.js";

await mountAdmin({ active: "dashboard", adminOnly: true });

const state = { from: addDays(todayNairobi(), -29), to: todayNairobi(), basis: "delivered", movement: "all", sort: "unitsSold" };
let rows = [];

const fromEl = $("#from"), toEl = $("#to"), basisEl = $("#basis");
fromEl.value = state.from; toEl.value = state.to;

function preset(days) {
  state.to = todayNairobi();
  state.from = addDays(state.to, -(days - 1));
  fromEl.value = state.from; toEl.value = state.to;
  load();
}
on(document, "click", "[data-days]", (e, b) => preset(Number(b.dataset.days)));
[fromEl, toEl, basisEl].forEach(el => el.addEventListener("change", () => {
  state.from = fromEl.value; state.to = toEl.value; state.basis = basisEl.value; load();
}));

function kpi(label, value, sub = "") {
  return html`<div class="kpi"><span class="label">${label}</span><span class="value">${value}</span><span class="sub">${sub}</span></div>`;
}

function drawProducts() {
  let list = rows.filter(r => state.movement === "all" || r.movement === state.movement);
  const key = state.sort;
  list = [...list].sort((a, b) => key === "name" ? a.name.localeCompare(b.name) : (b[key] ?? -1) - (a[key] ?? -1));
  $("#tabs").querySelectorAll("[data-mv]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.mv === state.movement)));
  render($("#products"), list.length ? html`<div class="table-wrap"><table>
    <thead><tr><th>Product</th><th>Movement</th><th class="num">Units sold</th><th class="num">Revenue</th><th class="num">Orders</th><th class="num">In stock</th><th class="num">Days left</th></tr></thead>
    <tbody>${list.map(r => html`<tr>
      <td><b>${r.name}</b><br><span class="small">${r.category}</span></td>
      <td><span class="chip ${MOVEMENT_CHIP[r.movement]}">${MOVEMENT_LABEL[r.movement]}</span></td>
      <td class="num">${num(r.unitsSold)}</td><td class="num">${kes(r.revenue)}</td><td class="num">${num(r.orders)}</td>
      <td class="num">${num(r.stock)}</td><td class="num">${r.daysOfStockLeft == null ? "-" : r.daysOfStockLeft}</td></tr>`)}</tbody>
  </table></div>` : html`<div class="empty">${rows.length ? "No products in this group." : "No products yet. Add some on the Products page."}</div>`);
}

on($("#tabs"), "click", "[data-mv]", (e, b) => { state.movement = b.dataset.mv; drawProducts(); });
$("#sort").addEventListener("change", e => { state.sort = e.target.value; drawProducts(); });

let token = 0;
async function load() {
  const mine = ++token;
  $("#err").hidden = true;
  if (!state.from || !state.to || state.from > state.to) { $("#err").textContent = "Choose a start date that is before the end date."; $("#err").hidden = false; return; }
  try {
    const q = { from: state.from, to: state.to, basis: state.basis };
    const [s, p] = await Promise.all([api.admin.summary(q), api.admin.productStats(q)]);
    if (mine !== token) return;
    rows = p;
    render($("#kpis"), [
      kpi("Total sales", kes(s.totalSales), state.basis === "delivered" ? "Delivered orders" : "All orders not cancelled"),
      kpi("Orders", num(s.orderCount)),
      kpi("Average order", kes(s.averageOrderValue)),
      kpi("Items sold", num(s.itemsSold)),
      kpi("Visits", num(s.visits)),
      kpi("Unique visitors", num(s.uniqueVisitors), s.conversionRate == null ? "" : (s.conversionRate * 100).toFixed(1) + "% ordered")
    ]);
    render($("#sales-chart"), barChart(s.salesByDay.map(d => ({ date: d.date, value: d.sales })), { format: moneyAxis }));
    render($("#visits-chart"), barChart(s.visitsByDay.map(d => ({ date: d.date, value: d.visits })), { cls: "ink" }));
    render($("#pay"), s.paymentMix.length ? s.paymentMix.map(m => html`<li><span>${PAYMENT_LABEL[m.method] || m.method}</span><span>${num(m.orders)} orders · ${kes(m.sales)}</span></li>`) : html`<li class="small">No orders in this range.</li>`);
    render($("#status"), s.ordersByStatus.length ? s.ordersByStatus.map(m => html`<li><span>${STATUS_LABEL[m.status] || m.status}</span><span>${num(m.count)}</span></li>`) : html`<li class="small">No orders in this range.</li>`);
    render($("#pages"), s.topPages.length ? s.topPages.map(m => html`<li><span>${m.path}</span><span>${num(m.visits)}</span></li>`) : html`<li class="small">No visits recorded yet.</li>`);
    drawProducts();
  } catch (e) {
    if (mine !== token) return;
    $("#err").textContent = e.message; $("#err").hidden = false;
  }
}
load();
