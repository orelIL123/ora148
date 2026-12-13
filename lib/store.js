// Tiny persisted config (prices visibility + prices) in a PRIVATE Vercel Blob.
import { get, put } from '@vercel/blob';

const PATH = 'config/site.json';
const DEFAULT = { visible: false, prices: null, updated: null };

export async function readConfig() {
  try {
    const res = await get(PATH, { access: 'private', useCache: false });
    if (!res || !res.stream) return { ...DEFAULT };
    const text = await new Response(res.stream).text();
    const cfg = JSON.parse(text);
    return { ...DEFAULT, ...cfg };
  } catch (e) {
    return { ...DEFAULT };
  }
}

export async function writeConfig(cfg) {
  const body = JSON.stringify({ ...cfg, updated: new Date().toISOString() });
  await put(PATH, body, {
    access: 'private',
    allowOverwrite: true,
    addRandomSuffix: false,
    contentType: 'application/json',
    cacheControlMaxAge: 60,
  });
}
