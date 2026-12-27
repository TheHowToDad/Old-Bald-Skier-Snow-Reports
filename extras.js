/* Page extras: header with "last checked" time, "Snow at a glance" table, phone-friendly stat tiles,
   and a snowfall tracker (season-to-date line graph) for each resort that opens when its button is clicked.
   Reads the page the scraper writes; does not change any of its numbers. */
(() => {
  'use strict';
  const cfg = window.CAMS_CONFIG || {};
  const site = Object.assign({
    title: 'Snow Reports', tagline: '', timeZone: 'America/Edmonton',
    historyUrl: 'snow_history.json', backfillUrl: 'snow_history_backfill.json', statusUrl: '', staleMinutes: 120
  }, cfg.site || {});

  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  const num = v => { const m = String(v).replace(/,/g, '').match(/-?\d+(?:\.\d+)?/); return m ? parseFloat(m[0]) : null; };
  const fmtTime = d => new Intl.DateTimeFormat('en-CA', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: site.timeZone }).format(d);
  const fmtToday = d => new Intl.DateTimeFormat('en-CA', { weekday: 'long', month: 'long', day: 'numeric', timeZone: site.timeZone }).format(d);
  const ago = ms => {
    const m = Math.max(0, Math.round(ms / 60000));
    if (m < 1) return 'just now';
    if (m < 60) return m + ' min ago';
    const h = Math.floor(m / 60);
    return h < 24 ? h + ' h ago' : Math.floor(h / 24) + ' d ago';
  };

  // columns of the summary table, and how each resort's own labels map onto them
  const COLS = [
    { key: 'overnight', label: 'Overnight', re: /^(overnight|new snow)$/i, best: true },
    { key: 'snow24', label: '24 h', re: /(^|\s)24 hours?$/i, best: true },
    { key: 'snow48', label: '48 h', re: /(^|\s)48 hours?$/i, sm: true },
    { key: 'snow7', label: '7 days', re: /(^|\s)7 days?$/i, sm: true },
    { key: 'base', label: 'Base', re: /^base( depth)?$/i },
    { key: 'season', label: 'Season', re: /^season( total)?$/i }
  ];

  /* ---------- read the page ---------- */
  function readResorts() {
    return [...document.querySelectorAll('.section')].map(sec => {
      const h = sec.querySelector('h2');
      if (!h) return null;
      const name = h.textContent.trim();
      sec.id = sec.id || slug(name);
      const table = sec.querySelector('.snow-report-table');
      let items = [];
      if (table && table.rows.length >= 2) {
        const vals = [...table.rows[0].cells].map(c => c.textContent.replace(/cm/i, '').trim());
        const labels = [...table.rows[1].cells].map(c => c.textContent.trim());
        items = labels.map((label, i) => ({ label, value: vals[i] || '' }));
      }
      const byKey = {};
      COLS.forEach(col => { const it = items.find(i => col.re.test(i.label)); if (it) byKey[col.key] = num(it.value); });
      return { sec, name, table, items, byKey };
    }).filter(Boolean);
  }

  /* ---------- phone-friendly stat tiles (shown instead of the wide table on small screens) ---------- */
  function addTiles(r) {
    if (!r.table || !r.items.length) return;
    const box = document.createElement('div');
    box.className = 'stats';
    box.innerHTML = r.items.map(i => {
      const isNum = /\d/.test(i.value);
      return `<div class="stat"><b>${esc(i.value)}${isNum ? '<sup>cm</sup>' : ''}</b><span>${esc(i.label)}</span></div>`;
    }).join('');
    r.table.after(box);
  }

  /* ---------- header ---------- */
  function buildHeader() {
    const head = document.createElement('header');
    head.className = 'site-head';
    head.innerHTML = `<h1>${esc(site.title)}</h1>
      ${site.tagline ? `<p class="site-tagline">${esc(site.tagline)}</p>` : ''}
      <p class="site-date">${esc(fmtToday(new Date()))}</p>
      <p class="site-status" hidden></p>`;
    return head;
  }

  let checked = null;
  function renderStatus() {
    const el = document.querySelector('.site-status');
    if (!el) return;
    if (!checked) { el.hidden = true; return; }
    const age = Date.now() - checked;
    const stale = age > site.staleMinutes * 60000;
    el.hidden = false;
    el.classList.toggle('stale', stale);
    el.textContent = stale
      ? `Snow data last checked ${fmtTime(checked)} (${ago(age)}). It may be out of date.`
      : `Snow data checked ${fmtTime(checked)} \u00b7 ${ago(age)}`;
  }
  async function loadStatus() {
    if (!site.statusUrl) return;
    try {
      const r = await fetch(`${site.statusUrl}?t=${Math.floor(Date.now() / 60000)}`, { cache: 'no-store' });
      if (r.ok) { const d = new Date((await r.json()).checked); if (!isNaN(d)) checked = d; }
    } catch (e) { /* no heartbeat available: the line simply stays hidden */ }
    renderStatus();
  }

  /* ---------- "Snow at a glance" ---------- */
  function buildGlance(resorts) {
    const best = {};
    COLS.filter(c => c.best).forEach(c => {
      const vals = resorts.map(r => r.byKey[c.key]).filter(v => v != null);
      best[c.key] = vals.length ? Math.max(...vals) : 0;
    });
    const rows = resorts.map(r => {
      if (!r.items.length) {
        return `<tr><th scope="row"><a href="#${r.sec.id}">${esc(r.name)}</a></th><td class="na" colspan="${COLS.length}">Not available right now</td></tr>`;
      }
      return `<tr><th scope="row"><a href="#${r.sec.id}">${esc(r.name)}</a></th>` + COLS.map(c => {
        const v = r.byKey[c.key];
        const isBest = c.best && v != null && v > 0 && v === best[c.key];
        return `<td class="${[c.sm ? 'hide-sm' : '', isBest ? 'best' : ''].join(' ').trim()}">${v == null ? '\u2013' : v}</td>`;
      }).join('') + '</tr>';
    }).join('');
    const top = resorts.filter(r => best.overnight > 0 && r.byKey.overnight === best.overnight).map(r => r.name);
    const note = top.length
      ? `Most new snow overnight: <b>${esc(top.join(' & '))}</b> (${best.overnight} cm)`
      : 'No new snow reported overnight.';
    const box = document.createElement('section');
    box.className = 'glance';
    box.innerHTML = `<div class="glance-title">Snow at a glance <small>(cm)</small></div>
      <div class="glance-scroll"><table class="glance-table"><thead><tr><th>Resort</th>${COLS.map(c =>
        `<th class="${c.sm ? 'hide-sm' : ''}">${c.label}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>
      <p class="glance-note">${note}</p>`;
    return box;
  }

  /* ---------- snowfall tracker: season-to-date line graph ----------
     One dot per day on which the resort's reported season total went UP. Days with no new snow get no dot.
     A day's dot is added at midnight (Mountain time): today is never plotted, only finished days.
     The x axis always runs Nov 1 - Apr 30; past seasons can be overlaid on the same axis. */
  let historyPromise = null;
  const loadHistory = () => historyPromise || (historyPromise = (async () => {
    const t = Math.floor(Date.now() / 600000);
    const get = async url => { try { const r = await fetch(`${url}?t=${t}`, { cache: 'no-store' }); return r.ok ? await r.json() : null; } catch (e) { return null; } };
    const [back, live] = await Promise.all([get(site.backfillUrl), get(site.historyUrl)]);
    const merged = {};
    [back, live].forEach(src => {                                  // live readings win over back-dated ones
      Object.entries((src && src.resorts) || {}).forEach(([name, days]) => {
        merged[name] = merged[name] || {};
        Object.entries(days).forEach(([d, rec]) => { merged[name][d] = Object.assign({}, merged[name][d], rec); });
      });
    });
    return Object.keys(merged).length ? merged : null;
  })());

  const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const isoShort = iso => { const [, m, d] = iso.split('-'); return `${MONTHS[+m - 1]} ${+d}`; };
  const isoLong = iso => { const [y, m, d] = iso.split('-'); return `${MONTHS_LONG[+m - 1]} ${+d}, ${y}`; };
  const seasonLabel = y => `${y}\u2013${String(y + 1).slice(2)}`;
  const todayISO = tz => new Intl.DateTimeFormat('en-CA', { timeZone: tz || site.timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const resortTz = name => { const r = Object.values(cfg.resorts || {}).find(x => x.name === name); return r && r.tz; };

  // Nov 1 = slot 0 ... Apr 30 = slot 181. Slots follow the calendar (incl. Feb 29) so the same date lines up in every season.
  const SLOT = (() => {
    const m = {}; let i = 0;
    [[11, 30], [12, 31], [1, 31], [2, 29], [3, 31], [4, 30]].forEach(([mo, n]) => {
      for (let d = 1; d <= n; d++) m[`${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`] = i++;
    });
    return m;
  })();
  const LAST_SLOT = 181;
  const MONTH_TICKS = [[0, 'Nov 1'], [30, 'Dec 1'], [61, 'Jan 1'], [92, 'Feb 1'], [121, 'Mar 1'], [152, 'Apr 1'], [181, 'Apr 30']];

  function niceScale(max) {
    const step = [5, 10, 20, 25, 50, 100, 200, 250, 500].find(s => max / s <= 5) || 500;
    return { step, top: Math.ceil(max / step) * step };
  }

  // The dots for one resort and one season (seasonYear = the year it starts in).
  function seasonDots(days, seasonYear, today) {
    const start = `${seasonYear}-11-01`, end = `${seasonYear + 1}-04-30`;
    let series = Object.keys(days).filter(d => d >= start && d <= end && d < today && days[d].season != null)
      .sort().map(d => [d, days[d].season]);
    // 1. drop one-day glitches (a reading that dips or jumps and comes straight back)
    series = series.filter((p, i) => {
      if (i === 0 || i === series.length - 1) return true;
      const a = series[i - 1][1], b = series[i + 1][1];
      return !(a <= b && (p[1] < a || p[1] > b));
    });
    // 2. a dot only when the reported season total goes up
    let pts = [], last = null;
    for (const [date, v] of series) {
      if (last === null) { pts.push({ date, v }); last = v; continue; }
      if (v > last) { pts.push({ date, v }); last = v; }
      else if (v < last) {
        if (pts.length === 1 && v < last * 0.5) pts = [{ date, v }];   // last year's total still showing, now reset
        last = v;                                                      // the resort revised its total: follow it, no dot
      }
    }
    pts = pts.filter(p => p.v > 0);
    pts.forEach((p, i) => { p.slot = SLOT[p.date.slice(5)]; p.gain = i ? p.v - pts[i - 1].v : null; p.since = i ? pts[i - 1].date : null; });
    return pts.filter(p => p.slot != null);
  }

  function buildChart(panel, name, history) {
    const days = history && history[name];
    const today = todayISO(resortTz(name));            // each resort's own midnight
    const td = today.split('-').map(Number);
    const currentYear = td[1] >= 11 ? td[0] : td[0] - 1;             // May-Oct counts as "just finished" season
    const years = new Set();
    Object.keys(days || {}).forEach(d => { const [y, m] = d.split('-').map(Number); if (m >= 11) years.add(y); else if (m <= 4) years.add(y - 1); });
    const all = [...years].sort((a, b) => b - a).map(y => ({ year: y, pts: seasonDots(days, y, today) })).filter(s => s.pts.length);
    const primary = all.find(s => s.year === currentYear) || all[0];
    if (!primary) {
      panel.innerHTML = '<p class="chart-note">No snowfall has been recorded for this season yet. A dot is added at midnight on each day the resort reports new snow.</p>';
      return;
    }
    const past = all.filter(s => s !== primary);
    const COLORS = ['#ffb400', '#4cd37d', '#ff7a9c', '#b794ff'];
    const lastDot = primary.pts[primary.pts.length - 1];

    panel.innerHTML = `<div class="chart-head">
        <div class="chart-title">Snowfall to date <small>${seasonLabel(primary.year)} season</small></div>
        <div class="chart-sum"><b>${lastDot.v} cm</b> so far, as of ${isoShort(lastDot.date)} \u00b7 ${primary.pts.length} snowfall day${primary.pts.length > 1 ? 's' : ''} recorded</div>
      </div>
      <div class="chart-compare">${past.length
        ? '<span>Compare with:</span>' + past.map((s, i) => `<label class="chip"><input type="checkbox" value="${s.year}"><i style="background:${COLORS[i % COLORS.length]}"></i>${seasonLabel(s.year)}${s.pts[0].slot > 20 ? ' (from ' + isoShort(s.pts[0].date) + ')' : ''}</label>`).join('')
        : '<span class="muted">Past seasons will appear here as a comparison option once they have been recorded.</span>'}</div>
      <div class="chart-svg"><div class="chart-tip" hidden></div></div>
      <div class="chart-legend"></div>
      <p class="chart-note">One dot for each day the resort\u2019s reported season total went up; days without new snow get no dot. New dots are added at midnight, local time. Hover or tap a dot for the date and total.</p>`;

    const box = panel.querySelector('.chart-svg'), tip = panel.querySelector('.chart-tip'), legend = panel.querySelector('.chart-legend');
    const chosen = new Set();

    function draw() {
      const shown = [{ s: primary, color: '#1E90FF', cur: true }].concat(
        past.map((s, i) => ({ s, color: COLORS[i % COLORS.length], cur: false })).filter(x => chosen.has(x.s.year)));
      const W = Math.max(300, Math.round(box.clientWidth || 760));
      const H = Math.round(Math.min(340, Math.max(230, W * 0.42)));
      const ml = 44, mr = 12, mt = 14, mb = 30, pw = W - ml - mr, ph = H - mt - mb;
      const X = slot => ml + (slot / LAST_SLOT) * pw;
      const { step, top } = niceScale(Math.max(10, ...shown.flatMap(x => x.s.pts.map(p => p.v))));
      const Y = v => mt + ph - (v / top) * ph;
      let g = '';
      for (let v = 0; v <= top; v += step) g += `<line class="grid" x1="${ml}" x2="${W - mr}" y1="${Y(v)}" y2="${Y(v)}"/><text class="ylab" x="${ml - 6}" y="${Y(v) + 4}" text-anchor="end">${v}</text>`;
      let xl = '';
      const narrow = W < 520;                                  // phones: just the month names, left-aligned to each month start
      const ticks = narrow ? [[0, 'Nov'], [30, 'Dec'], [61, 'Jan'], [92, 'Feb'], [121, 'Mar'], [152, 'Apr']] : MONTH_TICKS;
      ticks.forEach(([slot, label], i) => {
        const anchor = narrow ? 'start' : (i === 0 ? 'start' : (i === ticks.length - 1 ? 'end' : 'middle'));
        xl += `<line class="tick" x1="${X(slot)}" x2="${X(slot)}" y1="${mt + ph}" y2="${mt + ph + 4}"/><text class="xlab" x="${X(slot)}" y="${H - 9}" text-anchor="${anchor}">${label}</text>`;
      });
      let lines = '', dots = '';
      const rad = W < 500 ? 2.8 : 4;
      const items = [];
      // past seasons first so the current season is drawn on top
      shown.slice().reverse().forEach(({ s, color, cur }) => {
        lines += `<polyline class="line ${cur ? 'cur' : 'old'}" stroke="${color}" points="${s.pts.map(p => `${X(p.slot)},${Y(p.v)}`).join(' ')}"/>`;
        s.pts.forEach(p => {
          items.push({ s, p, cur, cx: X(p.slot), cy: Y(p.v), id: `${s.year}|${p.date}` });
          dots += `<circle class="dot ${cur ? 'cur' : 'old'}" data-id="${s.year}|${p.date}" cx="${X(p.slot)}" cy="${Y(p.v)}" r="${cur ? rad : rad - 1}" fill="${color}"/>`;
        });
      });
      const old = box.querySelector('svg'); if (old) old.remove();
      box.insertAdjacentHTML('afterbegin', `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" tabindex="0" role="img" aria-label="${esc(name)} snowfall to date in centimetres, November 1 to April 30. Use the left and right arrow keys to step through the dots.">
        <text class="ytitle" x="12" y="${mt + ph / 2}" transform="rotate(-90 12 ${mt + ph / 2})" text-anchor="middle">Snowfall to date (cm)</text>${g}${xl}${lines}${dots}</svg>`);
      legend.innerHTML = shown.map(({ s, color, cur }) =>
        `<span><i style="background:${color}"></i>${seasonLabel(s.year)}${cur ? ' (this season)' : ''}</span>`).join('');

      const svg = box.querySelector('svg');
      const dotEls = {}; svg.querySelectorAll('.dot').forEach(d => { dotEls[d.dataset.id] = d; });
      const hideTip = () => { tip.hidden = true; svg.querySelectorAll('.dot.sel').forEach(d => d.classList.remove('sel')); };
      const showTip = it => {
        svg.querySelectorAll('.dot.sel').forEach(d => d.classList.remove('sel'));
        dotEls[it.id].classList.add('sel');
        tip.innerHTML = `<b>${isoLong(it.p.date)}</b><span>${it.p.v} cm snowfall to date</span>`
          + (it.p.gain != null ? `<em>+${it.p.gain} cm since ${isoShort(it.p.since)}</em>` : '')
          + (shown.length > 1 ? `<em>${seasonLabel(it.s.year)} season</em>` : '');
        tip.hidden = false;
        const w = tip.offsetWidth, h = tip.offsetHeight;
        tip.style.left = Math.min(Math.max(it.cx - w / 2, 4), W - w - 4) + 'px';
        tip.style.top = (it.cy - h - 12 < 0 ? it.cy + 14 : it.cy - h - 12) + 'px';
      };
      // Days are only a few pixels apart, so pick the dot NEAREST the pointer instead of relying on tiny hover targets.
      const nearest = (e, reach) => {
        const r = svg.getBoundingClientRect(), k = W / r.width;
        const x = (e.clientX - r.left) * k, y = (e.clientY - r.top) * k;
        let best = null, bd = reach * reach;
        items.forEach(it => {
          const d = (it.cx - x) ** 2 + (it.cy - y) ** 2 - (it.cur ? 0.5 : 0);     // ties go to the current season
          if (d < bd) { bd = d; best = it; }
        });
        return best;
      };
      svg.addEventListener('pointermove', e => {
        if (e.pointerType !== 'mouse') return;
        const it = nearest(e, 18); it ? showTip(it) : hideTip();
      });
      svg.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') hideTip(); });
      svg.addEventListener('pointerdown', e => {
        if (e.pointerType === 'mouse') return;
        const it = nearest(e, 28); it ? showTip(it) : hideTip();
      });
      const cur = items.filter(i => i.cur); let k = -1;
      svg.addEventListener('keydown', e => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault();
        svg.classList.add('kbd');
        k = k === -1 ? (e.key === 'ArrowRight' ? 0 : cur.length - 1) : Math.min(cur.length - 1, Math.max(0, k + (e.key === 'ArrowRight' ? 1 : -1)));
        showTip(cur[k]);
      });
      svg.addEventListener('blur', () => { hideTip(); svg.classList.remove('kbd'); });
    }

    panel.querySelectorAll('.chart-compare input').forEach(cb => cb.addEventListener('change', () => {
      cb.checked ? chosen.add(+cb.value) : chosen.delete(+cb.value);
      draw();
    }));
    draw();
    let timer;
    window.addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(() => { if (!panel.hidden) draw(); }, 200); });
  }

  function addChartButton(r) {
    if (!r.table) return;                                         // resorts without numbers (Whitewater) get no chart
    const row = r.sec.querySelector('p > span[style*="flex"]') || r.sec.querySelector('p');
    if (!row) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'snow-forecast-link chart-btn';
    btn.textContent = 'Snowfall tracker';
    btn.setAttribute('aria-expanded', 'false');
    row.appendChild(btn);
    const panel = document.createElement('div');
    panel.className = 'chart-panel';
    panel.hidden = true;
    (row.closest('p') || row).after(panel);
    btn.addEventListener('click', async () => {
      panel.hidden = !panel.hidden;
      btn.setAttribute('aria-expanded', String(!panel.hidden));
      btn.textContent = panel.hidden ? 'Snowfall tracker' : 'Hide tracker';
      if (!panel.hidden && !panel.dataset.ready) {
        panel.dataset.ready = '1';
        panel.innerHTML = '<p class="chart-note">Loading\u2026</p>';
        buildChart(panel, r.name, await loadHistory());
      }
    });
  }

  function init() {
    const resorts = readResorts();
    if (!resorts.length) return;
    const container = document.querySelector('.container') || document.body;
    const head = buildHeader();
    container.prepend(head);
    head.after(buildGlance(resorts));
    resorts.forEach(r => { addTiles(r); addChartButton(r); });
    loadStatus();
    setInterval(renderStatus, 30000);
    setInterval(loadStatus, 5 * 60000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
