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
      <div class="cam-stage">
        <div class="cam-body"></div>
        <div class="cam-edge cam-edge-l"><button class="cam-nav cam-prev" aria-label="Previous camera">&#8249;</button></div>
        <div class="cam-edge cam-edge-r"><button class="cam-nav cam-next" aria-label="Next camera">&#8250;</button></div>
      </div>
      <div class="cam-dots" aria-hidden="true"></div>`;
    document.body.appendChild(d);
    const close = () => { d.close(); };
    d.querySelector('.cam-close').onclick = close;
    d.querySelector('.cam-prev').onclick = () => nav(d, -1);
    d.querySelector('.cam-next').onclick = () => nav(d, 1);
    d.addEventListener('click', e => { if (e.target === d) close(); });          // click on backdrop
    d.addEventListener('close', () => { d.querySelector('.cam-body').innerHTML = ''; }); // stops playback
    d.addEventListener('keydown', e => {                                          // arrow keys step through cameras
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

  function open(cam, dialog) {
    const body = dialog.querySelector('.cam-body'), link = dialog.querySelector('.cam-bar a');
    dialog.querySelector('strong').textContent = cam.name;
    dialog._cam = cam;
    const total = cfg.resorts[cam.resortKey].cams.length;
    dialog.querySelector('.cam-count').textContent = total > 1 ? `${cam.idx + 1} / ${total}` : '';
    dialog.querySelectorAll('.cam-edge').forEach(el => { el.hidden = total < 2; });
    dialog.querySelector('.cam-dots').innerHTML = total > 1
      ? Array.from({ length: total }, (_, i) => `<span class="${i === cam.idx ? 'on' : ''}"></span>`).join('') : '';
    link.onclick = null; link.target = '_blank'; link.rel = 'noopener';
    body.classList.remove('slide-l', 'slide-r');
    if (dialog._dir) { void body.offsetWidth; body.classList.add(dialog._dir > 0 ? 'slide-r' : 'slide-l'); dialog._dir = 0; }
    if (cam.yt) {
      link.href = `https://www.youtube.com/watch?v=${cam.yt}`; link.textContent = 'Open on YouTube'; link.hidden = false;
      body.innerHTML = `<iframe class="cam-frame" title="${esc(cam.name)} live stream"
        src="https://www.youtube.com/embed/${cam.yt}?autoplay=1&mute=1&rel=0&playsinline=1"
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen
        referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
      if (!dialog.open) dialog.showModal();
      return;
    }
    body.innerHTML = `<img class="cam-frame" alt="${esc(cam.name)}" src="${esc(bust(cam.still, Date.now()))}">`;
    const img = body.querySelector('img');
    if (cam.timelapse) {                                   // link switches the same pop-out between still and timelapse
      const label = cam.timelapseText || 'Watch timelapse';
      let playing = false;
      link.removeAttribute('target'); link.href = '#'; link.textContent = label; link.hidden = false;
      link.onclick = e => {
        e.preventDefault();
        playing = !playing;
        img.onerror = playing ? () => {
          playing = false; img.src = bust(cam.still, Date.now()); link.textContent = 'Timelapse not ready yet - try again later';
        } : null;
        img.src = playing ? `${cam.timelapse}?t=${Math.floor(Date.now() / 300000)}` : bust(cam.still, Date.now());
        link.textContent = playing ? 'Show current image' : label;
      };
    } else if (cam.link) {
      link.href = cam.link; link.textContent = cam.linkText || 'Open live view'; link.hidden = false;
    } else {
      link.hidden = true;
    }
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
    setInterval(() => document.querySelectorAll('.cam-still img').forEach(i => {
      i.src = i.src.replace(/([?&])t=\d+/, '$1t=' + Math.floor(Date.now() / 600000));
    }), 10 * 60 * 1000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
