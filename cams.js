(() => {
  const bust = (url, v) => url + (url.includes('?') ? '&' : '?') + 't=' + v;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let cfg, status = {};

  function ago(iso) {
    const m = Math.round((Date.now() - new Date(iso)) / 60000);
    if (m < 1) return 'just now';
    if (m < 60) return m + ' min ago';
    const h = Math.floor(m / 60);
    return h < 24 ? h + ' h ago' : Math.floor(h / 24) + ' d ago';
  }

  function cardHTML(cam) {
    if (cam.still) {
      return `<button class="cam-card cam-still" data-id="${cam.id}" aria-label="View ${esc(cam.name)} larger">
        <img loading="lazy" alt="${esc(cam.name)}" src="${esc(bust(cam.still, Math.floor(Date.now() / 600000)))}">
        <span class="cam-name">${esc(cam.name)}</span></button>`;
    }
    return `<button class="cam-card" data-id="${cam.id}" data-yt="${cam.yt}" aria-label="Watch ${esc(cam.name)} live">
      <img loading="lazy" alt="${esc(cam.name)} latest snapshot" src="https://i.ytimg.com/vi/${cam.yt}/mqdefault_live.jpg">
      <span class="cam-none">Preview unavailable - tap to watch live</span>
      <span class="cam-age"></span><span class="cam-name">${esc(cam.name)}</span></button>`;
  }

  function thumb(card) { return `https://i.ytimg.com/vi/${card.dataset.yt}/mqdefault_live.jpg`; }

  function updateCards() {
    document.querySelectorAll('.cam-card:not(.cam-still)').forEach(card => {
      const s = status[card.dataset.id];
      if (!s) return;
      const img = card.querySelector('img');
      const v = new Date(s.updated).getTime();
      if (img.dataset.v !== String(v)) {
        img.dataset.v = v;
        img.onerror = () => { img.onerror = () => card.classList.add('cam-noimg'); img.src = thumb(card); };
        img.onload = () => card.classList.remove('cam-noimg');
        img.src = `${cfg.snapshotBase}${card.dataset.id}.jpg?v=${v}`;
      }
      const stale = (Date.now() - v) / 60000 > cfg.staleAfterMinutes;
      card.classList.toggle('cam-stale', stale);
      card.querySelector('.cam-age').textContent = stale ? 'Offline \u00b7 last seen ' + ago(s.updated) : ago(s.updated);
    });
  }

  // The resorts' streams get a new YouTube video ID whenever they restart. A job on GitHub reads the resorts' own
  // camera pages every 10 minutes and publishes the current IDs; use them in place of the ones typed in the config.
  async function loadIds() {
    try {
      const r = await fetch(`${cfg.snapshotBase}cam-ids.json?t=${Math.floor(Date.now() / 60000)}`, { cache: 'no-store' });
      if (!r.ok) return;
      const ids = (await r.json()).ids || {};
      Object.values(cfg.resorts).forEach(resort => resort.cams.forEach(c => {
        const id = ids[c.id];
        if (!c.yt || !id || id === c.yt || !/^[A-Za-z0-9_-]{11}$/.test(id)) return;
        c.yt = id;
        const card = document.querySelector(`.cam-card[data-id="${c.id}"]`);
        if (!card) return;
        card.dataset.yt = id;
        const img = card.querySelector('img');
        if (img && !img.dataset.v) img.src = `https://i.ytimg.com/vi/${id}/mqdefault_live.jpg`;   // until a snapshot arrives
      }));
    } catch (e) { /* no ID file yet: the IDs in the config are used */ }
  }

  async function refresh() {
    try {
      const r = await fetch(`${cfg.snapshotBase}status.json?t=${Math.floor(Date.now() / 60000)}`, { cache: 'no-store' });
      if (r.ok) { status = (await r.json()).cams || {}; updateCards(); }
    } catch (e) { /* offline or branch not created yet: keep current view */ }
  }

  function buildDialog() {
    const d = document.createElement('dialog');
    d.className = 'cam-dialog';
    d.setAttribute('aria-label', 'Live camera');
    d.innerHTML = `<div class="cam-bar"><strong></strong><span class="cam-count"></span>
      <a target="_blank" rel="noopener">Open on YouTube</a>
      <button class="cam-close" aria-label="Close">&times;</button></div>
      <div class="cam-views" hidden><div class="cam-tabs" role="tablist"></div><select class="cam-date" aria-label="Choose a day" hidden></select></div>
      <div class="cam-stage">
        <div class="cam-body"></div>
        <div class="cam-edge cam-edge-l"><button class="cam-nav cam-prev" aria-label="Previous camera">&#8249;</button></div>
        <div class="cam-edge cam-edge-r"><button class="cam-nav cam-next" aria-label="Next camera">&#8250;</button></div>
      </div>
      <div class="cam-note" aria-live="polite" hidden></div>
      <div class="cam-dots" aria-hidden="true"></div>`;
    document.body.appendChild(d);
    const close = () => { d.close(); };
    d.querySelector('.cam-close').onclick = close;
    d.querySelector('.cam-prev').onclick = () => nav(d, -1);
    d.querySelector('.cam-next').onclick = () => nav(d, 1);
    d.addEventListener('click', e => { if (e.target === d) close(); });          // click on backdrop
    d.addEventListener('close', () => { d.querySelector('.cam-body').innerHTML = ''; }); // stops playback
    d.addEventListener('keydown', e => {                                          // arrow keys step through cameras
      if (e.target.tagName === 'SELECT') return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); nav(d, -1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); nav(d, 1); }
    });
    // Swipe left/right. Works on still images and on the transparent side zones over a video
    // (a YouTube frame swallows touches itself, so the centre of a video can't be swiped).
    const swipe = el => {
      let x0 = null, y0 = null;
      el.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
      el.addEventListener('touchend', e => {
        if (x0 === null) return;
        const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) nav(d, dx < 0 ? 1 : -1);
      }, { passive: true });
    };
    swipe(d.querySelector('.cam-body'));
    d.querySelectorAll('.cam-edge').forEach(swipe);
    return d;
  }

  function nav(dialog, delta) {
    const cam = dialog._cam; if (!cam) return;
    dialog._dir = delta;
    const list = cfg.resorts[cam.resortKey].cams;
    open(list[(cam.idx + delta + list.length) % list.length], dialog);
  }

  const msg = t => `<div class="cam-msg">${t}</div>`;
  const dayOf = (tz, d) => new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
  const shortDay = iso => { const [, m, d] = iso.split('-'); return ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+m - 1] + ' ' + +d; };
  const clock = (iso, tz) => new Intl.DateTimeFormat('en-CA', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: tz }).format(new Date(iso));
  const loadDaily = async () => {
    if (!cfg.dailyBase) return {};
    try { const r = await fetch(`${cfg.dailyBase}index.json?t=${Math.floor(Date.now() / 120000)}`, { cache: 'no-store' }); return r.ok ? await r.json() : {}; }
    catch (e) { return {}; }
  };

  function viewsFor(cam) {
    const v = [{ id: 'main', label: cam.yt ? 'Live' : 'Current' }];
    if (cam.timelapse) v.push({ id: 'timelapse', label: 'Timelapse' });
    if (cam.daily && cfg.dailyBase) v.push({ id: 'daily', label: `${cam.daily.label} photo` });
    return v;
  }

  async function render(cam, dialog, view) {
    const body = dialog.querySelector('.cam-body'), note = dialog.querySelector('.cam-note'), picker = dialog.querySelector('.cam-date');
    const token = dialog._token = (dialog._token || 0) + 1;            // ignore a slow answer if the person has already moved on
    note.hidden = true; picker.hidden = true; picker.innerHTML = ''; picker.onchange = null;
    dialog.querySelectorAll('.cam-tabs button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.view === view)));
    if (view === 'main') {
      body.innerHTML = cam.yt
        ? `<iframe class="cam-frame" title="${esc(cam.name)} live stream"
            src="https://www.youtube.com/embed/${cam.yt}?autoplay=1&mute=1&rel=0&playsinline=1"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen
            referrerpolicy="strict-origin-when-cross-origin"></iframe>`
        : `<img class="cam-frame" alt="${esc(cam.name)}" src="${esc(bust(cam.still, Date.now()))}">`;
    } else if (view === 'timelapse') {
      body.innerHTML = `<img class="cam-frame" alt="${esc(cam.name)} timelapse" src="${cam.timelapse}?t=${Math.floor(Date.now() / 300000)}">`;
      body.querySelector('img').onerror = () => { body.innerHTML = msg('The timelapse isn\u2019t ready yet. It needs at least two saved images.'); };
    } else if (view === 'daily') {
      body.innerHTML = msg('Loading\u2026');
      const index = await loadDaily();
      if (token !== dialog._token) return;
      const plan = cam.daily, entry = index[cam.id], days = entry ? Object.keys(entry.photos).sort().reverse() : [];
      if (!days.length) {
        body.innerHTML = msg(`No ${esc(plan.label)} photo has been saved yet.<br>It is taken around ${esc(plan.label)} local time each day, just before the resort clears its snow board.`);
        return;
      }
      const today = dayOf(plan.tz, new Date()), yesterday = dayOf(plan.tz, new Date(Date.now() - 864e5));
      picker.innerHTML = days.map(d => `<option value="${d}">${d === today ? 'Today' : d === yesterday ? 'Yesterday' : shortDay(d)}</option>`).join('');
      picker.hidden = days.length < 2;
      const show = d => {
        const p = entry.photos[d];
        body.innerHTML = `<img class="cam-frame" alt="${esc(cam.name)} on ${shortDay(d)}" src="${cfg.dailyBase}${cam.id}/${d}.jpg?v=${encodeURIComponent(p.taken)}">`;
        body.querySelector('img').onerror = () => { body.innerHTML = msg('That photo could not be loaded.'); };
        note.textContent = `${shortDay(d)}, photo taken ${clock(p.taken, plan.tz)}`;
        note.hidden = false;
      };
      picker.onchange = () => show(picker.value);
      show(days[0]);
    }
  }

  function open(cam, dialog) {
    const body = dialog.querySelector('.cam-body'), link = dialog.querySelector('.cam-bar a');
    dialog.querySelector('strong').textContent = cam.name;
    dialog._cam = cam;
    const total = cfg.resorts[cam.resortKey].cams.length;
    dialog.querySelector('.cam-count').textContent = total > 1 ? `${cam.idx + 1} / ${total}` : '';
    dialog.querySelectorAll('.cam-edge').forEach(el => { el.hidden = total < 2; });
    dialog.querySelector('.cam-dots').innerHTML = total > 1
      ? Array.from({ length: total }, (_, i) => `<span class="${i === cam.idx ? 'on' : ''}"></span>`).join('') : '';
    body.classList.remove('slide-l', 'slide-r');
    if (dialog._dir) { void body.offsetWidth; body.classList.add(dialog._dir > 0 ? 'slide-r' : 'slide-l'); dialog._dir = 0; }

    link.onclick = null; link.target = '_blank'; link.rel = 'noopener';       // the link is only for leaving the page
    if (cam.yt) { link.href = `https://www.youtube.com/watch?v=${cam.yt}`; link.textContent = 'Open on YouTube'; link.hidden = false; }
    else if (cam.link) { link.href = cam.link; link.textContent = cam.linkText || 'Open live view'; link.hidden = false; }
    else link.hidden = true;

    const list = viewsFor(cam), views = dialog.querySelector('.cam-views'), tabs = dialog.querySelector('.cam-tabs');
    views.hidden = list.length < 2;
    tabs.innerHTML = list.map(v => `<button type="button" role="tab" data-view="${v.id}" aria-selected="false">${esc(v.label)}</button>`).join('');
    tabs.querySelectorAll('button').forEach(b => { b.onclick = () => render(cam, dialog, b.dataset.view); });
    render(cam, dialog, 'main');
    if (!dialog.open) dialog.showModal();
  }

  function findHost(key, resort) {
    const direct = document.querySelector(`[data-cams="${key}"]`);
    if (direct) return direct;
    // No placeholder in the page: find the resort's heading, put the cameras where its
    // old image row is, and hide that old row. The page's HTML itself is never rewritten.
    const re = new RegExp('^\\s*' + resort.match + '\\s*$', 'i');
    const h = [...document.querySelectorAll('h1,h2,h3,h4')].find(el => re.test(el.textContent));
    if (!h) return null;
    const section = h.closest('.section') || h.parentElement;
    const oldRow = section.querySelector(':scope > .row');
    const div = document.createElement('div');
    if (oldRow) { oldRow.style.display = 'none'; oldRow.before(div); } else { h.insertAdjacentElement('afterend', div); }
    return div;
  }

  async function init() {
    cfg = window.CAMS_CONFIG;
    if (!cfg) { console.error('cams.js: cams-config.js did not load'); document.querySelectorAll('[data-cams]').forEach(h => h.innerHTML = '<div class="cam-error">Camera list failed to load (cams-config.js not found).</div>'); return; }
    await Promise.race([loadIds(), new Promise(done => setTimeout(done, 2500))]);
    const dialog = buildDialog(), byId = {};
    for (const [key, resort] of Object.entries(cfg.resorts)) {
      const host = findHost(key, resort);
      if (!host) { console.warn('cams.js: no place found for', key); continue; }
      resort.cams.forEach((c, i) => { c.resortKey = key; c.idx = i; byId[c.id] = c; });
      host.innerHTML = `<div class="cam-grid">${resort.cams.map(cardHTML).join('')}</div>`;
      resort.cams.filter(c => c.still && c.hideOriginal).forEach(c => {   // hide the page's own copy of the same image so it isn't shown twice
        const target = new URL(c.still, location.href);      // exact same file only, not just the same file name
        [...document.querySelectorAll('img')].filter(i => { try { const u = new URL(i.getAttribute('src'), location.href); return !host.contains(i) && u.origin === target.origin && u.pathname === target.pathname; } catch (e) { return false; } })
          .forEach(i => { (i.closest('.image-container') || i.closest('a') || i).style.display = 'none'; });
      });
      host.querySelectorAll('.cam-card:not(.cam-still) img').forEach(i => {
        i.onerror = () => i.closest('.cam-card').classList.add('cam-noimg');
      });
    }
    document.addEventListener('click', e => {
      const card = e.target.closest('.cam-card');
      if (card && byId[card.dataset.id]) open(byId[card.dataset.id], dialog);
    });
    refresh();
    setInterval(refresh, 5 * 60 * 1000);
    setInterval(loadIds, 5 * 60 * 1000);
    setInterval(() => document.querySelectorAll('.cam-still img').forEach(i => {
      i.src = i.src.replace(/([?&])t=\d+/, '$1t=' + Math.floor(Date.now() / 600000));
    }), 10 * 60 * 1000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
