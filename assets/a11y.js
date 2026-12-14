/* ===== v9: self-hosted accessibility menu (IS 5568 / WCAG 2.1 AA support) =====
   Preferences are stored in localStorage 'ora148_a11y' and applied before paint by the inline script in <head>. */
(() => {
  const KEY = 'ora148_a11y';
  const btn = document.getElementById('a11yBtn');
  const panel = document.getElementById('a11yPanel');
  if (!btn || !panel) return;
  const root = document.documentElement;
  const live = document.getElementById('a11yLive');
  const level = document.getElementById('a11yTextLevel');
  const LEVELS = ['רגיל', '+1', '+2', '+3'];
  const FLAGS = ['contrast', 'mono', 'links', 'font', 'cursor', 'spacing'];
  const sysReduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { return {}; } };
  const write = s => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} };
  let s = read();
  s.text = Math.max(0, Math.min(3, +s.text || 0));

  const motionOn = () => s.motion === true || (s.motion !== false && sysReduce.matches);

  function apply() {
    for (let i = 1; i <= 3; i++) root.classList.toggle('a11y-text-' + i, s.text === i);
    FLAGS.forEach(k => root.classList.toggle('a11y-' + k, !!s[k]));
    root.classList.toggle('a11y-motion', motionOn());
    // controls state
    panel.querySelectorAll('.a11y-opt[data-a11y]').forEach(b => {
      const k = b.dataset.a11y;
      b.setAttribute('aria-pressed', String(k === 'motion' ? motionOn() : !!s[k]));
    });
    level.textContent = LEVELS[s.text];
    document.getElementById('a11yTextDown').disabled = s.text === 0;
    document.getElementById('a11yTextUp').disabled = s.text === 3;
    window.__oraReduceMotion = motionOn();
  }
  const announce = t => { if (live) { live.textContent = ''; setTimeout(() => { live.textContent = t; }, 30); } };

  /* "stop animations" changes GSAP/Lenis behaviour, which is decided at load -> save + reload, keeping scroll position */
  function reloadKeepingPosition() {
    try { sessionStorage.setItem('ora148_a11y_reopen', '1'); sessionStorage.setItem('ora148_a11y_scroll', String(window.scrollY)); } catch {}
    location.reload();
  }

  panel.querySelectorAll('.a11y-opt[data-a11y]').forEach(b => b.addEventListener('click', () => {
    const k = b.dataset.a11y;
    if (k === 'motion') {
      const next = !motionOn();
      s.motion = next; write(s);
      announce(next ? 'האנימציות נעצרו' : 'האנימציות הופעלו');
      reloadKeepingPosition();
      return;
    }
    s[k] = !s[k]; write(s); apply();
    announce(b.textContent.trim() + (s[k] ? ' – הופעל' : ' – כבוי'));
  }));

  const setText = d => {
    const n = Math.max(0, Math.min(3, s.text + d));
    if (n === s.text) return;
    s.text = n; write(s); apply();
    announce('גודל טקסט: ' + LEVELS[n]);
    if (window.ScrollTrigger) setTimeout(() => ScrollTrigger.refresh(), 50);
  };
  document.getElementById('a11yTextUp').addEventListener('click', () => setText(1));
  document.getElementById('a11yTextDown').addEventListener('click', () => setText(-1));

  document.getElementById('a11yReset').addEventListener('click', () => {
    const hadMotion = motionOn();
    s = { text: 0 }; try { localStorage.removeItem(KEY); } catch {}
    apply();
    announce('הגדרות הנגישות אופסו');
    if (hadMotion !== motionOn()) reloadKeepingPosition();
  });

  /* ---------- open / close, focus trap ---------- */
  let open = false;
  const focusables = () => [...panel.querySelectorAll('a[href],button:not([disabled]),[tabindex]:not([tabindex="-1"])')].filter(el => el.offsetParent !== null);
  function openPanel() {
    if (open) return;
    open = true;
    panel.hidden = false;
    requestAnimationFrame(() => panel.classList.add('open'));
    btn.setAttribute('aria-expanded', 'true');
    document.getElementById('a11yClose').focus({ preventScroll: true });
  }
  function closePanel(returnFocus = true) {
    if (!open) return;
    open = false;
    panel.classList.remove('open');
    btn.setAttribute('aria-expanded', 'false');
    setTimeout(() => { if (!open) panel.hidden = true; }, root.classList.contains('a11y-motion') ? 0 : 250);
    if (returnFocus) btn.focus({ preventScroll: true });
  }
  btn.addEventListener('click', () => (open ? closePanel() : openPanel()));
  document.getElementById('a11yClose').addEventListener('click', () => closePanel());
  document.addEventListener('keydown', e => {
    if (!open) return;
    if (e.key === 'Escape') { e.preventDefault(); closePanel(); return; }
    if (e.key === 'Tab') {
      const f = focusables(); if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      else if (!panel.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
    }
  });
  document.addEventListener('pointerdown', e => {
    if (open && !panel.contains(e.target) && !btn.contains(e.target)) closePanel(false);
  });

  apply();

  /* after a motion toggle reload: restore scroll and reopen the menu */
  try {
    if (sessionStorage.getItem('ora148_a11y_reopen')) {
      sessionStorage.removeItem('ora148_a11y_reopen');
      const y = +sessionStorage.getItem('ora148_a11y_scroll') || 0;
      sessionStorage.removeItem('ora148_a11y_scroll');
      window.addEventListener('load', () => setTimeout(() => { window.scrollTo(0, y); openPanel(); }, 600));
    }
  } catch {}
})();

/* skip link: move focus to main */
document.querySelector('.skip-link')?.addEventListener('click', e => {
  const m = document.getElementById('main'); if (!m) return;
  e.preventDefault(); m.focus({ preventScroll: true }); window.scrollTo({ top: 0, behavior: 'auto' });
});
