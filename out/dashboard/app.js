(() => {
  'use strict';

  const D = window.RADAR;
  const app = document.getElementById('app');
  const params = new URLSearchParams(location.search);
  const view = params.get('view') === 'farm' ? 'farm' : params.get('view') === 'detail' ? 'detail' : 'board';
  const slug = params.get('slug');
  const FARM_MIN = 10;
  const N = D.rows.length;

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const usd = (n) => {
    if (n === null || n === undefined) return '—';
    const a = Math.abs(n);
    if (a >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (a >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (a >= 1e3) return '$' + (n / 1e3).toFixed(a >= 1e5 ? 0 : 1) + 'K';
    return '$' + Math.round(n);
  };
  const pct = (n, d = 1) => (n === null || n === undefined ? '—' : (n > 0 ? '+' : '') + n.toFixed(d) + '%');
  const cls = (n) => (n === null || n === undefined || Math.abs(n) < 0.05 ? 'flat' : n > 0 ? 'up' : 'down');
  const num = (n) => n.toLocaleString('en-US');
  const fixed = (n, d = 1) => Number(n).toFixed(d);
  const changeCell = (r) => {
    if (r.change_7d === null) return '<td class="flat">0.0%*</td>';
    return `<td class="${cls(r.change_7d)}">${pct(r.change_7d)}</td>`;
  };
  const watchSet = new Set(D.watchlist);
  const nullChanges = D.rows.filter((r) => r.change_7d === null).length;

  // ---------------------------------------------------------------- header

  function renderHeader() {
    document.getElementById('stamp').innerHTML =
      `<b>${esc(D.as_of)}</b> snapshot · <b>${num(N)}</b> ranked · model ${esc(D.model_version)}`;
    const tabs = [
      ['board', 'Board', '?view=board'],
      ['farm', 'Farm · $5k', '?view=farm'],
      ['detail', 'Detail', '?view=detail&slug=' + encodeURIComponent(slug || D.rows[0].slug)],
    ];
    document.getElementById('tabs').innerHTML = tabs
      .map(([key, label, href]) => `<a href="${href}" class="${view === key ? 'on' : ''}">${label}</a>`)
      .join('');
    document.getElementById('foot-left').textContent =
      `${D.source.split(/\s+/)[0]} · sealed ${D.as_of} · ${num(D.watchlist_size)} watchlist anchors · ${num(D.early_size)} pre-token candidates`;
  }

  // ---------------------------------------------------------------- evidence

  function evidenceStrip() {
    const e = D.evidence;
    const terms = e.terms
      .map(
        (t) =>
          `<tr><td>${esc(t.term)}</td><td>${fixed(t.loo_pct)}%</td><td>${fixed(t.wf_pct)}%</td><td>${fixed(t.rank_shift)}</td><td class="${t.decision}">${t.decision}</td></tr>`
      )
      .join('');
    const odds = e.odds_terms
      .map(
        (t) =>
          `<tr><td>${esc(t.term)}</td><td>${t.brier.toFixed(3)}</td><td>${t.delta === 0 ? 'base' : (t.delta > 0 ? '+' : '') + t.delta.toFixed(3)}</td><td class="${t.decision}">${t.decision}</td></tr>`
      )
      .join('');
    const controls = e.controls
      .map(
        (c) =>
          `<tr><td>${esc(c.name)}</td><td>${fixed(c.loo_pct)}%</td><td>${fixed(c.wf_pct)}%</td><td>${c.delta_wf_pp === 0 ? 'base' : '+' + fixed(c.delta_wf_pp)}</td></tr>`
      )
      .join('');
    return `<section class="evidence" aria-label="Evidence">
      <div class="card">
        <h2>Value terms <span>leave-one-out</span></h2>
        <table><thead><tr><th>Term</th><th>LOO</th><th>WF</th><th>Rank Δ</th><th></th></tr></thead><tbody>${terms}</tbody></table>
        <p class="note">${e.survival.value_kept} of ${e.survival.value_tested} kept · Rank Δ is the mean places a row moves when the term is neutralised.</p>
      </div>
      <div class="card">
        <h2>Odds terms <span>Brier, lower is better</span></h2>
        <table><thead><tr><th>Term</th><th>Brier</th><th>Δ</th><th></th></tr></thead><tbody>${odds}</tbody></table>
        <p class="note">${e.survival.odds_kept} of ${e.survival.odds_tested} kept · Δ is Brier against the kept term on ${num(e.loo.total)} modelled rows.</p>
      </div>
      <div class="card">
        <h2>Controls <span>walk-forward edge</span></h2>
        <table><thead><tr><th>Control</th><th>LOO</th><th>WF</th><th>ΔWF</th></tr></thead><tbody>${controls}</tbody></table>
        <p class="note">ΔWF is the full model's edge in points over each control. Random sign is a seeded coin flip per row.</p>
      </div>
      <div class="card">
        <h2>Refit range <span>${e.range.refits} draws</span></h2>
        <div class="big">
          <div><b>${e.range.median_rank_span}</b><span>median rank span</span></div>
          <div><b>${fixed(e.range.stable_pct)}%</b><span>within 5 places</span></div>
          <div><b>${fixed(e.range.median_band_pct)}%</b><span>value band</span></div>
        </div>
        <div class="kv">
          <span>LOO accuracy</span><b>${fixed(e.loo.accuracy_pct)}%</b>
          <span>Walk-forward</span><b>${fixed(e.walk_forward.accuracy_pct)}%</b>
          <span>Brier</span><b>${e.brier.toFixed(3)}</b>
          <span>Positive 7D</span><b>${fixed(e.range_honesty_pct)}% of ${num(e.six_month.sample)}</b>
        </div>
        <p class="note">${esc(e.range.note)}</p>
      </div>
    </section>`;
  }

  // ---------------------------------------------------------------- board

  function boardTable(list, farm) {
    const head = farm
      ? `<tr><th>#</th><th class="left">Protocol</th><th>Ticket</th><th>Gross</th><th>Fees</th><th>Hours</th><th>Net / hr</th><th>Implied</th><th>Rank P10–P90</th></tr>`
      : `<tr><th>#</th><th class="left">Protocol</th><th>TVL</th><th>7D</th><th>Launch</th><th>Odds</th><th>Implied</th><th>Rank P10–P90</th><th>Net / hr</th></tr>`;
    const rows = list
      .map((r, i) => {
        const watch = watchSet.has(r.slug) ? '<span class="watch">WATCH</span>' : '';
        const sub = `${esc(r.category || 'Uncategorized')} · ${esc((r.chains[0] || '—'))}`;
        const name = `<td class="left"><span class="name">${esc(r.name)}${watch}<small>${sub}</small></span></td>`;
        const band = `<td class="band">${r.rank_p10}–${r.rank_p90} <span class="rank">(${r.rank_p50})</span></td>`;
        const cells = farm
          ? `<td class="rank">${i + 1}</td>${name}<td>${usd(r.farm_ticket_usd)}</td><td>${usd(r.farm_gross_usd)}</td><td>${usd(r.farm_fees_usd)}</td><td>${fixed(r.farm_hours)}</td><td class="up">${usd(r.net_per_hour)}</td><td>${usd(r.implied_value_usd)}</td>${band}`
          : `<td class="rank">${r.rank}</td>${name}<td>${usd(r.tvl_usd)}</td>${changeCell(r)}<td>${usd(r.launch_value_usd)}</td><td class="odds">${r.odds.toFixed(2)}</td><td>${usd(r.implied_value_usd)}</td>${band}<td>${usd(r.net_per_hour)}</td>`;
        return `<tr tabindex="0" data-slug="${esc(r.slug)}">${cells}</tr>`;
      })
      .join('');
    return `<table class="board"><thead>${head}</thead><tbody>${rows}</tbody></table>`;
  }

  function renderBoard() {
    const list = D.rows;
    const note = nullChanges
      ? ` * ${nullChanges} rows have no recorded 7D change and are modelled flat.`
      : '';
    app.innerHTML = `${evidenceStrip()}
      <div class="bar">
        <h2>Launch-value board</h2>
        <p>Ranked by implied value · click any row for the term walk, refit range and priced peers.</p>
        <span class="count"><b>${num(list.length)}</b> rows · ${num(D.watchlist_size)} watchlist anchors</span>
      </div>
      ${boardTable(list, false)}
      <p class="note" style="margin-top:6px;color:var(--dim);font-size:9.5px">${note.trim()}</p>`;
    document.title = 'Token Radar · board';
  }

  function renderFarm() {
    const list = D.rows.filter((r) => r.net_per_hour >= FARM_MIN).sort((a, b) => b.net_per_hour - a.net_per_hour);
    app.innerHTML = `${evidenceStrip()}
      <div class="bar">
        <h2>Farm queue · $5,000 ticket</h2>
        <p>Only rows clearing $${FARM_MIN}/hour net, re-sorted by net per hour; each plan is eight costed steps.</p>
        <span class="count"><b>${num(list.length)}</b> of ${num(N)} rows clear $${FARM_MIN}/hour</span>
      </div>
      ${boardTable(list, true)}`;
    document.title = 'Token Radar · farm queue';
  }

  // ---------------------------------------------------------------- detail

  function nearestPeers(row) {
    const x = Math.log10(Math.max(1, row.tvl_usd));
    return D.priced
      .filter((p) => p.slug !== row.slug)
      .map((p) => ({ p, d: Math.abs(Math.log10(Math.max(1, p.tvl_usd)) - x) }))
      .sort((a, b) => a.d - b.d || b.p.tvl_usd - a.p.tvl_usd)
      .slice(0, 3)
      .map((x) => x.p);
  }

  function scatter(row, peers) {
    const W = 560, H = 236, L = 44, R = 12, T = 12, B = 30;
    const pts = D.priced.map((p) => ({ p, x: Math.log10(Math.max(1, p.tvl_usd)), y: Math.log10(Math.max(0.001, p.mcap_usd / Math.max(1, p.tvl_usd))) }));
    const selfX = Math.log10(Math.max(1, row.tvl_usd));
    const selfY = Math.log10(Math.max(0.001, row.implied_value_usd / Math.max(1, row.tvl_usd)));
    const xs = pts.map((p) => p.x).concat(selfX);
    const ys = pts.map((p) => p.y).concat(selfY);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    const padX = Math.max(0.15, (maxX - minX) * 0.04), padY = Math.max(0.15, (maxY - minY) * 0.08);
    const x0 = minX - padX, x1 = maxX + padX, y0 = minY - padY, y1 = maxY + padY;
    const sx = (v) => L + ((v - x0) / (x1 - x0)) * (W - L - R);
    const sy = (v) => H - B - ((v - y0) / (y1 - y0)) * (H - T - B);
    const near = new Set(peers.map((p) => p.slug));
    const xLab = (e) => {
      const v = Math.pow(10, e);
      if (v >= 1e9) return '$' + (v / 1e9) + 'B';
      if (v >= 1e6) return '$' + (v / 1e6) + 'M';
      if (v >= 1e3) return '$' + (v / 1e3) + 'K';
      return '$' + v;
    };
    const grid = [];
    for (let e = Math.ceil(x0); e <= Math.floor(x1); e++) {
      const x = sx(e);
      grid.push(`<line class="grid" x1="${x.toFixed(1)}" y1="${T}" x2="${x.toFixed(1)}" y2="${H - B}"/>`);
      grid.push(`<text x="${x.toFixed(1)}" y="${H - B + 12}" text-anchor="middle">${xLab(e)}</text>`);
    }
    for (let e = Math.ceil(y0); e <= Math.floor(y1); e++) {
      const y = sy(e);
      grid.push(`<line class="grid" x1="${L}" y1="${y.toFixed(1)}" x2="${W - R}" y2="${y.toFixed(1)}"/>`);
      grid.push(`<text x="${L - 6}" y="${(y + 3).toFixed(1)}" text-anchor="end">${e >= 0 ? Math.pow(10, e).toFixed(0) + '×' : (Math.pow(10, e)).toFixed(2) + '×'}</text>`);
    }
    const dots = pts
      .map((p) => {
        const c = p.p.slug === row.slug ? 'self' : near.has(p.p.slug) ? 'peer near' : 'peer';
        const rr = p.p.slug === row.slug ? 4.5 : near.has(p.p.slug) ? 3.4 : 2.2;
        return `<circle class="${c}" cx="${sx(p.x).toFixed(1)}" cy="${sy(p.y).toFixed(1)}" r="${rr}"/>`;
      })
      .join('');
    const self = `<circle class="self" cx="${sx(selfX).toFixed(1)}" cy="${sy(selfY).toFixed(1)}" r="5"/>`;
    const labelText = `${row.name} · ${(row.implied_value_usd / Math.max(1, row.tvl_usd)).toFixed(2)}×`;
    const lw = labelText.length * 5.4 + 10;
    const lx = Math.min(W - R - lw, Math.max(L + 2, sx(selfX) - lw / 2));
    const ly = sy(selfY) - 22 < T ? sy(selfY) + 9 : sy(selfY) - 22;
    const label = `<rect x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" width="${lw.toFixed(1)}" height="13" rx="2" fill="#0b121a" opacity=".88"/><text x="${(lx + 5).toFixed(1)}" y="${(ly + 10).toFixed(1)}" fill="#4fd1c5">${esc(labelText)}</text>`;
    return `<svg class="scatter" viewBox="0 0 ${W} ${H}" role="img" aria-label="Priced peers: TVL against market-cap multiple, with this row at its implied multiple">
      ${grid.join('')}
      <line class="axis" x1="${L}" y1="${H - B}" x2="${W - R}" y2="${H - B}"/>
      <line class="axis" x1="${L}" y1="${T}" x2="${L}" y2="${H - B}"/>
      ${dots}${self}${label}
      <text x="${W - R}" y="${H - 3}" text-anchor="end">TVL, log scale</text>
      <text x="${L + 4}" y="${T + 8}">mcap / TVL, log scale</text>
    </svg>`;
  }

  function renderDetail() {
    const row = D.rows.find((r) => r.slug === slug) || D.rows[0];
    const peers = nearestPeers(row);
    const e = D.evidence;
    const ageText = row.age_days === null ? 'age unknown, 365-day prior' : `${num(row.age_days)} days old`;
    const chains = row.chains.slice(0, 3).join(' · ') || 'chain not recorded';
    const base = row.tvl_usd * D.model.base_multiple;
    const afterGrowth = base * row.growth_multiplier;
    const launch = row.launch_value_usd;
    const implied = row.implied_value_usd;
    const pos = (v) => ((v - 1) / Math.max(1, N - 1)) * 100;
    const bandLeft = pos(row.rank_p10);
    const bandWidth = Math.max(0.4, pos(row.rank_p90) - bandLeft);
    const peerRows = peers
      .map(
        (p) =>
          `<tr><td>${esc(p.name)}</td><td>${usd(p.tvl_usd)}</td><td>${usd(p.mcap_usd)}</td><td>${(p.mcap_usd / Math.max(1, p.tvl_usd)).toFixed(2)}×</td><td class="${cls(p.change_7d)}">${p.change_7d === null ? '—' : pct(p.change_7d)}</td></tr>`
      )
      .join('');
    const steps = row.farm_steps.map((s) => `<li>${esc(s)}</li>`).join('');
    const net = row.farm_gross_usd - row.farm_fees_usd;
    app.innerHTML = `
      <div class="detail-head">
        <a class="back" href="?view=board">← board</a>
        <div class="rank-badge">#${row.rank}</div>
        <div>
          <h2>${esc(row.name)}</h2>
          <p>${esc(row.category || 'Uncategorized')} · ${esc(chains)} · ${esc(ageText)}${watchSet.has(row.slug) ? ' · watchlist anchor' : ''}</p>
        </div>
        <div class="facts">
          <div><b>${usd(row.tvl_usd)}</b><span>TVL</span></div>
          <div><b class="${cls(row.change_7d)}">${row.change_7d === null ? '0.0%*' : pct(row.change_7d)}</b><span>7D</span></div>
          <div><b>${usd(implied)}</b><span>implied</span></div>
          <div><b class="odds">${row.odds.toFixed(2)}</b><span>odds</span></div>
        </div>
      </div>
      <div class="cols">
        <div>
          <section class="panel">
            <h3>Term walk <span>TVL → implied</span></h3>
            <div class="walk">
              <div class="walk-row"><span>TVL</span><em>sealed snapshot</em><b>${usd(row.tvl_usd)}</b></div>
              <div class="walk-row"><span>× 0.25 base</span><em>0.25 × TVL</em><b>${usd(base)}</b></div>
              <div class="walk-row"><span>× momentum ${row.growth_multiplier.toFixed(3)}</span><em>1 + 0.5 × clamp(Δ7d, −60, 120) / 100</em><b>${usd(afterGrowth)}</b></div>
              <div class="walk-row"><span>× maturity ${row.maturity_multiplier.toFixed(3)}</span><em>0.6 + 0.4 × min(age, 1095) / 1095</em><b>${usd(launch)}</b></div>
              <div class="walk-row"><span>× odds ${row.odds.toFixed(3)}</span><em>0.5 + clamp(Δ7d, −60, 120) / 120</em><b>${usd(implied)}</b></div>
              <div class="walk-row total"><span>Implied value</span><em>launch × odds</em><b>${usd(implied)}</b></div>
            </div>
            <div class="note-box"><b>Recomputation.</b> ${esc(e.range.note)} Median rank span ${e.range.median_rank_span}; ${fixed(e.range.stable_pct)}% of rows stay within five places; median value band ${fixed(e.range.median_band_pct)}%.</div>
          </section>
          <section class="panel" style="margin-top:10px">
            <h3>Refit rank distribution <span>P10 to P90</span></h3>
            <div class="track">
              <div class="rail"></div>
              <div class="band" style="left:${bandLeft.toFixed(2)}%;width:${bandWidth.toFixed(2)}%"></div>
              <div class="pin" style="left:${pos(row.rank_p50).toFixed(2)}%"></div>
              <div class="pin now" style="left:${pos(row.rank).toFixed(2)}%"></div>
            </div>
            <p class="track-cap">Shaded band P10–P90 · teal pin refit median · amber pin current rank #${row.rank}</p>
            <div class="pcts">
              <div><span>P10</span><b>#${row.rank_p10}</b></div>
              <div><span>P25</span><b>#${row.rank_p25}</b></div>
              <div><span>P50</span><b>#${row.rank_p50}</b></div>
              <div><span>P75</span><b>#${row.rank_p75}</b></div>
              <div><span>P90</span><b>#${row.rank_p90}</b></div>
            </div>
            <div class="cost"><span>Value P10 <b>${usd(row.value_p10)}</b></span><span>P50 <b>${usd(row.value_p50)}</b></span><span>P90 <b>${usd(row.value_p90)}</b></span></div>
          </section>
          <section class="panel" style="margin-top:10px">
            <h3>Farm plan <span>$5,000 ticket · ${row.farm_hours} hours</span></h3>
            <ol class="steps">${steps}</ol>
            <div class="cost">
              <span>Ticket <b>${usd(row.farm_ticket_usd)}</b></span>
              <span>Gross <b>${usd(row.farm_gross_usd)}</b></span>
              <span>Fees <b>${usd(row.farm_fees_usd)}</b></span>
              <span>Net <b>${usd(net)}</b></span>
              <span>Net / hour <b class="up">${usd(row.net_per_hour)}</b></span>
            </div>
          </section>
        </div>
        <div>
          <section class="panel">
            <h3>Priced peers <span>${D.priced.length} recorded tokens</span></h3>
            ${scatter(row, peers)}
            <table class="peers">
              <thead><tr><th>Nearest by TVL</th><th>TVL</th><th>Mcap</th><th>Mcap / TVL</th><th>7D</th></tr></thead>
              <tbody>${peerRows}</tbody>
            </table>
            <div class="note-box">This row plots at <b>${(implied / Math.max(1, row.tvl_usd)).toFixed(2)}×</b> implied / TVL, not at a market cap. Peers plot at their recorded market cap divided by TVL; the vertical gap is the launch discount the model applies.</div>
          </section>
          <section class="panel" style="margin-top:10px">
            <h3>Model terms <span>kept on this snapshot</span></h3>
            <table class="peers">
              <thead><tr><th>Term</th><th>LOO</th><th>WF</th><th>Rank Δ</th><th></th></tr></thead>
              <tbody>${e.terms.map((t) => `<tr><td>${esc(t.term)}</td><td>${fixed(t.loo_pct)}%</td><td>${fixed(t.wf_pct)}%</td><td>${fixed(t.rank_shift)}</td><td class="${t.decision}">${t.decision}</td></tr>`).join('')}</tbody>
            </table>
            <div class="note-box">Walk-forward accuracy ${fixed(e.walk_forward.accuracy_pct)}% and Brier ${e.brier.toFixed(3)} on ${num(e.loo.total)} modelled rows; LOO ${fixed(e.loo.accuracy_pct)}%. ${e.survival.value_kept} of ${e.survival.value_tested} value terms and ${e.survival.odds_kept} of ${e.survival.odds_tested} odds terms survive.</div>
          </section>
        </div>
      </div>`;
    document.title = `Token Radar · ${row.name}`;
  }

  // ---------------------------------------------------------------- wiring

  app.addEventListener('click', (ev) => {
    const tr = ev.target.closest('tr[data-slug]');
    if (tr) location.href = '?view=detail&slug=' + encodeURIComponent(tr.dataset.slug);
  });
  app.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Enter' && ev.key !== ' ') return;
    const tr = ev.target.closest('tr[data-slug]');
    if (tr) {
      ev.preventDefault();
      location.href = '?view=detail&slug=' + encodeURIComponent(tr.dataset.slug);
    }
  });

  renderHeader();
  if (view === 'detail') renderDetail();
  else if (view === 'farm') renderFarm();
  else renderBoard();
})();
