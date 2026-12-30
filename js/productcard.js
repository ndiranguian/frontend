// Product cards used on the home and shop pages.
import { html, raw, on } from "./ui.js";
import { kes } from "./format.js";
import { cart } from "./cart.js";
import { shapeFor, shapeSvg } from "./shapes.js";

export function controlHtml(p) {
  if (p.stock <= 0) return html`<button class="add" type="button" disabled>Sold out</button>`;
  const n = cart.qty(p.id);
  if (!n) return html`<button class="add" type="button" data-add="${p.id}">Add to basket</button>`;
  return html`<div class="stepper">
    <button type="button" data-dec="${p.id}" aria-label="Remove one ${p.name}">−</button>
    <span>${n}</span>
    <button type="button" data-inc="${p.id}" aria-label="Add one ${p.name}">+</button>
  </div>`;
}

export function productCard(p) {
  const off = p.wasPrice && p.wasPrice > p.price ? Math.round((p.wasPrice - p.price) / p.wasPrice * 100) : 0;
  const media = p.imageUrl
    ? html`<img src="${p.imageUrl}" alt="" loading="lazy" referrerpolicy="no-referrer" data-shape="${shapeFor(p)}">`
    : raw(shapeSvg(shapeFor(p)));
  const spec = [p.origin, p.size, p.abvPercent ? p.abvPercent + "%" : ""].filter(Boolean).join(" · ");
  return html`<article class="card">
    <div class="shot">${media}
      ${off ? html`<span class="badge">${off}% off</span>` : ""}
      ${p.stock > 0 && p.stock <= 5 ? html`<span class="low">Only ${p.stock} left</span>` : ""}
    </div>
    <div class="card-body">
      <div class="name">${p.name}</div>
      <div class="spec">${spec}</div>
      <div class="price-row">
        <span class="price">${kes(p.price)}</span>
        ${p.wasPrice && p.wasPrice > p.price ? html`<span class="was">${kes(p.wasPrice)}</span>` : ""}
      </div>
      <div class="ctrl" data-ctrl="${p.id}">${controlHtml(p)}</div>
    </div>
  </article>`;
}

// Wire up add / plus / minus buttons and keep them in step with the basket.
// getProduct(id) must return the product so stock limits can be applied.
export function bindProductGrid(root, getProduct) {
  on(root, "click", "[data-add]", (e, el) => { const p = getProduct(Number(el.dataset.add)); if (p) cart.add(p.id, p.stock); });
  on(root, "click", "[data-inc]", (e, el) => { const p = getProduct(Number(el.dataset.inc)); if (p) cart.set(p.id, cart.qty(p.id) + 1, p.stock); });
  on(root, "click", "[data-dec]", (e, el) => { const p = getProduct(Number(el.dataset.dec)); if (p) cart.set(p.id, cart.qty(p.id) - 1, p.stock); });

  // Photos that fail to load fall back to the bottle drawing.
  root.addEventListener("error", e => {
    const img = e.target;
    if (img instanceof HTMLImageElement && img.dataset.shape) {
      const t = document.createElement("template");
      t.innerHTML = shapeSvg(img.dataset.shape);
      img.replaceWith(t.content);
    }
  }, true);

  cart.subscribe(() => {
    root.querySelectorAll("[data-ctrl]").forEach(host => {
      const p = getProduct(Number(host.dataset.ctrl));
      if (p) host.innerHTML = controlHtml(p).toString();
    });
  });
}
