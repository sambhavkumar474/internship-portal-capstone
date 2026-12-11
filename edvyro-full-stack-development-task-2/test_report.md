# Test Report: Task 04 Secure Application Integration

**Command:** `npm test` (Node built-in test runner, `node --test`)
**Date:** 11 December 2026
**Result:** ✅ 22 tests, 22 passed, 0 failed

## Automated tests

### API (from Task 2): `test/api.test.js`
| # | Test | Result |
|---|---|---|
| 1 | list uses the envelope and the default page size | ✅ |
| 2 | last page and ordering by id | ✅ |
| 3 | filters: domain, mode and q | ✅ |
| 4 | bad page numbers are 400 | ✅ |
| 5 | detail and 404 | ✅ |
| 6 | create returns 201 with a Location header | ✅ |
| 7 | create rejects bad input with details per field | ✅ |
| 8 | create rejects missing and unknown fields | ✅ |
| 9 | duplicate id is 409 | ✅ |
| 10 | patch changes only what was sent | ✅ |
| 11 | patch validates, refuses id changes and 404s | ✅ |
| 12 | delete is 204, then 404 | ✅ |
| 13 | broken JSON and unknown routes keep the error envelope | ✅ |

### Security (Task 4): `test/security.test.js`
| # | Test | Result |
|---|---|---|
| 14 | shared rules: names, emails and URLs | ✅ |
| 15 | security headers on every response | ✅ |
| 16 | a good application is saved (201) | ✅ |
| 17 | bad applications are refused with field details (400) | ✅ |
| 18 | duplicates (any letter case) and closed internships are 409; unknown is 404 | ✅ |
| 19 | rate limit answers 429 with Retry-After | ✅ |
| 20 | search input cannot change the SQL | ✅ |
| 21 | logs never contain the applicant's details | ✅ |
| 22 | fetchJson retries 5xx and network errors, but not 4xx | ✅ |

## Manual browser checks (http://localhost:4000)
| Check | Result |
|---|---|
| Internship cards load with "Showing X of Y" | ✅ |
| Error message + Retry button when the server is stopped | ✅ |
| Invalid email shows an error under the field | ✅ |
| Valid application shows "Application sent!" | ✅ |
| Same email again shows "already applied" | ✅ |