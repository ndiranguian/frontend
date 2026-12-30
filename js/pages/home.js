// Home page: delivery area check, categories, deals and newest products.
import { mountLayout } from "../layout.js";
import { loadCategories, loadProducts } from "../catalog.js";
import { html, render, $ } from "../ui.js";
import { cart } from "../cart.js";
import { STORAGE } from "../config.js";
import { deliveryFor, freeNote } from "../rules.js";
import { productCard, bindProductGrid } from "../productcard.js";

const { settings } = await mountLayout({ active: "home" });

if (settings) {
  $("#hero-place").textContent = [settings.address, settings.town].filter(Boolean).join(", ");
}

// Delivery area check
const input = $("#area");
const result = $("#area-result");

function showArea() {
  const area = input.value.trim();
  try { localStorage.setItem(STORAGE.area, area); } catch { /* ignore */ }
  const note = settings ? freeNote(settings) : "";
  if (!area) {
    render(result, html`<span class="small">${note} Type your estate or area. Elsewhere we confirm the fee, based on Uber prices, before dispatch.</span>`);
    return;
  }
  if (deliveryFor(settings, area, 0).byArea) {
    render(result, html`<span class="big">Free delivery</span><span class="small">Delivery to ${area} is free.</span>`);
  } else {
    render(result, html`<span class="big">${area}</span><span class="small">We deliver here. The fee follows the Uber price, and we confirm it before dispatch.</span>`);
  }
}
try { input.value = localStorage.getItem(STORAGE.area) || ""; } catch { /* ignore */ }
input.addEventListener("input", showArea);
showArea();

// Shelf data
let categories = [];
let products = [];
try {
  [categories, products] = await Promise.all([loadCategories(), loadProducts()]);
  cart.sync(products);
} catch (e) {
  $("#empty-note").textContent = e.message;
  $("#empty-section").hidden = false;
}

if (categories.length) {
  render($("#cats-line"), categories.map(c => html`<li><a href="shop.html?category=${c.slug}">${c.name}</a></li>`));
  render($("#cat-tiles"), categories.map(c => html`<a class="cat-tile" href="shop.html?category=${c.slug}"><strong>${c.name}</strong><span class="small">Shop now</span></a>`));
  $("#categories-section").hidden = false;
}

if (products.length) {
  const deals = products.filter(p => p.wasPrice && p.wasPrice > p.price).slice(0, 8);
  const latest = [...products].sort((a, b) => b.id - a.id).slice(0, 8);
  if (deals.length) { render($("#deals"), deals.map(productCard)); $("#deals-section").hidden = false; }
  render($("#latest"), latest.map(productCard));
  $("#latest-section").hidden = false;
  const find = id => products.find(p => p.id === id);
  bindProductGrid($("#deals"), find);
  bindProductGrid($("#latest"), find);
} else if (!$("#empty-section").hidden === false && categories.length === 0) {
  $("#empty-section").hidden = false;
}
