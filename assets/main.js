/* =========================================================
   VIDEO CONFIG — the ONE place to swap videos in.
   Put files in /videos/ and set the path (or null to keep the image).
   Slots: hero (top background), slide1..slide5 (pinned "experience" section)
   ========================================================= */
const SITE_VIDEOS = {
  hero:   null,
  slide1: null,
  slide2: null,
  slide3: null,
  slide4: null,
  slide5: null,
};
/* poster images are taken from the existing <img> in each slot */

document.documentElement.classList.add('js');
const reduce = window.__oraReduceMotion === true || window.matchMedia('(prefers-reduced-motion: reduce)').matches; // v9: also 'stop animations' in the accessibility menu

/* ---------- inject videos ---------- */
document.querySelectorAll('[data-video-slot]').forEach(img => {
  const src = SITE_VIDEOS[img.dataset.videoSlot];
  if (!src) return;
  const v = document.createElement('video');
  v.muted = true; v.loop = true; v.playsInline = true;
  v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('loop', '');
  v.preload = img.dataset.videoSlot === 'hero' ? 'auto' : 'metadata';
  v.poster = img.getAttribute('src');
  v.className = img.className;
  v.setAttribute('aria-label', img.alt || '');
  const s = document.createElement('source'); s.src = src; s.type = 'video/mp4'; v.appendChild(s);
  img.replaceWith(v);
  if (img.dataset.videoSlot === 'hero') { v.autoplay = true; v.play().catch(() => {}); }
});

/* ---------- loader ---------- */
const done = () => document.body.classList.add('loaded');
window.addEventListener('load', () => setTimeout(done, 350));
setTimeout(done, 2500);

/* ---------- nav ---------- */
const nav = document.getElementById('nav');
const floatCta = document.querySelector('.float-cta');
const onScroll = () => {
  const y = window.scrollY;
  nav.classList.toggle('scrolled', y > 60);
  floatCta.classList.toggle('show', y > window.innerHeight * 0.9 && y < document.body.scrollHeight - window.innerHeight * 1.6);
};
window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
const burger = document.getElementById('burger');
burger.addEventListener('click', () => { const open = nav.classList.toggle('open'); burger.setAttribute('aria-expanded', String(open)); burger.setAttribute('aria-label', open ? 'סגירת תפריט הניווט' : 'פתיחת תפריט הניווט'); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { nav.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); burger.focus(); } });
document.querySelectorAll('#navLinks a').forEach(a => a.addEventListener('click', () => { nav.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); }));

/* ---------- apartment tabs ---------- */
const tabs = document.querySelectorAll('.apt-tab'), panels = document.querySelectorAll('.apt-panel');
tabs.forEach((t, i) => t.addEventListener('click', () => {
  tabs.forEach(x => { x.classList.remove('active'); x.setAttribute('aria-selected', 'false'); x.tabIndex = -1; }); panels.forEach(p => p.classList.remove('active'));
  t.classList.add('active'); t.setAttribute('aria-selected', 'true'); t.tabIndex = 0; panels[+t.dataset.apt].classList.add('active');
  if (window.ScrollTrigger) ScrollTrigger.refresh();
}));

document.querySelector('.apt-tabs')?.addEventListener('keydown', e => {
  const list = [...tabs], i = list.indexOf(document.activeElement); if (i < 0) return;
  let n = null;
  if (e.key === 'ArrowLeft') n = (i + 1) % list.length;           // RTL: left = next
  else if (e.key === 'ArrowRight') n = (i - 1 + list.length) % list.length;
  else if (e.key === 'Home') n = 0; else if (e.key === 'End') n = list.length - 1;
  if (n !== null) { e.preventDefault(); list[n].click(); list[n].focus(); }
});

/* ---------- counters ---------- */
function runCount(el) {
  const to = parseFloat(el.dataset.to), dec = +(el.dataset.decimals || 0);
  const pre = el.dataset.prefix || '', suf = el.dataset.suffix || '';
  const t0 = performance.now(), dur = 1600;
  const step = now => {
    const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3);
    el.textContent = pre + (to * e).toFixed(dec) + suf;
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

if (reduce || !window.gsap) {
  document.querySelectorAll('.chart').forEach(c => c.classList.add('in'));
} else {
  gsap.registerPlugin(ScrollTrigger);

  /* smooth scroll */
  if (window.Lenis) {
    const lenis = new Lenis({ duration: 1.15, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
    document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
      const id = a.getAttribute('href'); if (id.length < 2) return;
      const target = document.querySelector(id); if (!target) return;
      e.preventDefault(); lenis.scrollTo(target, { offset: id === '#top' ? 0 : (window.innerWidth <= 1100 ? -70 : -78) });
    }));
  }

  /* v11: desktop – show each slide image whole (object-fit: contain) over a blurred copy; skip the zoom/parallax that caused cropping */
  const expDesk = window.matchMedia('(min-width: 901px)').matches;
  document.querySelectorAll('.exp-media').forEach(m => {
    const el = m.querySelector('img,video'); if (!el) return;
    const src = el.getAttribute('src') || el.getAttribute('poster'); if (src) m.style.setProperty('--exp-bg', `url("${new URL(src, location.href).href}")`); // absolute: url() in a custom property resolves relative to the stylesheet
  });

  /* ---------- PINNED EXPERIENCE ---------- */
  const slides = gsap.utils.toArray('.exp-slide');
  const dots = document.querySelectorAll('.exp-dots i');
  const media = slides.map(s => s.querySelector('.exp-media > *'));
  const caps = slides.map(s => s.querySelector('.exp-caption'));
  let active = -1;
  const setActive = i => {
    if (i === active) return; active = i;
    dots.forEach((d, k) => d.classList.toggle('on', k === i));
    media.forEach((m, k) => { if (m.tagName === 'VIDEO') { k === i ? m.play().catch(() => {}) : m.pause(); } });
  };
  gsap.set(caps.slice(1), { opacity: 0, y: 60 });
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: '.experience', start: 'top top', end: () => '+=' + (slides.length * window.innerHeight * 0.9),
      pin: '.exp-pin', scrub: 0.8, anticipatePin: 1, invalidateOnRefresh: true,
      onUpdate: self => {
        document.querySelector('.exp-bar').style.height = (self.progress * 100) + '%';
        setActive(Math.min(slides.length - 1, Math.round(self.progress * (slides.length - 1))));
      },
      onEnter: () => setActive(0), onLeave: () => media.forEach(m => m.tagName === 'VIDEO' && m.pause()),
      onEnterBack: () => setActive(active < 0 ? 0 : active)
    }
  });
  if (!expDesk) tl.to(media[0], { scale: 1, duration: 1 }, 0);
  slides.forEach((s, i) => {
    if (i === 0) return;
    const at = i;
    tl.to(caps[i - 1], { opacity: 0, y: -60, duration: .35 }, at - .05)
      .to(media[i - 1], { yPercent: expDesk ? 0 : -12, duration: 1 }, at - .1)
      .fromTo(s, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1, ease: 'power2.inOut' }, at - .1)
      .add(() => {}, at)
    if (!expDesk) tl.fromTo(media[i], { scale: 1.3 }, { scale: 1, duration: 1.2 }, at - .1);
    tl      .to(caps[i], { opacity: 1, y: 0, duration: .5, ease: 'power2.out' }, at + .45);
  });
  tl.to({}, { duration: .4 });
  setActive(0);

  /* hero intro */
  const heroIn = () => {
    gsap.to('.hero .reveal-up', { opacity: 1, y: 0, duration: 1.3, stagger: .14, ease: 'expo.out' });
    gsap.to('.hero-media > *', { scale: 1, duration: 2.6, ease: 'expo.out' });
  };
  if (document.readyState === 'complete') setTimeout(heroIn, 400); else window.addEventListener('load', () => setTimeout(heroIn, 450));
  setTimeout(heroIn, 2600);
  gsap.to('.hero-content', { yPercent: 30, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.hero-media', { yPercent: 18, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

  /* generic fades */
  gsap.utils.toArray('.fade, .section .reveal-up').forEach(el => {
    gsap.to(el, { opacity: 1, y: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%' } });
  });
  /* staggered grids */
  ['.why-grid', '.pillars', '.oro-points', '.feature-list', '.steps', '.orbit-list'].forEach(sel => {
    document.querySelectorAll(sel).forEach(g => {
      gsap.from(g.children, { opacity: 0, y: 40, duration: 1, stagger: .08, ease: 'expo.out', scrollTrigger: { trigger: g, start: 'top 85%' } });
    });
  });
  /* section headings */
  gsap.utils.toArray('.sec-head, .about-text .h2, .unique .h2').forEach(h => {
    gsap.from(h, { opacity: 0, y: 50, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: h, start: 'top 88%' } });
  });
  /* parallax images */
  gsap.utils.toArray('.parallax-img, .vision-bg img, .oro-bg img, .contact-bg img, .apts-hero img').forEach(img => {
    gsap.fromTo(img, { yPercent: -8 }, { yPercent: 8, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
  /* image reveal clip */
  gsap.utils.toArray('.img-reveal').forEach(w => {
    gsap.fromTo(w, { clipPath: 'inset(12% 12% 12% 12% round 18px)' }, { clipPath: 'inset(0% 0% 0% 0% round 18px)', duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: w, start: 'top 85%' } });
  });
  /* charts + counters */
  document.querySelectorAll('.chart').forEach(c => ScrollTrigger.create({ trigger: c, start: 'top 80%', once: true, onEnter: () => c.classList.add('in') }));
  document.querySelectorAll('.count').forEach(c => ScrollTrigger.create({ trigger: c, start: 'top 85%', once: true, onEnter: () => runCount(c) }));
  /* payment timeline fill */
  const mq = window.matchMedia('(max-width:900px)');
  gsap.to('.tl-fill', { [mq.matches ? 'scaleY' : 'scaleX']: 1, ease: 'none', scrollTrigger: { trigger: '.timeline', start: 'top 75%', end: 'bottom 55%', scrub: true } });

}

/* ---------- v3: active top-nav highlight ---------- */
(function () {
  const links = [...document.querySelectorAll('#navLinks a[data-nav]')];
  const targets = links.map(a => ({ a, el: document.getElementById(a.dataset.nav) })).filter(t => t.el);
  let cur = null;
  const spy = () => {
    const probe = window.scrollY + window.innerHeight * 0.35;
    let best = null;
    targets.forEach(t => { if (t.el.getBoundingClientRect().top + window.scrollY <= probe) best = t; });
    if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 4) best = targets[targets.length - 1];
    if (best !== cur) {
      cur = best;
      links.forEach(l => { l.classList.remove('active'); l.removeAttribute('aria-current'); });
      if (best) { best.a.classList.add('active'); best.a.setAttribute('aria-current', 'true'); }
    }
  };
  window.addEventListener('scroll', spy, { passive: true });
  window.addEventListener('resize', spy);
  setTimeout(spy, 600);
})();

/* ---------- v11: tour video teaser card + lightbox ---------- */
(() => {
  const sec = document.querySelector('.tour'); if (!sec) return;
  const openBtn = sec.querySelector('#tourOpen');
  const modal = document.getElementById('tourModal');
  if (!openBtn || !modal) return;
  const video = modal.querySelector('#tourModalVideo');
  const closeBtn = modal.querySelector('#tourClose');
  let lastFocus = null, hideTimer = null;
  const focusables = () => [closeBtn, video].filter(Boolean);

  function open() {
    clearTimeout(hideTimer);
    lastFocus = document.activeElement;
    modal.hidden = false;
    requestAnimationFrame(() => modal.classList.add('in'));
    document.documentElement.classList.add('tour-modal-open');
    openBtn.setAttribute('aria-expanded', 'true');

    video.muted = false;
    video.play().catch(() => {});
    setTimeout(() => closeBtn.focus(), reduce ? 0 : 250);
  }
  function close() {
    if (modal.hidden) return;
    modal.classList.remove('in');
    video.pause();
    try { video.currentTime = 0; } catch {}
    document.documentElement.classList.remove('tour-modal-open');
    openBtn.setAttribute('aria-expanded', 'false');

    hideTimer = setTimeout(() => { modal.hidden = true; }, reduce ? 0 : 300);
    (lastFocus && lastFocus.focus ? lastFocus : openBtn).focus();
  }
  openBtn.setAttribute('aria-expanded', 'false');
  openBtn.addEventListener('click', open);
  modal.addEventListener('click', e => { if (e.target.closest('[data-tour-close]') || e.target.closest('#tourClose')) close(); });
  document.addEventListener('keydown', e => {
    if (modal.hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key === 'Tab') {
      const f = focusables(); const i = f.indexOf(document.activeElement);
      e.preventDefault();
      const n = e.shiftKey ? (i <= 0 ? f.length - 1 : i - 1) : (i === f.length - 1 || i < 0 ? 0 : i + 1);
      f[n].focus();
    }
  });

  if (reduce || !window.gsap) return;
  gsap.fromTo(sec.querySelectorAll('.tour-text > *'), { opacity: 0, y: 50 }, { opacity: 1, y: 0, stagger: .1, duration: 1.1, ease: 'expo.out',
    scrollTrigger: { trigger: sec, start: 'top 70%' } });
  gsap.fromTo(openBtn, { opacity: 0, y: 40, scale: .96 }, { opacity: 1, y: 0, scale: 1, duration: 1.2, ease: 'expo.out',
    scrollTrigger: { trigger: openBtn, start: 'top 90%' } });
})();

/* ---------- v6: prices (shown/hidden from /admin; never in page source) ---------- */
(() => {
  const rows = document.querySelectorAll('[data-price]');
  if (!rows.length) return;
  const fmt = n => '€' + Number(n).toLocaleString('en-US');
  const penthouse = document.getElementById('penthouse');
  const vatNote = document.getElementById('vatNote');
  const render = cfg => {
    const on = cfg && cfg.visible === true && cfg.prices;
    rows.forEach(row => {
      const slot = row.querySelector('.price-slot');
      const val = on && cfg.prices[row.dataset.price];
      if (val) {
        slot.innerHTML = '<b class="price-val" dir="ltr"></b><span class="vat">בתוספת מע״מ</span>';
        slot.querySelector('b').textContent = fmt(val);
      } else {
        slot.innerHTML = '<a class="price-cta" href="#contact">צרו קשר לקבלת מחירים</a>';
      }
      row.classList.add('ready');
    });
    if (on && cfg.prices.penthouse) {
      penthouse.textContent = '◆ פנטאוזים החל מ־' + fmt(cfg.prices.penthouse) + ' למ״ר';
      penthouse.hidden = false; vatNote.hidden = false;
    } else { penthouse.hidden = true; vatNote.hidden = true; }
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  };
  fetch('/api/config', { cache: 'no-store' })
    .then(r => r.ok ? r.json() : { visible: false })
    .catch(() => ({ visible: false }))
    .then(render);
})();
