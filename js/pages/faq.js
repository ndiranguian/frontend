import { mountLayout } from "../layout.js";
import { faqHtml } from "../sections.js";
import { render, html, $ } from "../ui.js";

const { settings } = await mountLayout({ active: "faq" });
render($("#content"), settings ? faqHtml(settings) : html`<div class="empty">We could not load this page. Please refresh.</div>`);
