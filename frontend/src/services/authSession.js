const USER_KEY = "inventory_user";
const LEGACY_USER_KEY = "tm_user";

export function readAuthUser() {
  return localStorage.getItem(USER_KEY)
    ?? sessionStorage.getItem(USER_KEY)
    ?? sessionStorage.getItem(LEGACY_USER_KEY)
    ?? localStorage.getItem(LEGACY_USER_KEY);
}

export function writeAuthUser(userValue) {
  localStorage.setItem(USER_KEY, userValue);
  sessionStorage.setItem(USER_KEY, userValue);
  sessionStorage.removeItem(LEGACY_USER_KEY);
  localStorage.removeItem(LEGACY_USER_KEY);
}

export function clearAuthUser() {
  sessionStorage.removeItem(USER_KEY);
  localStorage.removeItem(USER_KEY);
  sessionStorage.removeItem(LEGACY_USER_KEY);
  localStorage.removeItem(LEGACY_USER_KEY);
}
