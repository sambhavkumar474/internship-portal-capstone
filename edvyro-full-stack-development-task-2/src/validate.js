
'use strict';

const DOMAINS = [
  "Cloud Computing",
  "Content Writing",
  "Cyber Security",
  "Data Analytics",
  "Digital Marketing",
  "Full Stack Development",
  "Python Development",
  "UI/UX"
];

const MODES = ['Remote', 'Hybrid', 'On-site'];

const FIELDS = [
  'id', 'title', 'domain', 'mode', 'location', 'skills',
  'openings', 'duration_weeks', 'apply_by',
  'applications_open', 'summary', 'team', 'organisation'
];

const REQUIRED = [
  'id', 'title', 'domain', 'mode', 'location',
  'skills', 'openings', 'duration_weeks', 'apply_by'
];

function isRealDate(text) {
  if (typeof text !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const d = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === text;
}

function validateInternship(body, { partial = false } = {}) {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    return [{ field: 'body', message: 'Send a JSON object' }];
  }

  const errors = [];
  const has = (f) => Object.prototype.hasOwnProperty.call(body, f);

  for (const key of Object.keys(body)) {
    if (!FIELDS.includes(key)) {
      errors.push({ field: key, message: 'Unknown field' });
    }
  }

  if (!partial) {
    for (const f of REQUIRED) {
      if (!has(f)) errors.push({ field: f, message: 'Required' });
    }
  }

  function checkString(field, min, max) {
    if (!has(field)) return;
    const value = body[field];
    if (typeof value !== 'string' ||
        value.trim().length < min ||
        value.trim().length > max) {
      errors.push({ field, message: `${min}-${max} characters` });
    }
  }

  if (partial && has('id')) {
    errors.push({ field: 'id', message: 'ID cannot be changed' });
  } else if (!partial && has('id')) {
    if (typeof body.id !== 'string' || !/^INT-\d{3,}$/.test(body.id)) {
      errors.push({ field: 'id', message: 'Must start with INT- followed by at least 3 digits' });
    }
  }

  checkString('title', 3, 80);
  checkString('location', 2, 60);

  if (has('domain') && !DOMAINS.includes(body.domain)) {
    errors.push({ field: 'domain', message: 'Invalid domain' });
  }

  if (has('mode') && !MODES.includes(body.mode)) {
    errors.push({ field: 'mode', message: 'Must be Remote, Hybrid or On-site' });
  }

  if (has('skills')) {
    const skills = body.skills;
    if (!Array.isArray(skills) || skills.length < 1 || skills.length > 8) {
      errors.push({ field: 'skills', message: 'Must contain 1-8 skills' });
    } else {
      skills.forEach((skill, index) => {
        if (typeof skill !== 'string' || skill.trim().length < 1 || skill.trim().length > 30) {
          errors.push({ field: 'skills', message: `Skill ${index + 1} must be 1-30 characters` });
        }
      });
    }
  }

  if (has('openings') &&
      (!Number.isInteger(body.openings) || body.openings < 1 || body.openings > 50)) {
    errors.push({ field: 'openings', message: 'Must be a whole number between 1 and 50' });
  }

  if (has('duration_weeks') &&
      (!Number.isInteger(body.duration_weeks) || body.duration_weeks < 1 || body.duration_weeks > 26)) {
    errors.push({ field: 'duration_weeks', message: 'Must be a whole number between 1 and 26' });
  }

  if (has('apply_by') && !isRealDate(body.apply_by)) {
    errors.push({ field: 'apply_by', message: 'Must be a real date in YYYY-MM-DD format' });
  }

  if (has('applications_open') && typeof body.applications_open !== 'boolean') {
    errors.push({ field: 'applications_open', message: 'Must be true or false' });
  }

  ['summary', 'team', 'organisation'].forEach(field => {
    if (has(field) &&
        (typeof body[field] !== 'string' || body[field].length > 300)) {
      errors.push({ field, message: 'Must be a string up to 300 characters' });
    }
  });

  return errors;
}

module.exports = { validateInternship, isRealDate, DOMAINS, MODES, FIELDS };
