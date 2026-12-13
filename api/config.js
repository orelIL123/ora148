import { readConfig } from '../lib/store.js';

// Public endpoint. Prices are only ever returned when the admin switch is ON,
// so they are never present in the page source while hidden.
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (req.method !== 'GET') { res.statusCode = 405; return res.end('{"error":"method"}'); }
  const cfg = await readConfig();
  const visible = cfg.visible === true && !!cfg.prices;
  res.statusCode = 200;
  res.end(JSON.stringify(visible ? { visible: true, prices: cfg.prices } : { visible: false }));
}
