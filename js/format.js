// Formatting helpers: money, dates (Nairobi time) and display labels.

const TZ = "Africa/Nairobi";

export const kes = n => (n == null ? "-" : "KSh " + Math.round(Number(n)).toLocaleString("en-US"));
export const num = n => Number(n || 0).toLocaleString("en-US");

export const fmtDateTime = iso =>
  new Intl.DateTimeFormat("en-GB", { timeZone: TZ, day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(iso));

export const fmtDate = iso =>
  new Intl.DateTimeFormat("en-GB", { timeZone: TZ, day: "2-digit", month: "short", year: "numeric" }).format(new Date(iso));

// Today as YYYY-MM-DD in Nairobi.
export const todayNairobi = () => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());

export function addDays(ymd, days) {
  const d = new Date(ymd + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export const shortDate = ymd => {
  const d = new Date(ymd + "T00:00:00Z");
  return d.toLocaleDateString("en-GB", { timeZone: "UTC", day: "2-digit", month: "short" });
};

export const STATUS_LABEL = {
  awaitingQuote: "Awaiting delivery quote",
  quoted: "Quote sent",
  confirmed: "Confirmed",
  packed: "Packed",
  dispatched: "On the way",
  delivered: "Delivered",
  cancelled: "Cancelled"
};

export const STATUS_CHIP = {
  awaitingQuote: "warn",
  quoted: "warn",
  confirmed: "dark",
  packed: "dark",
  dispatched: "red",
  delivered: "good",
  cancelled: "bad"
};

export const PAYMENT_LABEL = { mpesa: "M-Pesa", card: "Card", cash: "Cash on delivery" };
export const MOVEMENT_LABEL = { fast: "Fast", steady: "Steady", slow: "Slow", none: "No sales" };
export const MOVEMENT_CHIP = { fast: "good", steady: "dark", slow: "warn", none: "bad" };
