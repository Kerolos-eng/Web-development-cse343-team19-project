const storageKey = "threadline.session";
let token = sessionStorage.getItem(storageKey);
const expiredListeners = new Set();

export function getToken() {
  return token;
}

export function setToken(nextToken) {
  token = nextToken;
  if (token) sessionStorage.setItem(storageKey, token);
  else sessionStorage.removeItem(storageKey);
}

export function expireSession(requestToken) {
  if (!requestToken || requestToken !== token) return;
  setToken(null);
  expiredListeners.forEach((listener) => listener());
}

export function onSessionExpired(listener) {
  expiredListeners.add(listener);
  return () => expiredListeners.delete(listener);
}
