// Shared by every admin page: checks who is signed in, draws the header and nav.
// Hiding links here is only for convenience. The server enforces every permission.
import { getMe, isStaff, isAdmin, signOut } from "../session.js";
import { html, render, $ } from "../ui.js";
import { startLive } from "./live.js";

export async function mountAdmin({ active, adminOnly = false }) {
  const me = await getMe();
  if (!me) { location.replace("../login.html?next=admin/" + location.pathname.split("/").pop()); return new Promise(() => {}); }
  if (!isStaff(me) || (adminOnly && !isAdmin(me))) {
    render($("#admin-root"), html`<div class="wrap page narrow"><div class="note bad">You do not have access to this page.</div><p class="mt-2"><a href="../index.html">Back to the shop</a></p></div>`);
    return new Promise(() => {});
  }
  const links = [
    { id: "dashboard", href: "index.html", label: "Dashboard", admin: true },
    { id: "orders", href: "orders.html", label: "Orders" },
    { id: "products", href: "products.html", label: "Products" },
    { id: "users", href: "users.html", label: "Users", admin: true }
  ].filter(l => !l.admin || isAdmin(me));
  render($("#admin-header"), html`<header class="top">
    <div class="wrap admin-header-bar">
      <a class="brand" href="../index.html">Drinkapp <span class="brand-tag">Admin</span></a>
      <nav class="nav open-always" aria-label="Admin">
        ${links.map(l => html`<a href="${l.href}" ${l.id === active ? html`aria-current="page"` : ""}>${l.label}</a>`)}
        <a href="../index.html">View shop</a>
        <button class="linklike live-toggle" type="button" id="live-toggle" aria-pressed="false">Alerts: off</button>
        <button class="linklike" type="button" id="admin-signout">Sign out (${me.fullName})</button>
      </nav>
    </div></header>
    <div id="live-banner" class="live-banner" role="status" aria-live="polite" hidden></div>`);
  $("#admin-signout").addEventListener("click", async () => {
    try { await signOut(); } finally { location.href = "../index.html"; }
  });
  startLive();
  return { me, isAdmin: isAdmin(me) };
}
