import { mountLayout } from "../layout.js";
import { storesHtml } from "../sections.js";
import { render, html, $ } from "../ui.js";

const { settings } = await mountLayout({ active: "stores" });
render($("#content"), settings ? storesHtml(settings) : html`<div class="empty">We could not load this page. Please refresh.</div>`);
