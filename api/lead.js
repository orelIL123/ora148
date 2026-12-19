import { saveLead, BUDGETS } from '../lib/leads.js';

// Public lead form endpoint. Accepts JSON (fetch) or a classic form post (no-JS fallback).
const hits = new Map(); // best-effort per-instance rate limit
const ipOf = req => (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'x';

function reply(req, res, code, obj, isForm) {
  if (isForm) { // no-JS: send the visitor back to the page
    res.statusCode = 303;
    res.setHeader('Location', obj.ok ? '/?lead=ok#lead' : '/?lead=error#lead');
    return res.end();
  }
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(obj));
}

const clean = v => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim();

export default async function handler(req, res) {
  res.setHeader('X-Robots-Tag', 'noindex');
  if (req.method !== 'POST') { res.statusCode = 405; res.setHeader('Allow', 'POST'); return res.end(); }
  const ctype = String(req.headers['content-type'] || '');
  const isForm = ctype.includes('application/x-www-form-urlencoded') || ctype.includes('multipart/form-data');
  const origin = req.headers.origin;
  try { if (origin && new URL(origin).host !== req.headers.host) return reply(req, res, 403, { ok: false, error: 'origin' }, false); }
  catch { return reply(req, res, 403, { ok: false, error: 'origin' }, false); }

  let body = req.body || {};
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = Object.fromEntries(new URLSearchParams(body)); } }

  // spam: honeypot + too-fast submit (t = ms the form was on screen, sent by JS) -> pretend success
  if (clean(body.website)) return reply(req, res, 200, { ok: true }, isForm);
  if (body.t !== undefined && body.t !== '' && Number(body.t) < 2500) return reply(req, res, 200, { ok: true }, isForm);

  const ip = ipOf(req);
  const now = Date.now();
  const h = (hits.get(ip) || []).filter(t => now - t < 10 * 60 * 1000);
  if (h.length >= 5) return reply(req, res, 429, { ok: false, error: 'rate' }, isForm);

  const name = clean(body.name).slice(0, 80);
  const phoneRaw = clean(body.phone).slice(0, 24);
  const phone = phoneRaw.replace(/[\s\-().]/g, '');
  const budget = clean(body.budget);
  const consent = body.consent === true || body.consent === '1' || body.consent === 'on' || body.consent === 'true';
  const errors = {};
  if (name.length < 2 || /https?:|www\./i.test(name)) errors.name = 'name';
  if (!/^\+?\d{9,15}$/.test(phone)) errors.phone = 'phone';
  if (budget && !Object.prototype.hasOwnProperty.call(BUDGETS, budget)) errors.budget = 'budget'; // v12: budget optional
  if (!consent) errors.consent = 'consent';
  if (Object.keys(errors).length) return reply(req, res, 400, { ok: false, error: 'invalid', fields: errors }, isForm);

  try {
    await saveLead({
      name, phone: phoneRaw, budget, budgetLabel: budget ? BUDGETS[budget] : 'לא צוין',
      marketing: body.marketing === true || body.marketing === '1' || body.marketing === 'on', // v12: optional marketing consent
      test: body.test === true || body.test === '1',
      source: clean(body.source).slice(0, 60) || 'website',
      ua: clean(req.headers['user-agent']).slice(0, 160),
    });
  } catch (e) {
    return reply(req, res, 500, { ok: false, error: 'store' }, isForm);
  }
  h.push(now); hits.set(ip, h);
  return reply(req, res, 200, { ok: true }, isForm);
}
