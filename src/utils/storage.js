const memoryFallback = new Map();

export const safeStorage = {
  getItem(key) {
    try {
      return window.sessionStorage?.getItem(key) || window.localStorage?.getItem(key) || memoryFallback.get(key) || null;
    } catch {
      return memoryFallback.get(key) || null;
    }
  },
  setItem(key, value) {
    memoryFallback.set(key, value);
    try {
      window.localStorage?.setItem(key, value);
    } catch {
      // Fallback kept in memory for restricted webviews
    }
  },
  removeItem(key) {
    memoryFallback.delete(key);
    try {
      window.localStorage?.removeItem(key);
      window.sessionStorage?.removeItem(key);
    } catch {
      // Ignore storage access restrictions
    }
  },
};
