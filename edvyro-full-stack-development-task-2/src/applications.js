'use strict';
const express = require('express');
const { validateApplication } = require('../shared/validate-application');
const { fail, ok } = require('./app-helpers');
const { rateLimit } = require('./security');

/**
 * POST /api/internships/:id/applications
 * 201 { status: "ok", data: { id, internship_id, created_at } }
 * 400 VALIDATION_ERROR (details: [{ field, message }]), 404 NOT_FOUND,
 * 409 APPLICATIONS_CLOSED or DUPLICATE_APPLICATION, 429 RATE_LIMITED
 */
function applicationsRouter(db, { limit = { windowMs: 10 * 60 * 1000, max: 5 } } = {}) {
  const router = express.Router();

  router.post('/api/internships/:id/applications', rateLimit(limit), (req, res) => {
    // 1. Internship dhundo (? ke saath, safe tareeka)
    const internship = db.prepare(
      'SELECT id, applications_open FROM internships WHERE id = ?'
    ).get(req.params.id);

    if (!internship) {
      return fail(res, 404, 'NOT_FOUND', 'Internship not found');
    }

    // 2. Applications band hain?
    if (internship.applications_open === 0) {
      return fail(res, 409, 'APPLICATIONS_CLOSED', 'Applications are closed for this internship');
    }

    // 3. Form check karo (wahi rules jo browser mein hain)
    const result = validateApplication(req.body || {});
    if (!result.ok) {
      const details = Object.entries(result.errors).map(([field, message]) => ({ field, message }));
      return fail(res, 400, 'VALIDATION_ERROR', 'Some fields are not valid', details);
    }

    // 4. Database mein save karo (? ke saath)
    const c = result.clean;
    const createdAt = new Date().toISOString();

    try {
      const info = db.prepare(
                `INSERT INTO applications (internship_id, applicant_name, applicant_email, portfolio_url, message, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      ).run(
        internship.id,
        c.name,
        c.email,
        c.portfolio_url || null,
        c.message || null,
        createdAt
      );

      const id = Number(info.lastInsertRowid);

      // 5. Log mein koi personal detail nahi
      console.log(`application saved internship=${internship.id} id=${id}`);

      return ok(res, { id, internship_id: internship.id, created_at: createdAt }, {}, 201);
    } catch (error) {
      if (String(error.message).includes('UNIQUE')) {
        return fail(res, 409, 'DUPLICATE_APPLICATION', 'You have already applied for this internship');
      }
      console.error('application save failed:', error.code || 'unknown error');
      return fail(res, 500, 'SERVER_ERROR', 'Something went wrong');
    }
  });

  return router;
}

module.exports = { applicationsRouter };