/* ===== v8: cookie consent + analytics (GA4 / Meta Pixel) =====
   >>> PUT YOUR IDS HERE <<<  (leave '' and nothing loads)
   GA_ID    – Google Analytics 4 Measurement ID, e.g. 'G-XXXXXXXXXX'
   PIXEL_ID – Meta (Facebook) Pixel ID, e.g. '123456789012345'
   Scripts load ONLY after the visitor clicks "אישור" in the cookie banner. */
const ORA_ANALYTICS = {
  GA_ID: 'G-66SBWWBCCD',     // <-- Google Analytics 4 Measurement ID
  PIXEL_ID: '',  // <-- Meta Pixel ID
};

(() => {
  const KEY = 'ora148_consent'; // v12: JSON {v:'all'|'essential', t: ISO timestamp}; legacy plain strings still read
  const MAX_AGE = 365 * 24 * 3600 * 1000; // lawyer: choice kept up to 12 months
  const parse = raw => {
    if (!raw) return null;
    let v = raw, t = null;
    if (raw[0] === '{') { try { const o = JSON.parse(raw); v = o.v; t = Date.parse(o.t); } catch { return null; } }
    if (v !== 'all' && v !== 'essential') return null;
    if (t !== null && (!isFinite(t) || Date.now() - t > MAX_AGE)) return null; // expired -> ask again
    return v;
  };
  const read = () => { try { return parse(localStorage.getItem(KEY)); } catch { return null; } };
  const save = v => { try { localStorage.setItem(KEY, JSON.stringify({ v, t: new Date().toISOString() })); } catch {} };
  let loaded = false;

  function loadAnalytics() {
    if (loaded) return; loaded = true;
    const { GA_ID, PIXEL_ID } = ORA_ANALYTICS;
    if (GA_ID) {
      const s = document.createElement('script'); s.async = true;
      s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA_ID);
      document.head.appendChild(s);
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag('js', new Date());
      window.gtag('config', GA_ID, { anonymize_ip: true });
    }
    if (PIXEL_ID) {
      /* Meta Pixel base code */
      !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
        if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0;
        t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
      window.fbq('init', PIXEL_ID); window.fbq('track', 'PageView');
    }
  }

  /* event tracking – no-op until consent + IDs */
  const PIXEL_MAP = { whatsapp_click: ['track', 'Contact'], phone_click: ['track', 'Contact'], generate_lead: ['track', 'Lead'] };
  window.oraTrack = (name, params = {}) => {
    if (!loaded) return;
    try { if (window.gtag) window.gtag('event', name, params); } catch {}
    try { if (window.fbq && PIXEL_MAP[name]) window.fbq(PIXEL_MAP[name][0], PIXEL_MAP[name][1], params); } catch {}
  };
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    const href = a.getAttribute('href') || '';
    const where = a.closest('[id]') ? a.closest('[id]').id : 'page';
    if (/wa\.me|api\.whatsapp\.com/.test(href)) window.oraTrack('whatsapp_click', { location: where });
    else if (href.startsWith('tel:')) window.oraTrack('phone_click', { location: where, number: href.slice(4) });
  }, true);

  /* banner */
  let banner = null;
  function close() {
    if (!banner) return;
    banner.classList.remove('in'); document.documentElement.classList.remove('cookie-open');
    const b = banner; banner = null; setTimeout(() => b.remove(), 700);
  }
  function choose(v) { const prev = read(); save(v); if (v === 'all') loadAnalytics(); close(); if (prev === 'all' && v !== 'all' && loaded) setTimeout(() => location.reload(), 400); }
  function open() {
    if (banner) return;
    banner = document.createElement('div');
    banner.className = 'cookie-banner'; banner.setAttribute('role', 'dialog'); banner.setAttribute('aria-live', 'polite');
    banner.setAttribute('aria-label', 'הודעת עוגיות');
    /* v12: lawyer's embed text 2.1–2.2 – three equally prominent buttons */
    banner.innerHTML = '<p>האתר משתמש בעוגיות חיוניות לפעולתו. באישורך נשתמש גם בעוגיות מדידה ושיווק, לניתוח השימוש באתר ולהצגת פרסומים מותאמים. ניתן לשנות את הבחירה בכל עת בקישור הגדרות עוגיות שבתחתית האתר. פירוט ב<a href="/privacy">מדיניות הפרטיות</a>.</p>' +
      '<div class="cb-btns"><button type="button" class="btn btn-gold" data-c="all">אישור הכול</button><button type="button" class="btn btn-gold" data-c="essential">חיוניות בלבד</button><button type="button" class="btn btn-gold" data-c="settings" aria-expanded="false" aria-controls="cbSettings">הגדרות</button></div>' +
      '<div class="cb-settings" id="cbSettings" hidden><label class="cb-opt"><input type="checkbox" disabled checked> <span>עוגיות חיוניות (תמיד פעילות)</span></label>' +
      '<label class="cb-opt"><input type="checkbox" id="cbAnalytics"> <span>עוגיות מדידה ושיווק (Google Analytics, Meta)</span></label>' +
      '<button type="button" class="btn btn-gold" data-c="save">שמירת ההגדרות</button>' +
      /* v15: list of cookies/storage actually used on the site (privacy policy 7.11) */
      '<div class="cb-list" role="region" aria-label="רשימת העוגיות והאחסון באתר" tabindex="0">' +
      '<p class="cb-list-title">העוגיות והאחסון באתר</p>' +
      '<table class="cb-table"><thead><tr><th scope="col">שם</th><th scope="col">סוג</th><th scope="col">מפעיל</th><th scope="col">מטרה</th><th scope="col">משך שמירה</th></tr></thead><tbody>' +
      '<tr><td data-l="שם"><bdi>ora148_consent</bdi></td><td data-l="סוג">חיונית · אחסון מקומי בדפדפן</td><td data-l="מפעיל">האתר (ORA148)</td><td data-l="מטרה">שמירת הבחירה בחלון העוגיות, כולל מועד הבחירה ותוכנה</td><td data-l="משך שמירה">עד 12 חודשים, או עד מחיקה בדפדפן</td></tr>' +
      '<tr><td data-l="שם"><bdi>ora148_a11y</bdi></td><td data-l="סוג">חיונית · אחסון מקומי בדפדפן</td><td data-l="מפעיל">האתר (ORA148)</td><td data-l="מטרה">שמירת ההגדרות שנבחרו בתפריט הנגישות</td><td data-l="משך שמירה">עד איפוס הגדרות הנגישות או מחיקה בדפדפן</td></tr>' +
      '<tr><td data-l="שם"><bdi>ora148_a11y_reopen</bdi>, <bdi>ora148_a11y_scroll</bdi></td><td data-l="סוג">חיונית · אחסון זמני בלשונית</td><td data-l="מפעיל">האתר (ORA148)</td><td data-l="מטרה">שמירת מיקום הגלישה ופתיחה מחדש של תפריט הנגישות לאחר רענון העמוד</td><td data-l="משך שמירה">עד סגירת הלשונית</td></tr>' +
      '<tr><td data-l="שם"><bdi>_ga</bdi>, <bdi>_ga_66SBWWBCCD</bdi></td><td data-l="סוג">מדידה · עוגייה (רק לאחר אישור)</td><td data-l="מפעיל">Google Analytics (Google)</td><td data-l="מטרה">הבחנה בין מבקרים ומדידת השימוש באתר</td><td data-l="משך שמירה">עד 400 ימים (כ־13 חודשים), לפי הגדרות Google Analytics</td></tr>' +
      '</tbody></table>' +
      '<p class="cb-list-note">מפת Google המוטמעת בעמוד הבית היא רכיב של צד שלישי (Google). בעת טעינתה עשוי Google לקבל מידע טכני, כגון כתובת IP, בהתאם למדיניות שלו.</p>' +
      '</div></div>';
    banner.addEventListener('click', e => {
      const c = e.target.closest('[data-c]'); if (!c) return;
      const k = c.dataset.c;
      if (k === 'settings') {
        const panel = banner.querySelector('#cbSettings');
        panel.hidden = !panel.hidden;
        c.setAttribute('aria-expanded', String(!panel.hidden));
        banner.querySelector('#cbAnalytics').checked = read() === 'all';
        return;
      }
      if (k === 'save') return choose(banner.querySelector('#cbAnalytics').checked ? 'all' : 'essential');
      choose(k);
    });
    document.body.appendChild(banner);
    document.documentElement.classList.add('cookie-open');
    requestAnimationFrame(() => requestAnimationFrame(() => banner && banner.classList.add('in')));
  }
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-cookie-settings]')) { e.preventDefault(); open(); } });

  const c = read();
  if (c === 'all') loadAnalytics();
  else if (!c) (document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', () => setTimeout(open, 1200)) : setTimeout(open, 1200));
})();
