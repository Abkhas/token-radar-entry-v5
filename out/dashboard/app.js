/* Token Radar — dashboard. Reads window.RADAR from ../data.js. No network calls. */
(function () {
  'use strict';
  const D = window.RADAR;
  const F = D.farm;
  const CAL = D.evidence.calibration;
  const RANGE = D.evidence.range;
  const LED = D.ledger;

  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const usd = n => {
    if (n == null || !isFinite(n)) return '—';
    const a = Math.abs(n);
    if (a >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (a >= 1e6) return '$' + (n / 1e6).toFixed(a >= 1e8 ? 0 : 1) + 'M';
    if (a >= 1e3) return '$' + (n / 1e3).toFixed(a >= 1e5 ? 0 : 1) + 'K';
    return '$' + Math.round(n);
  };
  const pct = (n, d) => (n == null || !isFinite(n) ? '—' : n.toFixed(d == null ? 1 : d) + '%');
  const money = n => (n < 0 ? '−$' + Math.abs(n).toFixed(2) : '$' + n.toFixed(2));
  const sgn = n => (n > 0 ? 'up' : n < 0 ? 'down' : 'flat');

  /* ---------------- state ---------------- */
  const S = {
    view: 'board', slug: null, q: '', cat: '', chain: '', tier: '', drop: 10, hold: 30,
    minNet: 0, sort: 'rank', bucket: 'all', status: 'all', preset: '',
  };
  (function parse() {
    const raw = (location.hash || '').replace(/^#/, '') || (location.search || '').replace(/^\?/, '');
    const p = new URLSearchParams(raw);
    const g = (k, d) => (p.has(k) ? p.get(k) : d);
    S.view = g('view', 'board');
    S.slug = g('slug', null);
    S.q = g('q', '');
    S.cat = g('cat', '');
    S.chain = g('chain', '');
    S.tier = g('tier', '');
    S.drop = Number(g('drop', 10)) || 10;
    S.hold = Number(g('hold', 30)) || 30;
    S.minNet = Number(g('minNet', 0)) || 0;
    S.sort = g('sort', 'rank');
    S.bucket = g('bucket', 'all');
    S.status = g('status', 'all');
    if (g('preset', '') === 'farm') { S.preset = 'farm'; S.minNet = 10; S.sort = 'net'; }
    if (!['board', 'ledger', 'live', 'model', 'detail'].includes(S.view)) S.view = 'board';
  })();
  const link = (patch) => {
    const o = Object.assign({}, S, patch);
    const p = new URLSearchParams();
    for (const k of ['view', 'slug', 'q', 'cat', 'chain', 'tier', 'sort', 'bucket', 'status', 'preset']) if (o[k]) p.set(k, o[k]);
    if (o.drop !== 10) p.set('drop', o.drop);
    if (o.hold !== 30) p.set('hold', o.hold);
    if (o.minNet) p.set('minNet', o.minNet);
    return '#' + p.toString();
  };

  /* ---------------- farm economics (recomputed live) ---------------- */
  const cache = new Map();
  function econ(row, deposit, dropPct, holdDays) {
    const key = row.slug + '|' + deposit + '|' + dropPct + '|' + holdDays;
    const hit = cache.get(key);
    if (hit) return hit;
    const hold = Math.max(row.farm_hold_days, holdDays);
    const weeks = Math.max(1, Math.ceil(hold / 7));
    const bridge = row.farm_fees_usd - (F.base_fee_usd + F.weekly_fee_usd * row.farm_weeks) > 5;
    const fees = F.base_fee_usd + (bridge ? F.bridge_fee_usd : 0) + F.weekly_fee_usd * weeks;
    const hours = (F.setup_minutes + F.weekly_minutes * weeks) / 60;
    const gross = row.implied_value_usd * (dropPct / 100) * (deposit / row.tvl_usd);
    const net = gross - fees;
    const out = { hold, weeks, fees, hours, gross, net, perHour: net / hours, bridge };
    cache.set(key, out);
    return out;
  }
  const breakEven = (row, deposit, holdDays) => {
    const e = econ(row, deposit, 0, holdDays);
    return (e.fees * row.tvl_usd) / (row.implied_value_usd * deposit) * 100;
  };
  const shareFor = (row, deposit, holdDays, perHour) => {
    const e = econ(row, deposit, 0, holdDays);
    return ((e.fees + perHour * e.hours) * row.tvl_usd) / (row.implied_value_usd * deposit) * 100;
  };
  const E = r => econ(r, F.ticket_usd, S.drop, S.hold);

  /* ---------------- filters / sort ---------------- */
  const cats = [...new Set(D.rows.map(r => r.category).filter(Boolean))].sort();
  const chains = [...new Set([].concat(...D.rows.map(r => r.chains)))].sort();
  const tiers = [['', 'All ranks'], ['top25', 'Ranks 1–25'], ['mid', 'Ranks 26–75'], ['tail', 'Ranks 76–198']];
  const sorts = [['rank', 'Rank'], ['net', 'Net $/hr'], ['implied', 'Implied value'], ['tvl', 'TVL'],
    ['fees', 'Fees'], ['hours', 'Hours'], ['odds', 'Launch odds'], ['change', '7D change']];
  const SORTS = {
    rank: (a, b) => a.rank - b.rank,
    implied: (a, b) => b.implied_value_usd - a.implied_value_usd || a.rank - b.rank,
    tvl: (a, b) => b.tvl_usd - a.tvl_usd || a.rank - b.rank,
    net: (a, b) => E(b).perHour - E(a).perHour || a.rank - b.rank,
    fees: (a, b) => E(a).fees - E(b).fees || E(b).perHour - E(a).perHour || a.rank - b.rank,
    hours: (a, b) => E(a).hours - E(b).hours || a.rank - b.rank,
    odds: (a, b) => b.odds - a.odds || a.rank - b.rank,
    change: (a, b) => (b.change_7d == null ? -1e9 : b.change_7d) - (a.change_7d == null ? -1e9 : a.change_7d) || a.rank - b.rank,
  };
  function visible() {
    const q = S.q.trim().toLowerCase();
    let rows = D.rows.filter(r => {
      if (q && !(r.name + ' ' + r.slug + ' ' + r.category).toLowerCase().includes(q)) return false;
      if (S.cat && r.category !== S.cat) return false;
      if (S.chain && !r.chains.includes(S.chain)) return false;
      if (S.tier === 'top25' && r.rank > 25) return false;
      if (S.tier === 'mid' && (r.rank < 26 || r.rank > 75)) return false;
      if (S.tier === 'tail' && r.rank < 76) return false;
      if (S.minNet && E(r).perHour < S.minNet) return false;
      return true;
    });
    rows.sort(SORTS[S.sort] || SORTS.rank);
    return rows;
  }

  /* ---------------- table column definitions (shared by HTML + CSV) ---------------- */
  const COLS = {
    board: [
      { label: 'Rank', cls: 'rank', get: r => r.rank },
      { label: 'Protocol', cls: 'left name', get: r => r.name + ' · ' + r.slug },
      { label: 'Category', cls: 'left cat', get: r => r.category || '—' },
      { label: 'TVL', get: r => usd(r.tvl_usd) },
      { label: '7D', cls: r => sgn(r.change_7d), get: r => (r.change_7d == null ? '—' : (r.change_7d > 0 ? '+' : '') + r.change_7d.toFixed(1) + '%') },
      { label: 'Odds', cls: 'odds', get: r => pct(r.odds * 100, 0) },
      { label: 'Implied', get: r => usd(r.implied_value_usd) },
      { label: 'P10–P90', cls: 'band', get: r => usd(r.value_p10) + '–' + usd(r.value_p90) },
      { label: 'Net $/hr', cls: r => (E(r).perHour >= 10 ? 'keep' : 'flat'), get: r => money(E(r).perHour) },
      { label: 'Fees', get: r => '$' + E(r).fees.toFixed(2) },
      { label: 'Hours', get: r => E(r).hours.toFixed(2) },
    ],
    live: [
      { label: '#', cls: 'rank', get: (r, i) => i + 1 },
      { label: 'Token', cls: 'left name', get: r => r.name + ' · ' + r.slug },
      { label: 'Category', cls: 'left cat', get: r => r.category || '—' },
      { label: 'Chain', cls: 'left cat', get: r => r.chains.join(', ') || '—' },
      { label: 'TVL', get: r => usd(r.tvl_usd) },
      { label: 'Market cap', get: r => (r.mcap_usd ? usd(r.mcap_usd) : '—') },
      { label: '7D', cls: r => sgn(r.change_7d), get: r => (r.change_7d == null ? '—' : (r.change_7d > 0 ? '+' : '') + r.change_7d.toFixed(1) + '%') },
      { label: 'Status', cls: r => (r.status === 'priced' ? 'keep' : 'flat'), get: r => r.status },
      { label: 'Implied', get: r => { const p = D.priced.find(p => p.slug === r.slug); return p ? usd(p.implied_value_usd) : '—'; } },
    ],
    ledger: [
      { label: 'Bucket', cls: r => (r.bucket === 'ranked' ? 'keep' : r.bucket === 'live' ? 'odds' : 'flat'), get: r => r.bucket },
      { label: 'Protocol', cls: 'left name', get: r => r.name + ' · ' + r.slug },
      { label: 'Category', cls: 'left cat', get: r => r.category || '—' },
      { label: 'TVL', get: r => usd(r.tvl_usd) },
      { label: 'Market cap', get: r => (r.mcap_usd ? usd(r.mcap_usd) : '—') },
      { label: 'Rank', cls: 'rank', get: r => (r.rank == null ? '—' : r.rank) },
      { label: 'Reason it sits here', cls: 'left why', get: r => r.reason },
    ],
  };
  function tableHTML(cols, rows, empty) {
    if (!rows.length) return '<p class="empty">' + empty + '</p>';
    const head = cols.map(c => '<th class="' + (String(c.cls || '').includes('left') ? 'left' : '') + '">' + esc(c.label) + '</th>').join('');
    const body = rows.map((r, i) => '<tr tabindex="0" data-slug="' + esc(r.slug) + '">' + cols.map(c => {
      const cls = typeof c.cls === 'function' ? c.cls(r) : (c.cls || '');
      return '<td class="' + cls + '">' + esc(c.get(r, i)) + '</td>';
    }).join('') + '</tr>').join('');
    return '<table class="board"><thead><tr>' + head + '</tr></thead><tbody>' + body + '</tbody></table>';
  }
  function toCSV(cols, rows) {
    const q = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
    return [cols.map(c => q(c.label)).join(',')].concat(rows.map((r, i) => cols.map(c => q(c.get(r, i))).join(','))).join('\n') + '\n';
  }
  function toJSON(cols, rows) {
    return JSON.stringify(rows.map((r, i) => {
      const o = {};
      cols.forEach(c => { o[c.label] = c.get(r, i); });
      return o;
    }), null, 1) + '\n';
  }
  function download(name, text, type) {
    const blob = new Blob([text], { type: type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  /* ---------------- chrome ---------------- */
  const TABS = [['board', 'Board'], ['ledger', 'Ledger'], ['live', 'Live tokens'], ['model', 'Model']];
  function renderTabs() {
    const on = S.view === 'detail' ? 'board' : S.view;
    $('#tabs').innerHTML = TABS.map(([k, label]) =>
      '<a href="' + link({ view: k, slug: null }) + '" class="' + (k === on ? 'on' : '') + '">' + label + '</a>').join('');
  }
  function renderStamp() {
    $('#stamp').innerHTML = 'snapshot <b>' + esc(D.as_of) + '</b> · board <b>' + D.board_size + '</b> · ledger <b>' +
      LED.summary.total + '</b><br>model <b>' + esc(D.model_version) + '</b> · checksum <b>' + LED.summary.checksum.slice(0, 12) + '</b>';
    $('#foot-left').innerHTML = D.board_size + ' ranked · ' + LED.summary.live + ' live · ' + LED.summary.setAside +
      ' set aside · ' + LED.summary.total + ' accounted · ' + LED.summary.passed + '/' + LED.summary.checked + ' checks pass';
  }

  /* ---------------- evidence strip ---------------- */
  function evidenceStrip() {
    const c = CAL.coverage;
    const card = (title, sub, rows, note) => '<div class="card"><h2>' + title + ' <span>' + sub + '</span></h2>' +
      '<table>' + rows.map(r => '<tr><td>' + r[0] + '</td><td class="' + (r[2] || '') + '">' + r[1] + '</td></tr>').join('') + '</table>' +
      '<p class="note">' + note + '</p></div>';
    return '<div class="evidence">' +
      card('Value', 'calibrated', [
        ['P25–P75 measured', pct(c.walkForward.band50), 'keep'],
        ['P10–P90 measured', pct(c.walkForward.band80), 'keep'],
        ['LOO 50 / 80', pct(c.loo.band50) + ' / ' + pct(c.loo.band80)],
        ['Realised median', '×' + CAL.medianMultiple.toFixed(2)],
      ], 'Stated 50% and 80%; measured on ' + c.walkForward.n + ' held-out priced protocols.') +
      card('Odds', 'level input', [
        ['Base rate', pct(CAL.pooled.baseRate), ''],
        ['Brier', CAL.pooled.brier.toFixed(4)],
        ['AUC', CAL.pooled.auc.toFixed(3), 'flat'],
        ['Cost of removal', '+' + CAL.ablation[2].deltaMale.toFixed(4), 'down'],
      ], 'No sign skill (AUC 0.49) — used as a level, not a classifier.') +
      card('Controls', 'admission', [
        ['Placebo Δ error', CAL.admission.deltaMale.toFixed(4), 'down'],
        ['Admission bar', CAL.admission.bar.toFixed(3)],
        ['Placebo verdict', CAL.admission.verdict, 'keep'],
        ['ρ std. error', CAL.rhoStdError.toFixed(3)],
      ], 'A nonsense term must clear the bar to enter. It does not.') +
      card('Refit', 'stability', [
        ['Refits', RANGE.refits],
        ['Median rank span', RANGE.median_rank_span],
        ['Stable (≤5 ranks)', pct(RANGE.stable_pct), 'keep'],
        ['Band width', pct(RANGE.median_band_pct) + ' of board'],
      ], 'TVL ±5%, 7D change ±2 pts, full re-rank each draw.') +
      '</div>';
  }

  /* ---------------- ledger accounting + verification ---------------- */
  function ledgerPanel() {
    const s = LED.summary;
    const reasons = s.reasons.map(r => '<span class="chip"><b>' + r.count + '</b> ' + esc(r.reason.replace(/ or .*/, '')) + '</span>').join('');
    return '<section class="acct"><div class="acct-eq">' +
      '<div><b>' + s.total + '</b><span>protocols in the snapshot</span></div><i>=</i>' +
      '<div><b>' + s.ranked + '</b><span>ranked (' + s.watchlist + ' watchlist + ' + s.early + ' early)</span></div><i>+</i>' +
      '<div><b>' + s.live + '</b><span>live tokens (' + s.livePriced + ' priced, ' + s.liveUnpriced + ' unpriced)</span></div><i>+</i>' +
      '<div><b>' + s.setAside + '</b><span>set aside</span></div>' +
      '<div class="acct-why"><span>why set aside</span>' + reasons + '</div>' +
      '<div class="acct-sum"><span>checksum</span><b>' + s.checksum.slice(0, 16) + '…</b></div>' +
      '</div></section>' +
      '<section class="verify">' + LED.summary.checks.map(c =>
        '<div class="vcheck ' + (c.pass ? 'ok' : 'bad') + '"><b>' + (c.pass ? '✓' : '✗') + ' ' + esc(c.name) + '</b><span>' + esc(c.detail) + '</span></div>').join('') +
      '</section>';
  }

  const NEVER_WHY = {
    'Exchange-operated chain': 'trades on a venue whose chain is run by the exchange — the price already exists',
    'Bridge or canonical bridge': 'a bridge claim on a token that already trades on its home chain',
    'Liquid staking or restaking receipt': 'a receipt for staked or restaked assets — value tracks the underlying',
    'Wrapped or staked derivative': 'a wrapped or staked form of an existing token, not a new launch',
    'Versioned duplicate': 'a second snapshot entry for a protocol that is already ranked once',
  };
  function neverRanked() {
    const s = LED.summary;
    const cards = s.reasons.map(r => {
      const names = LED.entries.filter(e => e.bucket === 'set-aside' && e.reason === r.reason).map(e => e.name);
      const label = r.reason.replace('Bridge or canonical bridge', 'Bridge / canonical bridge').replace('Liquid staking or restaking receipt', 'Liquid staking receipt');
      return '<div class="nv"><b>' + r.count + '</b><span>' + esc(label) + '</span><em>' + esc(NEVER_WHY[r.reason] || 'excluded from the value board') +
        '</em><p>' + names.slice(0, 3).map(esc).join(' · ') + (names.length > 3 ? ' +' + (names.length - 3) + ' more' : '') + '</p></div>';
    }).join('');
    return '<section class="panel wide"><h3>Never ranked <span>' + s.setAside + ' of ' + s.total + ' · excluded from the value board, counted in the ledger</span></h3>' +
      '<div class="never">' + cards + '</div>' +
      '<p class="note">Every one of these is in the snapshot but never enters the ranked board: its value is already priced, it duplicates a ranked entry, or it is a claim on another token. All ' +
      s.setAside + ' appear in the table below with their bucket and reason, so the ' + s.total + ' reconcile.</p></section>';
  }

  /* ---------------- toolbar ---------------- */
  function toolbar(cols) {
    const sel = (k, opts, label) => '<label class="fld"><span>' + label + '</span><select data-k="' + k + '">' +
      opts.map(([v, t]) => '<option value="' + esc(v) + '"' + (S[k] === v ? ' selected' : '') + '>' + esc(t) + '</option>').join('') + '</select></label>';
    const slide = (k, min, max, step, label, fmt) => '<label class="fld sl"><span>' + label + ' <b>' + fmt(S[k]) + '</b></span>' +
      '<input type="range" data-k="' + k + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + S[k] + '"></label>';
    return '<div class="bar"><h2>' + (S.view === 'board' ? 'Value board' : S.view === 'ledger' ? 'Ledger' : 'Live tokens') + '</h2>' +
      '<p>' + (S.view === 'board' ? 'every protocol the snapshot ranks, with its own farm economics'
        : S.view === 'ledger' ? 'all ' + LED.summary.total + ' protocols, one row each, in their bucket'
          : LED.summary.live + ' tokens that already trade, split by whether a market cap is recorded') + '</p>' +
      '<span class="count" id="count"></span></div>' +
      '<div class="tools">' +
      '<label class="fld grow"><span>Search</span><input type="search" data-k="q" value="' + esc(S.q) + '" placeholder="name, slug or category"></label>' +
      sel('cat', [['', 'All categories']].concat(cats.map(c => [c, c])), 'Category') +
      sel('chain', [['', 'All chains']].concat(chains.map(c => [c, c])), 'Chain') +
      sel('tier', tiers, 'Tier') +
      sel('sort', sorts, 'Sort') +
      slide('drop', 2, 40, 1, 'Drop share', v => v + '%') +
      slide('hold', 30, 120, 5, 'Min hold', v => v + 'd') +
      slide('minNet', 0, 60, 1, 'Min net/hr', v => '$' + v) +
      '<div class="btns"><button data-x="csv">CSV</button><button data-x="json">JSON</button></div>' +
      (S.preset === 'farm' ? '<a class="preset" href="' + link({ preset: '', minNet: 0, sort: 'rank' }) + '" title="Clear the FARM preset">FARM · ≥$10/hr · clear</a>' : '') +
      '</div>';
  }

  function paint() {
    const cols = COLS[S.view];
    let rows;
    if (S.view === 'board') rows = visible();
    else if (S.view === 'live') rows = D.live.filter(r => S.status === 'all' || r.status === S.status)
      .filter(r => !S.q || (r.name + ' ' + r.slug + ' ' + r.category).toLowerCase().includes(S.q.toLowerCase()));
    else rows = LED.entries.filter(r => S.bucket === 'all' || r.bucket === S.bucket)
      .filter(r => !S.q || (r.name + ' ' + r.slug + ' ' + r.category).toLowerCase().includes(S.q.toLowerCase()));
    const tw = $('#tw');
    if (!tw) return;
    tw.innerHTML = tableHTML(cols, rows, 'Nothing matches those filters.');
    const c = $('#count');
    if (c) {
      if (S.view === 'board') {
        const farm = rows.filter(r => E(r).perHour >= 10).length;
        c.innerHTML = '<b>' + rows.length + '</b> of ' + D.rows.length + ' rows · <b>' + farm + '</b> clear $10/hr · sorted by ' +
          esc((sorts.find(s => s[0] === S.sort) || sorts[0])[1]);
      } else c.innerHTML = '<b>' + rows.length + '</b> rows';
    }
  }

  /* ---------------- views ---------------- */
  function renderBoard() {
    $('#app').innerHTML = ledgerPanel() + evidenceStrip() + toolbar() + '<div id="tw"></div>';
    paint();
  }
  function renderLedger() {
    const s = LED.summary;
    const buckets = [['all', 'All ' + s.total], ['ranked', 'Ranked ' + s.ranked], ['live', 'Live ' + s.live], ['setaside', 'Set aside ' + s.setAside]];
    $('#app').innerHTML = ledgerPanel() + neverRanked() +
      '<div class="bar"><h2>Ledger</h2><p>one row per snapshot protocol — nothing dropped, nothing double-counted</p>' +
      '<span class="count" id="count"></span></div>' +
      '<div class="tools"><label class="fld grow"><span>Search</span><input type="search" data-k="q" value="' + esc(S.q) + '" placeholder="name, slug or category"></label>' +
      '<div class="seg">' + buckets.map(([v, t]) => '<button data-b="' + v + '" class="' + (S.bucket === v ? 'on' : '') + '">' + t + '</button>').join('') + '</div>' +
      '<div class="btns"><button data-x="csv">CSV</button><button data-x="json">JSON</button></div></div>' +
      '<div id="tw"></div>';
    paint();
  }
  function renderLive() {
    const s = LED.summary;
    $('#app').innerHTML =
      '<div class="bar"><h2>Live tokens</h2><p>' + s.livePriced + ' priced · ' + s.liveUnpriced + ' traded but no market cap recorded · excluded from the value board by construction</p>' +
      '<span class="count" id="count"></span></div>' +
      '<div class="tools"><label class="fld grow"><span>Search</span><input type="search" data-k="q" value="' + esc(S.q) + '" placeholder="name, slug or category"></label>' +
      '<div class="seg">' + [['all', 'All ' + s.live], ['priced', 'Priced ' + s.livePriced], ['unpriced', 'Unpriced ' + s.liveUnpriced]]
        .map(([v, t]) => '<button data-s="' + v + '" class="' + (S.status === v ? 'on' : '') + '">' + t + '</button>').join('') + '</div>' +
      '<div class="btns"><button data-x="csv">CSV</button><button data-x="json">JSON</button></div></div>' +
      '<div class="note-box">A traded token is not a pre-token opportunity: its value is already in the price. These ' + s.live +
      ' are listed so the count reconciles, and so the ' + s.liveUnpriced + ' with no recorded market cap are visible rather than silently missing.</div>' +
      '<div id="tw"></div>';
    paint();
  }
  function renderModel() {
    const c = CAL;
    const cov = (label, stated, k) => '<tr><td>' + label + '</td><td>' + stated + '</td><td>' + pct(c.coverage[k].band50) +
      '</td><td>' + pct(c.coverage[k].band80) + '</td><td class="flat">' + c.coverage[k].n + '</td></tr>';
    const folds = c.kfold.map(f => '<tr><td>fold ' + f.fold + '</td><td>' + f.train + '</td><td>' + f.test + '</td><td>' + f.male.toFixed(3) +
      '</td><td>' + pct(f.cov50) + '</td><td>' + pct(f.cov80) + '</td><td>' + f.brier.toFixed(3) + '</td><td>' + f.auc.toFixed(3) + '</td></tr>').join('');
    const abl = c.ablation.map(a => '<tr class="' + (a.verdict === 'reference' ? 'ref' : '') + '"><td class="left">' + esc(a.term) +
      '</td><td class="left why">' + esc(a.detail) + '</td><td>' + a.male.toFixed(4) + '</td><td class="' + (a.deltaMale > 0 ? 'down' : a.deltaMale < 0 ? 'up' : 'flat') + '">' +
      (a.deltaMale > 0 ? '+' : '') + a.deltaMale.toFixed(4) + '</td><td>' + a.rho.toFixed(4) + '</td><td class="' + (a.deltaRho < 0 ? 'down' : a.deltaRho > 0 ? 'up' : 'flat') + '">' +
      (a.deltaRho > 0 ? '+' : '') + a.deltaRho.toFixed(4) + '</td><td class="' + (a.verdict === 'reference' ? 'flat' : a.verdict === 'costs' ? 'down' : a.verdict === 'helps' ? 'up' : 'flat') + '">' +
      a.verdict + '</td></tr>').join('');
    $('#app').innerHTML =
      '<div class="bar"><h2>Model</h2><p>' + esc(D.model_version) + ' · every figure below is measured on the ' + c.sample +
      ' priced protocols in the sealed snapshot, never asserted</p><span class="count">' + esc(D.model_version) + '</span></div>' +
      '<div class="cols mcols">' +
      '<div class="panel"><h3>Measured vs stated coverage <span>held-out</span></h3>' +
      '<table class="grid"><thead><tr><th class="left">Band</th><th>Stated</th><th>P25–P75</th><th>P10–P90</th><th>n</th></tr></thead><tbody>' +
      cov('In sample', '50 / 80', 'inSample') + cov('Leave one out', '50 / 80', 'loo') + cov('Walk forward', '50 / 80', 'walkForward') +
      '</tbody></table>' +
      '<p class="note">Residuals are log(realised market cap) − log(implied value). Bands are multiplicative factors on the point estimate, so calibration moves no rank and no point value.</p>' +
      '<h3 class="mt">Residual quantiles → band factors</h3><table class="grid"><thead><tr><th class="left">Quantile</th><th>Log residual</th><th>Factor</th></tr></thead><tbody>' +
      ['p10', 'p25', 'p50', 'p75', 'p90'].map(k => '<tr><td class="left">' + k.toUpperCase() + '</td><td>' + c.residuals[k].toFixed(4) +
        '</td><td>×' + c.factors[k].toFixed(3) + '</td></tr>').join('') + '</tbody></table>' +
      '<p class="note">Median realised value is ×' + c.medianMultiple.toFixed(2) + ' the point estimate: the model ranks, and the band says where the level lands.</p></div>' +
      '<div class="panel"><h3>5-fold cross-validation <span>value + odds</span></h3>' +
      '<table class="grid"><thead><tr><th class="left">Fold</th><th>Train</th><th>Test</th><th>MALE</th><th>cov50</th><th>cov80</th><th>Brier</th><th>AUC</th></tr></thead><tbody>' +
      folds + '</tbody></table>' +
      '<p class="note">Pooled: MALE ' + c.pooled.male.toFixed(4) + ' · Brier ' + c.pooled.brier.toFixed(4) + ' · AUC ' + c.pooled.auc.toFixed(3) +
      ' against a base rate of ' + pct(c.pooled.baseRate) + '. A flat base-rate forecast scores Brier 0.214, so the odds term carries no sign skill; it earns its place as a level input, and removing it costs ' +
      c.ablation[2].deltaMale.toFixed(4) + ' held-out error.</p>' +
      '<h3 class="mt">Refit stability</h3><table class="grid"><tbody>' +
      [['Refits', RANGE.refits], ['Median rank span', RANGE.median_rank_span], ['Stable within 5 ranks', pct(RANGE.stable_pct)],
        ['Median band width', pct(RANGE.median_band_pct) + ' of board']].map(r => '<tr><td class="left">' + r[0] + '</td><td>' + r[1] + '</td></tr>').join('') +
      '</tbody></table><p class="note">' + esc(RANGE.note) + '</p></div>' +
      '<div class="panel wide"><h3>Term ablation + admission rule <span>held-out, 5-fold</span></h3>' +
      '<table class="grid"><thead><tr><th class="left">Variant</th><th class="left">What changes</th><th>MALE</th><th>Δ MALE</th><th>ρ</th><th>Δ ρ</th><th>Verdict</th></tr></thead><tbody>' +
      abl + '</tbody></table>' +
      '<div class="rule"><b>Admission rule.</b> ' + esc(c.admission.rule) + ' <b>Placebo</b> — ' + esc(c.admission.candidate) +
      ' — moved held-out error by ' + c.admission.deltaMale.toFixed(4) + ' and rank correlation by ' + c.admission.deltaRho.toFixed(4) +
      ', so it is <b class="down">' + c.admission.verdict + '</b>. The same rule applied to a real candidate term is what keeps the model from absorbing noise.' +
      '<br><b>Read the deltas honestly.</b> Rank correlation has a standard error of ' + c.rhoStdError.toFixed(3) + ' at n = ' + c.sample +
      ', so any |Δρ| below about ' + (2 * c.rhoStdError).toFixed(2) + ' is inside the noise. The three terms are design-specified (TVL, growth, maturity, launch odds), not search-selected: the table shows what each one is worth on this sample, including the case where the sample cannot tell.</div></div>' +
      '</div>';
  }

  /* ---------------- detail ---------------- */
  function renderDetail() {
    const row = D.rows.find(r => r.slug === S.slug);
    if (!row) { $('#app').innerHTML = '<p class="empty">No protocol with that slug.</p>'; return; }
    const e = E(row);
    const be = breakEven(row, F.ticket_usd, S.hold);
    const be10k = breakEven(row, 10000, S.hold);
    const sh10 = shareFor(row, F.ticket_usd, S.hold, 10);
    const sh10k = shareFor(row, 10000, S.hold, 10);
    const peer = D.priced.filter(p => p.slug !== row.slug)
      .sort((a, b) => Math.abs(Math.log(a.tvl_usd / row.tvl_usd)) - Math.abs(Math.log(b.tvl_usd / row.tvl_usd))).slice(0, 5);
    const queue = D.rows.map(r => ({ r: r, v: E(r).perHour })).sort((a, b) => b.v - a.v || a.r.rank - b.r.rank);
    const place = queue.findIndex(x => x.r.slug === row.slug) + 1;
    const drops = [5, 7.5, 10, 15, 20, 30], deps = [2500, 5000, 10000, 20000];
    const cell = (d, dep) => {
      const x = econ(row, dep, d, S.hold);
      return '<td class="' + (x.perHour >= 10 ? 'keep' : x.perHour >= 0 ? 'flat' : 'down') + '">' + (x.perHour >= 0 ? '' : '−') + Math.abs(x.perHour).toFixed(2) + '</td>';
    };
    const walk = [
      ['TVL', usd(row.tvl_usd) + ' × 0.25 base', usd(row.tvl_usd * 0.25)],
      ['× 7D growth', 'change ' + (row.change_7d == null ? 'n/a' : row.change_7d.toFixed(1) + '%'), '×' + row.growth_multiplier.toFixed(4)],
      ['× maturity', row.age_days + ' days listed', '×' + row.maturity_multiplier.toFixed(4)],
      ['× launch odds', pct(row.odds * 100, 1) + ' of comparable launches', '×' + (row.odds / 0.65).toFixed(4)],
      ['= implied value', 'rank ' + row.rank + ' of ' + D.board_size, usd(row.implied_value_usd)],
    ];
    $('#app').innerHTML =
      '<div class="detail-head"><a class="back" href="' + link({ view: 'board', slug: null }) + '">← board</a>' +
      '<div class="rank-badge">' + row.rank + '</div><div><h2>' + esc(row.name) + '</h2><p>' + esc(row.category || 'Uncategorised') + ' · ' +
      esc(row.chains.join(', ')) + ' · listed ' + esc(row.listed_at || 'unknown') + ' · ' + row.age_days + ' days</p></div>' +
      '<div class="facts"><div><b>' + usd(row.implied_value_usd) + '</b><span>implied value</span></div>' +
      '<div><b>' + usd(row.value_p10) + '–' + usd(row.value_p90) + '</b><span>P10–P90 band</span></div>' +
      '<div><b class="' + (e.perHour >= 10 ? 'keep' : '') + '">' + money(e.perHour) + '</b><span>net / hour</span></div></div></div>' +
      '<div class="cols three">' +
      '<div class="panel"><h3>Term walk <span>point estimate</span></h3><div class="walk">' +
      walk.map((w, i) => '<div class="walk-row' + (i === walk.length - 1 ? ' total' : '') + '"><span>' + esc(w[0]) + '</span><em>' + esc(w[1]) + '</em><b>' + esc(w[2]) + '</b></div>').join('') +
      '</div>' +
      '<h3 class="mt">Refit band <span>rank ' + row.rank_p10 + '–' + row.rank_p90 + '</span></h3>' +
      '<div class="track"><div class="rail"></div><div class="band" style="left:' + (row.rank_p10 / D.board_size * 100).toFixed(2) + '%;width:' +
      Math.max(0.6, (row.rank_p90 - row.rank_p10) / D.board_size * 100).toFixed(2) + '%"></div>' +
      '<div class="pin now" style="left:' + (row.rank / D.board_size * 100).toFixed(2) + '%"></div></div>' +
      '<p class="track-cap">Rank survives a ±5% TVL and ±2 pt momentum refit inside ' + (row.rank_p90 - row.rank_p10) + (row.rank_p90 - row.rank_p10 === 1 ? ' place.' : ' places.') + '</p>' +
      '<div class="pcts">' + ['p10', 'p25', 'p50', 'p75', 'p90'].map(k => '<div><span>' + k.toUpperCase() + '</span><b>' + usd(row['value_' + k]) + '</b></div>').join('') + '</div>' +
      '<h3 class="mt">Calibration peers <span>nearest by TVL</span></h3>' +
      '<table class="peers"><thead><tr><th>Protocol</th><th>TVL</th><th>Implied</th><th>Realised</th><th>×</th></tr></thead><tbody>' +
      peer.map(p => '<tr><td>' + esc(p.name) + '</td><td>' + usd(p.tvl_usd) + '</td><td>' + usd(p.implied_value_usd) + '</td><td>' +
        usd(p.mcap_usd) + '</td><td>' + (p.mcap_usd / p.implied_value_usd).toFixed(2) + '</td></tr>').join('') +
      '</tbody></table><p class="note">Realised ÷ implied on the nearest priced protocols. The median across all ' + CAL.sample + ' is ×' + CAL.medianMultiple.toFixed(2) + '.</p>' +
      '<h3 class="mt">Queue context <span>this row is #' + place + ' of ' + D.board_size + '</span></h3>' +
      '<table class="peers"><thead><tr><th>#</th><th>Protocol</th><th>Rank</th><th>Net $/hr</th></tr></thead><tbody>' +
      queue.slice(0, 5).map((x, i) => '<tr' + (x.r.slug === row.slug ? ' class="me"' : '') + '><td>' + (i + 1) + '</td><td>' + esc(x.r.name) +
        '</td><td>' + x.r.rank + '</td><td>$' + x.v.toFixed(2) + '</td></tr>').join('') +
      '</tbody></table><p class="note">At the default 10% drop share and $5,000 ticket, ' + queue.filter(x => x.v >= 10).length +
      ' of ' + D.board_size + ' rows clear $10/hr. The plan is executable tomorrow: size one position at $' + F.ticket_usd.toLocaleString() +
      ', hold at most ' + F.max_concurrent + ' at once, and keep $' + F.reserve_usd.toLocaleString() + ' in reserve.</p></div>' +
      '<div class="panel"><h3>Farm plan <span>8 costed steps · ' + esc(D.as_of) + '</span></h3><ol class="steps">' +
      row.farm_steps.map(s => '<li>' + esc(s) + '</li>').join('') + '</ol>' +
      '<div class="cost"><span>ticket <b>$' + F.ticket_usd.toLocaleString() + '</b></span><span>max concurrent <b>' + F.max_concurrent +
      '</b></span><span>reserve <b>$' + F.reserve_usd.toLocaleString() + '</b></span><span>fees <b>$' + e.fees.toFixed(2) +
      '</b></span><span>hours <b>' + e.hours.toFixed(2) + '</b></span><span>hold <b>' + e.hold + 'd</b></span></div></div>' +
      '<div class="panel"><h3>Sensitivity <span>net $/hr</span></h3>' +
      '<table class="grid sens"><thead><tr><th class="left">Drop share</th>' + deps.map(d => '<th>$' + (d / 1000) + 'k</th>').join('') + '</tr></thead><tbody>' +
      drops.map(d => '<tr><td class="left">' + d + '%</td>' + deps.map(dep => cell(d, dep)).join('') + '</tr>').join('') + '</tbody></table>' +
      '<p class="note">Gross = implied × drop share × (ticket ÷ TVL). Fees = $' + F.base_fee_usd + ' base' + (e.bridge ? ' + $' + F.bridge_fee_usd + ' bridge' : '') +
      ' + $' + F.weekly_fee_usd + ' × ' + e.weeks + ' weeks. Hours = ' + F.setup_minutes + ' min setup + ' + F.weekly_minutes + ' min × ' + e.weeks + ' weeks. Green clears $10/hr.</p>' +
      '<h3 class="mt">Break-even</h3><table class="grid"><tbody>' +
      [['Break-even at $5,000', pct(be, 2)], ['Break-even at $10,000', pct(be10k, 2)], ['$10/hr at $5,000', pct(sh10, 2)], ['$10/hr at $10,000', pct(sh10k, 2)]]
        .map(r => '<tr><td class="left">' + r[0] + '</td><td>' + r[1] + '</td></tr>').join('') +
      '</tbody></table>' +
      '<div class="note-box"><b>Exit trigger.</b> Exit at day ' + e.hold + ' or the moment realised drop share reaches ' + pct(be * 2, 2) +
      ' (twice break-even), whichever comes first, and withdraw to USDC.<br><b>KILL.</b> Exit within 24 hours if ' + esc(row.name) +
      ' TVL falls ' + F.kill_tvl_drop_pct + '% below the entry figure or the position is down ' + F.kill_drawdown_pct + '%, then revoke every approval.</div>' +
      '<h3 class="mt">Expected value at ' + S.drop + '% drop share</h3><table class="grid"><thead><tr><th class="left">Deposit</th><th>Gross</th><th>Fees</th><th>Net</th><th>$/hr</th></tr></thead><tbody>' +
      deps.map(dep => { const x = econ(row, dep, S.drop, S.hold); return '<tr><td class="left">$' + (dep / 1000) + 'k</td><td>' + usd(x.gross) + '</td><td>$' + x.fees.toFixed(2) +
        '</td><td class="' + (x.net > 0 ? 'keep' : 'down') + '">' + (x.net < 0 ? '−' : '') + usd(Math.abs(x.net)) + '</td><td class="' + (x.perHour >= 10 ? 'keep' : 'flat') + '">' + money(x.perHour) + '</td></tr>'; }).join('') +
      '</tbody></table></div>' +
      '</div>';
  }

  /* ---------------- wire up ---------------- */
  function render() {
    renderTabs(); renderStamp();
    if (S.view === 'board') renderBoard();
    else if (S.view === 'ledger') renderLedger();
    else if (S.view === 'live') renderLive();
    else if (S.view === 'model') renderModel();
    else renderDetail();
  }

  document.addEventListener('input', ev => {
    const t = ev.target;
    if (!t.dataset || !t.dataset.k) return;
    const k = t.dataset.k;
    S[k] = k === 'q' ? t.value : Number(t.value) || 0;
    if (k === 'q') S.q = t.value;
    if (k === 'drop' || k === 'hold' || k === 'minNet') {
      const out = t.parentNode.querySelector('b');
      if (out) out.textContent = k === 'drop' ? S[k] + '%' : k === 'hold' ? S[k] + 'd' : '$' + S[k];
    }
    paint();
  });
  document.addEventListener('change', ev => {
    const t = ev.target;
    if (t.tagName === 'SELECT' && t.dataset.k) {
      S[t.dataset.k] = t.value;
      if (t.dataset.k === 'sort' || t.dataset.k === 'minNet') S.preset = '';
      paint();
      if (t.dataset.k !== 'sort') paint();
    }
  });
  document.addEventListener('click', ev => {
    const b = ev.target.closest('[data-x]');
    if (b) {
      const cols = COLS[S.view];
      const rows = S.view === 'board' ? visible()
        : S.view === 'live' ? D.live.filter(r => S.status === 'all' || r.status === S.status)
        : LED.entries.filter(r => S.bucket === 'all' || r.bucket === S.bucket);
      const stamp = D.as_of + '-' + S.view;
      if (b.dataset.x === 'csv') download('token-radar-' + stamp + '.csv', toCSV(cols, rows), 'text/csv');
      else download('token-radar-' + stamp + '.json', toJSON(cols, rows), 'application/json');
      return;
    }
    const seg = ev.target.closest('[data-b],[data-s]');
    if (seg) {
      if (seg.dataset.b) S.bucket = seg.dataset.b; else S.status = seg.dataset.s;
      render();
      return;
    }
    const tr = ev.target.closest('tr[data-slug]');
    if (tr && S.view !== 'detail') { location.hash = link({ view: 'detail', slug: tr.dataset.slug }); }
  });
  window.addEventListener('hashchange', () => {
    const raw = (location.hash || '').replace(/^#/, '');
    const p = new URLSearchParams(raw);
    S.view = p.get('view') || 'board';
    S.slug = p.get('slug');
    S.q = p.get('q') || '';
    S.bucket = p.get('bucket') || 'all';
    S.status = p.get('status') || 'all';
    S.minNet = Number(p.get('minNet') || 0);
    S.drop = Number(p.get('drop') || 10);
    S.hold = Number(p.get('hold') || 30);
    S.sort = p.get('sort') || 'rank';
    S.preset = p.get('preset') || '';
    render();
  });
  render();
})();
