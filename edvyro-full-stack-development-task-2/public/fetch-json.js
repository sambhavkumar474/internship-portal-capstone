/* fetchJson with retry, for the browser (window.Net) and Node tests.
   Retry only when it may help: network errors and 5xx answers. Never retry 4xx (the request itself is wrong). */
(function (root) {
  'use strict';

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  /**
   * options: { retries = 2, delayMs = 400, fetchImpl = fetch, init = {} }
   * Waits delayMs, then delayMs * 2, ... between tries.
   * Resolves with { status, body } for any 2xx-4xx answer (body = parsed JSON or null).
   * Rejects with an Error after the last failed try (5xx or network error).
   */
  async function fetchJson(url, options = {}) {
    const {
      retries = 2,
      delayMs = 400,
      fetchImpl = (...args) => fetch(...args),
      init = {}
    } = options;

    let lastError = null;

    for (let attempt = 0; attempt <= retries; attempt++) {
      let res = null;

      // Request bhejo. Network fail hua toh error yaad rakho.
      try {
        res = await fetchImpl(url, init);
      } catch (err) {
        lastError = err instanceof Error ? err : new Error('Network error');
      }

      if (res) {
        if (res.status >= 500) {
          // Server ki galti: dobara try karne se fayda ho sakta hai
          lastError = new Error('Server error ' + res.status);
        } else {
          // 2xx, 3xx, 4xx: dobara try nahi, jawab wapas do
          let body = null;
          try {
            body = await res.json();
          } catch (err) {
            body = null;
          }
          return { status: res.status, body };
        }
      }

      // Aur tries bache hain? Thoda ruko (har baar double), phir dobara
      if (attempt < retries) {
        await sleep(delayMs * Math.pow(2, attempt));
      }
    }

    throw lastError || new Error('Request failed');
  }

  const api = { fetchJson, sleep };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Net = api;
})(this);