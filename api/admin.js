import crypto from 'node:crypto';
import { readConfig, writeConfig } from '../lib/store.js';
import { listLeads, deleteLead } from '../lib/leads.js';

const COOKIE = 'ora148_admin';
const TTL = 60 * 60 * 8; // 8h
const KEYS = ['studio', 'one', 'two', 'penthouse'];

const sha = s => crypto.createHash('sha256').update(String(s)).digest();
const safeEq = (a, b) => crypto.timingSafeEqual(sha(a), sha(b));
const sign = v => crypto.createHmac('sha256', process.env.ADMIN_SESSION_SECRET || '').update(v).digest('hex');

function makeToken() {
  const exp = Math.floor(Date.now() / 1000) + TTL;
  return `${exp}.${sign(String(exp))}`;
}
function validToken(tok) {
  if (!tok || !process.env.ADMIN_SESSION_SECRET) return false;
  const [exp, sig] = String(tok).split('.');
  if (!exp || !sig || Number(exp) < Date.now() / 1000) return false;
  return safeEq(sig, sign(exp));
}
function getCookie(req, name) {
  const m = (req.headers.cookie || '').split(/;\s*/).find(c => c.startsWith(name + '='));
  return m ? decodeURIComponent(m.slice(name.length + 1)) : '';
}
function setCookie(res, value, maxAge) {
  res.setHeader('Set-Cookie', `${COOKIE}=${encodeURIComponent(value)}; HttpOnly; Secure; SameSite=Strict; Path=/api; Max-Age=${maxAge}`);
}
function json(res, code, obj) {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(obj));
}

// best-effort brute-force throttle (per warm instance)
const fails = new Map();
const ipOf = req => (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'x';
const sleep = ms => new Promise(r => setTimeout(r, ms));

export default async function handler(req, res) {
  res.setHeader('X-Robots-Tag', 'noindex');
  if (!process.env.ADMIN_PASSWORD) return json(res, 500, { error: 'not-configured' });
  const authed = validToken(getCookie(req, COOKIE));

  if (req.method === 'GET') {
    if (!authed) return json(res, 200, { authed: false }); // 200 so the login screen doesn't log a console error
    const cfg = await readConfig();
    return json(res, 200, { authed: true, visible: cfg.visible === true, prices: cfg.prices || {}, updated: cfg.updated });
  }
  if (req.method !== 'POST') return json(res, 405, { error: 'method' });

  // CSRF defence in depth (cookie is also SameSite=Strict)
  const origin = req.headers.origin;
  if (origin && new URL(origin).host !== req.headers.host) return json(res, 403, { error: 'origin' });
  if (!String(req.headers['content-type'] || '').includes('application/json')) return json(res, 415, { error: 'type' });

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});

  if (body.action === 'login') {
    const ip = ipOf(req);
    const f = fails.get(ip) || { n: 0, t: 0 };
    if (f.n >= 8 && Date.now() - f.t < 15 * 60 * 1000) return json(res, 429, { error: 'locked' });
    if (typeof body.password === 'string' && safeEq(body.password, process.env.ADMIN_PASSWORD)) {
      fails.delete(ip);
      setCookie(res, makeToken(), TTL);
      return json(res, 200, { ok: true });
    }
    fails.set(ip, { n: f.n + 1, t: Date.now() });
    await sleep(900);
    return json(res, 401, { error: 'bad-password' });
  }

  if (body.action === 'logout') { setCookie(res, '', 0); return json(res, 200, { ok: true }); }

  if (!authed) return json(res, 401, { error: 'auth' });

  if (body.action === 'save') {
    const cfg = await readConfig();
    if (typeof body.visible === 'boolean') cfg.visible = body.visible;
    if (body.prices && typeof body.prices === 'object') {
      const p = { ...(cfg.prices || {}) };
      for (const k of KEYS) {
        if (body.prices[k] === undefined || body.prices[k] === '') continue;
        const n = Number(body.prices[k]);
        if (!Number.isFinite(n) || n <= 0 || n > 1e8) return json(res, 400, { error: 'bad-price', key: k });
        p[k] = Math.round(n);
      }
      cfg.prices = p;
    }
    await writeConfig(cfg);
    const out = await readConfig();
    return json(res, 200, { ok: true, visible: out.visible === true, prices: out.prices || {}, updated: out.updated });
  }
  if (body.action === 'leads') {
    try { return json(res, 200, { ok: true, ...(await listLeads()) }); }
    catch (e) { return json(res, 500, { error: 'leads' }); }
  }
  if (body.action === 'deleteLead') {
    try { await deleteLead(body.pathname); return json(res, 200, { ok: true }); }
    catch (e) { return json(res, 400, { error: 'delete' }); }
  }
  return json(res, 400, { error: 'action' });
}
