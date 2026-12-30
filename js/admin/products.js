// Admin products: add, edit, change stock, switch off, delete.
import { mountAdmin } from "./shell.js";
import { api } from "../api.js";
import { loadCategories } from "../catalog.js";
import { html, render, $, on, toast, busy } from "../ui.js";
import { kes, num } from "../format.js";
import { resizeToJpeg, sizeLabel } from "./photo.js";

const { isAdmin } = await mountAdmin({ active: "products" });

let products = [];
let categories = [];
let editingId = null;
let photo = { dataUrl: null, remove: false }; // a new photo waiting to be saved, or a request to remove the current one
const dlg = $("#product-dialog");
const msg = $("#pf-msg");

async function load() {
  $("#err").hidden = true;
  try {
    [products, categories] = await Promise.all([api.admin.products(), api.categories()]);
    draw();
  } catch (e) { $("#err").textContent = e.message; $("#err").hidden = false; }
}

function draw() {
  const q = $("#p-q").value.trim().toLowerCase();
  const list = products.filter(p => !q || (p.name + " " + p.categoryName).toLowerCase().includes(q));
  render($("#list"), list.length ? html`<div class="table-wrap"><table>
    <thead><tr><th>Product</th><th class="num">Price</th><th>Stock</th><th>Shop</th><th></th></tr></thead>
    <tbody>${list.map(p => html`<tr>
      <td><div class="prod-cell">${p.imageUrl ? html`<img class="thumb" src="${p.imageUrl}" alt="" loading="lazy" referrerpolicy="no-referrer">` : html`<span class="thumb empty-thumb" aria-hidden="true"></span>`}
        <div><b>${p.name}</b><br><span class="small">${p.categoryName}${p.size ? " · " + p.size : ""}</span></div></div></td>
      <td class="num">${kes(p.price)}${p.wasPrice ? html`<br><span class="small">was ${kes(p.wasPrice)}</span>` : ""}</td>
      <td><span class="stock-cell"><button type="button" data-stock="${p.id}" data-delta="-1" aria-label="Remove one ${p.name} from stock">−</button>
        <span class="mono">${num(p.stock)}</span>
        <button type="button" data-stock="${p.id}" data-delta="1" aria-label="Add one ${p.name} to stock">+</button></span>
        ${p.stock === 0 ? html`<span class="chip bad">Out</span>` : p.stock <= 5 ? html`<span class="chip warn">Low</span>` : ""}</td>
      <td><span class="chip ${p.isActive ? "good" : ""}">${p.isActive ? "Visible" : "Hidden"}</span></td>
      <td><div class="actions"><button class="btn ghost small-btn" type="button" data-edit="${p.id}">Edit</button>
        ${isAdmin ? html`<button class="btn danger small-btn" type="button" data-del="${p.id}">Delete</button>` : ""}</div></td></tr>`)}</tbody>
  </table></div>` : html`<div class="empty">${products.length ? "No products match." : "No products yet. Use Add product to stock the shelf."}</div>`);
}

function fill(p) {
  $("#pf-name").value = p?.name ?? "";
  $("#pf-cat").innerHTML = "";
  categories.forEach(c => $("#pf-cat").insertAdjacentHTML("beforeend", `<option value="${Number(c.id)}"></option>`));
  [...$("#pf-cat").options].forEach((o, i) => { o.textContent = categories[i].name; });
  $("#pf-cat").value = String(p?.categoryId ?? categories[0]?.id ?? "");
  $("#pf-size").value = p?.size ?? "";
  $("#pf-origin").value = p?.origin ?? "";
  $("#pf-abv").value = p?.abvPercent ?? "";
  $("#pf-price").value = p?.price ?? "";
  $("#pf-was").value = p?.wasPrice ?? "";
  $("#pf-stock").value = p?.stock ?? 0;
  $("#pf-shape").value = p?.shape ?? "";
  $("#pf-image").value = p?.imageUrl ?? "";
  $("#pf-active").checked = p ? p.isActive : true;
  msg.textContent = "";
  photo = { dataUrl: null, remove: false };
  drawPreview();
}

function drawPreview() {
  const typed = $("#pf-image").value.trim();
  const src = photo.dataUrl || (photo.remove ? "" : typed);
  const box = $("#pf-preview");
  if (src && (src.startsWith("data:image/") || src.startsWith("/") || /^https:\/\//i.test(src))) {
    render(box, html`<img src="${src}" alt="Product photo preview" referrerpolicy="no-referrer">`);
  } else {
    box.textContent = "No photo";
  }
  $("#pf-clear").hidden = !src;
  $("#pf-photo-hint").textContent = photo.dataUrl
    ? "New photo ready (" + sizeLabel(photo.dataUrl) + "). It is saved when you press Save."
    : "The picture is shrunk on your phone before it is saved.";
}

// Camera and gallery both end up here: shrink the picture, then show it.
for (const id of ["pf-file-camera", "pf-file-gallery"]) {
  $("#" + id).addEventListener("change", async e => {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    msg.textContent = "";
    try {
      photo = { dataUrl: await resizeToJpeg(file), remove: false };
      drawPreview();
    } catch (err) { msg.textContent = err.message; }
  });
}
$("#pf-take").addEventListener("click", () => $("#pf-file-camera").click());
$("#pf-pick").addEventListener("click", () => $("#pf-file-gallery").click());
$("#pf-clear").addEventListener("click", () => {
  photo = { dataUrl: null, remove: true };
  $("#pf-image").value = "";
  drawPreview();
});
$("#pf-image").addEventListener("input", drawPreview);

function openForm(p) {
  if (!categories.length) { toast(isAdmin ? "Add a category first." : "Ask an admin to add a category first.", "error"); return; }
  editingId = p ? p.id : null;
  $("#pd-title").textContent = p ? "Edit product" : "Add product";
  fill(p);
  dlg.showModal();
}

const numOrNull = v => (v === "" ? null : Number(v));

$("#product-form").addEventListener("submit", async e => {
  e.preventDefault();
  msg.textContent = "";
  const body = {
    name: $("#pf-name").value.trim(),
    categoryId: Number($("#pf-cat").value),
    size: $("#pf-size").value.trim() || null,
    origin: $("#pf-origin").value.trim() || null,
    abvPercent: numOrNull($("#pf-abv").value),
    price: Number($("#pf-price").value),
    wasPrice: numOrNull($("#pf-was").value),
    stock: Math.floor(Number($("#pf-stock").value)),
    isActive: $("#pf-active").checked,
    imageUrl: $("#pf-image").value.trim() || null,
    shape: $("#pf-shape").value || null
  };
  if (!body.name) { msg.textContent = "Enter a name."; return; }
  if (!(body.price > 0)) { msg.textContent = "Enter a price above 0."; return; }
  if (!(body.stock >= 0)) { msg.textContent = "Stock cannot be negative."; return; }
  if (body.wasPrice != null && body.wasPrice <= body.price) { msg.textContent = "The old price must be higher than the price, or left empty."; return; }
  if (body.imageUrl && !/^https:\/\//i.test(body.imageUrl)) { msg.textContent = "The image address must start with https://"; return; }
  try {
    const done = await busy($("#pf-save"), async () => {
      const saved = await (editingId ? api.admin.updateProduct(editingId, body) : api.admin.createProduct(body));
      let photoError = "";
      try {
        if (photo.dataUrl) await api.admin.uploadImage(saved.id, photo.dataUrl);
        else if (photo.remove && editingId) await api.admin.removeImage(saved.id);
      } catch (e) { photoError = e.message; }
      return { photoError };
    });
    const wasEdit = editingId != null;
    dlg.close();
    if (done.photoError) toast("Saved, but the photo did not upload: " + done.photoError + " Open the product to try again.", "error");
    else toast(wasEdit ? "Product updated." : "Product added.");
    await load();
  } catch (err) { msg.textContent = err.message; }
});

on(dlg, "click", "[data-close]", () => dlg.close());
$("#add-product").addEventListener("click", () => openForm(null));
on($("#list"), "click", "[data-edit]", (e, b) => openForm(products.find(p => p.id === Number(b.dataset.edit))));
on($("#list"), "click", "[data-stock]", async (e, b) => {
  try {
    const updated = await api.admin.adjustStock(Number(b.dataset.stock), { delta: Number(b.dataset.delta) });
    products = products.map(p => (p.id === updated.id ? updated : p));
    draw();
  } catch (err) { toast(err.message, "error"); }
});
on($("#list"), "click", "[data-del]", async (e, b) => {
  const p = products.find(x => x.id === Number(b.dataset.del));
  if (!p || !confirm("Delete " + p.name + "? If it has been ordered before it is hidden instead.")) return;
  try {
    const r = await busy(b, () => api.admin.deleteProduct(p.id));
    toast(r && r.deactivated ? "It has past orders, so it was hidden instead." : "Product deleted.");
    await load();
  } catch (err) { toast(err.message, "error"); }
});
$("#p-q").addEventListener("input", draw);

if (isAdmin) {
  $("#add-cat").hidden = false;
  $("#add-cat").addEventListener("click", async () => {
    const name = prompt("New category name");
    if (!name || !name.trim()) return;
    try { await api.admin.createCategory(name.trim()); toast("Category added."); await load(); } catch (err) { toast(err.message, "error"); }
  });
}
load();
