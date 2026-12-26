import { defineStore } from 'pinia';
import { api } from '../api/client';
import { isTokenExpired, tokenUserId } from '../lib/jwt';
import { readStorage, writeStorage } from '../lib/storage';

const TOKEN_KEY = 'registry-admin-token';
const PENDING_ID_KEY = 'registry-admin-pending-id';

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: readStorage(TOKEN_KEY),
    // Admin id returned by register/login, used by check_sms_code.
    pendingAdminId: Number(readStorage(PENDING_ID_KEY)) || null,
  }),
  getters: {
    isAuthed: (state) => Boolean(state.token && !isTokenExpired(state.token)),
    // The admin id embedded in the bearer token (used to scope query caches).
    adminId: (state) => tokenUserId(state.token),
  },
  actions: {
    setToken(token) {
      this.token = token;
      writeStorage(TOKEN_KEY, token);
      this.clearPendingId();
    },
    setPendingAdminId(id) {
      this.pendingAdminId = id;
      writeStorage(PENDING_ID_KEY, String(id));
    },
    clearPendingId() {
      this.pendingAdminId = null;
      writeStorage(PENDING_ID_KEY, null);
    },
    logout() {
      this.token = null;
      writeStorage(TOKEN_KEY, null);
      this.clearPendingId();
    },
    async register(payload) {
      // org_name is optional: omit it when blank so the API's minLength check
      // only applies when an org name is actually provided (stored as NULL).
      const { org_name, ...rest } = payload;
      const body = org_name && org_name.trim() ? { ...rest, org_name: org_name.trim() } : rest;
      const { id } = await api.post('/admin/v1/register', body);
      this.setPendingAdminId(id);
    },
    async login(phone) {
      const { id } = await api.post('/admin/v1/login', { phone });
      this.setPendingAdminId(id);
    },
    async checkSmsCode(code) {
      const { token } = await api.post('/admin/v1/check_sms_code', {
        id: this.pendingAdminId,
        code,
      });
      this.setToken(token);
    },
  },
});

// Called once on page load: an expired admin access token is removed.
export function initAuth() {
  const token = readStorage(TOKEN_KEY);
  if (token && isTokenExpired(token)) writeStorage(TOKEN_KEY, null);
}
