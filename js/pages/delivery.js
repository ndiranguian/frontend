import { mountLayout } from "../layout.js";
import { deliveryHtml } from "../sections.js";
import { render, html, $ } from "../ui.js";

const { settings } = await mountLayout({ active: "delivery" });
render($("#content"), settings ? deliveryHtml(settings) : html`<div class="empty">We could not load this page. Please refresh.</div>`);
