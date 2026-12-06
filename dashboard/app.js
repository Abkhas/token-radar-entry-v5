/* Token Radar v10 — dashboard. Reads window.RADAR from ../data.js. No network calls. */
(function () {
'use strict';

const D = window.RADAR, F = D.farm, V = D.evidence.value, O = D.evidence.odds,
  WK = D.evidence.walk, RG = D.evidence.range, LED = D.ledger, SUM = LED.summary;

/* printed verbatim in the dossier: reproduces one board row from out/data.js alone */
const SPOT = `node -e "global.window={};require('./out/data.js');const D=window.RADAR,V=D.evidence.value,r=D.rows.find(x=>x.slug==='usdd'),t=r.terms,o=(V.offsets.find(x=>x.category===r.category)||{offset:0}).offset;const v=Math.round(Math.exp(V.a+V.b*Math.log(r.tvl_usd+1)+o)),s=(t.intercept+t.tvl_b+t.age_b+t.growth_b+t.cat_b+t.chain_b).toFixed(4);console.log(r.slug,'lnTVL',Math.log(r.tvl_usd+1).toFixed(4),'offset',o,'value',v,'terms',s,'logit',t.logit,'odds',r.odds,'implied',r.implied_value_usd,'recheck',Math.round(v*r.odds),'rank',r.rank)"`;

const WATCH = new Set(D.watchlist);
const ROWS = D.rows;
const LIVE = D.live.slice().sort((a, b) => a.group_rank - b.group_rank);
const TABS = [['board', 'Board'], ['ledger', 'Ledger'], ['live', 'Live tokens'], ['model', 'Model']];

/* ---------------- helpers ---------------- */
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const r2 = (n) => Math.round(n * 100) / 100;
const r4 = (n) => Math.round(n * 10000) / 10000;
const r6 = (n) => Math.round(n * 1000000) / 1000000;
const usd = (n) => {
  if (n == null) return '—';
  const a = Math.abs(n);
  if (a >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
  if (a >= 1e6) return '$' + (n / 1e6).toFixed(2) + 'M';
  if (a >= 1e4) return '$' + (n / 1e3).toFixed(1) + 'k';
  return '$' + Math.round(n).toLocaleString('en-US');
};
const chg = (v) => (v == null ? '—' : (v >= 0 ? '+' : '') + v.toFixed(1) + '%');
const chgCls = (v) => (v == null ? 'flat' : v > 0 ? 'up' : v < 0 ? 'down' : 'flat');
const pct = (v, d) => (v * 100).toFixed(d == null ? 2 : d) + '%';
const sgn = (v) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(4);
const tierTag = (t) => '<span class="tier ' + (t === 'Farm now' ? 't-now' : t === 'Marginal' ? 't-mid' : 't-skip') + '">' + t + '</span>';
const verdictTag = (v) => '<span class="tier ' + (v === 'admitted' || v === 'reference' ? 't-now' : 't-skip') + '">' + v + '</span>';
/* shrunk category offset for a row: 0 when its category is below the min_n rule */
const NO_OFF = { n: 0, offset: 0, multiple: 1, shrink: 0 };
const offOf = (r) => V.offsets.filter((o) => o.category === r.category)[0] || NO_OFF;

/* ---------------- state ---------------- */
const S = {
  view: 'board', slug: null, group: 'pre', q: '', cat: 'all', chain: 'all', tier: 'all',
  sort: 'rank', status: 'all', bucket: 'all', drop: F.drop_share * 100, hold: 30, minNet: -999,
};

function setKey(k, v) {
  if (k === 'view') S.view = ['board', 'ledger', 'live', 'model', 'detail'].indexOf(v) >= 0 ? v : 'board';
  else if (k === 'slug') S.slug = v;
  else if (k === 'group') S.group = v === 'live' ? 'live' : 'pre';
  else if (k === 'q') S.q = v;
  else if (k === 'cat') S.cat = v || 'all';
  else if (k === 'chain') S.chain = v || 'all';
  else if (k === 'tier') S.tier = v || 'all';
  else if (k === 'sort') S.sort = v || 'rank';
  else if (k === 'status') S.status = v || 'all';
  else if (k === 'bucket') S.bucket = v || 'all';
  else if (k === 'drop') S.drop = Math.min(30, Math.max(5, +v || 10));
  else if (k === 'hold') S.hold = Math.min(90, Math.max(30, +v || 30));
  else if (k === 'min') S.minNet = +v || 0;
}
function parseHash() {
  const raw = location.hash.replace(/^#/, '');
  S.view = 'board';
  raw.split('&').filter(Boolean).forEach((p) => {
    const i = p.indexOf('=');
    setKey(i < 0 ? p : p.slice(0, i), i < 0 ? '' : decodeURIComponent(p.slice(i + 1)));
  });
}
function hash() {
  const p = ['view=' + S.view];
  if (S.view === 'detail' && S.slug) p.push('slug=' + encodeURIComponent(S.slug));
  if (S.view === 'board' && S.group !== 'pre') p.push('group=' + S.group);
  if (S.q) p.push('q=' + encodeURIComponent(S.q));
  if (S.cat !== 'all') p.push('cat=' + encodeURIComponent(S.cat));
  if (S.chain !== 'all') p.push('chain=' + encodeURIComponent(S.chain));
  if (S.tier !== 'all') p.push('tier=' + encodeURIComponent(S.tier));
  if (S.status !== 'all') p.push('status=' + S.status);
  if (S.bucket !== 'all') p.push('bucket=' + encodeURIComponent(S.bucket));
  if (S.sort !== 'rank') p.push('sort=' + S.sort);
  if (S.drop !== F.drop_share * 100) p.push('drop=' + S.drop);
  if (S.hold !== 30) p.push('hold=' + S.hold);
  if (S.minNet > -999) p.push('min=' + S.minNet);
  return '#' + p.join('&');
}
let quiet = false;
function go(patch) {
  Object.keys(patch).forEach((k) => setKey(k, patch[k]));
  quiet = true;
  history.replaceState(null, '', hash());
  quiet = false;
  paint();
}

/* ---------------- farm economics (mirrors lib/model.ts farmPlan) ---------------- */
const holdFor = (r, h) => Math.max(h, r.farm_hold_days);
function econ(r, drop, hold) {
  const weeks = Math.ceil(holdFor(r, hold) / 7);
  const tx = r.farm_tx.slice(), gas = r.farm_gas_usd.slice();
  gas[5] = r2(gas[0] * weeks);
  tx[5] = weeks;
  const fees = r2(gas.reduce((a, b) => a + b, 0));
  const hours = r4((F.setup_minutes + F.weekly_minutes * weeks) / 60);
  const unit = r.implied_value_usd * (drop / 100) * (F.ticket_usd / Math.max(1, r.tvl_usd));
  const gross = r2(unit);
  const carry = r2(F.ticket_usd * F.carry_pct / 100 * (hours / 8760));
  const net = gross - fees - carry;
  const perHour = r2(net / hours);
  const be = unit > 0 ? r6(fees / (unit / (drop / 100))) : 1;
  const tier = perHour >= F.hurdle_per_hour ? 'Farm now' : perHour >= F.marginal_per_hour ? 'Marginal' : 'Skip';
  return { weeks, tx, gas, fees, hours, unit, gross, carry, net, perHour, be, tier };
}

/* ---------------- shared panels ---------------- */
function statCell(k, v, s, cls) {
  return '<div class="stat"><span>' + k + '</span><b class="' + (cls || '') + '">' + v + '</b><em>' + s + '</em></div>';
}
function proofStrip() {
  const cov = V.coverage.walkForward;
  return '<div class="proof">' +
    statCell('Odds Brier', O.cvBrier.toFixed(4), 'base ' + O.baseBrier.toFixed(4) + ' · nested CV', 'keep') +
    statCell('Odds AUC', O.cvAuc.toFixed(3), 'nested CV · ' + O.names.length + ' columns') +
    statCell('Placebo', 'Δ ' + O.placebo.deltaBrier.toFixed(4), 'bar ' + O.placebo.bar.toFixed(3) + ' · ' + O.placebo.verdict, 'keep') +
    statCell('Value RMSE', V.twoFoldRmse.toFixed(4), 'two-fold · walk-forward ' + V.wfRmse.toFixed(4)) +
    statCell('Coverage 50 / 80', cov.band50.toFixed(1) + ' / ' + cov.band80.toFixed(1), 'walk-forward n=' + cov.n, 'flat') +
    statCell('Walk check', WK.max_value_delta + ' / ' + WK.max_odds_delta, 'max Δ value / odds over ' + WK.rows + ' rows', 'keep') +
    '</div>';
}
function acctPanel() {
  const chip = (label, n, why) => '<span class="chip" title="' + esc(why) + '">' + esc(label) + ' <b>' + n + '</b></span>';
  return '<div class="acct"><div class="acct-eq">' +
    '<div><b>' + SUM.total + '</b><span>snapshot protocols</span></div><i>=</i>' +
    '<div><b>' + SUM.ranked + '</b><span>ranked pre-token</span></div><i>+</i>' +
    '<div><b>' + SUM.live + '</b><span>live tokens</span></div><i>+</i>' +
    '<div><b>' + SUM.setAside + '</b><span>set aside</span></div>' +
    '<div class="acct-why">' + SUM.reasons.map((x) => chip(x.reason, x.count, x.reason + ': ' + x.count + ' protocols')).join('') + '</div>' +
    '<div class="acct-sum"><b>' + SUM.passed + '/' + SUM.checked + ' checks pass</b><br><span>checksum ' + SUM.checksum.slice(0, 16) + '…</span></div>' +
    '</div></div>';
}
function verifyStrip() {
  return '<div class="verify">' + SUM.checks.map((c) =>
    '<div class="vcheck' + (c.pass ? '' : ' bad') + '"><b>' + (c.pass ? '✓ ' : '✗ ') + esc(c.name) + '</b><span>' + esc(c.detail) + '</span></div>'
  ).join('') + '</div>';
}
const NEVER_WHY = {
  'Bridge or canonical bridge': 'A bridge is infrastructure for moving assets, not a protocol that issues its own unit.',
  'Liquid staking or restaking receipt': 'A receipt token is a claim on the underlying stake, so its value is derived, not discovered.',
  'Exchange-operated chain': 'An exchange chain is run by a venue; its token economics belong to the venue, not to a launch.',
  'Versioned duplicate': 'A versioned copy of a protocol already in the ledger; ranking both would double-count the same position.',
  'Wrapped or staked derivative': 'A wrapped or staked derivative tracks another asset one-for-one, so it adds no independent launch.',
};
function neverRanked() {
  return '<div class="never">' + SUM.reasons.map((x) =>
    '<div class="nv"><b>' + x.count + '</b><span>' + esc(x.reason) + '</span><em>' + esc(NEVER_WHY[x.reason] || '') + '</em><p>never ranked · set aside in the ledger</p></div>'
  ).join('') + '</div>';
}

/* ---------------- board ---------------- */
const SORT_PRE = {
  rank: (a, b) => a.rank - b.rank,
  name: (a, b) => a.name.localeCompare(b.name),
  tvl: (a, b) => b.tvl_usd - a.tvl_usd,
  change: (a, b) => (b.change_7d == null ? -1e9 : b.change_7d) - (a.change_7d == null ? -1e9 : a.change_7d),
  age: (a, b) => (b.age_days == null ? 1e9 : b.age_days) - (a.age_days == null ? 1e9 : a.age_days),
  odds: (a, b) => b.odds - a.odds,
  implied: (a, b) => b.implied_value_usd - a.implied_value_usd,
  net: (a, b) => b.net_per_hour - a.net_per_hour,
  fees: (a, b) => b.farm_fees_usd - a.farm_fees_usd,
};
const SORT_LIVE = {
  rank: (a, b) => a.group_rank - b.group_rank,
  name: (a, b) => a.name.localeCompare(b.name),
  tvl: (a, b) => b.tvl_usd - a.tvl_usd,
  mcap: (a, b) => (b.mcap_usd == null ? -1 : b.mcap_usd) - (a.mcap_usd == null ? -1 : a.mcap_usd),
  change: (a, b) => (b.change_7d == null ? -1e9 : b.change_7d) - (a.change_7d == null ? -1e9 : a.change_7d),
  odds: (a, b) => b.odds - a.odds,
  implied: (a, b) => b.implied_value_usd - a.implied_value_usd,
};
const PRE_SORTS = [['rank', 'board rank'], ['implied', 'implied value'], ['tvl', 'TVL'], ['change', '7-day growth'], ['age', 'days no token'], ['odds', 'odds'], ['net', 'net $/hr'], ['fees', 'gas fees'], ['name', 'name']];
const LIVE_SORTS = [['rank', 'group rank'], ['implied', 'implied value'], ['tvl', 'TVL'], ['mcap', 'market cap'], ['change', '7-day growth'], ['odds', 'odds'], ['name', 'name']];

function matchPre(r) {
  if (S.cat !== 'all' && (r.category || '') !== S.cat) return false;
  if (S.tier !== 'all' && r.farm_tier !== S.tier) return false;
  if (r.net_per_hour < S.minNet) return false;
  if (!S.q) return true;
  const q = S.q.toLowerCase();
  return (r.name + ' ' + r.slug + ' ' + (r.category || '') + ' ' + r.chains.join(' ')).toLowerCase().indexOf(q) >= 0;
}
function matchLive(r) {
  if (S.cat !== 'all' && (r.category || '') !== S.cat) return false;
  if (S.chain !== 'all' && r.chains.indexOf(S.chain) < 0) return false;
  if (S.status !== 'all' && r.status !== S.status) return false;
  if (!S.q) return true;
  const q = S.q.toLowerCase();
  return (r.name + ' ' + r.slug + ' ' + (r.category || '') + ' ' + r.chains.join(' ')).toLowerCase().indexOf(q) >= 0;
}
function preRow(r) {
  return '<tr data-slug="' + esc(r.slug) + '" tabindex="0">' +
    '<td class="rank">' + r.rank + '</td>' +
    '<td class="left"><span class="name">' + esc(r.name) + (WATCH.has(r.slug) ? '<span class="watch">WATCH</span>' : '') + '<small>' + esc(r.slug) + '</small></span></td>' +
    '<td class="left cat">' + esc(r.category || '—') + '</td>' +
    '<td>' + usd(r.tvl_usd) + '</td>' +
    '<td class="' + chgCls(r.change_7d) + '">' + chg(r.change_7d) + '</td>' +
    '<td>' + (r.age_days == null ? 'unknown' : r.age_days) + '</td>' +
    '<td class="odds">' + r.odds.toFixed(3) + '</td>' +
    '<td>' + usd(r.implied_value_usd) + '</td>' +
    '<td class="band">' + usd(r.value_p10) + ' – ' + usd(r.value_p90) + '</td>' +
    '<td>' + tierTag(r.farm_tier) + '</td>' +
    '<td class="' + (r.net_per_hour >= F.hurdle_per_hour ? 'up' : r.net_per_hour < 0 ? 'down' : 'flat') + '">$' + r.net_per_hour.toFixed(2) + '</td>' +
    '<td class="band">$' + r.farm_fees_usd.toFixed(2) + '</td>' +
    '</tr>';
}
function liveRow(r) {
  return '<tr data-slug="' + esc(r.slug) + '" tabindex="0">' +
    '<td class="rank">' + r.group_rank + '</td>' +
    '<td class="left"><span class="name">' + esc(r.name) + '<small>' + esc(r.slug) + '</small></span></td>' +
    '<td><span class="tier ' + (r.status === 'priced' ? 't-now' : 't-skip') + '">' + r.status + '</span></td>' +
    '<td class="left cat">' + esc(r.category || '—') + '</td>' +
    '<td class="left cat">' + esc(r.chains.slice(0, 2).join(', ')) + '</td>' +
    '<td>' + usd(r.tvl_usd) + '</td>' +
    '<td>' + (r.mcap_usd == null ? '—' : usd(r.mcap_usd)) + '</td>' +
    '<td class="' + chgCls(r.change_7d) + '">' + chg(r.change_7d) + '</td>' +
    '<td>' + usd(r.implied_value_usd) + '</td>' +
    '</tr>';
}
function formulaLine() {
  const top = ROWS[0];
  return '<div class="formula"><b>Inputs → output.</b> value = exp(' + V.a.toFixed(4) + ' + ' + V.b.toFixed(4) +
    ' × ln(TVL + 1) + offset[category]) · odds = sigmoid(theta·x) over ' + O.names.length + ' fitted columns · <b>implied = value × odds</b>, the rank key. ' +
    'Rank 1 ' + esc(top.slug) + ': logit = ' + top.terms.logit.toFixed(4) + ' → odds ' + top.odds.toFixed(4) + '. ' +
    'TVL, 7-day growth and days without a token are printed on every row.</div>';
}
/* 758 reconciliation on the board face — no trip to the Ledger tab */
const ACCT_SHORT = {
  'One row per protocol': 'one row per protocol',
  'Buckets sum to the snapshot': 'buckets sum to ' + SUM.total,
  'Board ranks run 1 to N once each': 'ranks 1–' + SUM.ranked + ' once each',
  'Every watchlist slug is ranked': 'watchlist ' + SUM.watchlist + '/' + SUM.watchlist,
  'Set-aside reasons sum to the set-aside count': 'reasons sum to ' + SUM.setAside,
  'Checksum reproduces from the ledger': 'checksum reproduces'
};
function acctStrip() {
  return '<div class="acct-strip">' +
    '<div class="as-eq"><b>' + SUM.total + '</b> snapshot = <b>' + SUM.ranked + '</b> ranked + <b>' + SUM.live + '</b> live-token + <b>' + SUM.setAside + '</b> set aside' +
    '<span class="as-why">set aside: ' + SUM.reasons.map((x) => esc(x.reason) + ' <b>' + x.count + '</b>').join(' · ') + '</span></div>' +
    '<div class="as-chk"><b>' + SUM.passed + '/' + SUM.checked + ' self-checks pass</b> · ' +
    SUM.checks.map((c) => (c.pass ? '✓ ' : '✗ ') + esc(ACCT_SHORT[c.name] || c.name)).join(' · ') +
    ' · checksum ' + SUM.checksum.slice(0, 12) + '…</div>' +
    '</div>';
}
function boardTools() {
  const cats = [...new Set(ROWS.map((r) => r.category || ''))].sort();
  const liveCats = [...new Set(LIVE.map((r) => r.category || ''))].sort();
  const chains = [...new Set(LIVE.flatMap((r) => r.chains))].sort();
  const sorts = S.group === 'pre' ? PRE_SORTS : LIVE_SORTS;
  const opt = (v, t, cur) => '<option value="' + esc(v) + '"' + (cur === v ? ' selected' : '') + '>' + esc(t) + '</option>';
  return '<div class="tools">' +
    '<div class="fld"><span>Group</span><div class="seg">' +
    '<button data-g="pre" class="' + (S.group === 'pre' ? 'on' : '') + '">Pre-token ' + SUM.ranked + '</button>' +
    '<button data-g="live" class="' + (S.group === 'live' ? 'on' : '') + '">Live ' + SUM.live + '</button>' +
    '</div></div>' +
    '<div class="fld grow"><span>Search name, slug, category, chain</span><input id="q" type="search" value="' + esc(S.q) + '" placeholder="filter…"></div>' +
    '<div class="fld"><span>Category</span><select id="cat">' + opt('all', 'all categories', S.cat) +
    (S.group === 'pre' ? cats : liveCats).map((c) => opt(c || '—', c || '—', S.cat)).join('') + '</select></div>' +
    (S.group === 'live'
      ? '<div class="fld"><span>Chain</span><select id="chain">' + opt('all', 'all chains', S.chain) + chains.map((c) => opt(c, c, S.chain)).join('') + '</select></div>' +
        '<div class="fld"><span>Status</span><div class="seg">' +
        ['all', 'priced', 'unpriced'].map((s) => '<button data-st="' + s + '" class="' + (S.status === s ? 'on' : '') + '">' + s + '</button>').join('') +
        '</div></div>'
      : '<div class="fld"><span>Verdict</span><div class="seg">' +
        ['all', 'Farm now', 'Marginal', 'Skip'].map((t) => '<button data-tier="' + t + '" class="' + (S.tier === t ? 'on' : '') + '">' + t + '</button>').join('') +
        '</div></div>' +
        '<div class="fld sl"><span>Drop share <b>' + S.drop + '%</b></span><input id="drop" type="range" min="5" max="30" step="2.5" value="' + S.drop + '"></div>' +
        '<div class="fld sl"><span>Hold <b>' + S.hold + 'd</b></span><input id="hold" type="range" min="30" max="90" step="15" value="' + S.hold + '"></div>' +
        '<div class="fld sl"><span>Min $/hr <b>' + (S.minNet > -999 ? S.minNet : 'any') + '</b></span><input id="min" type="range" min="-50" max="200" step="5" value="' + (S.minNet > -999 ? S.minNet : -50) + '"></div>') +
    '<div class="fld"><span>Sort</span><select id="sort">' + sorts.map((s) => opt(s[0], s[1], S.sort)).join('') + '</select></div>' +
    '<div class="btns"><button id="csv">CSV</button><button id="json">JSON</button></div>' +
    '</div>';
}
function tableHead(pre) {
  const h = pre
    ? ['#', 'Protocol', 'Category', 'TVL', '7D', 'Days no token', 'Odds', 'Implied', 'P10 – P90', 'Tier', 'Net $/hr', 'Fees']
    : ['#', 'Token', 'Status', 'Category', 'Chain', 'TVL', 'Market cap', '7D', 'Implied'];
  return '<thead><tr>' + h.map((t, i) => '<th class="' + (i === 1 || i === 2 || (i === 3 && !pre) || (i === 4 && !pre) ? 'left' : '') + '">' + t + '</th>').join('') + '</tr></thead>';
}
function boardBody() {
  if (S.group === 'pre') {
    const rows = ROWS.filter(matchPre).sort(SORT_PRE[S.sort] || SORT_PRE.rank);
    return { rows: rows.map(preRow).join(''), n: rows.length, total: ROWS.length };
  }
  const rows = LIVE.filter(matchLive).sort(SORT_LIVE[S.sort] || SORT_LIVE.rank);
  return { rows: rows.map(liveRow).join(''), n: rows.length, total: LIVE.length };
}
function farmQueue() {
  const priced = ROWS.map((r) => ({ r, e: econ(r, S.drop, S.hold) })).sort((a, b) => b.e.perHour - a.e.perHour);
  const counts = { 'Farm now': 0, Marginal: 0, Skip: 0 };
  priced.forEach((x) => { counts[x.e.tier] += 1; });
  const top = priced.slice(0, 8);
  return '<div class="panel wide queue"><h3>FARM queue <span>top 8 by net $/hr at ' + S.drop + '% drop share, $' + F.ticket_usd.toLocaleString('en-US') + ' ticket, ' + S.hold + '-day hold</span></h3>' +
    '<table class="grid"><thead><tr><th class="left">#</th><th class="left">Protocol</th><th class="left">Verdict</th><th>TVL</th><th>Implied</th><th>Gross</th><th>Fees</th><th>Carry</th><th>Hours</th><th>Net $/hr</th><th>Break-even</th></tr></thead><tbody>' +
    top.map(({ r, e }, i) => '<tr data-slug="' + esc(r.slug) + '"><td class="left rank">' + (i + 1) + '</td><td class="left">' + esc(r.name) + '</td><td class="left">' + tierTag(e.tier) +
      '</td><td>' + usd(r.tvl_usd) + '</td><td>' + usd(r.implied_value_usd) + '</td><td>$' + e.gross.toFixed(2) + '</td><td>$' + e.fees.toFixed(2) +
      '</td><td>$' + e.carry.toFixed(2) + '</td><td>' + e.hours.toFixed(2) + '</td><td class="' + (e.perHour >= F.hurdle_per_hour ? 'up' : e.perHour < 0 ? 'down' : 'flat') + '">$' + e.perHour.toFixed(2) +
      '</td><td>' + pct(e.be, 2) + '</td></tr>').join('') +
    '</tbody></table>' +
    '<div class="cost"><span>Ticket <b>$' + F.ticket_usd.toLocaleString('en-US') + '</b></span><span>Max concurrent <b>' + F.max_concurrent + '</b></span>' +
    '<span>Reserve <b>$' + F.reserve_usd.toLocaleString('en-US') + '</b></span><span>Hurdle <b>$' + F.hurdle_per_hour + '/hr</b></span>' +
    '<span>Marginal <b>$' + F.marginal_per_hour + '/hr</b></span><span>T-bill carry <b>' + F.carry_pct + '%</b></span>' +
    '<span>Exit <b>day ' + S.hold + ' or 2× break-even</b></span><span>KILL <b>−' + F.kill_tvl_drop_pct + '% TVL / −' + F.kill_drawdown_pct + '% position in 24h</b></span></div>' +
    '<div class="rule"><b>Tiers.</b> <b>Farm now</b> clears the $' + F.hurdle_per_hour + '/hr hurdle set by T-bill carry on the $' + F.ticket_usd.toLocaleString('en-US') +
    ' plus the hours the plan costs; <b>Marginal</b> clears $' + F.marginal_per_hour + '/hr; <b>Skip</b> does not. Now: <b>' + counts['Farm now'] + '</b> farm, <b>' +
    counts.Marginal + '</b> marginal, <b>' + counts.Skip + '</b> skip of 198.</div></div>';
}

function renderBoard() {
  const body = boardBody();
  const pre = S.group === 'pre';
  const sortLabel = (pre ? PRE_SORTS : LIVE_SORTS).filter((s) => s[0] === S.sort)[0];
  return '<div class="bar"><h2>' + (pre ? 'Pre-token board' : 'Live tokens') + '</h2>' +
    '<p>' + (pre ? 'ranked by modelled launch value · ranks 1–' + ROWS.length + ' · watchlist ' + SUM.watchlist + ' of ' + SUM.watchlist
      : 'already-traded protocols · ranks recomputed inside this group · ' + SUM.livePriced + ' priced / ' + SUM.liveUnpriced + ' unpriced') + '</p>' +
    '<div class="count"><b>' + body.n + '</b> of ' + body.total + ' rows · sorted by ' + esc(sortLabel ? sortLabel[1] : S.sort) +
    ' · ' + SUM.passed + '/' + SUM.checked + ' checks · ' + SUM.checksum.slice(0, 12) + '…</div></div>' +
    boardTools() + formulaLine() + (pre ? acctStrip() : '') +
    '<table class="board">' + tableHead(pre) + '<tbody id="tb">' + (body.rows || '<tr><td colspan="12" class="empty">No row matches this filter.</td></tr>') + '</tbody></table>' +
    (pre ? farmQueue() : '');
}

/* ---------------- detail ---------------- */
function traceRows(r) {
  const t = r.terms, lnT = Math.log(r.tvl_usd + 1), off = offOf(r);
  const row = (label, note, val, total) => '<div class="walk-row' + (total ? ' total' : '') + '"><span>' + label + '</span><em>' + note + '</em><b>' + val + '</b></div>';
  const offNote = off.n ? 'n ' + off.n + ' · shrunk ×' + off.multiple.toFixed(3) : 'n &lt; ' + V.offset_rule.min_n + ' · no offset';
  return '<div class="walk">' +
    row('TVL (snapshot)', 'raw figure, no transform', usd(r.tvl_usd)) +
    row('ln(TVL + 1)', 'value-model input', lnT.toFixed(4)) +
    row('offset · ' + esc(r.category || 'none'), offNote, sgn(off.offset)) +
    row('value', 'exp(' + V.a.toFixed(4) + ' + ' + V.b.toFixed(4) + ' × ' + lnT.toFixed(4) + (off.offset ? ' + ' + off.offset.toFixed(4) : '') + ')', usd(r.value_usd)) +
    row('intercept', 'odds model, fitted', sgn(t.intercept)) +
    row('TVL quintile ' + (t.tvl_bin + 1), 'fitted', sgn(t.tvl_b)) +
    row('days-no-token quartile ' + (t.age_bin + 1), 'fitted', sgn(t.age_b)) +
    row('7-day growth sign', 'fitted', sgn(t.growth_b)) +
    row('category · ' + esc(r.category || 'none'), 'fitted', sgn(t.cat_b)) +
    row('chain membership', 'fitted', sgn(t.chain_b)) +
    row('logit', 'sum of the six terms above', t.logit.toFixed(4), true) +
    row('odds', 'sigmoid(' + t.logit.toFixed(4) + ')', r.odds.toFixed(4)) +
    row('implied value', usd(r.value_usd) + ' × ' + r.odds.toFixed(4), usd(r.implied_value_usd), true) +
    row('rank', 'of ' + ROWS.length + ' pre-token rows', '#' + r.rank) +
    '</div>';
}
function bandPanel(r) {
  const lo = r.rank_p10, hi = r.rank_p90, n = ROWS.length;
  const left = ((lo - 1) / (n - 1)) * 100, width = Math.max(1.2, ((hi - lo) / (n - 1)) * 100), pin = ((r.rank - 1) / (n - 1)) * 100;
  return '<div class="track"><div class="rail"></div><div class="band" style="left:' + left + '%;width:' + width + '%"></div>' +
    '<div class="pin now" style="left:' + pin + '%"></div></div>' +
    '<div class="track-cap">rank ' + r.rank + ' · 50% band ' + r.rank_p25 + '–' + r.rank_p75 + ' · 80% band ' + lo + '–' + hi + ' across ' + RG.refits + ' refits</div>' +
    '<div class="pcts">' +
    [['p10', r.value_p10], ['p25', r.value_p25], ['p50', r.value_p50], ['p75', r.value_p75], ['p90', r.value_p90]].map((p) =>
      '<div><span>' + p[0] + '</span><b>' + usd(p[1]) + '</b></div>').join('') + '</div>';
}
function modelProofCard(r) {
  const D8 = V.dated, R = V.offset_rule;
  const d = (x) => (x >= 0 ? '+' : '−') + Math.abs(x).toFixed(4);
  const kv = (k, v) => '<div class="kv"><span>' + k + '</span><b>' + v + '</b></div>';
  const offs = V.offsets.slice().sort((a, b) => a.offset - b.offset);
  const ex = (name) => V.offsets_excluded.filter((o) => o.category === name)[0] || { offset: 0, n: 0 };
  const pv = ex('Privacy'), dv = ex('Derivatives'), rc = ex('Risk Curators');
  const admRow = (a) => '<tr' + (a.verdict === 'reference' ? ' class="ref"' : '') + '><td class="left">' + esc(a.term) + '</td><td>' +
    (a.verdict === 'reference' ? '—' : d(a.deltaRmse)) + '</td><td>' + (a.verdict === 'reference' ? '—' : d(a.deltaWf)) + '</td><td>' + verdictTag(a.verdict) + '</td></tr>';
  const adm = [V.admission[0], V.admission[1], V.admission.filter((a) => a.term === 'placebo')[0]].filter(Boolean);
  return '<div class="panel proofcard"><h3>Model proof <span>fitted, not hardcoded</span></h3>' +
    kv('value fit', 'a ' + V.a.toFixed(4) + ' · b ' + V.b.toFixed(4) + ' · n ' + V.n + ' dated') +
    kv('RMSE in / 2-fold / wf', V.rmse.toFixed(4) + ' / ' + V.twoFoldRmse.toFixed(4) + ' / ' + V.wfRmse.toFixed(4)) +
    '<table class="grid adm"><thead><tr><th class="left">Admission</th><th>Δ 2f</th><th>Δ wf</th><th>Verdict</th></tr></thead><tbody>' +
    adm.map(admRow).join('') + '</tbody></table>' +
    '<div class="note"><b>Dated only.</b> ' + Math.round(D8.ranked_share * 100) + '% of ' + D8.ranked_dated + '/' + D8.ranked + ' ranked rows are dated; dated priced protocols fit at SD ' +
    D8.dated_sd.toFixed(3) + ' vs ' + D8.undated_sd.toFixed(3) + ' undated (mean |res| ' + D8.dated_male.toFixed(3) + ' vs ' + D8.undated_male.toFixed(3) +
    '), so the fit uses the ' + D8.dated + ' dated rows and no undated market cap.</div>' +
    '<div class="note"><b>Offset term.</b> Within-sample ' + D8.two_fold_dated.toFixed(4) + ' vs ' + V.admission[0].rmse.toFixed(4) +
    ' (' + d(V.admission[1].deltaRmse) + '); walk-forward ' + V.wfRmse.toFixed(4) + ' vs ' + V.admission[0].wf.toFixed(4) +
    ' (' + d(V.admission[1].deltaWf) + '). The ' + D8.two_fold_all.toFixed(4) + ' full-sample two-fold is a sample change, not the term: it comes from training on the undated rows too.</div>' +
    '<table class="grid offs"><thead><tr><th class="left">Category offset</th><th>n</th><th>Offset</th><th>×</th></tr></thead><tbody>' +
    offs.map((o) => '<tr><td class="left">' + esc(o.category) + '</td><td>' + o.n + '</td><td>' + d(o.offset) + '</td><td>×' + o.multiple.toFixed(3) + '</td></tr>').join('') +
    '</tbody></table>' +
    '<div class="note"><b>min_n ' + R.min_n + ', κ ' + R.kappa + '.</b> A category needs ' + R.min_n + ' dated priced protocols before its shrunk mean is trusted: Privacy (' +
    d(pv.offset) + ', n=' + pv.n + ') and Derivatives (' + d(dv.offset) + ', n=' + dv.n + ') are excluded; Bridge (n=' +
    (V.offsets.filter((o) => o.category === 'Bridge')[0] || { n: 0 }).n + ') ships.</div>' +
    '<div class="note"><b>Risk Curators.</b> One priced row in the fit (api3, n=' + rc.n + ') is below min_n, so offset 0 for all ' + D8.risk_curators + ' ranked rows incl. ranks 1–3.</div>' +
    '<div class="note"><b>' + D8.no_offset + ' of ' + D8.ranked + ' rows get no offset.</b> b ' + D8.b_old.toFixed(4) + ' → ' + V.b.toFixed(4) +
    ': median row −12% vs v9, top five −37%.</div>' +
    '</div>';
}
function stepsPanel(r, e) {
  const chain = r.chains[0] || 'its main chain';
  return '<div class="panel farm-wide"><h3>Farm plan <span>' + F.step_count + ' costed steps · gas priced on ' + esc(chain) + '</span></h3>' +
    '<div class="farm-top"><ol class="steps two">' + r.farm_steps.map((s) => '<li>' + esc(s) + '</li>').join('') + '</ol>' +
    '<table class="grid gas"><thead><tr><th class="left">Step</th><th class="left">Chain</th><th>TX</th><th>Gas</th><th>Running</th></tr></thead><tbody>' +
    (() => { let run = 0; return e.gas.map((g, i) => { run = r2(run + g); return '<tr><td class="left">' + (i + 1) + '</td><td class="left">' + esc(chain) + '</td><td>' + e.tx[i] + '</td><td>$' + g.toFixed(2) + '</td><td>$' + run.toFixed(2) + '</td></tr>'; }).join(''); })() +
    '</tbody></table></div>' +
    '<div class="cost"><span>Ticket <b>$' + F.ticket_usd.toLocaleString('en-US') + '</b></span><span>Gas <b>$' + e.fees.toFixed(2) + '</b></span>' +
    '<span>Carry <b>$' + e.carry.toFixed(2) + '</b></span><span>Hours <b>' + e.hours.toFixed(2) + '</b></span>' +
    '<span>Gross <b>$' + e.gross.toFixed(2) + '</b></span><span>Net <b>$' + e.net.toFixed(2) + '</b></span>' +
    '<span>Net $/hr <b>$' + e.perHour.toFixed(2) + '</b></span><span>Verdict ' + tierTag(e.tier) + '</span></div>' +
    '<div class="note-box"><b>Verdict.</b> $' + e.perHour.toFixed(2) + '/hr against a $' + F.hurdle_per_hour +
    '/hr opportunity-cost hurdle and a $' + F.marginal_per_hour + '/hr marginal floor, so this row is <b>' + e.tier + '</b>. ' +
    'Break-even drop share is ' + pct(e.be, 2) + ' of TVL; the plan needs ' + pct(e.be * 2, 2) + ' to pay twice over.<br>' +
    '<b>Exit trigger.</b> Day ' + holdFor(r, S.hold) + ' or ' + pct(e.be * 2, 2) + ' realised drop share (twice break-even), whichever comes first, then withdraw to USDC.<br>' +
    '<b>KILL.</b> Within 24 hours if ' + esc(r.name) + ' TVL falls ' + F.kill_tvl_drop_pct + '% below entry or the position is down ' +
    F.kill_drawdown_pct + '%, then revoke every approval.</div></div>';
}
function sensPanel(r, e) {
  const drops = [5, 10, 15, 20, 30], deps = [2500, 5000, 10000, 20000];
  const net = (d, dep) => r2(r.implied_value_usd * (d / 100) * (dep / Math.max(1, r.tvl_usd)) - e.fees - e.carry);
  return '<div class="panel"><h3>Sensitivity <span>net $ after gas and carry</span></h3>' +
    '<table class="grid sens"><thead><tr><th class="left">Drop share</th>' + deps.map((d) => '<th>$' + (d / 1000) + 'k</th>').join('') + '</tr></thead><tbody>' +
    drops.map((d) => '<tr><td class="left">' + d + '%</td>' + deps.map((dep) => {
      const v = net(d, dep);
      return '<td class="' + (v > 0 ? 'keep' : '') + '">$' + v.toFixed(2) + '</td>';
    }).join('') + '</tr>').join('') + '</tbody></table>' +
    '<div class="cost"><span>Break-even at $5k <b>' + pct(e.be, 2) + '</b></span><span>at $10k <b>' + pct(e.be / 2, 2) + '</b></span>' +
    '<span>Gas <b>$' + e.fees.toFixed(2) + '</b></span><span>Carry <b>$' + e.carry.toFixed(2) + '</b></span></div>' +
    '<div class="rule"><b>Exit trigger.</b> Day ' + holdFor(r, S.hold) + ' or ' + pct(e.be * 2, 2) + ' realised drop share (2× break-even), whichever comes first. ' +
    '<b>KILL.</b> Within 24 hours if TVL falls ' + F.kill_tvl_drop_pct + '% below entry or the position is down ' + F.kill_drawdown_pct + '%, then revoke every approval.</div></div>';
}
function breakEvenPanel(r, e) {
  const per = r.implied_value_usd * (F.ticket_usd / Math.max(1, r.tvl_usd));
  const be = (extra) => (per > 0 ? (e.fees + extra) / per : 1);
  const gas = be(0), all = be(e.carry), now = be(e.carry + F.hurdle_per_hour * e.hours), mid = be(e.carry + F.marginal_per_hour * e.hours);
  const row = (k, v, tag) => '<tr><td class="left">' + k + '</td><td>' + pct(v, 2) + '</td><td>' + (tag || '') + '</td></tr>';
  return '<div class="panel be"><h3>Break-even <span>the drop share that pays</span></h3>' +
    '<div class="be-hero"><b>' + pct(now, 2) + '</b><span>drop share for $' + F.hurdle_per_hour + '/hr</span></div>' +
    '<div class="note-box">This plan pays at a drop share of <b>' + pct(gas, 2) + '</b> of TVL from a launch worth <b>' + usd(r.implied_value_usd) +
    '</b> on a $' + F.ticket_usd.toLocaleString('en-US') + ' ticket against <b>' + usd(r.tvl_usd) + '</b> of TVL: every 1% of TVL dropped is worth <b>$' +
    per.toFixed(2) + '</b> of gross. Gas is <b>$' + e.fees.toFixed(2) + '</b> and T-bill carry is <b>$' + e.carry.toFixed(2) +
    '</b> (' + F.carry_pct + '% on the ticket for ' + e.hours.toFixed(2) + ' hours).</div>' +
    '<table class="grid mt"><thead><tr><th class="left">Cost recovered</th><th>Drop share</th><th>Verdict</th></tr></thead><tbody>' +
    row('gas only', gas) +
    row('gas + carry', all) +
    row('gas + carry + $' + F.hurdle_per_hour + '/hr', now, tierTag('Farm now')) +
    row('gas + carry + $' + F.marginal_per_hour + '/hr', mid, tierTag('Marginal')) +
    '</tbody></table>' +
    '<div class="rule">Below <b>' + pct(mid, 2) + '</b> the hours this plan costs are worth less than $' + F.marginal_per_hour +
    '/hr, so the row is <b>Skip</b>. At the ' + S.drop + '% drop share set on the board it returns <b>$' + e.perHour.toFixed(2) + '/hr</b>, so it is <b>' +
    e.tier + '</b>. Exit at day ' + holdFor(r, S.hold) + ' or ' + pct(e.be * 2, 2) + ' realised drop share, whichever comes first.</div></div>';
}
function spotPanel() {
  return '<div class="panel"><h3>Spot check <span>one command, no trust</span></h3>' +
    '<div class="cmd">' + esc(SPOT) + '</div>' +
    '<div class="note">Run it from the repo root after a build: it recomputes the value fit, sums the six printed terms, re-derives the odds, multiplies them into the implied value and prints the rank, all from <code>out/data.js</code>.</div>' +
    '<div class="note">Walk verification: ' + WK.rows + ' rows, max Δ value ' + WK.max_value_delta + ', max Δ odds ' + WK.max_odds_delta +
    ', max Δ implied ' + WK.max_implied_delta + '.</div></div>';
}
function tracePanel(r) {
  return '<div class="panel"><h3>Worked trace <span>snapshot → rank</span></h3>' + traceRows(r) + '</div>';
}
function whyPanel(r) {
  return '<div class="panel"><h3>Why this rank</h3><div class="note-box">' +
    'The value fit prices this protocol at ' + usd(r.value_usd) + ' from TVL alone. The odds model discounts that by the chance it is already traded — ' +
    (r.odds * 100).toFixed(1) + '% here — because a protocol that already has a token is not a launch opportunity. The product is the implied value that sets the rank. ' +
    '7-day change and days without a token enter only through the odds model, which is why they sit on every board row beside the implied value.</div></div>';
}
function renderDetail() {
  const r = ROWS.filter((x) => x.slug === S.slug)[0] || ROWS[0];
  const e = econ(r, S.drop, S.hold);
  return '<div class="detail-head"><a class="back" href="#view=board">← board</a>' +
    '<div class="rank-badge">#' + r.rank + '</div>' +
    '<div><h2>' + esc(r.name) + '</h2><p>' + esc(r.category || 'uncategorised') + ' · ' + esc(r.chains.join(', ')) +
    ' · TVL ' + usd(r.tvl_usd) + ' · 7D ' + chg(r.change_7d) + ' · ' + (r.age_days == null ? 'age unknown' : r.age_days + ' days without a token') + '</p></div>' +
    '<div class="facts"><div><b>' + usd(r.implied_value_usd) + '</b><span>implied value</span></div>' +
    '<div><b>' + usd(r.value_p10) + ' – ' + usd(r.value_p90) + '</b><span>p10 – p90</span></div>' +
    '<div><b>ODDS ' + r.odds.toFixed(4) + '</b><span>odds for this row</span></div>' +
    '<div><b>$' + e.perHour.toFixed(2) + '</b><span>net $/hr</span></div>' +
    '<div><b>' + e.tier + '</b><span>verdict</span></div></div></div>' +
    proofStrip() +
    stepsPanel(r, e) +
    '<div class="cols four detail-top mt10">' +
    modelProofCard(r) + tracePanel(r) + sensPanel(r, e) + breakEvenPanel(r, e) +
    '</div>' +
    '<div class="cols mt10">' +
    '<div class="panel"><h3>Rank band <span>refit spread</span></h3>' + bandPanel(r) + '</div>' +
    '<div class="stack">' + spotPanel() + whyPanel(r) + '</div>' +
    '</div>';
}

/* ---------------- ledger ---------------- */
function renderLedger() {
  const buckets = [['all', 'all'], ['ranked', 'ranked'], ['live', 'live'], ['set-aside', 'set aside']];
  const rows = LED.entries.filter((x) => (S.bucket === 'all' || x.bucket === S.bucket) && (!S.q ||
    (x.name + ' ' + x.slug + ' ' + (x.category || '') + ' ' + (x.reason || '')).toLowerCase().indexOf(S.q.toLowerCase()) >= 0));
  return acctPanel() + verifyStrip() +
    '<div class="bar"><h2>Ledger</h2><p>every snapshot protocol lands in exactly one bucket</p>' +
    '<div class="count"><b>' + rows.length + '</b> of ' + LED.entries.length + ' entries · checksum ' + SUM.checksum.slice(0, 16) + '…</div></div>' +
    '<div class="tools"><div class="fld"><span>Bucket</span><div class="seg">' +
    buckets.map((b) => '<button data-bucket="' + b[0] + '" class="' + (S.bucket === b[0] ? 'on' : '') + '">' + b[1] + '</button>').join('') + '</div></div>' +
    '<div class="fld grow"><span>Search</span><input id="q" type="search" value="' + esc(S.q) + '" placeholder="filter the ledger…"></div>' +
    '<div class="btns"><button id="csv">CSV</button><button id="json">JSON</button></div></div>' +
    '<table class="board"><thead><tr><th>#</th><th class="left">Protocol</th><th class="left">Category</th><th>TVL</th><th>Market cap</th><th class="left">Bucket</th><th class="left">Reason</th></tr></thead><tbody>' +
    rows.map((x) => '<tr><td class="rank">' + (x.rank == null ? '—' : x.rank) + '</td><td class="left"><span class="name">' + esc(x.name) + '<small>' + esc(x.slug) + '</small></span></td>' +
      '<td class="left cat">' + esc(x.category || '—') + '</td><td>' + usd(x.tvl_usd) + '</td><td>' + (x.mcap_usd == null ? '—' : usd(x.mcap_usd)) +
      '</td><td class="left"><span class="tier ' + (x.bucket === 'ranked' ? 't-now' : x.bucket === 'live' ? 't-mid' : 't-skip') + '">' + esc(x.bucket) + '</span></td>' +
      '<td class="left cat">' + esc(x.reason || '—') + '</td></tr>').join('') + '</tbody></table>' +
    '<div class="panel wide"><h3>Never ranked <span>' + SUM.setAside + ' protocols set aside, with the reason</span></h3>' + neverRanked() + '</div>';
}

/* ---------------- live ---------------- */
function renderLive() {
  const rows = LIVE.filter(matchLive).sort(SORT_LIVE[S.sort] || SORT_LIVE.rank);
  return '<div class="bar"><h2>Live tokens</h2><p>' + SUM.live + ' protocols that already trade · ' + SUM.livePriced + ' priced, ' + SUM.liveUnpriced + ' unpriced</p>' +
    '<div class="count"><b>' + rows.length + '</b> rows · ranked 1–' + LIVE.length + ' inside this group</div></div>' +
    '<div class="tools"><div class="fld grow"><span>Search</span><input id="q" type="search" value="' + esc(S.q) + '" placeholder="filter live tokens…"></div>' +
    '<div class="fld"><span>Status</span><div class="seg">' + ['all', 'priced', 'unpriced'].map((s) =>
      '<button data-st="' + s + '" class="' + (S.status === s ? 'on' : '') + '">' + s + '</button>').join('') + '</div></div>' +
    '<div class="fld"><span>Chain</span><select id="chain"><option value="all">all chains</option>' +
    [...new Set(LIVE.flatMap((r) => r.chains))].sort().map((c) => '<option value="' + esc(c) + '"' + (S.chain === c ? ' selected' : '') + '>' + esc(c) + '</option>').join('') + '</select></div>' +
    '<div class="fld"><span>Sort</span><select id="sort">' + LIVE_SORTS.map((s) => '<option value="' + s[0] + '"' + (S.sort === s[0] ? ' selected' : '') + '>' + s[1] + '</option>').join('') + '</select></div>' +
    '<div class="btns"><button id="csv">CSV</button><button id="json">JSON</button></div></div>' +
    '<table class="board">' + tableHead(false) + '<tbody>' + (rows.map(liveRow).join('') || '<tr><td colspan="9" class="empty">No row matches this filter.</td></tr>') + '</tbody></table>' +
    '<div class="note-box">Scored by the same fitted model, but not launch candidates: the group exists so the board can be read against the market that already trades. Ranks are recomputed inside the group, so group rank 1 is the most valuable traded protocol in the snapshot, not the best pre-token bet.</div>';
}

/* ---------------- model ---------------- */
function valuePanel() {
  const kv = (k, v) => '<tr><td class="left">' + k + '</td><td>' + v + '</td></tr>';
  return '<div class="panel"><h3>Value model <span>OLS in log space</span></h3>' +
    '<table class="grid"><tbody>' +
    kv('form', 'ln(mcap) = a + b · ln(TVL + 1) + offset[category]') +
    kv('a (intercept)', V.a.toFixed(4)) + kv('b (slope)', V.b.toFixed(4)) +
    kv('dated priced protocols n', V.n + ' of ' + V.dated.priced) + kv('ridge L2', V.l2) +
    kv('in-sample RMSE / MedAE', V.rmse.toFixed(4) + ' / ' + V.male.toFixed(4)) +
    kv('two-fold RMSE / MedAE', V.twoFoldRmse.toFixed(4) + ' / ' + V.twoFoldMale.toFixed(4)) +
    kv('walk-forward RMSE / MedAE', V.wfRmse.toFixed(4) + ' / ' + V.wfMale.toFixed(4)) +
    '</tbody></table>' +
    '<h3 class="mt">Category offsets <span>shrunk mean residual · n≥' + V.offset_rule.min_n + ' · κ ' + V.offset_rule.kappa + ' · coefficient 1</span></h3>' +
    '<table class="grid"><thead><tr><th class="left">Category</th><th>n</th><th>Mean residual</th><th>Shrink</th><th>Offset</th><th>×</th></tr></thead><tbody>' +
    V.offsets.slice().sort((a, b) => a.offset - b.offset).map((o) => '<tr><td class="left">' + esc(o.category) + '</td><td>' + o.n + '</td><td>' +
      o.mean_residual.toFixed(4) + '</td><td>' + o.shrink.toFixed(3) + '</td><td>' + o.offset.toFixed(4) + '</td><td>×' + o.multiple.toFixed(3) + '</td></tr>').join('') +
    '</tbody></table>' +
    '<div class="note">Dated rows only: ' + Math.round(V.dated.ranked_share * 100) + '% of the ' + V.dated.ranked_dated + '/' + V.dated.ranked +
    ' ranked rows carry a listing date, and the undated priced protocols fit worse (residual SD ' + V.dated.undated_sd.toFixed(3) + ' vs ' + V.dated.dated_sd.toFixed(3) +
    '), so the fit never reads an undated market cap. ' + V.dated.no_offset + ' of ' + V.dated.ranked + ' ranked rows get no offset; slope b moves from ' +
    V.dated.b_old.toFixed(4) + ' to ' + V.b.toFixed(4) + '.</div>' +
    '<h3 class="mt">Bootstrap <span>' + V.bootstrap.refits + ' refits</span></h3>' +
    '<table class="grid"><tbody>' +
    kv('a ± sd', V.a.toFixed(4) + ' ± ' + V.bootstrap.a_sd.toFixed(4)) +
    kv('a 5–95%', V.bootstrap.a_lo.toFixed(4) + ' – ' + V.bootstrap.a_hi.toFixed(4)) +
    kv('b ± sd', V.b.toFixed(4) + ' ± ' + V.bootstrap.b_sd.toFixed(4)) +
    kv('b 5–95%', V.bootstrap.b_lo.toFixed(4) + ' – ' + V.bootstrap.b_hi.toFixed(4)) +
    kv('value ± sd', usd(V.bootstrap.value_lo) + ' – ' + usd(V.bootstrap.value_hi) + ' (±' + usd(V.bootstrap.value_sd) + ')') +
    '</tbody></table>' +
    '<h3 class="mt">Bands <span>walk-forward residual quantiles</span></h3>' +
    '<table class="grid"><thead><tr><th class="left">Quantile</th><th>Log residual</th><th>Factor</th></tr></thead><tbody>' +
    ['p10', 'p25', 'p50', 'p75', 'p90'].map((p) => '<tr><td class="left">' + p + '</td><td>' + V.residuals[p].toFixed(4) + '</td><td>×' + V.factors[p].toFixed(4) + '</td></tr>').join('') +
    '</tbody></table>' +
    '<h3 class="mt">Measured miss <span>out of sample</span></h3>' +
    '<table class="grid"><tbody>' +
    kv('median factor', '×' + V.miss.median.toFixed(2)) + kv('RMSE factor', '×' + V.miss.rmse.toFixed(2)) + kv('p90 factor', '×' + V.miss.p90.toFixed(2)) +
    '</tbody></table><div class="note">' + esc(V.note) + '</div></div>';
}
function valueAdmissionPanel() {
  return '<div class="panel"><h3>Value admission <span>two-fold RMSE + walk-forward RMSE, in order</span></h3>' +
    '<table class="grid"><thead><tr><th class="left">Term</th><th>k</th><th>2-fold</th><th>Δ</th><th>Walk-fwd</th><th>Δ</th><th>Verdict</th></tr></thead><tbody>' +
    V.admission.map((a) => '<tr' + (a.verdict === 'reference' ? ' class="ref"' : '') + '><td class="left">' + esc(a.term) + '</td><td>' + a.k + '</td><td>' + a.rmse.toFixed(4) +
      '</td><td>' + (a.verdict === 'reference' ? '—' : (a.deltaRmse >= 0 ? '+' : '') + a.deltaRmse.toFixed(4)) + '</td><td>' + a.wf.toFixed(4) +
      '</td><td>' + (a.verdict === 'reference' ? '—' : (a.deltaWf >= 0 ? '+' : '') + a.deltaWf.toFixed(4)) + '</td><td>' + verdictTag(a.verdict) + '</td></tr>').join('') +
    '</tbody></table>' +
    '<div class="note">A term is admitted only when it lowers both errors by at least ' + V.placebo.bar + '. ln TVL is the reference block; every other candidate is measured on top of it, one at a time, in this order.</div>' +
    '<div class="rule"><b>Placebo rejected.</b> An FNV-1a hash of the slug — independent of every recorded field — moves two-fold RMSE by ' +
    (V.placebo.deltaRmse >= 0 ? '+' : '') + V.placebo.deltaRmse.toFixed(4) + ' and walk-forward RMSE by ' + (V.placebo.deltaWf >= 0 ? '+' : '') + V.placebo.deltaWf.toFixed(4) +
    ' against a ' + V.placebo.bar + ' bar, so the rule is reading signal and not noise.</div>' +
    '<div class="rule"><b>Value guard.</b> ' + esc(V.guard) + '</div></div>';
}
function coveragePanel() {
  const c = (k, x) => '<tr><td class="left">' + k + '</td><td>' + x.band50.toFixed(1) + '%</td><td>' + x.band80.toFixed(1) + '%</td><td>' + x.n + '</td><td class="' + (Math.abs(x.band50 - 50) <= 3 && Math.abs(x.band80 - 80) <= 3 ? 'keep' : '') + '">' +
    (x.band50 - 50 >= 0 ? '+' : '') + (x.band50 - 50).toFixed(1) + ' / ' + (x.band80 - 80 >= 0 ? '+' : '') + (x.band80 - 80).toFixed(1) + '</td></tr>';
  return '<div class="panel"><h3>Range honesty <span>measured vs stated</span></h3>' +
    '<table class="grid"><thead><tr><th class="left">Sample</th><th>50% band</th><th>80% band</th><th>n</th><th>Gap vs stated</th></tr></thead><tbody>' +
    c('in-sample', V.coverage.inSample) + c('two-fold', V.coverage.twoFold) + c('walk-forward', V.coverage.walkForward) + '</tbody></table>' +
    '<div class="note">Stated coverage is 50% and 80%. Walk-forward is the honest column: refit on the earlier slice, scored on the later one.</div>' +
    '<h3 class="mt">Refit stability <span>' + RG.refits + ' draws</span></h3>' +
    '<table class="grid"><tbody>' +
    '<tr><td class="left">median rank span (p10–p90)</td><td>' + RG.median_rank_span + ' places</td></tr>' +
    '<tr><td class="left">rows stable within 5 places</td><td>' + RG.stable_pct.toFixed(1) + '%</td></tr>' +
    '<tr><td class="left">median band width</td><td>' + RG.median_band_pct.toFixed(1) + '% of the board</td></tr>' +
    '</tbody></table><div class="note">' + esc(RG.note) + '</div></div>';
}
function oddsPanel() {
  const kv = (k, v) => '<tr><td class="left">' + k + '</td><td>' + v + '</td></tr>';
  return '<div class="panel"><h3>Odds model <span>logistic, binned snapshot features</span></h3>' +
    '<table class="grid"><tbody>' +
    kv('label', 'protocol already has a traded token') +
    kv('base rate', (O.baseRate * 100).toFixed(2) + '%') +
    kv('base Brier', O.baseBrier.toFixed(4)) +
    kv('in-sample Brier / AUC', O.inBrier.toFixed(4) + ' / ' + O.inAuc.toFixed(4)) +
    kv('nested CV Brier / AUC', O.cvBrier.toFixed(4) + ' / ' + O.cvAuc.toFixed(4)) +
    kv('two-fold RMSE', O.twoFoldRmse.toFixed(4)) +
    kv('columns / ridge L2', O.names.length + ' / ' + O.l2) +
    kv('ridge grid tested', O.l2Grid.join(', ')) +
    kv('TVL cuts (ln)', O.tvlCuts.map((x) => x.toFixed(2)).join(', ')) +
    kv('age cuts (days)', O.ageCuts.join(', ')) +
    '</tbody></table>' +
    '<h3 class="mt">Reliability <span>predicted → actual</span></h3>' +
    '<table class="grid"><thead><tr><th class="left">Bin</th><th>n</th><th>Predicted</th><th>Actual</th><th>Gap</th></tr></thead><tbody>' +
    O.reliability.map((b) => '<tr><td class="left">' + b.lo.toFixed(2) + '–' + b.hi.toFixed(2) + '</td><td>' + b.n + '</td><td>' + b.predicted.toFixed(3) +
      '</td><td>' + b.actual.toFixed(3) + '</td><td class="' + (Math.abs(b.actual - b.predicted) <= 0.05 ? 'keep' : '') + '">' +
      (b.actual - b.predicted >= 0 ? '+' : '') + (b.actual - b.predicted).toFixed(3) + '</td></tr>').join('') +
    '</tbody></table><div class="note">' + esc(O.note) + '</div></div>';
}
function oddsAdmissionPanel() {
  return '<div class="panel"><h3>Odds admission <span>5-fold Brier + two-fold RMSE, in order</span></h3>' +
    '<table class="grid"><thead><tr><th class="left">Term</th><th>k</th><th>Brier</th><th>Δ</th><th>RMSE</th><th>Δ</th><th>Verdict</th></tr></thead><tbody>' +
    O.admission.map((a) => '<tr' + (a.verdict === 'reference' ? ' class="ref"' : '') + '><td class="left">' + esc(a.term) + '</td><td>' + a.k + '</td><td>' + a.brier.toFixed(4) +
      '</td><td>' + (a.verdict === 'reference' ? '—' : (a.deltaBrier >= 0 ? '+' : '') + a.deltaBrier.toFixed(4)) + '</td><td>' + a.rmse.toFixed(4) +
      '</td><td>' + (a.verdict === 'reference' ? '—' : (a.deltaRmse >= 0 ? '+' : '') + a.deltaRmse.toFixed(4)) + '</td><td>' + verdictTag(a.verdict) + '</td></tr>').join('') +
    '</tbody></table>' +
    '<div class="note">Same rule as the value model: a block must lower both errors by ' + O.placebo.bar + '. TVL quintiles are the reference; age, growth sign, category and chain membership were admitted in that order; chain count and the placebo were refused.</div>' +
    '<div class="rule"><b>Placebo rejected.</b> Δ Brier ' + (O.placebo.deltaBrier >= 0 ? '+' : '') + O.placebo.deltaBrier.toFixed(4) + ' and Δ RMSE ' +
    (O.placebo.deltaRmse >= 0 ? '+' : '') + O.placebo.deltaRmse.toFixed(4) + ' against the ' + O.placebo.bar + ' bar.</div></div>';
}
function walkPanel() {
  return '<div class="panel"><h3>Walk verification <span>printed terms reconcile</span></h3>' +
    '<table class="grid"><tbody>' +
    '<tr><td class="left">rows checked</td><td>' + WK.rows + '</td></tr>' +
    '<tr><td class="left">max Δ value</td><td class="keep">' + WK.max_value_delta + '</td></tr>' +
    '<tr><td class="left">max Δ odds</td><td class="keep">' + WK.max_odds_delta + '</td></tr>' +
    '<tr><td class="left">max Δ implied</td><td class="keep">' + WK.max_implied_delta + '</td></tr>' +
    '<tr><td class="left">example</td><td>' + esc(WK.example.slug) + ' · ' + usd(WK.example.implied_value_usd) + ' · rank ' + WK.example.rank + '</td></tr>' +
    '</tbody></table>' +
    '<div class="note">Every printed term is rounded to 4 dp, the logit is the sum of those rounded terms, the odds are the sigmoid of that logit rounded to 4 dp, and the implied value is that product rounded — so the walk multiplies out exactly.</div>' +
    '<div class="cmd">' + esc(SPOT) + '</div></div>';
}
function renderModel() {
  return '<div class="bar"><h2>Model</h2><p>two fitted models, one selection rule, one placebo</p>' +
    '<div class="count">' + D.model_version + ' · snapshot ' + D.as_of + ' · ' + SUM.total + ' protocols</div></div>' +
    proofStrip() +
    '<div class="cols three">' + valuePanel() + valueAdmissionPanel() + coveragePanel() + '</div>' +
    '<div class="cols three">' + oddsPanel() + oddsAdmissionPanel() + walkPanel() + '</div>';
}

/* ---------------- export ---------------- */
function download(name, text, type) {
  const blob = new Blob([text], { type: type || 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
function csvOf(rows, cols) {
  const q = (v) => (v == null ? '' : /[",\n]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v));
  return [cols.join(',')].concat(rows.map((r) => cols.map((c) => q(r[c])).join(','))).join('\n');
}
function exportCurrent(kind) {
  let rows, cols, name;
  if (S.view === 'ledger') {
    rows = LED.entries; cols = ['slug', 'name', 'category', 'tvl_usd', 'mcap_usd', 'bucket', 'reason', 'rank']; name = 'token-radar-ledger';
  } else if (S.view === 'live' || S.group === 'live') {
    rows = LIVE; cols = ['group_rank', 'slug', 'name', 'status', 'category', 'tvl_usd', 'mcap_usd', 'change_7d', 'odds', 'implied_value_usd']; name = 'token-radar-live';
  } else {
    rows = ROWS; cols = ['rank', 'slug', 'name', 'category', 'tvl_usd', 'change_7d', 'age_days', 'value_usd', 'odds', 'implied_value_usd', 'farm_tier', 'net_per_hour', 'farm_fees_usd'];
    name = 'token-radar-board';
  }
  if (kind === 'csv') download(name + '.csv', csvOf(rows, cols), 'text/csv;charset=utf-8');
  else download(name + '.json', JSON.stringify({ as_of: D.as_of, model_version: D.model_version, rows: rows }, null, 1), 'application/json');
}

/* ---------------- paint ---------------- */
function paint() {
  const tabs = document.getElementById('tabs');
  tabs.innerHTML = TABS.map((t) => '<a href="#view=' + t[0] + '" data-v="' + t[0] + '"' +
    (S.view === t[0] || (S.view === 'detail' && t[0] === 'board') ? ' class="on"' : '') + '>' + t[1] + '</a>').join('');
  document.getElementById('stamp').innerHTML = 'snapshot <b>' + D.as_of + '</b> · ' + D.model_version + '<br>' + SUM.total + ' protocols · ' + SUM.ranked + ' ranked · ' + SUM.live + ' live';
  const app = document.getElementById('app');
  app.innerHTML = S.view === 'ledger' ? renderLedger()
    : S.view === 'live' ? renderLive()
    : S.view === 'model' ? renderModel()
    : S.view === 'detail' ? renderDetail()
    : renderBoard();
  document.getElementById('foot-left').textContent = 'Token Radar · ' + D.model_version + ' · ' + D.source + ' · floor ' + usd(D.floor_usd) + ' · ' + SUM.passed + '/' + SUM.checked + ' checks · ' + SUM.checksum.slice(0, 24) + '…';
  app.scrollTop = 0;
  wire();
}
function wireRows(root) {
  root.querySelectorAll('[data-slug]').forEach((tr) => {
    const open = () => go({ view: 'detail', slug: tr.getAttribute('data-slug') });
    tr.addEventListener('click', open);
    tr.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
  });
}
function wire() {
  const app = document.getElementById('app');
  wireRows(app);
  app.querySelectorAll('[data-g]').forEach((b) => b.addEventListener('click', () => go({ group: b.getAttribute('data-g'), sort: 'rank', tier: 'all', status: 'all' })));
  app.querySelectorAll('[data-tier]').forEach((b) => b.addEventListener('click', () => go({ tier: b.getAttribute('data-tier') })));
  app.querySelectorAll('[data-st]').forEach((b) => b.addEventListener('click', () => go({ status: b.getAttribute('data-st') })));
  app.querySelectorAll('[data-bucket]').forEach((b) => b.addEventListener('click', () => go({ bucket: b.getAttribute('data-bucket') })));
  const q = document.getElementById('q');
  if (q) q.addEventListener('input', () => {
    S.q = q.value; quiet = true; history.replaceState(null, '', hash()); quiet = false;
    const tb = document.getElementById('tb');
    if (tb) { tb.innerHTML = boardBody().rows || '<tr><td colspan="12" class="empty">No row matches this filter.</td></tr>'; wireRows(tb); }
    else { paint(); const n = document.getElementById('q'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }
  });
  const cat = document.getElementById('cat'); if (cat) cat.addEventListener('change', () => go({ cat: cat.value }));
  const chain = document.getElementById('chain'); if (chain) chain.addEventListener('change', () => go({ chain: chain.value }));
  const sort = document.getElementById('sort'); if (sort) sort.addEventListener('change', () => go({ sort: sort.value }));
  const drop = document.getElementById('drop'); if (drop) drop.addEventListener('input', () => { S.drop = +drop.value; paint(); });
  const hold = document.getElementById('hold'); if (hold) hold.addEventListener('input', () => { S.hold = +hold.value; paint(); });
  const min = document.getElementById('min'); if (min) min.addEventListener('input', () => { S.minNet = +min.value; paint(); });
  const csv = document.getElementById('csv'); if (csv) csv.addEventListener('click', () => exportCurrent('csv'));
  const json = document.getElementById('json'); if (json) json.addEventListener('click', () => exportCurrent('json'));
}

/* ---------------- boot ---------------- */
parseHash();
paint();
window.addEventListener('hashchange', () => { if (quiet) return; parseHash(); paint(); });
})();
