import { defineStore } from 'pinia';
import { clientApi } from '../api/client';
import { isTokenExpired, tokenUserId } from '../lib/jwt';
import { readStorage, writeStorage } from '../lib/storage';

const TOKEN_KEY = 'registry-client-token';
const PENDING_ID_KEY = 'registry-client-pending-id';

// Client access token: the same auth flow as admin (register/login ->
// SMS code -> bearer token), but stored under its own keys so the two
// web UIs never share a session.
export const useClientAuthStore = defineStore('clientAuth', {
  state: () => ({
    token: readStorage(TOKEN_KEY),
    // Client id returned by register/login, used by check_sms_code.
    pendingClientId: Number(readStorage(PENDING_ID_KEY)) || null,
  }),
  getters: {
    isAuthed: (state) => Boolean(state.token && !isTokenExpired(state.token)),
    // The client id embedded in the bearer token (used to scope query caches).
    clientId: (state) => tokenUserId(state.token),
  },
  actions: {
    setToken(token) {
      this.token = token;
      writeStorage(TOKEN_KEY, token);
      this.clearPendingId();
    },
    setPendingClientId(id) {
      this.pendingClientId = id;
      writeStorage(PENDING_ID_KEY, String(id));
    },
    clearPendingId() {
      this.pendingClientId = null;
      writeStorage(PENDING_ID_KEY, null);
    },
    logout() {
      this.token = null;
      writeStorage(TOKEN_KEY, null);
      this.clearPendingId();
    },
    async register(payload) {
      const { id } = await clientApi.post('/client/v1/register', payload);
      this.setPendingClientId(id);
    },
    async login(phone) {
      const { id } = await clientApi.post('/client/v1/login', { phone });
      this.setPendingClientId(id);
    },
    async checkSmsCode(code) {
      const { token } = await clientApi.post('/client/v1/check_sms_code', {
        id: this.pendingClientId,
        code,
      });
      this.setToken(token);
    },
  },
});

// Called once on page load: an expired client access token is removed.
export function initClientAuth() {
  const token = readStorage(TOKEN_KEY);
  if (token && isTokenExpired(token)) writeStorage(TOKEN_KEY, null);
}
