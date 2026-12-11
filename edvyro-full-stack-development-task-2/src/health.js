'use strict';
const express = require('express');

function healthRouter(db, { version = process.env.APP_VERSION || 'dev' } = {}) {
  const router = express.Router();

  router.get('/health', (req, res) => {
    res.status(200).json({
      status: 'ok',
      data: { uptime_s: Math.round(process.uptime()), version },
    });
  });

  router.get('/ready', (req, res) => {
    try {
      db.prepare('SELECT 1').get();
      res.status(200).json({ status: 'ok', data: { db: 'ok' } });
    } catch (err) {
      res.status(503).json({
        status: 'error',
        error: { code: 'NOT_READY', message: 'Database is not available' },
      });
    }
  });

  return router;
}

module.exports = { healthRouter };