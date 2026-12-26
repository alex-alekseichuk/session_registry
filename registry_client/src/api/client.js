import { useAuthStore } from '../stores/auth';
import { useClientAuthStore } from '../stores/clientAuth';

// The API is reached same-origin: in development Vite proxies /admin/v1 and
// /client/v1 to the local registry_api, and in Docker nginx does the same.
// Set VITE_API_BASE_URL to point at a different API origin if needed.
export const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '';

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Builds a fetch wrapper that sends the given store's bearer token and
// logs the user out on 401. `getStore` must be a function: the store
// modules import this one, so the store bindings must be read lazily,
// not at module top level (circular ESM init would throw a TDZ error).
function makeClient(getStore) {
  async function request(method, path, body) {
    const auth = getStore();
    // Only send a body header when there is a body: Fastify rejects an
    // empty body when the content-type is application/json (take-place is
    // a bodyless POST).
    const headers = {};
    if (auth.token) headers.Authorization = `Bearer ${auth.token}`;
    if (body !== undefined) headers['Content-Type'] = 'application/json';

    const res = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });

    const data = await res.json().catch(() => null);
    if (!res.ok) {
      if (res.status === 401) auth.logout();
      throw new ApiError(res.status, data?.error || `Request failed (${res.status})`);
    }
    return data;
  }

  return {
    get: (path) => request('GET', path),
    post: (path, body) => request('POST', path, body),
    del: (path) => request('DELETE', path),
  };
}

// Admin UI: talks to /admin/v1 with the admin access token.
export const api = makeClient(() => useAuthStore());
// Client UI: talks to /client/v1 with the client access token.
export const clientApi = makeClient(() => useClientAuthStore());
