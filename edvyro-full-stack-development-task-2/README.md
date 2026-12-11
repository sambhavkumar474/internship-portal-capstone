# Internship Board API

A REST API for managing internship opportunities, developed using Node.js, Express.js and SQLite as part of the Advyro internship task.

## Features

- Create internship records.
- Retrieve all internships.
- Retrieve an internship by ID.
- Update internship details.
- Delete internship records.
- Search by title and skills.
- Filter by domain and mode.
- Pagination support.
- Input validation.
- Consistent JSON success and error responses.
- Persistent data storage using SQLite.

## Technology Stack

- Node.js
- Express.js
- SQLite
- JavaScript
- Postman
- Git and GitHub

## Installation and Setup

Requirements: Node.js 22.13 or newer and npm.

Clone or download the repository, open its folder in VS Code, and run:

```bash
npm install
npm run seed
npm start
```

The API runs at:

`http://localhost:4000/api/internships`

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Check API status |
| GET | `/api/internships` | Retrieve all internships |
| GET | `/api/internships/:id` | Retrieve one internship |
| POST | `/api/internships` | Create an internship |
| PATCH | `/api/internships/:id` | Update an internship |
| DELETE | `/api/internships/:id` | Delete an internship |

### Search and Filtering

The list endpoint supports:
- `q` – search internship titles and skills.
- `domain` – filter by internship domain.
- `mode` – filter by work mode.
- `page` – select the result page.
- `pageSize` – set the number of results per page.

## Response Format

Successful response:

```json
{
  "status": "ok",
  "data": {}
}
```

Error response:

```json
{
  "status": "error",
  "error": {
    "code": "NOT_FOUND",
    "message": "Internship not found"
  }
}
```

## Testing

API requests were tested using Postman.

Automated tests were executed using:

```bash
npm test
```

**Test results:**
- Total tests: 13
- Passed: 13
- Failed: 0

### Postman Tests Completed

- Health check
- Create internship – 201 Created
- Retrieve internships – 200 OK
- Retrieve internship by ID – 200 OK
- Update internship – 200 OK
- Delete internship – 204 No Content
- Invalid input – 400 Bad Request
- Missing internship – 404 Not Found

## Project Structure

```text
internship-board-api/
├── src/
│   ├── app.js
│   ├── db.js
│   ├── server.js
│   └── validate.js
├── db/
│   ├── schema.sql
│   └── seed.js
├── data/
├── test/
├── package.json
├── package-lock.json
├── api_contract.md
└── README.md
```

## Future Improvements

- Add user authentication and authorization.
- Add internship application management.
- Add more integration tests.
- Deploy the API to a cloud platform.

## Conclusion

The Internship Board API implements the core CRUD operations with SQLite persistence, input validation, filtering, pagination and structured error handling. All 13 automated tests passed successfully.

---

## Task 04: Secure Application Integration

The front end (`public/`) now loads internships from the API and has a secure application form.

### How to run
Needs Node.js 22.13 or newer (uses the built-in `node:sqlite`).

```
npm install
npm start      # open http://localhost:4000
npm test       # 22 tests
```

### New endpoint
`POST /api/internships/:id/applications`

| Answer | When |
|---|---|
| 201 | Application saved |
| 400 VALIDATION_ERROR | A field is not valid (details per field) |
| 404 NOT_FOUND | Internship does not exist |
| 409 APPLICATIONS_CLOSED | Applications are closed |
| 409 DUPLICATE_APPLICATION | Same email already applied (any letter case) |
| 429 RATE_LIMITED | Too many tries; see the Retry-After header |

### What the page does
- Shows **loading**, **empty**, **error + Retry** and **Load more** states.
- Network errors and 5xx answers are retried twice (400 ms, then 800 ms); 4xx answers are not retried.
- The form is checked in the browser **and** on the server with the same rules.
- The Send button is disabled while sending, so nobody can submit twice.

### Files added in this task
| File | Purpose |
|---|---|
| `shared/validate-application.js` | One set of form rules for browser and server |
| `public/validate-application.js` | **An exact copy** of the shared file, served to the browser |
| `src/security.js` | Rate limit and security headers |
| `src/applications.js` | The application endpoint |
| `src/app-helpers.js` | Shared `ok` / `fail` response helpers |
| `public/board.js`, `public/fetch-json.js` | Front end and fetch-with-retry |
| `test/security.test.js` | Security tests |

### Reports
- [Test report](test_report.md)
- [Security checklist](security_checklist.md)