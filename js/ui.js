// Small UI helpers. The html`` tag escapes every value, so user text can never become markup.
// Wrap trusted markup in raw() to skip escaping.

class Safe {
  constructor(s) { this.s = s; }
  toString() { return this.s; }
}

const MAP = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

export const esc = v => String(v ?? "").replace(/[&<>"']/g, c => MAP[c]);

function part(v) {
  if (v == null || v === false) return "";
  if (v instanceof Safe) return v.s;
  if (Array.isArray(v)) return v.map(part).join("");
  return esc(v);
}

export const html = (strings, ...vals) =>
  new Safe(strings.reduce((out, s, i) => out + s + (i < vals.length ? part(vals[i]) : ""), ""));

export const raw = s => new Safe(String(s));

export function render(el, content) {
  el.innerHTML = part(content);
}

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

// Delegated event helper: on(root, "click", "[data-add]", (event, element) => { ... })
export function on(root, type, selector, handler) {
  root.addEventListener(type, e => {
    const target = e.target instanceof Element ? e.target.closest(selector) : null;
    if (target && root.contains(target)) handler(e, target);
  });
}

export function toast(message, kind = "info") {
  let box = document.getElementById("toasts");
  if (!box) {
    box = document.createElement("div");
    box.id = "toasts";
    box.className = "toasts";
    box.setAttribute("aria-live", "polite");
    document.body.append(box);
  }
  const t = document.createElement("div");
  t.className = kind === "error" ? "toast error" : "toast";
  t.textContent = message;
  box.append(t);
  setTimeout(() => t.remove(), kind === "error" ? 6000 : 3500);
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch { /* fall through to the older method */ }
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.className = "sr-only";
  document.body.append(ta);
  ta.select();
  let ok = false;
  try { ok = document.execCommand("copy"); } catch { ok = false; }
  ta.remove();
  return ok;
}

// Disable a button while an async action runs.
export async function busy(button, action) {
  if (button) button.disabled = true;
  try {
    return await action();
  } finally {
    if (button) button.disabled = false;
  }
}

// Only allow redirects to pages inside this site, like "admin/orders.html".
export function safeNext(value, fallback) {
  return typeof value === "string" && /^[a-z0-9/_.-]+\.html$/.test(value) && !value.includes("..") && !value.startsWith("/")
    ? value
    : fallback;
}
