/* ===== v7: floating side widgets (WhatsApp + animated location map) =====
   WhatsApp number: the button in index.html (#waBtn) links to wa.me/972546645819 (אריאל פינטו).
   To switch to איתמר כהן change it to 972545410438. */
(() => {
  const LOCATION = [34.980539, 33.663973]; // lat, lng
  const LEAFLET_JS = 'assets/js/leaflet/leaflet.js';
  const LEAFLET_CSS = 'assets/js/leaflet/leaflet.css';
  const reduce = window.__oraReduceMotion === true || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const widgets = document.getElementById('sideWidgets');
  const mapBtn = document.getElementById('mapBtn');
  if (!widgets || !mapBtn) return;

  /* v8: the modal is built here (not in the HTML) so crawlers don't see a second location block */
  const MAP_LINK = 'https://www.google.com/maps/dir/?api=1&destination=34.980539,33.663973';
  const WAZE_LINK = 'https://waze.com/ul?ll=34.980539,33.663973&navigate=yes';
  const modal = document.createElement('div');
  modal.className = 'map-modal'; modal.id = 'mapModal'; modal.setAttribute('aria-hidden', 'true');
  modal.innerHTML = `
  <div class="map-modal-backdrop" data-map-close></div>
  <div class="map-modal-panel" role="dialog" aria-modal="true" aria-labelledby="mapModalTitle" tabindex="-1">
    <button type="button" class="map-modal-close" data-map-close aria-label="סגירת המפה">
      <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>
    </button>
    <div class="map-modal-head">
      <p class="eyebrow light-eyebrow">מיקום הפרויקט</p>
      <p class="map-modal-title" id="mapModalTitle">אורקליני, לרנקה – קפריסין</p>
      <p class="map-modal-sub">על גבול הים · 15 דקות ממרכז לרנקה ומשדה התעופה</p>
    </div>
    <div class="map-modal-map" id="mapModalMap" dir="ltr">
      <div class="map-modal-loading" aria-hidden="true"><span class="map-modal-spinner"></span></div>
    </div>
    <div class="map-modal-foot">
      <p class="coords" dir="ltr"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/></svg>34.980539, 33.663973</p>
      <div class="map-modal-btns">
        <a class="btn btn-gold" href="${MAP_LINK}" target="_blank" rel="noopener">ניווט ב־Google Maps</a>
        <a class="btn btn-waze" href="${WAZE_LINK}" target="_blank" rel="noopener">ניווט ב־Waze</a>
      </div>
    </div>
  </div>`;
  document.body.appendChild(modal);
  const panel = modal.querySelector('.map-modal-panel');
  const mapEl = document.getElementById('mapModalMap');
  const nav = document.getElementById('nav');

  /* widgets slide in once the loader is gone */
  const show = () => widgets.classList.add('in');
  if (document.body.classList.contains('loaded')) show();
  else {
    const mo = new MutationObserver(() => { if (document.body.classList.contains('loaded')) { show(); mo.disconnect(); } });
    mo.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    setTimeout(show, 3000);
  }
  /* hide while the mobile menu is open */
  if (nav) {
    const mo2 = new MutationObserver(() => widgets.classList.toggle('hidden-menu', nav.classList.contains('open')));
    mo2.observe(nav, { attributes: true, attributeFilter: ['class'] });
  }

  /* ---------- lazy Leaflet loader ---------- */
  let leafletPromise = null;
  function loadLeaflet() {
    if (window.L) return Promise.resolve(window.L);
    if (leafletPromise) return leafletPromise;
    leafletPromise = new Promise((resolve, reject) => {
      const css = document.createElement('link');
      css.rel = 'stylesheet'; css.href = LEAFLET_CSS;
      document.head.appendChild(css);
      const js = document.createElement('script');
      js.src = LEAFLET_JS; js.async = true;
      js.onload = () => window.L ? resolve(window.L) : reject(new Error('Leaflet missing'));
      js.onerror = () => { leafletPromise = null; reject(new Error('Leaflet failed to load')); };
      document.head.appendChild(js);
    });
    return leafletPromise;
  }

  let map = null, marker = null, flyTimer = null, landTimer = null;
  const PIN_HTML = '<span class="ora-pin"><span class="ora-pin-pulse"></span><span class="ora-pin-pulse d2"></span><span class="ora-pin-dot"></span></span>';

  function flyIn() {
    if (!map) return;
    clearTimeout(flyTimer); clearTimeout(landTimer);
    map.invalidateSize();
    const mobile = window.innerWidth <= 700;
    const endZoom = mobile ? 16 : 17;
    if (reduce) { map.setView(LOCATION, endZoom, { animate: false }); marker.getElement()?.classList.add('landed'); return; }
    /* start far out over the eastern Mediterranean, then fly in to the pin */
    map.setView([34.35, 33.05], mobile ? 7 : 8, { animate: false });
    flyTimer = setTimeout(() => {
      map.flyTo(LOCATION, endZoom, { duration: 3.2, easeLinearity: 0.18 });
      marker.getElement() && marker.getElement().classList.remove('landed');
      landTimer = setTimeout(() => { const el = marker.getElement(); el && el.classList.add('landed'); }, 3100);
    }, 450);
  }

  function buildMap(L) {
    if (map) return;
    map = L.map(mapEl, {
      center: LOCATION, zoom: 8, zoomControl: false, attributionControl: true,
      scrollWheelZoom: false, zoomSnap: 0.25,
    });
    L.control.zoom({ position: 'bottomleft' }).addTo(map);
    const esri = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/';
    const attr = 'Tiles &copy; Esri &mdash; Esri, HERE, Garmin, &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
    /* Esri canvas tops out at z16; higher zooms are upscaled smoothly */
    L.tileLayer(esri + 'World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}', { maxNativeZoom: 16, maxZoom: 18, attribution: attr }).addTo(map);
    L.tileLayer(esri + 'World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}', { maxNativeZoom: 16, maxZoom: 18 }).addTo(map);
    marker = L.marker(LOCATION, {
      icon: L.divIcon({ className: 'ora-pin-wrap', html: PIN_HTML, iconSize: [28, 28], iconAnchor: [14, 14] }),
      keyboard: false, title: 'ORA148',
    }).addTo(map);
    marker.bindTooltip('ORA148 · אורקליני', { permanent: true, direction: 'top', offset: [0, -16], className: 'ora-tip' });
    mapEl.classList.add('ready');
  }

  function fallback() {
    if (mapEl.querySelector('iframe')) return;
    const f = document.createElement('iframe');
    f.title = 'מפת מיקום ORA148';
    f.src = 'https://www.google.com/maps?q=34.980539,33.663973&z=15&output=embed';
    f.loading = 'lazy'; f.referrerPolicy = 'no-referrer-when-downgrade';
    mapEl.appendChild(f);
    mapEl.classList.add('ready');
  }

  /* ---------- open / close ---------- */
  let open = false, lastFocus = null, closeTimer = null;
  function openMap() {
    if (open) return;
    open = true; clearTimeout(closeTimer);
    lastFocus = document.activeElement;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    mapBtn.setAttribute('aria-expanded', 'true');
    document.documentElement.classList.add('map-open');
    loadLeaflet().then(L => {
      if (!open) return;
      buildMap(L);
      requestAnimationFrame(() => setTimeout(flyIn, 350)); // let the panel animation start first
    }).catch(fallback);
    setTimeout(() => panel.focus({ preventScroll: true }), 50);
  }
  function closeMap() {
    if (!open) return;
    open = false; clearTimeout(flyTimer);
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    mapBtn.setAttribute('aria-expanded', 'false');
    document.documentElement.classList.remove('map-open');
    const back = lastFocus && lastFocus.focus && !modal.contains(lastFocus) && lastFocus !== document.body ? lastFocus : mapBtn;
    setTimeout(() => back.focus({ preventScroll: true }), reduce ? 0 : 450);
  }

  mapBtn.addEventListener('click', openMap);
  modal.querySelectorAll('[data-map-close]').forEach(el => el.addEventListener('click', closeMap));
  document.addEventListener('keydown', e => {
    if (!open) return;
    if (e.key === 'Escape') { e.preventDefault(); closeMap(); return; }
    if (e.key === 'Tab') { /* keep focus inside the dialog */
      const f = [...panel.querySelectorAll('a[href],button:not([disabled]),[tabindex]:not([tabindex="-1"])')].filter(x => x.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === panel)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  /* preload the library quietly when the user hovers/touches the button */
  mapBtn.addEventListener('pointerenter', () => loadLeaflet().catch(() => {}), { once: true });
  mapBtn.addEventListener('touchstart', () => loadLeaflet().catch(() => {}), { once: true, passive: true });
  window.addEventListener('resize', () => { if (open && map) map.invalidateSize(); });
})();
