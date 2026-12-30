// Who is signed in. Roles are only used here to show or hide screens;
// the server enforces every permission.
import { api, ApiError } from "./api.js";

let cached;

export async function getMe(force = false) {
  if (cached !== undefined && !force) return cached;
  try {
    cached = await api.me();
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) cached = null;
    else throw e;
  }
  return cached;
}

export function setMe(me) { cached = me; }

export const hasRole = (me, ...roles) => !!me && Array.isArray(me.roles) && me.roles.some(r => roles.includes(r));
export const isStaff = me => hasRole(me, "Staff", "Admin");
export const isAdmin = me => hasRole(me, "Admin");

export async function signOut() {
  try { await api.logout(); } finally { cached = null; }
}
