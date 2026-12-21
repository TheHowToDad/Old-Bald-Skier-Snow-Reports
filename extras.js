/* Page extras: header with "last checked" time, "Snow at a glance" table, phone-friendly stat tiles,
   and a season chart (bar graph) for each resort that opens when its button is clicked.
   Reads the page the scraper writes; does not change any of its numbers. */
(() => {
  'use strict';
  const cfg = window.CAMS_CONFIG || {};
  const site = Object.assign({
    title: 'Snow Reports', tagline: '', timeZone: 'America/Edmonton',
    historyUrl: 'snow_history.json', statusUrl: '', staleMinutes: 120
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

  /* ---------- season chart ---------- */
  let historyPromise = null;
  const loadHistory = () => historyPromise || (historyPromise =
    fetch(`${site.historyUrl}?t=${Math.floor(Date.now() / 600000)}`, { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : null)).catch(() => null));

  const isoShort = iso => { const [, m, d] = iso.split('-'); return `${MONTHS[+m - 1]} ${+d}`; };
  const isoLong = iso => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-CA', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
  function niceScale(max) {
    const step = [1, 2, 5, 10, 20, 25, 50, 100, 200].find(s => max / s <= 5) || 200;
    return { step, top: Math.ceil(max / step) * step };
  }

  function buildChart(panel, name, history) {
    const days = history && history.resorts && history.resorts[name];
    const dates = days ? Object.keys(days).sort() : [];
    if (!dates.length) {
      panel.innerHTML = '<p class="chart-note">The season chart is just getting started. It fills in as each day\u2019s snow report is recorded, so check back tomorrow.</p>';
      return;
    }
    const latest = days[dates[dates.length - 1]];
    const MODES = { snow24: 'Daily snowfall', base: 'Base depth' };
    panel.innerHTML = `<div class="chart-head">
        <div class="chart-tabs" role="tablist">${Object.entries(MODES).map(([k, l], i) =>
          `<button type="button" role="tab" data-mode="${k}" aria-selected="${i === 0}">${l}</button>`).join('')}</div>
        <div class="chart-sum">Season total ${latest.season != null ? latest.season + ' cm' : '\u2013'} \u00b7 Base now ${latest.base != null ? latest.base + ' cm' : '\u2013'} \u00b7 ${dates.length} day${dates.length > 1 ? 's' : ''} recorded since ${isoShort(dates[0])}</div>
      </div>
      <div class="chart-svg"></div>
      <div class="chart-caption" aria-live="polite"></div>
      <p class="chart-note">Snowfall bars show the biggest 24-hour total the resort reported on each day, so the bars won\u2019t add up exactly to the season total. Tap or hover a bar for details.</p>`;

    const svgBox = panel.querySelector('.chart-svg'), cap = panel.querySelector('.chart-caption');

    let current = 'snow24';
    function draw(mode) {
      current = mode;
      const first = new Date(dates[0] + 'T12:00:00Z'), last = new Date(dates[dates.length - 1] + 'T12:00:00Z');
      const n = Math.round((last - first) / 864e5) + 1;
      const series = Array.from({ length: n }, (_, i) => {
        const iso = new Date(first.getTime() + i * 864e5).toISOString().slice(0, 10);
        const rec = days[iso] || null;
        return { iso, rec, v: rec && rec[mode] != null ? rec[mode] : null };
      });
      const { step, top } = niceScale(Math.max(1, ...series.map(s => s.v || 0)));
      const W = Math.max(300, Math.round(svgBox.clientWidth || 760));
      const H = Math.round(Math.min(300, Math.max(210, W * 0.36)));
      const ml = 34, mr = 8, mt = 10, mb = 28, pw = W - ml - mr, ph = H - mt - mb, bw = pw / n;
      let g = '';
      for (let v = 0; v <= top; v += step) {
        const y = mt + ph - (v / top) * ph;
        g += `<line class="grid" x1="${ml}" x2="${W - mr}" y1="${y}" y2="${y}"/><text class="ylab" x="${ml - 6}" y="${y + 4}" text-anchor="end">${v}</text>`;
      }
      let bars = '', xl = '';
      series.forEach((s, i) => {
        const x = ml + i * bw;
        if (s.v != null) {
          const h = Math.max(s.v > 0 ? 1.5 : 0, (s.v / top) * ph);
          bars += `<rect class="bar" data-i="${i}" x="${x + bw * 0.12}" y="${mt + ph - h}" width="${Math.max(1.5, bw * 0.76)}" height="${h}" rx="${Math.min(3, bw * 0.2)}"/>`;
        }
        if (n <= 14 || i === 0 || s.iso.endsWith('-01')) {
          xl += `<text class="xlab" x="${x + bw / 2}" y="${H - 9}" text-anchor="${i === 0 ? 'start' : 'middle'}">${isoShort(s.iso)}</text>`;
        }
      });
      const hit = series.map((s, i) => `<rect class="hit" data-i="${i}" x="${ml + i * bw}" y="${mt}" width="${bw}" height="${ph}"/>`).join('');
      svgBox.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(name)} ${MODES[mode].toLowerCase()} in centimetres, ${isoShort(dates[0])} to ${isoShort(dates[dates.length - 1])}">${g}${bars}${xl}${hit}</svg>`;

      const show = i => {
        const s = series[i];
        svgBox.querySelectorAll('.bar').forEach(b => b.classList.toggle('sel', +b.dataset.i === i));
        const r = s.rec;
        cap.textContent = r
          ? `${isoLong(s.iso)}: ${r.snow24 != null ? r.snow24 + ' cm snowfall (24 h)' : 'no snowfall figure'}${r.base != null ? ' \u00b7 base ' + r.base + ' cm' : ''}`
          : `${isoLong(s.iso)}: not recorded`;
      };
      const svg = svgBox.querySelector('svg');
      const pick = e => {
        const r = svg.getBoundingClientRect();
        const x = (e.clientX - r.left) * (W / r.width) - ml;
        const i = Math.floor(x / bw);
        if (i >= 0 && i < n) show(i);
      };
      svg.addEventListener('pointermove', pick);
      svg.addEventListener('pointerdown', pick);
      show(n - 1);
    }

    const tabs = panel.querySelectorAll('.chart-tabs button');
    tabs.forEach(b => b.addEventListener('click', () => {
      tabs.forEach(t => t.setAttribute('aria-selected', String(t === b)));
      draw(b.dataset.mode);
    }));
    draw('snow24');
    let timer;
    window.addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(() => { if (!panel.hidden) draw(current); }, 200); });
  }

  function addChartButton(r) {
    if (!r.table) return;                                         // resorts without numbers (Whitewater) get no chart
    const row = r.sec.querySelector('p > span[style*="flex"]') || r.sec.querySelector('p');
    if (!row) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'snow-forecast-link chart-btn';
    btn.textContent = 'Season chart';
    btn.setAttribute('aria-expanded', 'false');
    row.appendChild(btn);
    const panel = document.createElement('div');
    panel.className = 'chart-panel';
    panel.hidden = true;
    (row.closest('p') || row).after(panel);
    btn.addEventListener('click', async () => {
      panel.hidden = !panel.hidden;
      btn.setAttribute('aria-expanded', String(!panel.hidden));
      btn.textContent = panel.hidden ? 'Season chart' : 'Hide chart';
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
