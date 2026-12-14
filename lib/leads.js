// Lead storage: one PRIVATE Vercel Blob per lead under leads/ (no read-modify-write races).
import crypto from 'node:crypto';
import { put, list, get, del } from '@vercel/blob';

const PREFIX = 'leads/';
export const BUDGETS = {
  upto150: 'עד 150 אלף אירו',
  '150-250': '150 עד 250 אלף אירו',
  '250-400': '250 עד 400 אלף אירו',
  '400plus': 'מעל 400 אלף אירו',
  unsure: 'עדיין לא החלטתי',
};

export async function saveLead(lead) {
  const id = `${Date.now()}-${crypto.randomBytes(5).toString('hex')}`;
  const record = { id, ...lead, created: new Date().toISOString() };
  await put(`${PREFIX}${id}.json`, JSON.stringify(record), {
    access: 'private', addRandomSuffix: false, allowOverwrite: false, contentType: 'application/json',
  });
  return record;
}

export async function listLeads(max = 300) {
  const blobs = [];
  let cursor;
  do {
    const page = await list({ prefix: PREFIX, limit: 1000, cursor });
    blobs.push(...page.blobs);
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor && blobs.length < 5000);
  blobs.sort((a, b) => (a.pathname < b.pathname ? 1 : -1)); // id starts with timestamp
  const slice = blobs.slice(0, max);
  const out = await Promise.all(slice.map(async b => {
    try {
      const r = await get(b.pathname, { access: 'private', useCache: false });
      if (!r || !r.stream) return null;
      return { ...JSON.parse(await new Response(r.stream).text()), pathname: b.pathname };
    } catch { return null; }
  }));
  return { total: blobs.length, leads: out.filter(Boolean) };
}

export async function deleteLead(pathname) {
  if (typeof pathname !== 'string' || !/^leads\/[0-9]+-[a-f0-9]{10}\.json$/.test(pathname)) throw new Error('bad-path');
  await del(pathname);
}
