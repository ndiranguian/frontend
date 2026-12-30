// Builds the header, strip, footer and basket on every public page.
// Each page calls: const { settings, me } = await mountLayout({ active: "shop" });
import { html, raw, render, $, on } from "./ui.js";
import { loadSettings } from "./catalog.js";
import { getMe, isStaff } from "./session.js";
import { cart } from "./cart.js";
import { mountBasket, openBasket } from "./basket.js";
import { trackVisit } from "./visits.js";
import { hoursLabel } from "./rules.js";

const NAV = [
  ["shop.html", "Shop", "shop"],
  ["delivery.html", "Delivery", "delivery"],
  ["stores.html", "Stores", "stores"],
  ["faq.html", "FAQ", "faq"],
  ["track.html", "Track order", "track"]
];

const LOGO = '<svg viewBox="0 0 34 34" aria-hidden="true"><circle cx="17" cy="17" r="17" fill="var(--red)"/><path d="M9 20l8-8 8 8" fill="none" stroke="var(--red-ink)" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

function stripHtml(settings) {
  if (!settings) return "";
  const open = settings.isOpenNow;
  const label = hoursLabel(settings.hours);
  if (open == null && !label) return "";
  return html`<div class="strip full"><div class="wrap">
    <span>${open == null ? "" : html`<span class="dot ${open ? "" : "off"}"></span>${open ? "Open now" : "Closed now"}`}${label ? " · " + label : ""}</span>
    <span>${settings.phone || ""}</span>
  </div></div>`;
}

function headerHtml(settings, me, active) {
  const brand = (settings && settings.brand) || "Drinkapp";
  const links = NAV.map(([href, label, key]) =>
    html`<a href="${href}" ${key === active ? raw('aria-current="page"') : ""}>${label}</a>`);
  const account = me
    ? html`<a href="account.html" ${active === "account" ? raw('aria-current="page"') : ""}>Hi, ${me.fullName.split(" ")[0]}</a>`
    : html`<a href="login.html" ${active === "login" ? raw('aria-current="page"') : ""}>Sign in</a>`;
  const admin = isStaff(me) ? html`<a href="admin/orders.html">Admin</a>` : "";
  return html`<header class="top full"><div class="wrap">
    <a class="brand" href="index.html">${raw(LOGO)}<span>${brand}</span></a>
    <nav class="nav" id="site-nav" aria-label="Main">${links}${account}${admin}</nav>
    <button class="pill basket-btn" id="open-basket" type="button" aria-label="Open basket">Basket <span class="count" id="basket-count">${cart.count()}</span></button>
    <button class="pill menu-btn" id="menu-btn" type="button" aria-expanded="false" aria-controls="site-nav">Menu</button>
  </div></header>`;
}

function footerHtml(settings) {
  const brand = (settings && settings.brand) || "Drinkapp";
  const place = settings ? [settings.address, settings.town].filter(Boolean).join(", ") : "";
  return html`<footer class="wrap site-footer">
    <p><b>${brand}</b>${place ? " · " + place : ""}${settings && settings.phone ? " · " + settings.phone : ""}</p>
    <nav aria-label="Footer">
      <a href="shop.html">Shop</a><a href="delivery.html">Delivery</a><a href="stores.html">Stores</a>
      <a href="faq.html">FAQ</a><a href="track.html">Track order</a><a href="login.html">Account</a>
    </nav>
    <p>You must be 18 or over to buy alcohol, cigarettes or vapes. Drink responsibly.</p>
  </footer>`;
}

export async function mountLayout({ active = "" } = {}) {
  let settings = null;
  let me = null;
  try { settings = await loadSettings(); } catch { /* pages show their own error */ }
  try { me = await getMe(); } catch { /* treated as signed out */ }

  render($("#site-header"), html`${stripHtml(settings)}${headerHtml(settings, me, active)}`);
  render($("#site-footer"), footerHtml(settings));

  $("#open-basket").addEventListener("click", openBasket);
  const menuBtn = $("#menu-btn");
  const nav = $("#site-nav");
  menuBtn.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    menuBtn.setAttribute("aria-expanded", String(open));
  });
  on(nav, "click", "a", () => nav.classList.remove("open"));
  cart.subscribe(() => { const c = $("#basket-count"); if (c) c.textContent = String(cart.count()); });

  await mountBasket($("#site-basket"));
  trackVisit();
  return { settings, me };
}
