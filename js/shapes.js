// Simple bottle illustrations used when a product has no photo.
const SHAPES = {
  wine: '<path d="M26 4h8v18c0 6 8 10 8 22v30a3 3 0 0 1-3 3H21a3 3 0 0 1-3-3V44c0-12 8-16 8-22z" fill="currentColor"/><rect class="lb" x="21" y="48" width="18" height="20" rx="2"/>',
  spirit: '<path d="M24 4h12v10l8 10v50a3 3 0 0 1-3 3H19a3 3 0 0 1-3-3V24l8-10z" fill="currentColor"/><rect class="lb" x="20" y="38" width="20" height="26" rx="2"/>',
  water: '<path d="M25 4h10v8l6 10v52a3 3 0 0 1-3 3H22a3 3 0 0 1-3-3V22l6-10z" fill="currentColor"/><rect class="gl" x="22" y="32" width="16" height="30" rx="2"/><rect class="lb" x="22" y="40" width="16" height="10"/>',
  can: '<rect x="18" y="8" width="24" height="68" rx="5" fill="currentColor"/><rect class="lb" x="21" y="30" width="18" height="24" rx="2"/>',
  pack: '<rect x="14" y="18" width="32" height="52" rx="3" fill="currentColor"/><rect class="lb" x="14" y="34" width="32" height="14"/><rect class="gl" x="18" y="22" width="24" height="6" rx="1"/>',
  vape: '<rect x="24" y="4" width="12" height="10" rx="3" fill="currentColor"/><rect x="18" y="14" width="24" height="62" rx="9" fill="currentColor"/><rect class="lb" x="22" y="34" width="16" height="18" rx="2"/>'
};

const BY_CATEGORY = {
  whisky: "spirit", gin: "spirit", vodka: "spirit", wine: "wine",
  "water-mixers": "can", "cigarettes-vapes": "pack"
};

export function shapeFor(product) {
  if (product.shape && SHAPES[product.shape]) return product.shape;
  return BY_CATEGORY[product.categorySlug] || "spirit";
}

export function shapeSvg(shape) {
  return '<svg viewBox="0 0 60 80" aria-hidden="true">' + (SHAPES[shape] || SHAPES.spirit) + "</svg>";
}
