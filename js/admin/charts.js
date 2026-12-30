// Small SVG bar charts drawn by hand. No library. Colours come from CSS classes.
import { raw } from "../ui.js";
import { kes, num, shortDate } from "../format.js";

const W = 640, H = 220, L = 52, R = 8, T = 10, B = 26;

function niceMax(v) {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
}

// points: [{ date: "YYYY-MM-DD", value }]. format: number -> label for the axis and tooltips.
export function barChart(points, { format = num, cls = "" } = {}) {
  if (!points.length) return raw("");
  const max = niceMax(Math.max(...points.map(p => p.value)));
  const iw = W - L - R, ih = H - T - B;
  const slot = iw / points.length;
  const bw = Math.max(2, slot * 0.7);
  const y = v => T + ih - (v / max) * ih;
  const ticks = [0, 0.5, 1].map(f => max * f);
  const every = Math.max(1, Math.ceil(points.length / 7));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  let s = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Bar chart by day">`;
  for (const t of ticks) {
    s += `<line class="grid-line" x1="${L}" x2="${W - R}" y1="${y(t)}" y2="${y(t)}"/>`;
    s += `<text x="${L - 6}" y="${y(t) + 4}" text-anchor="end">${esc(format(t))}</text>`;
  }
  points.forEach((p, i) => {
    const x = L + i * slot + (slot - bw) / 2;
    const h = (p.value / max) * ih;
    s += `<rect class="bar ${cls}" x="${x.toFixed(1)}" y="${(T + ih - h).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(h, p.value > 0 ? 1 : 0).toFixed(1)}"><title>${esc(shortDate(p.date))}: ${esc(format(p.value))}</title></rect>`;
    if (i % every === 0) s += `<text x="${(x + bw / 2).toFixed(1)}" y="${H - 8}" text-anchor="middle">${esc(shortDate(p.date))}</text>`;
  });
  s += `<line class="zero" x1="${L}" x2="${W - R}" y1="${T + ih}" y2="${T + ih}"/></svg>`;
  return raw(s);
}

export const moneyAxis = v => (v >= 1000 ? Math.round(v / 100) / 10 + "k" : String(Math.round(v)));
export { kes };
