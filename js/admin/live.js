// Live order alerts for every admin page. It asks the server every 10 seconds whether anything is new,
// and tells staff with a banner, the page title, a sound and (if allowed) a browser notification.
// Sound and notifications are switched on with the "Alerts" button, because browsers only allow
// sound after the person has tapped something on the page.
import { api } from "../api.js";
import { html, render, $ } from "../ui.js";
import { kes } from "../format.js";

const KEY_SEEN = "drinkapp.live.lastSeenOrder";
const KEY_SOUND = "drinkapp.live.sound";
const POLL_MS = 10000;

const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* storage can be blocked */ } }
};
const tab = {
  get(k) { try { return sessionStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { sessionStorage.setItem(k, v); } catch { /* storage can be blocked */ } }
};

// "Last order this device has been told about". Each browser tab keeps its own copy, so two open tabs
// both alert, and moving between admin pages in one tab does not alert twice. A tab opened fresh starts
// from the copy shared by the whole browser, so orders that arrived while nothing was open still alert.
function knownOrder() {
  const own = tab.get(KEY_SEEN);
  if (own !== null) return own;
  const shared = store.get(KEY_SEEN);
  if (shared !== null) tab.set(KEY_SEEN, shared); // pin this tab's starting point
  return shared;
}
function rememberOrder(n) {
  tab.set(KEY_SEEN, String(n));
  store.set(KEY_SEEN, String(n));
}

const baseTitle = document.title;
let timer = null;
let inFlight = false;
let stopped = false;
let failures = 0;
let lastChange = null; // when the server last saw any order change ("" = never), null until the first answer
let unseen = 0;        // new orders announced on this page and not dismissed yet
let audio = null;

const soundOn = () => store.get(KEY_SOUND) === "1";

function audioContext() {
  if (!audio) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    try { audio = new C(); } catch { return null; }
  }
  return audio;
}

// Two rising two-note chimes, made in the browser so there is no sound file to load.
function chime() {
  const ctx = audioContext();
  if (!ctx) return;
  if (ctx.state === "suspended" && ctx.resume) ctx.resume();
  const t0 = ctx.currentTime;
  [[880, 0], [1175, 0.18], [880, 0.6], [1175, 0.78]].forEach(([freq, at]) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, t0 + at);
    gain.gain.exponentialRampToValueAtTime(0.35, t0 + at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + at + 0.2);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0 + at);
    osc.stop(t0 + at + 0.24);
  });
}

function updateToggle() {
  const b = $("#live-toggle");
  if (!b) return;
  b.textContent = soundOn() ? "Alerts: on" : "Alerts: off";
  b.setAttribute("aria-pressed", soundOn() ? "true" : "false");
  b.title = soundOn() ? "Sound and notifications for new orders are on. Tap to turn off." : "Tap to turn on a sound and notification for new orders.";
}

function toggleSound() {
  const turnOn = !soundOn();
  store.set(KEY_SOUND, turnOn ? "1" : "0");
  updateToggle();
  if (!turnOn) return;
  chime(); // plays a test sound, and unlocks sound for this page
  try {
    if ("Notification" in window && Notification.permission === "default") {
      const r = Notification.requestPermission();
      if (r && r.catch) r.catch(() => {});
    }
  } catch { /* notifications are optional */ }
}

function setTitle() {
  document.title = unseen > 0 ? "(" + unseen + ") " + baseTitle : baseTitle;
}

function dismiss() {
  unseen = 0;
  setTitle();
  const el = $("#live-banner");
  if (el) { el.hidden = true; el.textContent = ""; }
}

function announce(feed, count) {
  unseen += count;
  setTitle();
  const text = count === 1 ? "New order " + feed.newestRef : count + " new orders";
  const detail = count === 1
    ? [feed.newestArea, feed.newestStatus === "awaitingQuote" ? "needs a delivery quote" : kes(feed.newestSubtotal)].filter(Boolean).join(" · ")
    : "latest is " + feed.newestRef;
  const el = $("#live-banner");
  if (el) {
    render(el, html`<div class="wrap live-banner-inner">
      <div class="live-banner-text">${unseen > count ? unseen + " new orders · latest " + feed.newestRef : text + " · " + detail}</div>
      <div class="live-banner-actions"><a class="btn" href="orders.html">View orders</a><button class="btn ghost" type="button" id="live-dismiss">Dismiss</button></div>
    </div>`);
    el.hidden = false;
  }
  if (soundOn()) chime();
  try {
    if (soundOn() && document.hidden && "Notification" in window && Notification.permission === "granted") {
      new Notification(text, { body: detail, tag: "drinkapp-order" });
    }
  } catch { /* some phones only allow notifications through a service worker */ }
}

function handle(feed) {
  const newest = feed.newestId || 0;
  const raw = knownOrder();
  const known = Number(raw);
  if (raw === null || !Number.isFinite(known) || newest < known) {
    rememberOrder(newest); // first visit on this device, or the data was reset: no alert
  } else if (newest > known) {
    rememberOrder(newest);
    announce(feed, newest - known);
  }
  const changed = feed.lastChangeAt || "";
  if (changed !== lastChange) {
    // Pages that show orders listen for this and reload their list straight away.
    if (lastChange !== null) window.dispatchEvent(new CustomEvent("drinkapp:orders-changed"));
    lastChange = changed;
  }
}

async function poll() {
  if (stopped || inFlight) return;
  inFlight = true;
  let delay = POLL_MS;
  try {
    handle(await api.admin.feed());
    failures = 0;
  } catch (e) {
    if (e && (e.status === 401 || e.status === 403)) { stopped = true; inFlight = false; return; }
    failures++;
    delay = Math.min(60000, POLL_MS * 2 ** Math.min(failures, 3));
  }
  inFlight = false;
  timer = setTimeout(poll, delay);
}

export function startLive() {
  updateToggle();
  const toggle = $("#live-toggle");
  if (toggle) toggle.addEventListener("click", toggleSound);
  const banner = $("#live-banner");
  if (banner) banner.addEventListener("click", e => { if (e.target instanceof Element && e.target.closest("#live-dismiss")) dismiss(); });
  // Browsers only allow sound after a tap, so the first tap anywhere on the page unlocks it.
  document.addEventListener("pointerdown", () => {
    if (soundOn()) { const ctx = audioContext(); if (ctx && ctx.state === "suspended" && ctx.resume) ctx.resume(); }
  }, { passive: true });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && !stopped) { clearTimeout(timer); poll(); }
  });
  poll();
}
