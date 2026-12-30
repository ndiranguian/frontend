// Admin users: add staff, change roles, switch accounts off, reset passwords.
import { mountAdmin } from "./shell.js";
import { api } from "../api.js";
import { html, render, $, on, toast, busy } from "../ui.js";
import { fmtDate } from "../format.js";

const { me } = await mountAdmin({ active: "users", adminOnly: true });

let users = [];
const dlg = $("#user-dialog");

async function load() {
  $("#err").hidden = true;
  try { users = await api.admin.users($("#u-role").value || undefined); draw(); }
  catch (e) { $("#err").textContent = e.message; $("#err").hidden = false; }
}

function draw() {
  render($("#list"), users.length ? html`<div class="table-wrap"><table>
    <thead><tr><th>Name</th><th>Role</th><th>Status</th><th>Joined</th><th></th></tr></thead>
    <tbody>${users.map(u => html`<tr>
      <td><b>${u.fullName}</b>${u.id === me.id ? html` <span class="chip">You</span>` : ""}<br><span class="small">${u.phone}</span></td>
      <td><select data-role="${u.id}" aria-label="Role for ${u.fullName}" ${u.id === me.id ? "disabled" : ""}>
        ${["Customer", "Staff", "Admin"].map(r => html`<option value="${r}" ${r === u.role ? "selected" : ""}>${r}</option>`)}</select></td>
      <td><span class="chip ${u.isActive ? "good" : "bad"}">${u.isActive ? "Active" : "Switched off"}</span></td>
      <td>${fmtDate(u.createdAt)}</td>
      <td><div class="actions">
        ${u.id === me.id ? "" : html`<button class="btn ghost small-btn" type="button" data-active="${u.id}" data-to="${u.isActive ? "off" : "on"}">${u.isActive ? "Switch off" : "Switch on"}</button>`}
        <button class="btn ghost small-btn" type="button" data-pass="${u.id}">Reset password</button></div></td></tr>`)}</tbody>
  </table></div>` : html`<div class="empty">No users in this group.</div>`);
}

const find = id => users.find(u => u.id === Number(id) || String(u.id) === String(id));
const swap = u => { users = users.map(x => (x.id === u.id ? u : x)); draw(); };

on($("#list"), "change", "[data-role]", async (e, sel) => {
  const u = find(sel.dataset.role);
  try { swap(await api.admin.setRole(u.id, sel.value)); toast("Role changed."); }
  catch (err) { toast(err.message, "error"); draw(); }
});
on($("#list"), "click", "[data-active]", async (e, b) => {
  const u = find(b.dataset.active);
  try { swap(await busy(b, () => api.admin.setActive(u.id, b.dataset.to === "on"))); } catch (err) { toast(err.message, "error"); }
});
on($("#list"), "click", "[data-pass]", async (e, b) => {
  const u = find(b.dataset.pass);
  const pw = prompt("New password for " + u.fullName + " (8+ characters, with a number)");
  if (!pw) return;
  if (pw.length < 8 || !/\d/.test(pw)) { toast("Use at least 8 characters with a number.", "error"); return; }
  try { await api.admin.setPassword(u.id, pw); toast("Password changed. Share it privately."); } catch (err) { toast(err.message, "error"); }
});

$("#add-user").addEventListener("click", () => { $("#user-form").reset(); $("#uf-msg").textContent = ""; dlg.showModal(); });
on(dlg, "click", "[data-close]", () => dlg.close());
$("#user-form").addEventListener("submit", async e => {
  e.preventDefault();
  const msg = $("#uf-msg");
  msg.textContent = "";
  const body = { fullName: $("#uf-name").value.trim(), phone: $("#uf-phone").value.trim(), password: $("#uf-pass").value, role: $("#uf-role").value };
  if (!body.fullName) { msg.textContent = "Enter a name."; return; }
  if (!/^(?:\+?254|0)[17]\d{8}$/.test(body.phone.replace(/[\s-]+/g, ""))) { msg.textContent = "Enter a Kenyan phone number, like 0712 345 678."; return; }
  if (body.password.length < 8 || !/\d/.test(body.password)) { msg.textContent = "Use at least 8 characters with a number."; return; }
  try { await busy($("#uf-save"), () => api.admin.createUser(body)); dlg.close(); toast("User created."); await load(); }
  catch (err) { msg.textContent = err.message; }
});
$("#u-role").addEventListener("change", load);
load();
