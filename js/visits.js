// Counts a page view for the admin analytics.
// Stores only a random visitor id in this browser. No IP address, no personal data.
import { api } from "./api.js";
import { STORAGE } from "./config.js";

export function trackVisit() {
  try {
    let id = localStorage.getItem(STORAGE.visitor);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(STORAGE.visitor, id);
    }
    api.visit({ visitorId: id, path: location.pathname, referrer: document.referrer || null }).catch(() => {});
  } catch { /* analytics must never break the page */ }
}
