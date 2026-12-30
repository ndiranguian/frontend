// Shop page: category tabs, search, sorting and the product grid.
import { mountLayout } from "../layout.js";
import { loadCategories, loadProducts } from "../catalog.js";
import { html, render, $, on } from "../ui.js";
import { cart } from "../cart.js";
import { productCard, bindProductGrid } from "../productcard.js";

await mountLayout({ active: "shop" });

const NOTES = {
  "cigarettes-vapes": "Nicotine products. You must be 18 or over and the rider will check your ID."
};

const params = new URLSearchParams(location.search);
const state = { cat: params.get("category") || "all", q: params.get("q") || "", sort: "pop" };
let categories = [];
let products = [];

const grid = $("#grid");

try {
  [categories, products] = await Promise.all([loadCategories(), loadProducts()]);
  cart.sync(products);
} catch (e) {
  render(grid, html`<div class="empty">${e.message}</div>`);
}

const hasDeals = products.some(p => p.wasPrice && p.wasPrice > p.price);
if (state.cat === "deals" && !hasDeals) state.cat = "all";

function visible() {
  const q = state.q.trim().toLowerCase();
  const list = products.filter(p => {
    if (state.cat === "deals" && !(p.wasPrice && p.wasPrice > p.price)) return false;
    if (state.cat !== "all" && state.cat !== "deals" && p.categorySlug !== state.cat) return false;
    return !q || (p.name + " " + (p.origin || "") + " " + p.categoryName).toLowerCase().includes(q);
  });
  const off = p => (p.wasPrice && p.wasPrice > p.price ? (p.wasPrice - p.price) / p.wasPrice : 0);
  if (state.sort === "low") list.sort((a, b) => a.price - b.price);
  if (state.sort === "high") list.sort((a, b) => b.price - a.price);
  if (state.sort === "deal") list.sort((a, b) => off(b) - off(a));
  return list;
}

function drawTabs() {
  const tabs = [{ id: "all", label: "All" }];
  if (hasDeals) tabs.push({ id: "deals", label: "Deals" });
  categories.forEach(c => tabs.push({ id: c.slug, label: c.name }));
  render($("#tabs"), tabs.map(t => html`<button class="tab" type="button" data-cat="${t.id}" aria-pressed="${state.cat === t.id}">${t.label}</button>`));
}

function drawGrid() {
  const list = visible();
  $("#meta").textContent = list.length + (list.length === 1 ? " item" : " items") + " · prices in KSh, VAT included";
  render($("#cat-note"), NOTES[state.cat] ? html`<p class="note">${NOTES[state.cat]}</p>` : "");
  if (!products.length) {
    render(grid, html`<div class="empty">Our shelves are being stocked. Check back soon.</div>`);
  } else if (!list.length) {
    render(grid, html`<div class="empty">Nothing matches that search. Try another name or category.</div>`);
  } else {
    render(grid, list.map(productCard));
  }
  const url = new URL(location.href);
  state.cat === "all" ? url.searchParams.delete("category") : url.searchParams.set("category", state.cat);
  state.q ? url.searchParams.set("q", state.q) : url.searchParams.delete("q");
  history.replaceState(null, "", url);
}

on($("#tabs"), "click", "[data-cat]", (e, el) => { state.cat = el.dataset.cat; drawTabs(); drawGrid(); });
$("#q").value = state.q;
$("#q").addEventListener("input", e => { state.q = e.target.value; drawGrid(); });
$("#sort").addEventListener("change", e => { state.sort = e.target.value; drawGrid(); });

bindProductGrid(grid, id => products.find(p => p.id === id));
if (products.length || categories.length) { drawTabs(); drawGrid(); }
