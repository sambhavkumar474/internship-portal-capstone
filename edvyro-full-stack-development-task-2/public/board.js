/* Front end wired to the API. Serve it from Express (app.use(express.static('public'))) so the
   page and the API share one origin and no CORS setup is needed. */
'use strict';

const API = '/api/internships';
const els = {
  status: document.getElementById('status'),
  list: document.getElementById('list'),
  more: document.getElementById('more'),
  dialog: document.getElementById('apply'),
  form: document.getElementById('apply-form'),
  formStatus: document.getElementById('form-status'),
};
let page = 1;
let shown = 0;
let currentInternshipId = null;

const FIELDS = ['name', 'email', 'portfolio_url', 'message'];

/* ---------- Internship list ---------- */

function makeCard(item) {
  // ul/ol ke andar li, warna article
  const tag = /^(UL|OL)$/.test(els.list.tagName) ? 'li' : 'article';
  const card = document.createElement(tag);
  card.className = 'card';

  const title = document.createElement('h3');
  title.textContent = item.title;

  const info = document.createElement('p');
  info.textContent = `${item.domain} · ${item.mode} · ${item.location} · ${item.duration_weeks} weeks`;

  const skills = document.createElement('p');
  skills.textContent = 'Skills: ' + (Array.isArray(item.skills) ? item.skills.join(', ') : '');

  const applyBy = document.createElement('p');
  applyBy.textContent = 'Apply by: ' + item.apply_by;

  const button = document.createElement('button');
  button.type = 'button';
  if (item.applications_open) {
    button.textContent = 'Apply';
    button.addEventListener('click', () => openApply(item));
  } else {
    button.textContent = 'Applications closed';
    button.disabled = true;
  }

  card.append(title, info, skills, applyBy, button);
  return card;
}

async function loadPage(n) {
  els.list.setAttribute('aria-busy', 'true');
  els.status.textContent = 'Loading internships...';
  try {
    const { status, body } = await Net.fetchJson(`${API}?page=${n}&pageSize=10`);
    if (status !== 200) throw new Error(body?.error?.message || `HTTP ${status}`);

    // Page 1 = list naye sire se; Load more = neeche jodo
    if (n === 1) {
      els.list.replaceChildren();
      shown = 0;
    }
    for (const item of body.data) {
      els.list.append(makeCard(item));
      shown += 1;
    }

    const { total, totalPages } = body.pagination;

    if (total === 0) {
      // Khali list
      els.status.textContent = 'No internships found right now. Please check back later.';
      els.more.hidden = true;
    } else {
      els.status.textContent = `Showing ${shown} of ${total}`;
      els.more.hidden = !(n < totalPages);
    }
    page = n;
  } catch (error) {
    // Error + Retry button
    els.status.textContent = 'We could not load internships. ';
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.textContent = 'Retry';
    retry.addEventListener('click', () => loadPage(n));
    els.status.append(retry);
  } finally {
    els.list.setAttribute('aria-busy', 'false');
  }
}

/* ---------- Apply form ---------- */

function openApply(item) {
  currentInternshipId = item.id;
  els.form.reset();
  showFieldErrors({});
  els.formStatus.textContent = '';
  const hiddenId = els.form.elements.namedItem('internship_id');
  if (hiddenId) hiddenId.value = item.id;
  if (typeof els.dialog.showModal === 'function') els.dialog.showModal();
  else els.dialog.setAttribute('open', '');
}

function showFieldErrors(errors) {
  for (const field of FIELDS) {
    const p = document.getElementById(`${field}-error`);
    const input = document.getElementById(field);
    if (!p || !input) continue;
    p.hidden = !errors[field];
    p.textContent = errors[field] || '';
    input.setAttribute('aria-invalid', errors[field] ? 'true' : 'false');
  }
}

function focusFirstError(errors) {
  const first = FIELDS.find((f) => errors[f]);
  if (first) document.getElementById(first)?.focus();
}

els.form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(els.form));
  const internshipId = data.internship_id || currentInternshipId;

  // 1. Browser mein check
  const check = ApplyRules.validateApplication(data);
  showFieldErrors(check.errors);
  if (!check.ok) {
    focusFirstError(check.errors);
    return;
  }

  // 2. Send button band (double click se do baar na jaye)
  const sendButton = els.form.querySelector('button[type="submit"], button:not([type])');
  if (sendButton) sendButton.disabled = true;
  els.formStatus.textContent = 'Sending...';

  try {
    // 3. Server ko bhejo
    const { status, body } = await Net.fetchJson(
      `${API}/${encodeURIComponent(internshipId)}/applications`,
      {
        init: {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(check.clean),
        },
      }
    );

    // 4. Jawab ke hisaab se message
    if (status === 201) {
      els.formStatus.textContent = '';
      els.dialog.close();
      els.status.textContent = 'Application sent! Thank you.';
    } else if (status === 400) {
      const errors = {};
      for (const d of body?.error?.details || []) errors[d.field] = d.message;
      showFieldErrors(errors);
      focusFirstError(errors);
      els.formStatus.textContent = body?.error?.message || 'Please fix the fields above.';
    } else {
      // 404, 409, 429 aur baaki
      els.formStatus.textContent = body?.error?.message || 'Something went wrong.';
    }
  } catch (error) {
    // Network fail
    els.formStatus.textContent = 'Please try again.';
  } finally {
    if (sendButton) sendButton.disabled = false;
  }
});

document.getElementById('cancel').addEventListener('click', () => els.dialog.close());
els.more.addEventListener('click', () => loadPage(page + 1));
loadPage(1);