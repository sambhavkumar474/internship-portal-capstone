# Security checklist (attach to your submission)

## Input

- [x] Same rules in the browser and on the server (shared file).
  → `shared/validate-application.js` is used by the server (`src/applications.js`) and the browser (`public/validate-application.js`, an exact copy).
- [x] The server checks everything again; the browser checks are only for speed.
  → `src/applications.js` runs `validateApplication()` on every request and returns 400 with field details.
- [x] Only http and https links accepted.
  → `isSafeUrl()` uses `new URL()` and allows only `http:` and `https:` (`javascript:` and `data:` are refused).
- [x] Body size limited (20 kb).
  → `express.json({ limit: '20kb' })` in `src/app.js`; larger bodies get 413.

## Database

- [x] Every query uses ? placeholders.
  → All SQL in `src/app.js` and `src/applications.js` passes user values through `?`. Test: "search input cannot change the SQL".
- [x] UNIQUE rule stops duplicate applications, even with different capital letters.
  → `UNIQUE (internship_id, applicant_email)` with `COLLATE NOCASE` in `db/schema.sql`; the API returns 409 DUPLICATE_APPLICATION.

## Abuse

- [x] Rate limit on the application endpoint (429 + Retry-After).
  → `rateLimit()` in `src/security.js`: 5 applications per 10 minutes per IP, then 429 RATE_LIMITED with a Retry-After header.
- [x] trust proxy set correctly for your host.
  → The app runs locally with no proxy, so `trust proxy` is not set (Express default, `req.ip` is the real client). If deployed behind one proxy (Render, Railway), add `app.set('trust proxy', 1)`. It is never set to `true`.

## Headers

- [x] Content-Security-Policy with default-src 'self' and frame-ancestors 'none'.
  → Set in `securityHeaders()` in `src/security.js`, applied first so every response gets it.
- [x] X-Content-Type-Options nosniff; Referrer-Policy; no X-Powered-By.
  → `nosniff`, `Referrer-Policy: no-referrer`, `X-Frame-Options: DENY`, `Permissions-Policy` set; `app.disable('x-powered-by')` in `src/app.js`.

## Output and logs

- [x] Cards and messages use textContent.
  → `public/board.js` builds cards with `createElement` and `textContent`; no `innerHTML` with API data.
- [x] Logs hold ids and status codes, never names, emails, links, messages, passwords or tokens.
  → Only `application saved internship=INT-xxx id=N` is logged. Test: "logs never contain the applicant's details".
- [x] Error answers never include stack traces.
  → The error handler in `src/app.js` returns a short message ("Something went wrong") and logs only `err.message` on the server.

## Secrets

- [x] .env is in .gitignore; .env.example has names only.
- [x] No keys in the front-end code.
  → The front end only calls same-origin `/api/...` URLs; there are no API keys anywhere in `public/`.