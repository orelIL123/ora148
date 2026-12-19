/* ===== v8: lead form (name, phone, budget) -> /api/lead (private Vercel Blob) ===== */
(() => {
  const form = document.getElementById('leadForm');
  if (!form) return;
  const success = document.getElementById('leadSuccess');
  const msg = document.getElementById('lf-msg');
  const btn = form.querySelector('.lf-submit');
  const shownAt = Date.now();
  const f = n => form.elements[n];

  const setErr = (name, text) => {
    const el = document.getElementById('lf-' + name + '-err');
    const input = name === 'consent' ? f('consent') : f(name);
    if (el) el.textContent = text || '';
    if (input) input.setAttribute('aria-invalid', text ? 'true' : 'false');
    if (input && el) input.setAttribute('aria-describedby', el.id);
  };
  const validate = () => {
    const errs = {};
    const name = f('name').value.trim();
    const phone = f('phone').value.replace(/[\s\-().]/g, '');
    if (name.length < 2) errs.name = 'נא להזין שם מלא';
    if (!/^\+?\d{9,15}$/.test(phone)) errs.phone = 'נא להזין מספר טלפון תקין';
    // v12: budget is optional (lawyer's embed text 1.3)
    if (!f('consent').checked) errs.consent = 'נדרש אישור ליצירת קשר';
    ['name', 'phone', 'budget', 'consent'].forEach(k => setErr(k, errs[k]));
    return errs;
  };
  ['name', 'phone', 'budget', 'consent'].forEach(k => f(k).addEventListener('change', () => { if (f(k).getAttribute('aria-invalid') === 'true') validate(); }));

  const done = () => {
    form.hidden = true; success.hidden = false;
    success.focus({ preventScroll: true });
    if (window.oraTrack) window.oraTrack('generate_lead', { form: 'contact', budget: f('budget').value });
  };

  /* no-JS fallback redirect (?lead=ok) */
  const qs = new URLSearchParams(location.search);
  if (qs.get('lead') === 'ok') { form.hidden = true; success.hidden = false; }
  else if (qs.get('lead') === 'error') { msg.textContent = 'לא הצלחנו לשלוח. בדקו את הפרטים ונסו שוב, או פנו אלינו ב־WhatsApp.'; msg.className = 'lf-msg err'; }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    msg.textContent = ''; msg.className = 'lf-msg';
    const errs = validate();
    if (Object.keys(errs).length) { const first = Object.keys(errs)[0]; (first === 'consent' ? f('consent') : f(first)).focus(); return; }
    f('t').value = String(Date.now() - shownAt);
    const payload = {
      name: f('name').value.trim(), phone: f('phone').value.trim(), budget: f('budget').value,
      consent: f('consent').checked, marketing: !!(f('marketing') && f('marketing').checked), website: f('website').value, t: Date.now() - shownAt,
      source: 'website-contact',
    };
    if (qs.get('leadtest') === '1') payload.test = true; // QA marker
    btn.disabled = true; btn.textContent = 'שולח…';
    try {
      const r = await fetch('/api/lead', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const d = await r.json().catch(() => ({}));
      if (r.ok && d.ok) return done();
      if (r.status === 429) msg.textContent = 'נשלחו כמה פניות ברצף. נסו שוב בעוד כמה דקות או פנו אלינו ב־WhatsApp.';
      else if (d.fields) { validate(); msg.textContent = 'נא לבדוק את השדות המסומנים.'; }
      else msg.textContent = 'לא הצלחנו לשלוח כרגע. נסו שוב או פנו אלינו ב־WhatsApp.';
      msg.className = 'lf-msg err';
    } catch (err) {
      msg.textContent = 'שגיאת רשת. נסו שוב או פנו אלינו ב־WhatsApp.'; msg.className = 'lf-msg err';
    } finally { btn.disabled = false; btn.textContent = 'שליחת פרטים'; }
  });
})();
