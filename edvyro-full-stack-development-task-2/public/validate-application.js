/* Application form rules, shared by the browser (window.ApplyRules) and the server (require).
   One set of rules means the client and the server can never disagree. */
(function (root) {
  'use strict';

  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  /** Only http and https links are allowed. javascript:, data: and others are refused. */
  function isSafeUrl(text) {
    if (typeof text !== 'string' || text.trim() === '') return false;
    try {
      const url = new URL(text.trim());
      return url.protocol === 'http:' || url.protocol === 'https:';
    } catch (err) {
      return false;
    }
  }

  /**
   * input = { name, email, portfolio_url, message }
   * returns { ok: boolean, errors: { field: message }, clean: { trimmed values } }
   */
  function validateApplication(input) {
    const data = input && typeof input === 'object' ? input : {};
    const errors = {};

    // Text ko saaf karo (string nahi hai toh khali maan lo)
    const text = (value) => (typeof value === 'string' ? value.trim() : '');

    const clean = {
      name: text(data.name),
      email: text(data.email),
      portfolio_url: text(data.portfolio_url),
      message: text(data.message)
    };

    // Name: 2 se 80 characters
    if (clean.name.length < 2 || clean.name.length > 80) {
      errors.name = 'Name must be 2 to 80 characters';
    }

    // Email: sahi format, max 254
    if (!clean.email || clean.email.length > 254 || !EMAIL.test(clean.email)) {
      errors.email = 'Enter a valid email address';
    }

    // Portfolio link: optional, par diya hai toh http/https hona chahiye
    if (clean.portfolio_url && !isSafeUrl(clean.portfolio_url)) {
      errors.portfolio_url = 'Link must start with http:// or https://';
    }

    // Message: optional, max 1000
    if (clean.message.length > 1000) {
      errors.message = 'Message must be 1000 characters or less';
    }

    return { ok: Object.keys(errors).length === 0, errors, clean };
  }

  const api = { isSafeUrl, validateApplication, EMAIL };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ApplyRules = api;
})(this);