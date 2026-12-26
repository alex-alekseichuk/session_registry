// Tokens from this API normally carry no exp claim; when one is present we honour it.
export function isTokenExpired(token) {
  if (!token) return true;
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return typeof payload.exp === 'number' && Date.now() / 1000 >= payload.exp;
  } catch {
    return true;
  }
}

// The user id embedded in the bearer token (used to scope query caches).
export function tokenUserId(token) {
  if (!token) return null;
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return Number(payload.userId) || null;
  } catch {
    return null;
  }
}
