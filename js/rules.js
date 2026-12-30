// Delivery rules for DISPLAY only. The server repeats these checks and has the final say.

export function isFreeArea(area, list) {
  const a = String(area || "").trim().toLowerCase();
  if (!a || !Array.isArray(list)) return false;
  return list.some(item => {
    const k = String(item || "").trim().toLowerCase();
    return k !== "" && a.includes(k);
  });
}

// What the customer should be told about delivery for this area and basket.
export function deliveryFor(settings, area, subtotal) {
  const s = settings || {};
  const byArea = isFreeArea(area, s.freeAreas);
  const byAmount = s.freeOver != null && subtotal >= s.freeOver;
  return { free: byArea || byAmount, byArea, byAmount };
}

export function freeNote(settings) {
  const list = settings && Array.isArray(settings.freeAreas) ? settings.freeAreas.filter(Boolean) : [];
  return list.length ? "Delivery is free around " + list.join(", ") + "." : "";
}

export function hoursLabel(hours) {
  if (!hours) return null;
  if (hours.always) return "Open 24 hours, every day";
  if (hours.open && hours.close) return "Daily, " + hours.open + " to " + hours.close;
  return null;
}
