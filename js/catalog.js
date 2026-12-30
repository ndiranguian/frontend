// Loads shop data once per page and remembers it. Pass true to reload.
import { api } from "./api.js";

const memo = {};

function once(key, fn) {
  return (force = false) => {
    if (force || !memo[key]) {
      memo[key] = fn().catch(e => { delete memo[key]; throw e; });
    }
    return memo[key];
  };
}

export const loadSettings = once("settings", () => api.settings());
export const loadCategories = once("categories", () => api.categories());
export const loadProducts = once("products", () => api.products());
