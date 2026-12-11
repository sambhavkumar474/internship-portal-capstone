'use strict';

const path = require('node:path');
const express = require('express');
const { validateInternship } = require('./validate');
const { toRow, COLUMNS } = require('./db');
const { securityHeaders } = require('./security');
const { applicationsRouter } = require('./applications');
const { requestId } = require('./request-id');
const { createLogger, requestLogger } = require('./logger');
const { healthRouter } = require('./health');

const PAGE_SIZE_DEFAULT = 10;
const PAGE_SIZE_MAX = 50;

function ok(res, data, extra = {}, code = 200) {
  return res.status(code).json({ status: 'ok', data, ...extra });
}

function fail(res, code, errorCode, message, details) {
  const error = { code: errorCode, message };
  if (details) error.details = details;
  return res.status(code).json({ status: 'error', error });
}

function toApi(row) {
  return {
    ...row,
    skills: JSON.parse(row.skills),
    applications_open: row.applications_open === 1
  };
}

function createApp(db, options = {}) {
  const logger = options.logger || createLogger({ level: process.env.LOG_LEVEL || 'info' });
  const app = express();

  app.disable('x-powered-by');
  app.use(requestId());
  app.use(securityHeaders());
  app.use('/api', healthRouter(db));
  app.use(requestLogger(logger));
  app.use(express.json({ limit: '20kb' }));
  app.use(express.static(path.join(__dirname, '..', 'public')));
  app.use(applicationsRouter(db, { limit: options.applyLimit }));

  app.get('/api/internships', (req, res) => {
    const { q, domain, mode } = req.query;

    function validNumber(value, fallback, min, max) {
      if (value === undefined || value === '') return fallback;
      if (!/^\d+$/.test(String(value))) return null;
      const number = Number(value);
      return Number.isSafeInteger(number) && number >= min && number <= max
        ? number : null;
    }

    const page = validNumber(req.query.page, 1, 1, Number.MAX_SAFE_INTEGER);
    const pageSize = validNumber(req.query.pageSize, PAGE_SIZE_DEFAULT, 1, PAGE_SIZE_MAX);

    if (page === null || pageSize === null) {
      return fail(res, 400, 'VALIDATION_ERROR',
        'Invalid page or pageSize', [
          { field: page === null ? 'page' : 'pageSize',
            message: page === null ? 'Must be a whole number >= 1' : 'Must be between 1 and 50' }
        ]);
    }

    const conditions = [];
    const values = [];

    if (q !== undefined) {
      if (typeof q !== 'string') {
        return fail(res, 400, 'VALIDATION_ERROR', 'Invalid search query');
      }
      conditions.push('(title LIKE ? COLLATE NOCASE OR skills LIKE ? COLLATE NOCASE)');
      values.push(`%${q}%`, `%${q}%`);
    }

    if (domain !== undefined) {
      if (typeof domain !== 'string') {
        return fail(res, 400, 'VALIDATION_ERROR', 'Invalid domain');
      }
      conditions.push('domain = ?');
      values.push(domain);
    }

    if (mode !== undefined) {
      if (typeof mode !== 'string') {
        return fail(res, 400, 'VALIDATION_ERROR', 'Invalid mode');
      }
      conditions.push('mode = ?');
      values.push(mode);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const total = db.prepare(
      `SELECT COUNT(*) AS n FROM internships ${where}`
    ).get(...values).n;

    const rows = db.prepare(
      `SELECT * FROM internships ${where} ORDER BY id LIMIT ? OFFSET ?`
    ).all(...values, pageSize, (page - 1) * pageSize);

    return ok(res, rows.map(toApi), {
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize)
      }
    });
  });

  app.get('/api/internships/:id', (req, res) => {
    const row = db.prepare(
      'SELECT * FROM internships WHERE id = ?'
    ).get(req.params.id);

    if (!row) return fail(res, 404, 'NOT_FOUND', 'Internship not found');

    return ok(res, toApi(row));
  });

  app.post('/api/internships', (req, res) => {
    const errors = validateInternship(req.body);

    if (errors.length) {
      return fail(res, 400, 'VALIDATION_ERROR',
        'Some fields are not valid', errors);
    }

    const item = req.body;

    const existing = db.prepare(
      'SELECT id FROM internships WHERE id = ?'
    ).get(item.id);

    if (existing) {
      return fail(res, 409, 'CONFLICT', 'Internship ID already exists');
    }

    try {
      db.prepare(
        `INSERT INTO internships (${COLUMNS.join(', ')})
         VALUES (${COLUMNS.map(() => '?').join(', ')})`
      ).run(...toRow(item));

      const row = db.prepare(
        'SELECT * FROM internships WHERE id = ?'
      ).get(item.id);

      res.location(`/api/internships/${item.id}`);
      return ok(res, toApi(row), {}, 201);
    } catch (error) {
      logger.warn('create internship failed', { request_id: req.id, error: error.message });
      return fail(res, 400, 'VALIDATION_ERROR', 'Could not create internship');
    }
  });

  app.patch('/api/internships/:id', (req, res) => {
    const oldRow = db.prepare(
      'SELECT * FROM internships WHERE id = ?'
    ).get(req.params.id);

    if (!oldRow) {
      return fail(res, 404, 'NOT_FOUND', 'Internship not found');
    }

    const errors = validateInternship(req.body, { partial: true });

    if (errors.length) {
      return fail(res, 400, 'VALIDATION_ERROR',
        'Some fields are not valid', errors);
    }

    const oldItem = toApi(oldRow);
    const updated = { ...oldItem, ...req.body };

    const fullErrors = validateInternship(updated);

    if (fullErrors.length) {
      return fail(res, 400, 'VALIDATION_ERROR',
        'Some fields are not valid', fullErrors);
    }

    const updateColumns = COLUMNS.filter(column => column !== 'id');
    const rowValues = toRow(updated);

    const values = updateColumns.map(column =>
      rowValues[COLUMNS.indexOf(column)]
    );

    db.prepare(
      `UPDATE internships SET ${updateColumns.map(c => `${c} = ?`).join(', ')}
       WHERE id = ?`
    ).run(...values, req.params.id);

    const newRow = db.prepare(
      'SELECT * FROM internships WHERE id = ?'
    ).get(req.params.id);

    return ok(res, toApi(newRow));
  });

  app.delete('/api/internships/:id', (req, res) => {
    const result = db.prepare(
      'DELETE FROM internships WHERE id = ?'
    ).run(req.params.id);

    if (result.changes === 0) {
      return fail(res, 404, 'NOT_FOUND', 'Internship not found');
    }

    return res.status(204).end();
  });

  app.use((req, res) =>
    fail(res, 404, 'NOT_FOUND', 'No such route')
  );

  app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') {
      return fail(res, 400, 'BAD_JSON', 'The request body is not valid JSON');
    }

    if (err.type === 'entity.too.large') {
      return fail(res, 413, 'TOO_LARGE', 'The request body is too large');
    }

    logger.error('unexpected error', { request_id: req.id, error: err.message });
    return fail(res, 500, 'SERVER_ERROR', 'Something went wrong');
  });

  return app;
}

module.exports = {
  createApp,
  ok,
  fail,
  toApi,
  PAGE_SIZE_DEFAULT,
  PAGE_SIZE_MAX,
  COLUMNS,
  toRow
};