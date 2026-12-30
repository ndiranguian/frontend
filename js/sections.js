// Text blocks for the delivery, stores and FAQ pages. They read the shop settings
// from the server, so changing hours or free areas there updates every page.
import { html } from "./ui.js";
import { kes } from "./format.js";
import { freeNote, hoursLabel } from "./rules.js";

const placeOf = s => [s.address, s.town].filter(Boolean).join(", ");

export function deliveryHtml(s) {
  const free = freeNote(s);
  const rules = [];
  if (s.minOrder != null) rules.push("The minimum order is " + kes(s.minOrder) + ".");
  else rules.push("There is no minimum order.");
  if (s.freeOver != null) rules.push("Delivery is also free on orders over " + kes(s.freeOver) + ".");
  return html`<div class="info-grid">
    <div class="info-card"><h3>Where we deliver</h3>
      <p>We deliver anywhere a rider can reach. ${free}</p>
      <p class="small">Outside the free area the fee follows the Uber price for your address. We confirm it with you before we dispatch.</p></div>
    <div class="info-card"><h3>How the fee works</h3>
      <p>${rules.join(" ")}</p>
      <p class="small">Enter your area at checkout. If delivery is free you will see it straight away. Otherwise we send you the total to confirm before anything is sent.</p></div>
  </div>`;
}

export function storesHtml(s) {
  const hl = hoursLabel(s.hours);
  return html`<div class="info-grid">
    <div class="info-card"><h3>${s.brand} store</h3>
      <p>${placeOf(s)}</p>
      <p class="small">${hl || "Opening hours to be announced"}</p>
      <p class="mono">${s.phone || "Phone number coming soon"}</p></div>
    <div class="info-card"><h3>Collect in store</h3>
      <p class="small">Pick up your order at ${placeOf(s)}. Call ahead and we will have it ready.</p>
      <p class="mono">${s.phone || ""}</p></div>
  </div>`;
}

export function faqItems(s) {
  const free = freeNote(s);
  const hl = hoursLabel(s.hours);
  const place = placeOf(s);
  return [
    ["How fast is delivery?", "Delivery time depends on your area. We confirm the arrival time when you place your order."],
    ["How far do you deliver?", "Anywhere a rider can reach. " + (free ? free + " Elsewhere the fee" : "The fee") + " follows the Uber price for your address."],
    ["Is there a minimum order?", s.minOrder != null ? "Yes, the minimum order is " + kes(s.minOrder) + "." : "No minimum order. Order one bottle or a full crate."],
    ["Is delivery free?", (s.freeOver != null ? "Delivery is free on orders over " + kes(s.freeOver) + ". " : "") + (free ? free + " Elsewhere the fee follows the Uber price for your address, and we confirm it before dispatch." : "The fee follows the Uber price for your address, and we confirm it before dispatch.")],
    ["How can I pay?", "M-Pesa, card, or cash to the rider on delivery. Prices are in Kenya shillings and include VAT."],
    ["Do I need ID?", "You must be 18 or over to buy alcohol, cigarettes or vapes. The rider checks your ID and can refuse delivery without it."],
    ["Can I collect from the store?", "Yes. Collect from " + place + "." + (s.phone ? " Call " + s.phone + " so we can have it ready." : "")],
    ["When are you open?", hl ? hl + "." : "Opening hours will be announced soon."]
  ];
}

export function faqHtml(s) {
  return html`${faqItems(s).map(([q, a]) => html`<details><summary>${q}</summary><p>${a}</p></details>`)}`;
}
