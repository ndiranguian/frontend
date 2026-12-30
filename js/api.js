// The only file that talks to the back end. Every endpoint is listed here,
// matching docs/API-CONTRACT.md. Pages never call fetch directly.
import { API_BASE } from "./config.js";

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function request(method, path, body) {
  const headers = { Accept: "application/json" };
  const options = { method, headers, credentials: "same-origin" };
  if (method !== "GET") headers["X-Requested-With"] = "fetch";
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }

  let res;
  try {
    res = await fetch(API_BASE + path, options);
  } catch {
    throw new ApiError(0, "Cannot reach the server. Check your connection and try again.");
  }

  if (res.status === 204) return null;
  let data = null;
  const text = await res.text();
  if (text) {
    try { data = JSON.parse(text); } catch { data = null; }
  }
  if (!res.ok) {
    throw new ApiError(res.status, (data && data.error) || "Something went wrong (" + res.status + ").");
  }
  return data;
}

const get = path => request("GET", path);
const post = (path, body) => request("POST", path, body === undefined ? {} : body);
const put = (path, body) => request("PUT", path, body);
const del = path => request("DELETE", path);

function qs(params) {
  const u = new URLSearchParams();
  for (const [k, v] of Object.entries(params || {})) {
    if (v !== undefined && v !== null && v !== "") u.set(k, v);
  }
  const s = u.toString();
  return s ? "?" + s : "";
}

const enc = encodeURIComponent;

export const api = {
  // Public
  settings: () => get("/settings"),
  categories: () => get("/categories"),
  products: () => get("/products"),
  createOrder: body => post("/orders", body),
  trackOrder: (ref, phone) => get("/orders/track" + qs({ ref, phone })),
  confirmOrder: (ref, phone) => post("/orders/" + enc(ref) + "/confirm", { phone }),
  cancelOrder: (ref, phone) => post("/orders/" + enc(ref) + "/cancel", { phone }),
  visit: body => post("/analytics/visit", body),

  // Account
  register: body => post("/auth/register", body),
  login: body => post("/auth/login", body),
  logout: () => post("/auth/logout"),
  me: () => get("/auth/me"),
  myOrders: () => get("/me/orders"),

  // Staff and admin
  admin: {
    products: () => get("/admin/products"),
    createProduct: body => post("/admin/products", body),
    updateProduct: (id, body) => put("/admin/products/" + id, body),
    adjustStock: (id, body) => post("/admin/products/" + id + "/stock", body),
    deleteProduct: id => del("/admin/products/" + id),
    uploadImage: (id, dataUrl) => post("/admin/products/" + id + "/image", { dataUrl }),
    removeImage: id => del("/admin/products/" + id + "/image"),
    createCategory: name => post("/admin/categories", { name }),
    updateCategory: (id, body) => put("/admin/categories/" + id, body),

    orders: params => get("/admin/orders" + qs(params)),
    feed: () => get("/admin/orders/feed"),
    order: id => get("/admin/orders/" + id),
    quote: (id, deliveryFee) => post("/admin/orders/" + id + "/quote", { deliveryFee }),
    setStatus: (id, status) => post("/admin/orders/" + id + "/status", { status }),
    setPayment: (id, paymentStatus) => post("/admin/orders/" + id + "/payment", { paymentStatus }),

    users: role => get("/admin/users" + qs({ role })),
    createUser: body => post("/admin/users", body),
    setRole: (id, role) => post("/admin/users/" + id + "/role", { role }),
    setActive: (id, isActive) => post("/admin/users/" + id + "/active", { isActive }),
    setPassword: (id, newPassword) => post("/admin/users/" + id + "/password", { newPassword }),

    summary: params => get("/admin/analytics/summary" + qs(params)),
    productStats: params => get("/admin/analytics/products" + qs(params))
  }
};
