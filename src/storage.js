/**
 * StorageService — thin wrapper around localStorage.
 * All methods are wrapped in try/catch so the app degrades gracefully
 * when storage is blocked (private browsing, quota exceeded, etc.).
 */
const StorageService = {
  /**
   * Retrieve and JSON-parse a value from localStorage.
   * Returns null if the key doesn't exist or parsing fails.
   * @template T
   * @param {string} key
   * @returns {T | null}
   */
  get(key) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return null;
      return JSON.parse(raw);
    } catch {
      return null;
    }
  },

  /**
   * JSON-serialize and store a value in localStorage.
   * Silently no-ops if storage is unavailable.
   * @template T
   * @param {string} key
   * @param {T} value
   */
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage unavailable — silently skip
    }
  },

  /**
   * Remove a key from localStorage.
   * Silently no-ops if storage is unavailable.
   * @param {string} key
   */
  remove(key) {
    try {
      localStorage.removeItem(key);
    } catch {
      // Storage unavailable — silently skip
    }
  },

  /**
   * Check whether localStorage is available and writable.
   * @returns {boolean}
   */
  isAvailable() {
    const testKey = '__semestrix_storage_test__';
    try {
      localStorage.setItem(testKey, '1');
      localStorage.removeItem(testKey);
      return true;
    } catch {
      return false;
    }
  },
};

export default StorageService;
