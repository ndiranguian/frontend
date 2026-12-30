// Sign in and create-account forms.
import { mountLayout } from "../layout.js";
import { api } from "../api.js";
import { setMe, getMe } from "../session.js";
import { $, busy, safeNext } from "../ui.js";

await mountLayout({ active: "account" });

const next = safeNext(new URLSearchParams(location.search).get("next"), "account.html");
if (await getMe()) location.replace(next);

const PHONE = /^(?:\+?254|0)[17]\d{8}$/;
const clean = v => v.replace(/[\s-]+/g, "");

$("#login-form").addEventListener("submit", async e => {
  e.preventDefault();
  const msg = $("#l-msg");
  msg.textContent = "";
  const phone = $("#l-phone").value.trim();
  const password = $("#l-pass").value;
  if (!PHONE.test(clean(phone))) { msg.textContent = "Enter a Kenyan phone number, like 0712 345 678."; return; }
  if (!password) { msg.textContent = "Enter your password."; return; }
  try {
    const me = await busy($("#l-submit"), () => api.login({ phone, password }));
    setMe(me);
    location.href = next;
  } catch (err) { msg.textContent = err.message; }
});

$("#reg-form").addEventListener("submit", async e => {
  e.preventDefault();
  const msg = $("#r-msg");
  msg.textContent = "";
  const fullName = $("#r-name").value.trim();
  const phone = $("#r-phone").value.trim();
  const email = $("#r-email").value.trim();
  const password = $("#r-pass").value;
  if (!fullName) { msg.textContent = "Enter your name."; return; }
  if (!PHONE.test(clean(phone))) { msg.textContent = "Enter a Kenyan phone number, like 0712 345 678."; return; }
  if (password.length < 8 || !/\d/.test(password)) { msg.textContent = "Use at least 8 characters with at least one number."; return; }
  try {
    const me = await busy($("#r-submit"), () => api.register({ fullName, phone, email: email || null, password }));
    setMe(me);
    location.href = next;
  } catch (err) { msg.textContent = err.message; }
});
