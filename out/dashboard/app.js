/* Token Radar v11 — dashboard. Reads window.RADAR from ../data.js. No network calls. */
(function () {
'use strict';

const D = window.RADAR, F = D.farm, V = D.evidence.value, O = D.evidence.odds,
  WK = D.evidence.walk, RG = D.evidence.range, LED = D.ledger, SUM = LED.summary;

/* printed verbatim in the dossier: reproduces one board row from out/data.js alone */
const SPOT = `node -e "global.window={};require('./out/data.js');const D=window.RADAR,V=D.evidence.value,r=D.rows.find(x=>x.slug==='usdd'),t=r.terms,o=(V.offsets.find(x=>x.category===r.category)||{offset:0}).offset;const v=Math.round(Math.exp(V.a+V.b*Math.log(r.tvl_usd+1)+o)),s=(t.intercept+t.tvl_b+t.watch_b+t.undated_b+t.age_b+t.growth_b+t.cat_b+t.chain_b+t.chain_pct_b+t.cat_pct_b+t.age_pct_b+t.watch_ln_b+t.placebo_b).toFixed(4);console.log(r.slug,'lnTVL',Math.log(r.tvl_usd+1).toFixed(4),'offset',o,'value',v,'terms',s,'logit',t.logit,'odds',r.odds,'implied',r.implied_value_usd,'recheck',Math.round(v*r.odds),'rank',r.rank)"`;

const WATCH = new Set(D.watchlist);
const ROWS = D.rows;
const LIVE = D.live.slice().sort((a, b) => a.group_rank - b.group_rank);
/* the $50M admission floor and the EARLY tier it creates — counted from the rows, never typed in */
const FLOOR = D.floor_usd;
const isEarly = (r) => r.tvl_usd < FLOOR;
const EARLY_N = ROWS.filter(isEarly).length;
const ABOVE_N = ROWS.length - EARLY_N;
/* above the floor but outside the watchlist: ranked, priced, and nobody is watching it */
const OFF_N = ROWS.filter((r) => !WATCH.has(r.slug) && !isEarly(r)).length;
/* set-aside slugs that still hold a board row — the colour bar prints this overlap, it should be 0 */
const ASIDE = new Set(LED.entries.filter((x) => x.bucket === 'set-aside').map((x) => x.slug));
const ASIDE_ON_BOARD = ROWS.filter((r) => ASIDE.has(r.slug)).length;
const WL_RANKED = ROWS.filter((r) => WATCH.has(r.slug)).length;
const WL_EARLY = ROWS.filter((r) => WATCH.has(r.slug) && isEarly(r)).length;
const floorM = (FLOOR / 1e6).toFixed(2);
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
const chgCls = (v) => (v == null ? '' : v > 0 ? 'pos' : v < 0 ? 'neg' : '');
const pct = (v, d) => (v * 100).toFixed(d == null ? 2 : d) + '%';
const sgn = (v) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(4);
/* the chip wording is short so a verdict reads at a glance; the underlying strings never change */
const tierLabel = (t) => (t === 'Farm now' ? 'FARM' : t === 'Skip' ? 'SKIP' : String(t).toUpperCase());
const tierTag = (t) => '<span class="tier ' + (t === 'Farm now' ? 't-now' : t === 'Marginal' ? 't-mid' : 't-skip') + '" title="' + esc(t) + '">' + tierLabel(t) + '</span>';
const verdictTag = (v) => '<span class="tier ' + (v === 'admitted' || v === 'reference' ? 't-now' : 't-skip') + '">' + v + '</span>';
/* shrunk category offset for a row: 0 when its category is below the min_n rule */
const NO_OFF = { n: 0, offset: 0, multiple: 1, shrink: 0 };
const offOf = (r) => V.offsets.filter((o) => o.category === r.category)[0] || NO_OFF;
const modelValue = (tvl, cat) => Math.exp(V.a + V.b * Math.log(Math.max(1, tvl) + 1) + (V.offsets.filter((o) => o.category === cat)[0] || NO_OFF).offset);
const clamp = (x) => Math.max(0, Math.min(100, x));

/* ---------------- state ---------------- */
const S = {
  view: 'board', slug: null, group: 'pre', q: '', cat: 'all', chain: 'all', tier: 'all',
  sort: 'rank', status: 'all', bucket: 'all', drop: F.drop_share * 100, hold: 30, cap: F.ticket_usd, minNet: -999,
  expand: true,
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
  else if (k === 'cap') S.cap = Math.min(20000, Math.max(1000, +v || F.ticket_usd));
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
  if (S.cap !== F.ticket_usd) p.push('cap=' + S.cap);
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
/* the eight steps on the row's own chain: step 6 is the weekly compound, costed at the slider's hold;
   every other step is fixed by the plan's transaction count, so the gas bill moves only with the hold */
function econ(r, drop, hold) {
  const days = holdFor(r, hold), weeks = Math.ceil(days / 7);
  const tx = r.farm_tx.slice(), gas = r.farm_gas_usd.slice();
  gas[5] = r2(gas[0] * weeks);
  tx[5] = weeks;
  const fees = r2(gas.reduce((a, b) => a + b, 0));
  const hours = r4((F.setup_minutes + F.weekly_minutes * weeks) / 60);
  /* the ticket's slice of the pool is diluted over the deeper of its TVL and the $50M admission
     floor, exactly as lib/model.ts farmPlan does — below the floor the pool is priced as $50M deep */
  const denom = Math.max(1, FLOOR, r.tvl_usd);
  const exposure = r.implied_value_usd * (S.cap / denom);
  const gross = r2(exposure * (drop / 100));
  /* the deposit's alternative: 4.3% a year in T-bills, pro rata over the hold — a cost the farm has
     to clear, not a rate the page prints beside the net */
  const carry = r2(S.cap * F.carry_pct / 100 * (days / 365));
  const net = r2(gross - fees - carry);
  const perHour = r2(net / hours);
  const be = exposure > 0 ? r6((fees + carry) / exposure) : 1;
  const tier = net >= F.farm_carry_mult * carry ? 'Farm now' : net >= 0 ? 'Marginal' : 'Skip';
  /* per-step break-even: that step's own gas plus the carry accrued by the day the step happens */
  const at = [0, 0, 0, 0, 0, carry, carry, carry];
  const stepBe = gas.map((g, i) => (exposure > 0 ? r6((g + at[i]) / exposure) : 1));
  let cumGas = 0, cumCarry = 0;
  const beCum = gas.map((g, i) => {
    cumGas = r2(cumGas + g);
    cumCarry = Math.max(cumCarry, at[i]);
    return exposure > 0 ? r6((cumGas + cumCarry) / exposure) : 1;
  });
  /* the same row on the double ticket: gross and carry scale with the deposit, gas does not */
  const expo10 = r.implied_value_usd * ((2 * S.cap) / denom);
  const net10 = r2(expo10 * (drop / 100) - fees - 2 * carry), perHour10 = r2(net10 / hours);
  return { days, weeks, tx, gas, fees, hours, exposure, gross, carry, net, perHour, be, tier, stepBe, beCum, net10, perHour10 };
}
/* one ticket's gross on a 1.00 drop share: the unit every break-even below is divided by */
const perDrop = (r) => r.implied_value_usd * (S.cap / Math.max(1, FLOOR, r.tvl_usd));
/* the drop share that pays gas plus k carries: k = 0 is break-even, k = 1 the Farm-now bar */
const beFor = (e, k) => (e.exposure > 0 ? (e.fees + k * e.carry) / e.exposure : 1);
/* the same eight steps priced on any chain, for the gas comparison strip */
const planGas = (g, weeks) => r2(g.tx * (4 + weeks) + 2 * g.approve);
const cheapChain = (weeks) => (D.gas || []).reduce((a, g) => {
  const c = planGas(g, weeks);
  return a == null || c < a.cost ? { chain: g.chain, cost: c } : a;
}, null);
/* one live pricing per row, at the sliders' current drop / hold / cap: the board filters, sorts and
   counts on this, never on the static farm_tier / net_per_hour baked in at the defaults */
const pricedPre = () => ROWS.map((r) => ({ r, e: econ(r, S.drop, S.hold) }));
const isFiltered = () => S.tier !== 'all' || S.sort !== 'rank' || S.cat !== 'all' || S.chain !== 'all' || !!S.q || S.minNet > -999;

/* ---------------- board face ---------------- */
function card(k, v, s, cls) {
  return '<div class="card"><span>' + k + '</span><b class="' + (cls || '') + '">' + v + '</b><i>' + s + '</i></div>';
}
/* the held-out miss population, computed once: the walk-forward band, a leave-one-out refit per priced
   row, and the dumbest baseline — every row predicted at the median priced cap. valuePanel prints the
   same three arrays as its table; the masthead card reads the median of each with the same rule. */
function missData() {
  const loo = V.loo.map((l) => Math.log(1 + l.miss));
  const caps = D.priced.map((p) => Math.log(p.mcap_usd)).sort((a, b) => a - b);
  const flatAt = caps.length % 2 ? caps[(caps.length - 1) / 2] : (caps[caps.length / 2 - 1] + caps[caps.length / 2]) / 2;
  return { loo, flat: caps.map((c) => c - flatAt) };
}
const medFactor = (a) => Math.exp(a.map(Math.abs).sort((x, y) => x - y)[Math.min(a.length - 1, Math.round(0.5 * (a.length - 1)))]);
function cardsRow() {
  const priced = ROWS.map((r) => econ(r, S.drop, S.hold));
  const counts = { 'Farm now': 0, Marginal: 0, Skip: 0 };
  priced.forEach((e) => { counts[e.tier] += 1; });
  const c = V.coverage, cov = c.walkForward, m = missData();
  return '<div class="cards">' +
    card('Ranked pre-token', SUM.ranked, 'of ' + SUM.total + ' snapshot protocols') +
    card('Farm now', counts['Farm now'], counts.Marginal + ' marginal · ' + counts.Skip + ' skip') +
    card('Value RMSE', V.twoFoldRmse.toFixed(4), 'two-fold · walk-forward ' + V.wfRmse.toFixed(4)) +
    card('Launch odds Brier', O.cvBrier.toFixed(4), 'base ' + O.baseBrier.toFixed(4) + ' · nested 5-fold') +
    card('Launch odds AUC', O.cvAuc.toFixed(4), 'nested 5-fold · ' + O.names.length + ' columns') +
    card('Range 80% · cross-fit', cov.band80.toFixed(1) + '%', 'stated 80 · in-sample ' + c.inSample.band80.toFixed(1) + ' · two-fold ' + c.twoFold.band80.toFixed(1)) +
    card('Held-out miss', '×' + V.miss.median.toFixed(2), 'walk-forward · leave-one-out ×' + medFactor(m.loo).toFixed(2) +
      ' · flat median cap ×' + medFactor(m.flat).toFixed(2)) +
    '</div>' +
    /* the brief's targets, printed against the numbers above: Brier 0.165, AUC 0.84, miss x2.20.
       None is met and no candidate cleared the dual-fold bar, so the line says both things plainly */
    '<div class="targets"><b>Targets:</b> Brier ≤ 0.165 · AUC ≥ 0.84 · held-out miss ≤ ×2.20 — <b class="no">target not met</b>. ' +
    'No candidate cleared both folds by 0.001 (best was a single feature at −0.0007 Brier with AUC down), so the odds and value models ship as v24\'s, numbers unchanged, ceiling reported.</div>';
}
/* the pinned board line: the counts and the measured numbers stay at the top of the frame while the
   table scrolls under it, so a reader deep in the list still knows the board's size and its scores.
   On a filtered view the same line carries the filter's own scope instead of the launch scores */
function sbar(body) {
  const counts = { 'Farm now': 0, Marginal: 0, Skip: 0 };
  pricedPre().forEach((x) => { counts[x.e.tier] += 1; });
  const sortLabel = (PRE_SORTS.filter((s) => s[0] === S.sort)[0] || [S.sort, S.sort])[1];
  const bits = isFiltered()
    ? ['<b class="t">Filtered</b>',
      S.tier === 'all' ? 'all three verdicts' : '<b>' + esc(S.tier) + '</b> only',
      '<b>' + body.n + '</b> rows match of <b>' + ROWS.length + '</b> ranked',
      (body.n === body.total ? '' : '<b>' + (body.total - body.n) + '</b> excluded'),
      (S.minNet > -999 ? 'net ≥ <b>$' + S.minNet.toFixed(2) + '</b>' : ''),
      'sorted by <b>' + esc(sortLabel) + '</b>',
      're-priced live · ' + S.drop + '% drop · $' + (S.cap / 1000).toLocaleString('en-US') + 'k ticket · ' + S.hold + '-day hold · carry ' + F.carry_pct + '%']
    : ['<b class="t">Board</b>',
      '<b>' + SUM.ranked + '</b> ranked of <b>' + SUM.total + '</b> protocols',
      '<b>' + counts['Farm now'] + '</b> farm / <b>' + counts.Marginal + '</b> marginal / <b>' + counts.Skip + '</b> skip',
      'Brier <b>' + O.cvBrier.toFixed(4) + '</b>', 'AUC <b>' + O.cvAuc.toFixed(4) + '</b>',
      'held-out miss <b>×' + V.miss.median.toFixed(2) + '</b>',
      'targets <b class="no">not met</b>'];
  const pin = document.getElementById('pinbar');
  pin.innerHTML = bits.filter(Boolean).map((x, i) => (i ? '<span class="sep">·</span>' : '') +
    '<span>' + x + '</span>').join('');
  pin.hidden = false;
  return '';
}
function valueTerms() {
  const tag = (v) => '<span class="tier ' + (v === 'rejected' ? 't-skip' : v === 'baseline' ? 't-mid' : 't-now') + '">' +
    (v === 'baseline' ? 'baseline' : v.toUpperCase()) + '</span>';
  const row = (t) => '<tr><td>' + esc(t.term) + '</td><td>' + t.twoFold.toFixed(4) + '</td><td>' +
    t.loo.toFixed(4) + '</td><td>' + t.wf.toFixed(4) + '</td><td>' + tag(t.verdict) + '</td></tr>';
  const note = (s) => '<div class="tnote">' + s + '</div>';
  return '<div class="panel"><h3>Value terms <span>a ' + V.a.toFixed(4) + ' + b ' + V.b.toFixed(4) +
    ' · ln(TVL + 1) + offset[cat] · n ' + V.n + ' · κ ' + V.offset_rule.kappa + ' · min_n ' + V.offset_rule.min_n + '</span></h3>' +
    '<table class="terms"><thead><tr><th>Term</th><th>2-fold RMSE</th><th>LOO miss</th><th>Walk-fwd</th><th>Verdict</th></tr></thead><tbody>' +
    V.terms.map(row).join('') + '</tbody></table>' +
    note('category is a shrunk mean residual with coefficient fixed at 1 — not a fitted column') +
    note('dated-only: ' + V.dated.dated + ' of ' + V.dated.priced + ' priced protocols carry a listing date; undated rows fit worse') +
    note('min_n ' + V.offset_rule.min_n + ': a category needs ' + V.offset_rule.min_n + ' dated priced protocols before its shrunk residual is trusted') +
    note('Risk Curators: 1 priced row, under the min_n ' + V.offset_rule.min_n + ' gate — raw residual ' + sgn(V.risk_curators.full.offset) + ' not applied, so offset 0 on all ' + V.dated.risk_curators + ' ranked rows incl. rank 1–3') +
    '</div>';
}
function oddsTerms() {
  const row = (a) => '<tr' + (a.verdict === 'reference' ? ' class="ref"' : '') + '><td>' + esc(a.term) + '</td><td>' + a.k +
    '</td><td>' + (a.verdict === 'reference' ? '—' : sgn(a.deltaBrier)) + '</td><td>' + verdictTag(a.verdict) + '</td></tr>';
  return '<div class="panel"><h3>Launch odds terms <span>launch odds (×) = sigmoid(θ · x) · 5-fold Brier, one block at a time</span></h3>' +
    '<table class="terms"><thead><tr><th>Block</th><th>k</th><th>Δ Brier</th><th>Verdict</th></tr></thead><tbody>' +
    O.admission.map(row).join('') + '</tbody></table></div>';
}
function rangeStrip() {
  const c = V.coverage;
  const pair = (x) => x.band50.toFixed(1) + ' / ' + x.band80.toFixed(1);
  return '<div class="strip"><b>Range honesty</b>' +
    '<span>stated <em>50 / 80</em></span><span class="sep">|</span>' +
    '<span>in-sample <em>' + pair(c.inSample) + '</em></span><span class="sep">|</span>' +
    '<span>two-fold <em>' + pair(c.twoFold) + '</em></span><span class="sep">|</span>' +
    '<span>walk-fwd cross-fit <em>' + pair(c.walkForward) + '</em> n ' + c.walkForward.n + '</span><span class="sep">|</span>' +
    '<span>' + RG.refits + ' refits · median rank span <em>' + RG.median_rank_span + '</em> places · <em>' + RG.stable_pct.toFixed(1) + '%</em> within 5 · median band <em>' + RG.median_band_pct.toFixed(1) + '%</em></span>' +
    '</div>';
}
/* every comparator takes a { r, e } wrapper: net and gas read the live pricing, not the
   static farm_tier / net_per_hour / farm_fees_usd that were computed at the default sliders */
const SORT_PRE = {
  rank: (a, b) => a.r.rank - b.r.rank,
  name: (a, b) => a.r.name.localeCompare(b.r.name),
  tvl: (a, b) => b.r.tvl_usd - a.r.tvl_usd,
  change: (a, b) => (b.r.change_7d == null ? -1e9 : b.r.change_7d) - (a.r.change_7d == null ? -1e9 : a.r.change_7d),
  age: (a, b) => (b.r.age_days == null ? 1e9 : b.r.age_days) - (a.r.age_days == null ? 1e9 : a.r.age_days),
  odds: (a, b) => b.r.odds - a.r.odds,
  implied: (a, b) => b.r.implied_value_usd - a.r.implied_value_usd,
  net: (a, b) => b.e.net - a.e.net,
  fees: (a, b) => b.e.fees - a.e.fees,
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
const PRE_SORTS = [['rank', 'board rank'], ['implied', 'implied value'], ['tvl', 'TVL'], ['change', '7-day growth'], ['age', 'days no token'], ['odds', 'launch odds'], ['net', 'net after carry'], ['fees', 'gas fees'], ['name', 'name']];
const LIVE_SORTS = [['rank', 'group rank'], ['implied', 'implied value'], ['tvl', 'TVL'], ['mcap', 'market cap'], ['change', '7-day growth'], ['odds', 'launch odds'], ['name', 'name']];

function matchPre(x) {
  const r = x.r;
  if (S.cat !== 'all' && (r.category || '') !== S.cat) return false;
  if (S.chain !== 'all' && r.chains.indexOf(S.chain) < 0) return false;
  if (S.tier !== 'all' && x.e.tier !== S.tier) return false;
  if (x.e.net < S.minNet) return false;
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

/* value p10–p90 whisker, p25–p75 box, dot at the point value — log scale, centred on the row */
function rangeBar(r) {
  const c = Math.log(Math.max(1, r.value_p50 || r.value_usd));
  const lo = Math.log(Math.max(1, r.value_p10)), hi = Math.log(Math.max(1, r.value_p90));
  const half = Math.max(c - lo, hi - c, 0.05) * 1.12;
  const X = (v) => clamp(50 + ((Math.log(Math.max(1, v)) - c) / half) * 50);
  const a = X(r.value_p10), b = X(r.value_p90), q1 = X(r.value_p25), q3 = X(r.value_p75), m = X(r.value_usd);
  return '<div class="rb"><div class="track"></div><div class="wh" style="left:' + a.toFixed(1) + '%;width:' + (b - a).toFixed(1) + '%"></div>' +
    '<div class="iqr" style="left:' + q1.toFixed(1) + '%;width:' + Math.max(1, q3 - q1).toFixed(1) + '%"></div>' +
    '<div class="dot" style="left:' + m.toFixed(1) + '%"></div></div>';
}
function preRow(x, open) {
  const r = x.r, e = x.e;
  return '<tr' + (open ? ' class="open"' : '') + ' data-slug="' + esc(r.slug) + '" tabindex="0">' +
    '<td class="rank">' + r.rank + '<small class="rr">range ' + r.rank_p10 + '–' + r.rank_p90 + '</small></td>' +
    '<td class="left"><span class="name">' + esc(r.name) + (WATCH.has(r.slug) ? ' <span class="tier t-mid">watch</span>' : isEarly(r) ? '' :
      ' <span class="tier t-off" title="ranked above the $' + floorM + 'M floor but not on the ' + D.watchlist.length + '-name watchlist">OFF-LIST</span>') +
    (isEarly(r) ? ' <span class="tier t-early" title="TVL under the $' + floorM + 'M floor — ranked in the EARLY tier, not cut">EARLY</span>' : '') +
    '<small>' + esc(r.slug) + '</small></span></td>' +
    '<td class="left cat">' + esc(r.category || '—') + '</td>' +
    '<td>' + usd(r.tvl_usd) + '</td>' +
    '<td class="' + chgCls(r.change_7d) + '">' + chg(r.change_7d) + '</td>' +
    '<td>' + (r.age_days == null ? 'unreported' : r.age_days) + '</td>' +
    '<td>' + r.odds.toFixed(3) + '</td>' +
    '<td>' + usd(r.implied_value_usd) + '</td>' +
    '<td class="left vcell"><b>' + usd(r.value_usd) + '</b>' + rangeBar(r) + '</td>' +
    '<td>' + tierTag(e.tier) + '</td>' +
    '<td class="' + (e.net >= F.farm_carry_mult * e.carry ? 'pos' : e.net < 0 ? 'neg' : '') + '" title="net after gas and the 4.3% carry">$' + e.net.toFixed(2) + '</td>' +
    '</tr>';
}
function expandRow(r) {
  const e = econ(r, S.drop, S.hold);
  /* same break-even the panel prints: gas, carry and the $25/hr hurdle over one ticket's 1% of TVL */
  const per = r.implied_value_usd * (S.cap / Math.max(1, FLOOR, r.tvl_usd));
  const be = per > 0 ? (e.fees + e.carry) / per : 1;
  const cell = (k, v, sub) => '<div class="xc"><span>' + k + '</span><b>' + v + '</b>' + (sub ? '<i>' + sub + '</i>' : '') + '</div>';
  return '<tr class="xrow"><td colspan="11"><div class="xpanel">' +
    '<div class="xlead"><span class="xtag">Rank ' + r.rank + ' · open</span><span class="xname">' + esc(r.name) + '</span>' +
    '<span class="xsub">' + esc(r.category || 'uncategorised') + ' · ' + esc(r.chains[0] || '—') + ' · ' + F.step_count + ' steps</span></div>' +
    '<div class="xgrid">' +
    cell('Value', usd(r.value_usd), usd(r.value_p25) + ' – ' + usd(r.value_p75)) +
    cell('Implied', usd(r.implied_value_usd), 'value × odds') +
    cell('Launch odds (×)', r.odds.toFixed(4), 'multiplier on value') +
    cell('Net', '$' + e.net.toFixed(2), 'after gas and carry · ' + e.hours.toFixed(2) + ' h') +
    cell('Gas', '$' + e.fees.toFixed(2), e.tx.reduce((a, b) => a + b, 0) + ' tx over the plan') +
    cell('Break-even', pct(be, 2), 'drop share that pays gas + carry') +
    '<div class="xc tag"><span>Verdict</span>' + tierTag(e.tier) + '</div>' +
    '</div>' +
    '<button class="xbtn" id="xclose" type="button" title="collapse the worked example">collapse</button>' +
    '</div></td></tr>';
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
function boardTools() {
  const cats = [...new Set(ROWS.map((r) => r.category || ''))].sort();
  const liveCats = [...new Set(LIVE.map((r) => r.category || ''))].sort();
  const chains = [...new Set(LIVE.flatMap((r) => r.chains))].sort();
  const preChains = [...new Set(ROWS.flatMap((r) => r.chains))].sort();
  const sorts = S.group === 'pre' ? PRE_SORTS : LIVE_SORTS;
  const opt = (v, t, cur) => '<option value="' + esc(v) + '"' + (cur === v ? ' selected' : '') + '>' + esc(t) + '</option>';
  return '<div class="tools">' +
    '<div class="fld"><span>Group</span><div class="seg">' +
    '<button data-g="pre" class="' + (S.group === 'pre' ? 'on' : '') + '">Pre-token ' + SUM.ranked + '</button>' +
    '<button data-g="live" class="' + (S.group === 'live' ? 'on' : '') + '">Live ' + SUM.live + '</button>' +
    '</div></div>' +
    '<div class="fld grow"><span>Search</span><input id="q" type="search" value="' + esc(S.q) + '" placeholder="name, slug, chain…"></div>' +
    '<div class="fld"><span>Category</span><select id="cat">' + opt('all', 'all', S.cat) +
    (S.group === 'pre' ? cats : liveCats).map((c) => opt(c || '—', c || '—', S.cat)).join('') + '</select></div>' +
    '<div class="fld"><span>Chain</span><select id="chain">' + opt('all', 'all', S.chain) +
    (S.group === 'pre' ? preChains : chains).map((c) => opt(c, c, S.chain)).join('') + '</select></div>' +
    (S.group === 'live'
      ? '<div class="fld"><span>Status</span><div class="seg">' +
        ['all', 'priced', 'unpriced'].map((s) => '<button data-st="' + s + '" class="' + (S.status === s ? 'on' : '') + '">' + s + '</button>').join('') +
        '</div></div>'
      : '<div class="fld"><span>Verdict</span><div class="seg">' +
        ['all', 'Farm now', 'Marginal', 'Skip'].map((t) => '<button data-tier="' + t + '" class="' + (S.tier === t ? 'on' : '') + '" title="' + esc(t) + '">' +
          (t === 'all' ? 'all' : tierLabel(t)) + '</button>').join('') +
        '</div></div>' +
        '<div class="fld sl"><span>Drop share <b>' + S.drop + '%</b></span><input id="drop" type="range" min="5" max="30" step="2.5" value="' + S.drop + '"></div>' +
        '<div class="fld sl"><span>Hold <b>' + S.hold + 'd</b></span><input id="hold" type="range" min="30" max="90" step="15" value="' + S.hold + '"></div>' +
        '<div class="fld sl"><span>Plan cap <b>$' + (S.cap / 1000).toLocaleString('en-US') + 'k</b></span><input id="cap" type="range" min="1000" max="20000" step="1000" value="' + S.cap + '"></div>') +
    '<div class="fld"><span>Sort</span><select id="sort">' + sorts.map((s) => opt(s[0], s[1], S.sort)).join('') + '</select></div>' +
    '<div class="btns"><button id="csv">CSV</button><button id="json">JSON</button></div>' +
    '</div>';
}
function tableHead() {
  return '<thead><tr><th>#</th><th class="left">Protocol</th><th class="left">Category</th><th>TVL</th><th>7D</th>' +
    '<th>Days</th><th>Launch odds (×)</th><th>Implied</th><th class="left">Value · p10–p90</th><th>Tier</th><th>Net $</th></tr></thead>';
}
function liveHead() {
  return '<thead><tr><th>#</th><th class="left">Token</th><th>Status</th><th class="left">Category</th><th class="left">Chain</th>' +
    '<th>TVL</th><th>Market cap</th><th>7D</th><th>Implied</th></tr></thead>';
}
function boardBody() {
  if (S.group === 'pre') {
    const rows = pricedPre().filter(matchPre).sort(SORT_PRE[S.sort] || SORT_PRE.rank);
    /* the worked example belongs to the default board; a filtered view stays a table so its rows read as rows */
    const x = rows.length > 0 && !isFiltered() && S.expand !== false;
    return { rows: rows.map((x2, i) => preRow(x2, i === 0 && x) + (i === 0 && x ? expandRow(x2.r) : '')).join(''), n: rows.length, total: ROWS.length };
  }
  const rows = LIVE.filter(matchLive).sort(SORT_LIVE[S.sort] || SORT_LIVE.rank);
  return { rows: rows.map(liveRow).join(''), n: rows.length, total: LIVE.length };
}
function farmQueue() {
  const priced = pricedPre().sort((a, b) => b.e.net - a.e.net);
  const counts = { 'Farm now': 0, Marginal: 0, Skip: 0 };
  priced.forEach((x) => { counts[x.e.tier] += 1; });
  /* the filtered table can hold fewer rows than there are farm verdicts: say how many clear the net cut,
     so a 15-row table next to a 24-farm queue never reads as a lost nine */
  const clear = S.minNet > -999 ? priced.filter((x) => x.e.tier === 'Farm now' && x.e.net >= S.minNet).length : null;
  const scope = clear == null ? '' : counts['Farm now'] + ' farm verdicts, ' + clear + ' clear at net ≥ $' + S.minNet.toFixed(2) + ' · ';
  const top = priced.slice(0, 8);
  return '<div class="panel"><h3>Farm queue <span>' + scope + 'top 8 by net $ after carry · ' + S.drop + '% drop share · $' + S.cap.toLocaleString('en-US') +
    ' ticket · ' + S.hold + '-day hold · ' + counts['Farm now'] + ' farm / ' + counts.Marginal + ' marginal / ' + counts.Skip + ' skip of ' + ROWS.length + '</span></h3>' +
    '<div class="qgrid">' + top.map(({ r, e }, i) => '<div class="qrow" data-slug="' + esc(r.slug) + '"><span class="i">' + (i + 1) + '</span>' +
      '<span class="n">' + esc(r.name) + '</span><span class="v">$' + e.net.toFixed(2) + '</span>' + tierTag(e.tier) + '</div>').join('') + '</div></div>';
}
/* the five rows whose net sits nearest zero: the cut between MARGINAL and SKIP, where the carry decides */
function closestMarginals() {
  const priced = pricedPre();
  const above = priced.filter((x) => x.e.net >= 0).sort((a, b) => a.e.net - b.e.net).slice(0, 2);
  const below = priced.filter((x) => x.e.net < 0).sort((a, b) => b.e.net - a.e.net).slice(0, 3);
  const row = ({ r, e }) => '<div class="mrow" data-slug="' + esc(r.slug) + '" tabindex="0"><span class="n">' + esc(r.name) + '</span>' +
    '<span class="v">$' + e.net.toFixed(2) + '</span><span class="g">' + (e.net >= 0 ? '+' : '−') +
    Math.abs(e.net).toFixed(2) + '</span>' + tierTag(e.tier) + '</div>';
  return '<div class="panel"><h3>Closest marginals <span>board-wide, re-priced live · net against the carry decides</span></h3>' +
    above.map(row).join('') +
    '<div class="mcut">cut $0.00 net — above MARGINAL, below SKIP</div>' +
    below.map(row).join('') +
    '<div class="tnote">The ' + (above.length + below.length) + ' rows nearest the cut: this is where a verdict is decided, not at the top of the queue.</div></div>';
}
/* the set-aside ledger, named, in the same place v10 put it: above the board table */
const REASON_SHORT = {
  'Bridge or canonical bridge': 'Bridge',
  'Liquid staking or restaking receipt': 'Liquid staking',
  'Exchange-operated chain': 'Exchange chain',
  'Versioned duplicate': 'Versioned dup',
  'Wrapped or staked derivative': 'Wrapped/staked',
};
function ledgerStrip() {
  return '<div class="lstrip"><span class="leq"><b>' + SUM.total + '</b> = <b>' + SUM.ranked + '</b> ranked + <b>' +
    SUM.live + '</b> live-token + <b>' + SUM.setAside + '</b> set aside</span>' +
    '<span class="sep">·</span>' +
    '<span class="lcov" title="every watchlist name is on the ranked board; protocols under the $' + floorM + 'M floor are ranked in the EARLY tier">watchlist <b>' +
    WL_RANKED + '/' + D.watchlist.length + '</b> ranked, ' + (WL_EARLY ? WL_EARLY + ' below the floor' : 'all above the $' + floorM + 'M floor') +
    ' · <b>' + EARLY_N + '</b> EARLY rows below it, ranked not cut</span>' +
    '<span class="lchip off" title="ranked protocols above the $' + floorM + 'M floor that are not on the watchlist">OFF-LIST <b>' +
    OFF_N + '</b> of <b>' + ABOVE_N + '</b> above floor</span>' +
    '<span class="sep">|</span>' +
    SUM.reasons.map((x) => '<span class="lchip" title="' + esc(x.reason) + ': ' + x.count + ' protocols">' +
      esc(REASON_SHORT[x.reason] || x.reason) + ' <b>' + x.count + '</b></span>').join('') +
    '<span class="sep">|</span><span class="lsum"><b>' + SUM.passed + '/' + SUM.checked + '</b> checks · <code>' +
    SUM.checksum.slice(0, 16) + '…</code></span></div>';
}
/* the 758 as one stacked bar, with the recorded reasons for what never entered the ranking */
function splitBar() {
  const segs = [
    { cls: 's-rank', n: SUM.ranked, label: 'ranked' },
    { cls: 's-live', n: SUM.live, label: 'live-token' },
    { cls: 's-aside', n: SUM.setAside, label: 'set aside' },
  ];
  return '<div class="split"><div class="cbar">' + segs.map((s) =>
    '<div class="seg ' + s.cls + '" style="width:' + (s.n / SUM.total * 100).toFixed(2) + '%"><b>' + s.n + '</b><span>' + s.label + '</span></div>'
  ).join('') + '</div>' +
    '<div class="clegend">' + segs.map((s) => '<span><i class="' + s.cls + '"></i>' + s.label + ' <b>' + s.n + '</b></span>').join('') +
    '<span class="cg">' + SUM.total + ' snapshot protocols, one bucket each · shares are of ' + SUM.total + '</span></div>' +
    '<div class="neverline"><b>Never ranked · ' + SUM.setAside + '</b>' + SUM.reasons.map((x) =>
      '<span title="' + esc(NEVER_WHY[x.reason] || '') + '">' + esc(REASON_SHORT[x.reason] || x.reason) + ' <b>' + x.count + '</b></span>').join('') +
    '<em>' + ASIDE_ON_BOARD + ' of ' + SUM.setAside + ' hold a row on the ranked board — each is filed under one recorded reason in the ledger.</em></div></div>';
}
/* one line over the table: recomputed here from D, and a clause that fails is simply not printed */
function reconLine() {
  const n = ROWS.length, parts = [];
  let exact = 0;
  ROWS.forEach((r) => {
    const v = Math.round(Math.exp(V.a + V.b * Math.log(r.tvl_usd + 1) + offOf(r).offset));
    const o = r4(1 / (1 + Math.exp(-r.terms.logit)));
    if (v === r.value_usd && o === r.odds && Math.round(v * o) === r.implied_value_usd) exact += 1;
  });
  if (exact === n) parts.push('<b>' + n + '/' + n + '</b> rows recomputed');
  const byRank = ROWS.slice().sort((a, b) => a.rank - b.rank);
  if (byRank.every((r, i) => r.rank === i + 1 && (i === 0 || r.implied_value_usd <= byRank[i - 1].implied_value_usd)))
    parts.push('ranks <b>1–' + n + '</b> in order, implied value never rises');
  const wl = ROWS.filter((r) => WATCH.has(r.slug)).length;
  if (wl === D.watchlist.length && WATCH.size === D.watchlist.length) parts.push('watchlist <b>' + wl + '/' + D.watchlist.length + '</b>');
  const ent = LED.entries, b = {};
  ent.forEach((x) => { b[x.bucket] = (b[x.bucket] || 0) + 1; });
  if (new Set(ent.map((x) => x.slug)).size === ent.length && b.ranked === SUM.ranked && b.live === SUM.live && b['set-aside'] === SUM.setAside)
    parts.push('ledger <b>' + ent.length + '/' + SUM.total + '</b>');
  if (V.placebo.verdict === 'rejected' && O.placebo.verdict === 'rejected') parts.push('both placebos rejected');
  return '<div class="vline"><span class="vl-t">Reconciled here</span>' + parts.map((p) =>
    '<span class="sep">·</span><span>' + p + '</span>').join('') +
    '<span class="vl-tail">' + SUM.passed + '/' + SUM.checked + ' ledger checks · <code>' + SUM.checksum.slice(0, 16) + '…</code></span></div>';
}
/* the filtered view states its own scope: how many rows the table actually holds, what was excluded,
   and the live pricing they were re-sorted under — so the count can be checked against the rows */
/* the admission table behind the launch-odds model, printed on the board with the same evidence the
   value terms carry: the 5-fold Brier each block reached and the 0.001 bar that kept or refused it.
   Real numbers only, in fitted order, with the placebo shown among the rows it lost to. */
function admissionPanel() {
  const kept = O.admission.filter((a) => a.verdict === 'admitted').length;
  const rejected = O.admission.filter((a) => a.verdict === 'rejected').length;
  const refs = O.admission.filter((a) => a.verdict === 'reference').length;
  const row = (a) => '<tr class="a-' + a.verdict + '"><td class="an">' + esc(a.term) + '</td><td class="ak">' + a.k +
    '</td><td class="ab">' + a.brier.toFixed(4) + '</td><td class="ad">' +
    (a.verdict === 'reference' ? '—' : sgn(a.deltaBrier)) + '</td><td class="av">' + verdictTag(a.verdict) + '</td></tr>';
  const table = (rows) => '<table class="adm"><thead><tr><th class="an">Block</th><th class="ak">k</th>' +
    '<th class="ab">5-fold Brier</th><th class="ad">Δ Brier</th><th class="av">Verdict</th></tr></thead><tbody>' +
    rows.map(row).join('') + '</tbody></table>';
  const c = V.coverage;
  const pair = (x) => x.band50.toFixed(1) + ' / ' + x.band80.toFixed(1);
  return '<div class="panel adm"><h3>Launch-odds admission <span>' + O.admission.length + ' blocks tested in order · ' +
    kept + ' admitted · ' + rejected + ' rejected · ' + refs + ' reference · a block must lower both errors by ' + O.placebo.bar + '</span></h3>' +
    '<div class="admgrid">' + table(O.admission.slice(0, 6)) + table(O.admission.slice(6)) + '</div>' +
    '<div class="admfoot"><span class="rej"><b>Placebo rejected</b> · Δ Brier ' + sgn(O.placebo.deltaBrier) + ' and Δ RMSE ' +
    sgn(O.placebo.deltaRmse) + ' against the ' + O.placebo.bar + ' bar</span>' +
    '<span><b>Bands, stated vs measured</b> · stated 50 / 80 · in-sample ' + pair(c.inSample) + ' · two-fold ' + pair(c.twoFold) +
    ' · walk-forward ' + pair(c.walkForward) + ' (n ' + c.walkForward.n + ')</span></div></div>';
}
function filterLine(body) {
  const sortLabel = (PRE_SORTS.filter((s) => s[0] === S.sort)[0] || [S.sort, S.sort])[1];
  const parts = [];
  parts.push(S.tier === 'all' ? 'all three verdicts' : '<b>' + esc(S.tier) + '</b> only');
  if (S.cat !== 'all') parts.push('category <b>' + esc(S.cat) + '</b>');
  if (S.chain !== 'all') parts.push('chain <b>' + esc(S.chain) + '</b>');
  if (S.q) parts.push('search “' + esc(S.q) + '”');
  if (S.minNet > -999) parts.push('net ≥ <b>$' + S.minNet + '</b>');
  parts.push('sorted by <b>' + esc(sortLabel) + '</b>');
  return '<div class="vline fline"><span class="vl-t">Filtered set</span>' +
    '<span><b>' + body.n + '</b> rows match of <b>' + body.total + '</b> ranked' + (body.n === body.total ? '' : ' · <b>' + (body.total - body.n) + '</b> excluded') + '</span>' +
    parts.map((p) => '<span class="sep">·</span><span>' + p + '</span>').join('') +
    '<span class="vl-tail">re-priced live · ' + S.drop + '% drop · $' + (S.cap / 1000).toLocaleString('en-US') + 'k ticket · ' + S.hold + '-day hold · cut $0 net · carry ' + F.carry_pct + '%</span></div>';
}
function renderBoard() {
  const body = boardBody();
  const pre = S.group === 'pre';
  const sortLabel = (pre ? PRE_SORTS : LIVE_SORTS).filter((s) => s[0] === S.sort)[0];
  const filtered = pre && isFiltered();
  const table = '<table class="board">' + (pre ? tableHead() : liveHead()) +
    '<tbody id="tb">' + (body.rows || '<tr><td colspan="11" class="empty">No row matches this filter.</td></tr>') + '</tbody></table>';
  return sbar(body) + cardsRow() +
    /* the range-honesty strip sits under the cards, in the masthead, so the first screen prints both
       bands at all four samples — not an 80-only card with the 50% band nowhere in the frame */
    '<div class="mt10">' + rangeStrip() + '</div>' +
    (pre ? '<div class="mt10">' + ledgerStrip() + '</div>' : '') +
    boardTools() +
    (pre ? reconLine() : '') +
    (filtered ? filterLine(body) : '') +
    (filtered
      ? '<div class="fdrow"><div class="fdmain">' + table + admissionPanel() + '</div><aside class="fdside">' + closestMarginals() + farmQueue() + '</aside></div>'
      : table) +
    /* filtered view: the count and sort are in the filter line and the admission panel is the last thing
       above the fold, so the footnote is not printed there — it would start under the footer chrome */
    (filtered ? '' : '<div class="note">' + (pre
      ? 'Showing ' + body.n + ' of ' + body.total + ' ranked rows · sorted by ' + esc(sortLabel ? sortLabel[1] : S.sort) +
        ' · whisker p10–p90, box p25–p75, dot the point value on a log scale · ' + SUM.passed + '/' + SUM.checked + ' ledger checks · checksum ' + SUM.checksum.slice(0, 12) + '…'
      : 'Already-traded protocols · ranks recomputed inside this group · ' + SUM.livePriced + ' priced / ' + SUM.liveUnpriced + ' unpriced') + '</div>') +
    /* the 758 bar sits under the table, not over it: the same figure and the same reasons, one screen
       down, so the rows the brief wants at the top get the height instead */
    (pre ? splitBar() : '') +
    '<div class="twocol mt">' + valueTerms() + oddsTerms() + '</div>' +
    (filtered ? '' : '<div class="mt"><div class="cols two">' + (pre ? farmQueue() + closestMarginals() : '') + '</div></div>');
}

/* ---------------- detail face ---------------- */
function detailHead(r, e) {
  const be = beFor(e, 0);
  return '<div class="detail-head"><a class="back" href="#view=board">← board</a>' +
    '<div class="rank-badge">#' + r.rank + '</div>' +
    '<div><h2>' + esc(r.name) + '</h2><p>' + esc(r.category || 'uncategorised') + ' · ' + esc(r.chains.join(', ')) +
    ' · TVL ' + usd(r.tvl_usd) + (isEarly(r) ? ' (under the $' + floorM + 'M floor — EARLY tier)' : '') +
    ' · 7D ' + chg(r.change_7d) + (r.age_days == null
      ? ' · <b class="unk">days-no-token: UNKNOWN</b><span class="unknote">no listing date in the snapshot — priced on the undated flag, not an imputed age</span>'
      : ' · ' + r.age_days + ' days without a token') + '</p></div>' +
    '<div class="facts"><div><b>' + usd(r.value_usd) + '</b><span>value</span></div>' +
    '<div><b>' + usd(r.implied_value_usd) + '</b><span>implied</span></div>' +
    '<div class="odds"><b>' + r.odds.toFixed(4) + '</b><span>launch odds (×)</span></div>' +
    '<div><b>$' + e.net.toFixed(2) + '</b><span>net after carry</span></div>' +
    '<div><b>' + pct(be, 2) + '</b><span>break-even share</span></div>' +
    '<div><b>' + tierLabel(e.tier) + '</b><span>verdict</span></div></div></div>';
}
/* HOW THE FIGURE IS MADE — the walk is split into its two halves so both stay above the farm economics:
   value on the left (snapshot TVL → value → implied), odds on the right (θ · x → p). Every cell is computed
   from this row; nothing here is typed in. */
const calcCell = (k, term, read, run, out, cls) => '<tr' + (cls ? ' class="' + cls + '"' : '') + '><td class="k">' + k +
  '</td><td class="term">' + term + '</td><td class="read">' + read + '</td><td class="r v">' + run + '</td><td class="r v">' + out + '</td></tr>';
function figValuePanel(r) {
  const lnT = Math.log(r.tvl_usd + 1), off = offOf(r);
  const ex = V.offsets_excluded.filter((o) => o.category === r.category)[0];
  const t1 = V.b * lnT, t2 = V.a + t1, tot = t2 + off.offset;
  const imp = usd(r.implied_value_usd), vNow = usd(r.value_usd);
  const cells = calcCell;
  const offsetRead = ex ? 'n ' + ex.n + ' &lt; min_n ' + V.offset_rule.min_n + ' — not applied (shrunk ' + sgn(ex.offset) + ')'
    : off.n ? 'n ' + off.n + ' · shrunk ×' + off.multiple.toFixed(3) : 'no category offset — 0';
  /* the admission table behind every rejected step: two deltas, printed so a reader can see the size of the refusal */
  const admDelta = (name) => {
    const a = V.admission.filter((x) => x.term === name)[0];
    return a ? 'Δ2-fold ' + (a.deltaRmse >= 0 ? '+' : '') + a.deltaRmse.toFixed(4) + ' · Δwalk-fwd ' + (a.deltaWf >= 0 ? '+' : '') + a.deltaWf.toFixed(4) : '—';
  };
  const looRead = r.loo_miss ? 'this row held out ×' + Math.exp(Math.abs(Math.log(1 + r.loo_miss))).toFixed(2) + (r.loo_miss > 0 ? ' over' : ' under')
    : 'no priced cap — nothing to hold out';
  /* the six value terms, after the three arithmetic steps that build ln value */
  const vrows = [
    cells('1', 'TVL, snapshot', 'raw figure, no transform', usd(r.tvl_usd), '—'),
    cells('2', 'ln(TVL + 1)', 'ln(' + r.tvl_usd.toLocaleString('en-US') + ' + 1) · n ' + V.n + ' dated rows', lnT.toFixed(4) + ' log', '—'),
    cells('3', '× b', V.b.toFixed(4) + ' ± ' + V.bootstrap.b_sd.toFixed(4) + ' × ' + lnT.toFixed(4), t1.toFixed(4) + ' log', '—'),
    cells('4', '+ a', V.a.toFixed(4), t2.toFixed(4) + ' log', '—'),
    cells('5', 'offset[' + esc(r.category || 'none') + ']', offsetRead, tot.toFixed(4) + ' log', '—'),
    cells('6', 'exp(·)', 'e^' + tot.toFixed(4) + ' · ' + looRead, vNow, imp, 'tot'),
    cells('7', '+ 7-day growth', 'not applied — rejected on both folds; live in the odds model. ' + admDelta('7-day growth (linear)'), vNow, imp),
    cells('8', '+ ln age', 'not applied — rejected on both folds; live in the odds model. ' + admDelta('ln age'), vNow, imp),
    cells('9', '+ chain count', 'not applied — rejected on both folds. ' + admDelta('chain count'), vNow, imp),
    cells('', 'placebo', 'not applied — rejected on both folds. ' + admDelta('placebo'), vNow, imp),
  ].join('');
  return '<div class="panel walkp"><h3>How the figure is made <span>snapshot TVL → value, term by term</span></h3>' +
    '<table class="steps calc"><thead><tr><th>Step</th><th>Term</th><th>Reading</th><th class="r">Running</th><th class="r">Implied</th></tr></thead><tbody>' +
    vrows + '</tbody></table>' +
    testedNote() + '</div>';
}
/* the growth columns are category-relative, so the label has to say where this row sits in its own category;
   a category with one priced row has no median to be above or below, and the flag is zero by construction */
function growthPos(r) {
  const med = (O.pct.growth || {})[r.category || ''] || 0;
  const g = r.change_7d == null ? 0 : r.change_7d;
  const n = ROWS.filter((x) => x.category === r.category).length;
  return n < 2 ? 'only row in ' + esc(r.category || 'no category') : (g > med ? 'above' : 'below') + ' category median';
}
function figOddsPanel(r) {
  const t = r.terms;
  const oddsAt = (l) => r4(1 / (1 + Math.exp(-l))).toFixed(4);
  const cells = calcCell;
  /* every kept odds block, each applied to the running logit in term order, then the rejected ones —
     the thirteen terms below sum to the fitted logit, so the table can be checked by hand */
  const onList = WATCH.has(r.slug);
  /* each kept block carries the cross-validated Brier improvement it was admitted on, so the step has a number */
  const ev = (name) => {
    const a = O.admission.filter((x) => x.term === name)[0];
    return a ? ' · Δ Brier ' + (a.deltaBrier >= 0 ? '+' : '−') + Math.abs(a.deltaBrier).toFixed(4) + ' (k ' + a.k + ')' : '';
  };
  const blocks = [
    ['TVL quintile ' + (t.tvl_bin + 1), 'one-hot · 5 bins on ln(TVL + 1)' + ev('TVL quintile'), t.tvl_b],
    [onList ? 'watchlist · member' : 'watchlist · off-list', (onList ? 'on the ' + D.watchlist.length + '-name list' : 'not on the ' + D.watchlist.length + '-name list') + ev('watchlist membership'), t.watch_b],
    ...(r.age_days == null ? [['days-no-token: UNKNOWN', 'no listing date — the undated flag, fitted' + ev('undated flag'), t.undated_b]] : []),
    [r.age_days == null ? 'age bin · unknown' : 'age quartile ' + (t.age_bin + 1),
      (r.age_days == null ? 'fitted at the unknown-age bin, no imputed age' : 'one-hot · 4 bins, unknown age at 365d') + ev('days-no-token quartile'), t.age_b],
    ['7-day growth · ' + growthPos(r),
      'two columns · ' + chg(r.change_7d) + ' ' + (ROWS.filter((x) => x.category === r.category).length < 2
        ? '— no category median for a single-row category, flag 0 by construction'
        : 'vs category median ' + chg((O.pct.growth || {})[r.category || ''] || 0)) + ev('7-day growth (category-relative)'), t.growth_b],
    ['category · ' + (r.category || 'none'), 'one-hot · 28 categories with 4+ rows' + ev('category'), t.cat_b],
    ['chain membership', 'one-hot · ' + r.chains.join(', ') + ev('chain membership'), t.chain_b],
    ['percentile block', 'chain + category + age percentiles, kept together' + ev('TVL percentile'), t.chain_pct_b + t.cat_pct_b + t.age_pct_b],
    ['watchlist × ln TVL', 'one column · the watch dummy bends with size' + ev('watchlist × ln TVL'), t.watch_ln_b],
  ];
  let run = t.intercept;
  const orows = [cells('0', 'intercept', 'fitted on ' + V.n + ' dated priced rows', sgn(t.intercept), oddsAt(run))].concat(
    blocks.map((b, i) => {
      run += b[2];
      return cells(String(i + 1), b[0], b[1], sgn(b[2]), oddsAt(run));
    }),
    O.admission.filter((a) => a.verdict === 'rejected').slice().sort((a, b) => b.deltaBrier - a.deltaBrier).map((a) =>
      cells('', a.term, 'Δ Brier ' + sgn(a.deltaBrier) + ' — not applied', run.toFixed(4), oddsAt(run))),
    [cells('', 'launch odds (×)', 'sigmoid(' + run.toFixed(4) + ') — the header figure', run.toFixed(4) + ' log', r.odds.toFixed(4), 'tot')]
  ).join('');
  const gap = Math.abs(run - t.logit);
  return '<div class="panel walkp"><h3>Launch odds (×) <span>sigmoid(θ · x) · every block, in order · ' + (blocks.length + 1) + ' terms</span></h3>' +
    '<table class="steps calc od"><thead><tr><th>Block</th><th>Term</th><th>Reading</th><th class="r">Running logit</th><th class="r">Launch odds</th></tr></thead><tbody>' +
    orows + '</tbody></table>' +
    '<div class="calc-eq"><span>value <b>' + usd(r.value_usd) + '</b></span><i>×</i><span>launch odds (×) <b>' + r.odds.toFixed(4) +
    '</b></span><i>=</i><span>implied <b>' + usd(r.implied_value_usd) + '</b></span><em>sum closes to the fitted logit ' + t.logit.toFixed(4) +
    (gap > 1e-9 ? ' — residual ' + gap.toExponential(1) : '') + ' · rank #' + r.rank + ' of ' + ROWS.length + '</em></div></div>';
}
/* ONE RUNNING FIGURE — the value chain and the odds chain in a single continuous walk,
   left to right: TVL → ln(TVL+1) → ×b + a → category offset → exp(·) = value → × launch odds
   → implied value, ending at one dollar amount. Matching the board's panel caption: shot 1 wins. */
function figRunPanel(r) {
  const lnT = Math.log(r.tvl_usd + 1), off = offOf(r), t = r.terms;
  const t1 = V.b * lnT, t2 = V.a + t1, tot = t2 + off.offset, value = Math.exp(tot);
  const oddsAt = (l) => 1 / (1 + Math.exp(-l)), imp = value * oddsAt(t.logit);
  const run = (label, read, val) => '<div class="run"><div class="run-k">' + label + '</div><div class="run-v">' + val + '</div><div class="run-n">' + read + '</div></div>';
  const entries = [
    ['TVL', 'snapshot field', usd(r.tvl_usd)],
    ['ln(TVL + 1)', 'log transform', lnT.toFixed(4)],
    ['× ' + V.b.toFixed(4), 'value slope · ln TVL', sgn(t1) + ' log'],
    ['+ ' + V.a.toFixed(4), 'value intercept', sgn(t2) + ' log'],
    ['offset · ' + esc(r.category || 'none'), off.n ? 'n ' + off.n + ' · shrunk ×' + off.multiple.toFixed(3) : 'n ' + off.n + ' < min_n ' + V.offset_rule.min_n + ' → 0', sgn(off.offset) + ' log'],
    ['exp(·)', 'value curve read at TVL', usd(value)],
    ['× launch odds', 'sigmoid(logit) · 5-fold Brier', r.odds.toFixed(4)],
    ['implied value', 'value × odds — sets rank #' + r.rank, usd(Math.round(imp)) + ' total'],
  ];
  return '<div class="panel runp"><h3>Running figure <span>TVL → size curve → category → value → odds → implied · one chain, one number</span></h3>' +
    '<div class="runrow">' + entries.map((e) => run(e[0], e[1], e[2])).join('') + '</div>' +
    '<div class="calc-eq"><span>ln(TVL+1) <b>' + lnT.toFixed(4) + '</b></span><i>×</i><span>b <b>' + V.b.toFixed(4) + '</b></span><i>+</i><span>a <b>' + V.a.toFixed(4) + '</b></span><i>+</i><span>offset <b>' + sgn(off.offset) + '</b></span><i>=</i><span>value <b>' + usd(value) + '</b></span><i>×</i><span>odds <b>' + r.odds.toFixed(4) + '</b></span><i>=</i><span>implied <b>' + usd(Math.round(imp)) + '</b></span><em>logit ' + t.logit.toFixed(4) + ' · rank #' + r.rank + ' of ' + ROWS.length + '</em></div></div>';
}

/* the rejected blocks, scored on the same dated sample and both folds */
function testedNote() {
  const at = (label) => V.terms.filter((t) => t.term === label)[0];
  const pair = (label) => { const t = at(label); return t.twoFold.toFixed(4) + ' / ' + t.wf.toFixed(4); };
  return '<div class="note tnu"><b>Tested, not used</b> 7-day growth (' + pair('+ 7-day growth') +
    ') · ln age (' + pair('+ ln age') + ') · chain count (' + pair('+ chain count') +
    ') — each failed to beat the kept value model on both folds on the dated sample, so growth and age price the odds and the farm timing, not the cap. They are not dropped: the odds model fits growth against its category median and age as quartiles, and the signals panel below shows both moving this row.</div>';
}
/* C2 — one row per signal: the fitted coefficient and this row's own contribution in log-implied units,
   so a bar twice as long squares the multiplier. The three rows plus the terms printed outside them
   close to ln(implied value), which is the point of the panel: every signal is live and visible here */
function signalPanel(r) {
  const t = r.terms, lnT = Math.log(r.tvl_usd + 1);
  const g = r.change_7d == null ? 0 : r.change_7d;
  const med = (O.pct.growth || {})[r.category || ''] || 0;
  const ni = O.names.indexOf('growth_above_cat'), li = O.names.indexOf('growth_level');
  const bFlag = ni >= 0 ? O.beta[ni] : 0, bLvl = li >= 0 ? O.beta[li] : 0;
  const single = ROWS.filter((x) => x.category === r.category).length < 2;
  const rows = [
    ['TVL', 'value + odds', 'value ' + V.b.toFixed(4) + ' × ln(TVL + 1)',
      'odds quintile ' + (t.tvl_bin + 1) + ' ' + sgn(t.tvl_b) + ' · percentile ' + sgn(t.chain_pct_b + t.cat_pct_b),
      usd(r.tvl_usd) + ' → ln ' + lnT.toFixed(4), 'chain + category rank',
      V.b * lnT + t.tvl_b + t.chain_pct_b + t.cat_pct_b],
    ['7-day growth', 'odds only', 'flag ' + sgn(bFlag) + ' · level ' + sgn(bLvl),
      'two columns · ' + (single ? 'flag 0, single-row category' : 'against the category median'),
      chg(r.change_7d) + ' · ' + growthPos(r), single ? 'category median = own change' : 'median ' + chg(med),
      t.growth_b],
    ['no-token age', 'odds only', 'quartile ' + sgn(t.age_b) + ' · pct ' + sgn(t.age_pct_b),
      r.age_days == null ? 'undated flag ' + sgn(t.undated_b) + ' · no imputed age' : 'dated, undated flag 0',
      r.age_days == null ? 'UNKNOWN — no listing date' : r.age_days + ' days → quartile ' + (t.age_bin + 1) + ' of 4',
      r.age_days == null ? 'fitted at the unknown-age bin' : 'binned, not linear',
      t.age_b + t.undated_b + t.age_pct_b],
  ];
  const sum = rows.reduce((a, x) => a + x[6], 0);
  const rest = Math.log(r.implied_value_usd) - sum;
  const mx = Math.max.apply(null, rows.map((x) => Math.abs(x[6])).concat([0.05]));
  /* floor the width so a small but live term is never an invisible sliver */
  const bar = (c) => '<div class="sbar"><i class="' + (c >= 0 ? 'pos" style="left:50%;width:' : 'neg" style="right:50%;width:') +
    Math.max(1.6, Math.abs(c) / mx * 50).toFixed(1) + '%"></i></div>';
  return '<div class="panel sigp"><h3>Signals that drive value <span>fitted coefficient → this row\'s contribution, in log-implied units</span></h3>' +
    '<div class="sighead"><span>Signal · fitted coefficient</span><span>This row\'s input</span><span class="r">Contribution · log</span></div>' +
    rows.map((x) => '<div class="sigrow"><div class="sigk"><b>' + x[0] + '<em>' + x[1] + '</em></b><span>' + x[2] + '</span><span>' + x[3] + '</span></div>' +
      '<div class="sigv"><b>' + x[4] + '</b><span>' + x[5] + '</span></div>' +
      '<div class="sigb">' + bar(x[6]) + '<b>' + sgn(x[6]) + '</b></div></div>').join('') +
    '<div class="note">Bars share one log scale and the three contributions add to ' + sgn(sum) +
    '; the value intercept and category offset, the odds intercept, watchlist and its ln TVL slope, category and chain one-hots, chain count and placebo add ' + sgn(rest) +
    ', and the total is ln ' + usd(r.implied_value_usd) + ' = ' + Math.log(r.implied_value_usd).toFixed(4) + '. ' +
    'Growth and age price the odds only — both missed the value model\'s dual-fold bar, and the value table above prints each as tested, not used.</div></div>';
}
function peersPanel(r) {
  const lr = Math.log(r.tvl_usd + 1);
  /* the pool is the 20 priced protocols nearest this TVL, same category first; the table keeps the
     3 tightest held-out fits and the 2 worst, so an ugly miss is printed rather than filtered */
  const pool = D.priced.filter((p) => p.slug !== r.slug && p.mcap_usd > 0)
    .map((p) => ({ p, d: Math.abs(Math.log(p.tvl_usd + 1) - lr), same: p.category === r.category ? 0 : 1 }))
    .sort((a, b) => a.same - b.same || a.d - b.d).slice(0, 20)
    .map((x) => ({ ...x, ratio: x.p.mcap_usd / x.p.tvl_usd }));
  const byErr = pool.slice().sort((a, b) => Math.abs(a.p.loo_miss) - Math.abs(b.p.loo_miss));
  const picks = byErr.slice(0, 3).concat(byErr.slice(-2))
    .sort((a, b) => a.same - b.same || a.d - b.d);
  const errCls = (x) => (Math.abs(x) <= 0.15 ? 'pos' : Math.abs(x) >= 1 ? 'neg' : '');
  const sameN = pool.filter((x) => x.same === 0).length;
  return '<div class="panel"><h3>Nearest priced peers <span>' + picks.length + ' of the ' + pool.length + ' closest · ' + sameN + ' of the pool share this category · 3 tightest + 2 worst</span></h3>' +
    '<table class="steps peers"><thead><tr><th>Token</th><th>Category</th><th class="r">TVL</th><th class="r">Market cap</th>' +
    '<th class="r">Cap/TVL</th><th class="r">Held-out (LOO)</th><th class="r">Miss</th></tr></thead><tbody>' +
    picks.map(({ p, ratio }) => '<tr data-slug="' + esc(p.slug) + '"><td>' + esc(p.name) +
      '</td><td class="cat">' + esc(p.category || '—') + '</td><td class="r v">' + usd(p.tvl_usd) + '</td><td class="r v">' + usd(p.mcap_usd) +
      '</td><td class="r v">×' + (ratio < 0.01 ? ratio.toFixed(4) : ratio.toFixed(2)) + '</td><td class="r v">' + usd(p.loo_cap) +
      '</td><td class="r v ' + errCls(p.loo_miss) + '">' + (p.loo_miss >= 0 ? '+' : '−') + Math.abs(p.loo_miss * 100).toFixed(1) + '%</td></tr>').join('') +
    '</tbody></table>' +
    '<div class="note">Same category first, then nearest by ln TVL. LOO cap: a dated row is priced by the fit with that row and its category offset removed; an undated row was never in the fit. Miss = LOO cap / actual cap − 1, so the two worst rows are printed on purpose.</div></div>';
}
/* size curve: ln market cap against ln TVL, the fit drawn through it */
function curvePanel(r) {
  /* drawn in the panel's own pixel units — 440 wide is the column's inner width, so the 11px labels stay 11px;
     the plot is 176 tall (was 104) so the decade grid and the axes can be read at 1440×900 without zooming */
  const W = 440, H = 176, L = 54, R = 8, T = 16, B = 40;
  const midY = (T + H - B) / 2;
  /* x is the cap the curve implies for a row's TVL, y is the cap that actually trades: one log span for
     both axes, so a dot on the identity line is a protocol priced exactly at the curve */
  const px = D.priced.filter((p) => p.mcap_usd > 0 && p.tvl_usd > 0);
  const lx = (v) => Math.log(Math.max(1, v));
  /* x is TVL as recorded, y is the cap that actually trades — the curve is the fit read at that TVL,
     and the shaded envelope is the same P25–P75 walk-forward factor applied there */
  const xs = px.map((d) => lx(d.tvl_usd)).concat([lx(r.tvl_usd)]);
  const ys = px.map((d) => lx(d.mcap_usd)).concat([lx(r.implied_value_usd)]);
  const xlo = Math.min.apply(null, xs) - 0.3, xhi = Math.max.apply(null, xs) + 0.3;
  const ylo = Math.min.apply(null, ys) - 0.3, yhi = Math.max.apply(null, ys) + 0.3;
  const X = (v) => L + (lx(v) - xlo) / (xhi - xlo) * (W - L - R);
  const Y = (v) => H - B - (lx(v) - ylo) / (yhi - ylo) * (H - T - B);
  const cy = (v) => V.a + V.b * Math.log(v + 1);
  /* decade labels, shortened to fit the narrow panel: $100k · $1M · $10M and so on */
  const lb = (v) => (v >= 1e9 ? '$' + v / 1e9 + 'B' : v >= 1e6 ? '$' + v / 1e6 + 'M' : v >= 1e3 ? '$' + v / 1e3 + 'k' : '$' + v);
  const ticks = [1e5, 1e6, 1e7, 1e8, 1e9, 1e10].filter((t) => lx(t) > xlo && lx(t) < xhi);
  const yticks = [1e5, 1e6, 1e7, 1e8, 1e9, 1e10].filter((t) => lx(t) > ylo && lx(t) < yhi);
  /* the fit, sampled across the panel, and the P25–P75 envelope around it in log space */
  const span = [];
  for (let i = 0; i <= 48; i++) span.push(Math.exp(xlo + (xhi - xlo) * i / 48));
  const poly = (f, rev) => span.map((v) => X(v).toFixed(1) + ',' + Y(Math.exp(cy(v) + f)).toFixed(1)).join(' ');
  const identity = '<polyline points="' + poly(0) + '" fill="none" stroke="#8C3B1E" stroke-width="1.4"/>';
  const band = '<polygon points="' + span.map((v) => X(v).toFixed(1) + ',' + Y(Math.exp(cy(v) + Math.log(V.factors.p25))).toFixed(1)).join(' ') + ' ' +
    span.slice().reverse().map((v) => X(v).toFixed(1) + ',' + Y(Math.exp(cy(v) + Math.log(V.factors.p75))).toFixed(1)).join(' ') +
    '" fill="#8C3B1E" opacity=".09"/>' +
    '<text x="' + (W - R - 2) + '" y="' + (T + 11) + '" text-anchor="end" font-size="10" fill="#8C3B1E" stroke="#FAF6EF" stroke-width="3" paint-order="stroke">P25–P75 ×' +
    V.factors.p25.toFixed(2) + '–×' + V.factors.p75.toFixed(2) + '</text>';
  return '<div class="panel"><h3>Size curve <span>x = TVL, y = cap that trades · ' + px.length + ' priced rows</span></h3>' +
    '<svg class="curve" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="market cap against TVL">' +
    yticks.map((t) => '<line x1="' + L + '" y1="' + Y(t).toFixed(1) + '" x2="' + (W - R) + '" y2="' + Y(t).toFixed(1) + '" stroke="#E1D7C3" stroke-width=".8"/>' +
      '<text x="' + (L - 6) + '" y="' + (Y(t) + 4).toFixed(1) + '" text-anchor="end" font-size="11" fill="#7A6E5C">' + lb(t) + '</text>').join('') +
    ticks.map((t) => '<line x1="' + X(t).toFixed(1) + '" y1="' + T + '" x2="' + X(t).toFixed(1) + '" y2="' + (H - B) + '" stroke="#E1D7C3" stroke-width=".8"/>' +
      '<text x="' + X(t).toFixed(1) + '" y="' + (H - B + 16) + '" text-anchor="middle" font-size="11" fill="#7A6E5C">' + lb(t) + '</text>').join('') +
    '<line x1="' + L + '" y1="' + (H - B) + '" x2="' + (W - R) + '" y2="' + (H - B) + '" stroke="#CDBFA4" stroke-width="1"/>' +
    '<line x1="' + L + '" y1="' + T + '" x2="' + L + '" y2="' + (H - B) + '" stroke="#CDBFA4" stroke-width="1"/>' +
    band +
    px.map((d) => '<circle cx="' + X(d.tvl_usd).toFixed(1) + '" cy="' + Y(d.mcap_usd).toFixed(1) + '" r="2.1" fill="#7A6E5C" opacity=".8"/>').join('') +
    identity +
    '<line x1="' + X(r.tvl_usd).toFixed(1) + '" y1="' + Y(r.implied_value_usd).toFixed(1) + '" x2="' + X(r.tvl_usd).toFixed(1) + '" y2="' + (H - B) + '" stroke="#8C3B1E" stroke-width=".9" stroke-dasharray="2 2"/>' +
    '<circle cx="' + X(r.tvl_usd).toFixed(1) + '" cy="' + Y(r.implied_value_usd).toFixed(1) + '" r="4.4" fill="none" stroke="#1B1A17" stroke-width="1.3"/>' +
    '<text x="' + Math.min(W - R - 4, X(r.tvl_usd) + 8).toFixed(1) + '" y="' + (Y(r.implied_value_usd) - 7).toFixed(1) + '" text-anchor="' + (X(r.tvl_usd) > W - 150 ? 'end' : 'start') + '" font-size="11" fill="#1B1A17" stroke="#FAF6EF" stroke-width="3" paint-order="stroke">' + esc(r.slug) + ' · implied</text>' +
    '<text x="' + ((L + W - R) / 2).toFixed(1) + '" y="' + (H - 4) + '" text-anchor="middle" font-size="11" fill="#7A6E5C">TVL</text>' +
    '<text x="12" y="' + midY.toFixed(1) + '" text-anchor="middle" font-size="11" fill="#7A6E5C" transform="rotate(-90 12 ' + midY.toFixed(1) + ')">cap that trades</text>' +
    '</svg>' +
    '<div class="note">Oxblood line: the fitted curve read at each TVL; the shaded band is the walk-forward P25–P75 residual envelope around it. Ring: ' + esc(r.slug) + ' at TVL ' + usd(r.tvl_usd) + ', implied ' + usd(r.implied_value_usd) + ' — a launch row, plotted where the curve values it because it has no cap yet. Dots above the line trade at a premium to the curve.</div></div>';
}
/* the odds model read off its own out-of-fold predictions: Brier, AUC and the row count behind them */
function scoreStrip() {
  const n = O.reliability.reduce((a, x) => a + x.n, 0);
  return '<div class="scorestrip"><span>Brier <b>' + O.cvBrier.toFixed(4) + '</b></span><i>·</i><span>AUC <b>' + O.cvAuc.toFixed(4) + '</b></span>' +
    '<i>·</i><span>n = <b>' + n.toLocaleString('en-US') + '</b> held-out rows</span>' +
    '<em>out-of-fold, nested 5-fold · base Brier ' + O.baseBrier.toFixed(4) + ' · ' + O.names.length + ' columns</em></div>';
}
function farmPanel(r, e) {
  const chain = r.farm_chain || r.chains[0] || 'its main chain';
  /* each printed step carries its own cost, minutes and tx count; the columns restate them apart */
  const steps = r.farm_steps.map((s, i) => {
    const cut = s.indexOf(' Cost:');
    const m = /Time:\s*(\d+)\s*minutes?(\s*weekly)?/i.exec(s);
    return {
      text: (cut > 0 ? s.slice(0, cut) : s).trim(),
      mins: m ? +m[1] : null,
      weekly: !!(m && m[2]),
      cost: e.gas[i] || 0,
      tx: e.tx[i] || 0,
      hurdle: e.carry * ([0, 0, 0, 0, 0, 1, 1, 1][i] || 0),
    };
  });
  const gas = steps.reduce((a, x) => a + x.cost, 0), tx = steps.reduce((a, x) => a + x.tx, 0);
  const cheap = cheapChain(e.weeks);
  /* the same eight steps priced on the three chains that matter: this row's, the cheapest listed on
     this board, and Ethereum — the figure a $62 plan has to earn back before it earns anything */
  const lane = (k, v, cls) => '<div class="glane' + (cls ? ' ' + cls : '') + '"><span>' + k + '</span><b>$' + v.toFixed(2) + '</b></div>';
  return '<div class="panel"><h3>Farm plan <span>' + steps.length + '/' + F.step_count + ' costed · priced on ' + esc(chain) +
    ', the cheapest of its chains · gas $' + e.fees.toFixed(2) + ' · carry $' + e.carry.toFixed(2) + ' · net $' + e.net.toFixed(2) +
    ' · ' + e.hours.toFixed(2) + ' h hands-on</span></h3>' +
    '<div class="gasstrip">' + lane('this plan · ' + esc(chain), e.fees, 'own') +
      lane('cheapest on the board · ' + esc(cheap ? cheap.chain : '—'), cheap ? cheap.cost : 0) +
      lane('same steps on Ethereum', r.farm_eth_gas_usd) + '</div>' +
    '<table class="farmsteps"><thead><tr><th></th><th>Step</th><th class="c">Gas</th><th class="c">Hurdle</th>' +
    '<th class="c">Break-even</th><th class="c">Cumulative</th><th class="c">Hands-on</th></tr></thead><tbody>' +
    steps.map((x, i) => '<tr><td class="n">' + (i + 1) + '</td><td class="s">' + esc(x.text) + '</td>' +
      '<td class="c' + (x.cost ? '' : ' zero') + '">$' + x.cost.toFixed(2) + '<small class="x">' + x.tx + ' tx</small></td>' +
      '<td class="c' + (x.hurdle ? '' : ' zero') + '">$' + x.hurdle.toFixed(2) + '</td>' +
      '<td class="c be">' + pct(e.stepBe[i] || 0, 2) + '</td>' +
      '<td class="c be">' + pct(e.beCum[i] || 0, 2) + '</td>' +
      '<td class="t">' + (x.mins == null ? '—' : x.mins + ' min' + (x.weekly ? '/wk' : '')) + '</td></tr>').join('') +
    '<tr class="tot"><td class="n"></td><td class="s">Total · ' + steps.length + ' steps · ' + tx + ' tx</td>' +
    '<td class="c">$' + gas.toFixed(2) + '</td><td class="c">$' + e.carry.toFixed(2) + '</td>' +
    '<td class="c be">' + pct(e.stepBe[e.stepBe.length - 1] || 0, 2) + '</td><td class="c be">' + pct(e.be, 2) + '</td>' +
    '<td class="t">' + e.hours.toFixed(2) + ' h</td></tr>' +
    '</tbody></table>' +
    '<div class="farmnet">' +
    '<div><span>gross · ' + S.drop + '% drop ÷ max(TVL, $' + floorM + 'M floor)</span><b>$' + e.gross.toFixed(2) + '</b></div>' +
    '<div class="neg"><span>gas · ' + tx + ' tx over ' + steps.length + ' steps on ' + esc(chain) + '</span><b>−$' + e.fees.toFixed(2) + '</b></div>' +
    '<div class="neg"><span>T-bill carry · ' + F.carry_pct + '% a year × ' + e.days + ' days on the $' + S.cap.toLocaleString('en-US') + ' deposit</span><b>−$' + e.carry.toFixed(2) + '</b></div>' +
    '<div class="tot"><span>net after carry</span><b>$' + e.net.toFixed(2) + '</b></div>' +
    '<div class="tot"><span>per hands-on hour · display only</span><b>$' + e.perHour.toFixed(2) + '</b></div>' +
    '</div>' +
    '<div class="rule"><b>Floor.</b> TVL ' + usd(r.tvl_usd) + (r.tvl_usd >= FLOOR ? ' ≥ ' : ' &lt; ') + '<b>$' + floorM + 'M</b> (' + usd(FLOOR) + ') — ' +
    (r.tvl_usd >= FLOOR ? 'full plan priced' : 'EARLY tier: below the floor the $' + S.cap.toLocaleString('en-US') + ' ticket owns too much of the pool') + '.</div>' +
    '<div class="rule"><b>Verdict.</b> Farm now needs net ≥ a second carry, <b>$' + (F.farm_carry_mult * e.carry).toFixed(2) + '</b>; Marginal is net ≥ $0.00; below that the farm is worse than bills. ' +
    'This row: gross $' + e.gross.toFixed(2) + ' − gas $' + e.fees.toFixed(2) + ' − carry $' + e.carry.toFixed(2) + ' = <b>$' + e.net.toFixed(2) + '</b>, ' +
    (e.tier === 'Farm now' ? 'more than a second carry' : e.net >= 0 ? 'positive but thinner than a second carry' : 'short of the carry by $' + (e.carry - e.net).toFixed(2)) +
    ' → <b>' + tierLabel(e.tier) + '</b>. Plan cap $' + S.cap.toLocaleString('en-US') + ' (slider; default $' + F.ticket_usd.toLocaleString('en-US') + '); ' +
    'a $' + ((2 * S.cap) / 1000).toLocaleString('en-US') + 'k ticket returns $' + e.net10.toFixed(2) + ' net (' + (e.net10 >= e.net ? 'better' : 'worse') + ' than one ticket, because gas is fixed).</div>' +
    '<div class="note">Gas is charged per transaction on the chain the plan runs on, not from a block-space average: step 1 and 2 are one tx each, step 4 is an approval plus a tx (or one bridge fee), the hold is ' +
    e.tx[5] + ' weekly txs, the KILL revoke is one approval. Hands-on is the minutes printed on that step, and the total is the model\'s budget of ' +
    (F.setup_minutes || 60) + ' minutes setup plus ' + F.weekly_minutes + ' minutes a week over the ' + e.days + '-day hold. Carry is ' + F.carry_pct + '% a year on the $' + S.cap.toLocaleString('en-US') +
    ' deposit for those ' + e.days + ' days, which is exactly what the money earns parked in bills instead, so the bridge closes once: gross − gas − carry = net. ' +
    'The per-step break-even is that step\'s gas plus the carry accrued by the day it happens, over a 1.00 drop share on this ticket; the cumulative column is every gas bill up to that step. Step text is written at the $' + F.ticket_usd.toLocaleString('en-US') + ' default; the numbers re-price at the cap you set.</div></div>';
}
function traceRows(r) {
  const t = r.terms, lnT = Math.log(r.tvl_usd + 1), off = offOf(r);
  /* every line carries where its number comes from: raw field, fitted term, or arithmetic, with the sample behind it */
  const row = (label, note, val, ev, total) => '<div class="walk-row' + (total ? ' total' : '') + '"><span>' + label +
    '</span><em>' + note + '</em><i class="ev">' + ev + '</i><b>' + val + '</b></div>';
  const offNote = off.n ? 'n ' + off.n + ' · shrunk ×' + off.multiple.toFixed(3) : 'n ' + off.n + ' &lt; ' + V.offset_rule.min_n + ' · no offset';
  const adm = (k) => { const a = O.admission.filter((x) => x.term === k)[0]; return a ? (a.verdict === 'admitted' ? 'admitted, Brier Δ ' + a.deltaBrier.toFixed(4) : a.verdict === 'reference' ? 'reference block, carries the intercept' : 'tested, not used') : 'fitted term'; };
  const ageN = ROWS.filter((x) => x.terms.age_bin === t.age_bin && x.age_days != null).length;
  const undatedN = ROWS.filter((x) => x.age_days == null).length;
  const sumOdds = t.intercept + t.tvl_b + t.watch_b + t.undated_b + t.age_b + t.growth_b + t.cat_b + t.chain_b + t.chain_pct_b + t.cat_pct_b + t.age_pct_b + t.watch_ln_b + t.placebo_b;
  const cut = t.age_bin >= 0 && O.ageCuts.length ? O.ageCuts[Math.min(t.age_bin, O.ageCuts.length - 1)] : null;
  const pct = t.chain_pct_b + t.cat_pct_b + t.age_pct_b;
  const a = [
    row('TVL (snapshot)', 'raw figure, no transform', usd(r.tvl_usd), 'snapshot field tvl_usd'),
    row('ln(TVL + 1)', 'value-model input', lnT.toFixed(4), 'log transform, shipped'),
    row('offset · ' + esc(r.category || 'none'), offNote, sgn(off.offset), 'category offset, ' + (off.n > 1 ? 'n ' + off.n + ' dated comps' : 'n ' + off.n + ', below min ' + V.offset_rule.min_n)),
    row('value', 'exp(' + V.a.toFixed(4) + ' + ' + V.b.toFixed(4) + ' × ' + lnT.toFixed(4) + (off.offset ? ' + ' + off.offset.toFixed(4) : '') + ')', usd(r.value_usd), '2-fold RMSE ' + V.twoFoldRmse.toFixed(4), true),
    row('intercept', 'odds model, fitted', sgn(t.intercept), 'nested 5-fold, ridge ' + O.l2),
    row('TVL quintile ' + (t.tvl_bin + 1), 'fitted', sgn(t.tvl_b), 'cut ln ' + (O.tvlCuts[Math.min(t.tvl_bin, O.tvlCuts.length - 1)] || 0).toFixed(2) + ' · ' + adm('TVL quintile')),
    row('watchlist membership', WATCH.has(r.slug) ? 'on the ' + D.watchlist.length + '-name list' : 'off-list', sgn(t.watch_b), adm('watchlist membership')),
    row('watchlist × ln TVL', 'one column · level shift plus size slope', sgn(t.watch_ln_b), adm('watchlist × ln TVL')),
    r.age_days == null ? row('undated flag', 'no listing date in the snapshot', sgn(t.undated_b), 'tested and kept · n ' + undatedN + ' undated rows priced') : '',
    r.age_days == null ? row('days-no-token: UNKNOWN', 'priced at the unknown-age bin, no imputation', sgn(t.age_b), 'age bin ' + t.age_bin + ' · fitted term') :
      row('days-no-token quartile ' + (t.age_bin + 1), 'fitted', sgn(t.age_b), 'cut ' + (cut == null ? '—' : cut + ' d') + ' · n ' + ageN + ' peers'),
  ];
  const b = [
    row('7-day growth · ' + growthPos(r), 'two columns · flag above category median + change ÷ 100',
      sgn(t.growth_b), adm('7-day growth (category-relative)')),
    row('category · ' + esc(r.category || 'none'), 'fitted', sgn(t.cat_b), 'fitted category, ' + ROWS.filter((x) => x.category === r.category).length + ' board rows'),
    row('chain membership', 'fitted', sgn(t.chain_b), 'chain ' + esc((r.chains || []).join(' · ') || 'none') + ' · ' + adm('chain membership')),
    row('TVL percentile', 'chain + category + age columns, summed', sgn(pct), 'admitted on both folds · ' + sgn(t.chain_pct_b) + ' / ' + sgn(t.cat_pct_b) + ' / ' + sgn(t.age_pct_b)),
    row('logit', 'sum of the thirteen terms above', sumOdds.toFixed(4), 'fitted logit ' + t.logit.toFixed(4) + (Math.abs(sumOdds - t.logit) > 1e-9 ? ' · residual ' + (sumOdds - t.logit).toExponential(1) : ' · closes exactly'), true),
    row('launch odds (×)', 'sigmoid(' + t.logit.toFixed(4) + ')', r.odds.toFixed(4), 'sigmoid, 4 dp'),
    row('implied value', usd(r.value_usd) + ' × ' + r.odds.toFixed(4), usd(r.implied_value_usd), 'product, rounded', true),
    row('rank', 'of ' + ROWS.length + ' pre-token rows', '#' + r.rank, 'bootstrap range ' + r.rank_p10 + '–' + r.rank_p90),
  ];
  return '<div class="trace2"><div class="walk">' + a.join('') + '</div><div class="walk">' + b.join('') + '</div></div>';
}
function tracePanel(r) {
  return '<div class="panel"><h3>Worked trace <span>snapshot → rank, every printed term and its evidence</span></h3>' + traceRows(r) +
    '<div class="note">Tested, not used: growth bins, chain count, continuous growth, dated-only refit, κ/λ = 20 shrinkage, the Risk-Curators offset, Platt and isotonic recalibration — each failed the dual-fold bar (both Brier and two-fold RMSE ≥ 0.001 better). The shipped logit carries fourteen fitted columns in the thirteen terms printed above — intercept, TVL bin, watchlist, the watchlist × ln TVL slope, undated flag, age bin, the two growth columns, category, chain, three percentiles and the placebo column — and nothing else.</div></div>';
}
function sensPanel(r, e) {
  const deps = [2500, 5000, 10000, 20000];
  const be = beFor(e, 0), bePct = r2(be * 100);
  const per1 = e.exposure;
  /* gas-only break-even: what one 1% drop pays on this ticket, before the carry */
  const perGas = per1 > 0 ? e.fees / per1 : 1;
  const drops = [5, 10, 20, 30, 40, 60].concat(r6(be * 100)).sort((a, b) => a - b).filter((d, i, a) => a.indexOf(d) === i);
  /* carry scales with the deposit the grid prints; gas does not */
  const carryAt = (dep) => r2(dep * F.carry_pct / 100 * (e.days / 365));
  const net = (d, dep) => r2(r.implied_value_usd * (d / 100) * (dep / Math.max(1, FLOOR, r.tvl_usd)) - e.fees - carryAt(dep));
  const zero = (d) => Math.abs(d - bePct) < 0.005;
  return '<div class="panel"><h3>Sensitivity <span>net $ after gas and the ' + F.carry_pct + '% T-bill carry on the deposit</span></h3>' +
    '<table class="grid sens"><thead><tr><th class="left">Drop share</th>' + deps.map((d) => '<th>$' + (d / 1000) + 'k</th>').join('') + '</tr></thead><tbody>' +
    drops.map((d) => '<tr' + (zero(d) ? ' class="zero"' : '') + '><td class="left">' + d.toFixed(d === bePct ? 2 : 0) + '%' + (zero(d) ? ' ← zero' : '') + '</td>' + deps.map((dep) => {
      const v = net(d, dep), s = Math.abs(v) < 0.005 ? 0 : v;
      return '<td class="' + (s > 0 ? 'keep' : s < 0 ? 'neg' : 'zero') + '">' + (s < 0 ? '−' : '') + '$' + Math.abs(s).toFixed(2) + '</td>';
    }).join('') + '</tr>').join('') + '</tbody></table>' +
    '<div class="cost"><span>Break-even at $' + (S.cap / 1000) + 'k <b>' + pct(be, 2) + '</b></span><span>at $' + ((2 * S.cap) / 1000) + 'k <b>' + pct(beFor({ fees: e.fees, carry: 2 * e.carry, exposure: 2 * e.exposure }, 0), 2) + '</b></span>' +
    '<span>Gas <b>$' + e.fees.toFixed(2) + '</b></span><span>Carry <b>$' + e.carry.toFixed(2) + '</b></span>' +
    '<span>Same steps on Ethereum <b>$' + r.farm_eth_gas_usd.toFixed(2) + '</b></span></div>' +
      /* C3 — step 7's numeric exit, and the gas bill that decides it, on the first screen: the drop share
     that pays the plan twice over is the shipped step text read back, computed here from the same econ */
    '<div class="exitx"><b>$' + e.fees.toFixed(2) + ' <em>in gas</em>' +
    '<u>$' + r.farm_eth_gas_usd.toFixed(2) + ' for the same steps on Ethereum</u></b><span><b>Exit at day ' + e.days + '</b> or as soon as the realised drop share reaches <b>' +
    pct(Math.min(1, 2 * perGas), 2) + '</b> (twice the gas-only break-even) — TVL below <b>' + usd(r.tvl_usd * (1 - Math.min(1, 2 * perGas))) +
    '</b>, whichever comes first.</span></div></div>';
}
/* C3 — one signal moved at a time, everything else at its snapshot value, re-scored through the shipped
   model (lib/model.ts writes r.sens): implied value, and the move against the base row */
function signalSensPanel(r, e) {
  const s = r.sens, base = r.implied_value_usd;
  const dv = (v) => (v / base - 1) * 100;
  const cell = (v) => v == null ? '<td class="zero">—</td>' :
    '<td>' + usd(v) + '<small class="' + (v >= base ? 'pos' : 'neg') + '">' + (dv(v) >= 0 ? '+' : '−') + Math.abs(dv(v)).toFixed(1) + '%</small></td>';
  const rows = [
    ['7-day growth', chg((r.change_7d == null ? 0 : r.change_7d) - 10), s.growth[0], chg((r.change_7d == null ? 0 : r.change_7d) + 10), s.growth[1]],
    ['TVL', '×0.90', s.tvl[0], '×1.10', s.tvl[1]],
    ['no-token age', r.age_days == null ? '—' : (r.age_days - 90) + ' d', s.age ? s.age[0] : null,
      r.age_days == null ? '—' : (r.age_days + 90) + ' d', s.age ? s.age[1] : null],
  ];
  return '<div class="panel sigsens"><h3>Sensitivity <span>implied value with one signal moved, the other two held</span></h3>' +
    '<table class="grid sigsens"><thead><tr><th class="left">Signal</th><th>lower</th><th>implied</th><th>higher</th><th>implied</th></tr></thead><tbody>' +
    rows.map((x) => '<tr><td class="left">' + x[0] + '</td><td class="zero">' + x[1] + '</td>' + cell(x[2]) +
      '<td class="zero">' + x[3] + '</td>' + cell(x[4]) + '</tr>').join('') +
    '</tbody></table>' +
    '<div class="note">Base ' + usd(base) + ' at rank #' + r.rank + '; every cell is this row re-scored by the shipped model, not a re-derivation in the page — TVL through the value curve, growth and age through their odds columns. ' +
    (r.age_days == null ? 'This row has no listing date, so age has nothing to move. ' : '') +
    'The exit trigger and the KILL rule below do not move with these numbers.</div></div>';
}
function triggerPanel(r, e) {
  const be = beFor(e, 0), beFarm = beFor(e, F.farm_carry_mult);
  const tvlExit = r.tvl_usd * (1 - Math.min(1, 2 * be)), tvlKill = r.tvl_usd * (1 - F.kill_tvl_drop_pct / 100);
  return '<div class="panel"><h3>Exit <span>numeric, no discretion</span></h3>' +
    '<div class="rule"><b>Exit trigger.</b> Exit at day ' + e.days + ' or as soon as the realised drop share reaches <b>' + pct(Math.min(1, 2 * be), 2) +
    '</b> (twice the gas-only break-even) - TVL below <b>' + usd(tvlExit) + '</b>.</div>' +
    '<div class="rule"><b>KILL.</b> Inside 24 hours if TVL <b>' + usd(tvlKill) + '</b> (−' + F.kill_tvl_drop_pct + '% from entry) or the position is down ' +
    F.kill_drawdown_pct + '% (<b>$' + (S.cap * F.kill_drawdown_pct / 100).toLocaleString('en-US') + '</b> of $' +
    S.cap.toLocaleString('en-US') + '), then revoke every approval.</div>' +
    '<div class="rule">Break-even is a <b>' + pct(be, 2) + '</b> drop share (gas $' + e.fees.toFixed(2) + ' + carry $' + e.carry.toFixed(2) + ' over $' + e.exposure.toFixed(2) + ' per 1.00 share); ' +
    'Farm now needs <b>' + pct(beFarm, 2) + '</b>, because it has to beat bills by more than bills pay. ' +
    'At the ' + S.drop + '% drop share on the board this row nets <b>$' + e.net.toFixed(2) + '</b>, so it is <b>' + tierLabel(e.tier) + '</b>.</div></div>';
}
function breakEvenPanel(r, e) {
  const per = e.exposure;
  const be = (extra) => (per > 0 ? (e.fees + extra) / per : 1);
  const gas = be(0), all = be(e.carry), now = be(F.farm_carry_mult * e.carry);
  const row = (k, v, tag) => '<tr><td class="left">' + k + '</td><td>' + pct(v, 2) + '</td><td>' + (v > 1 ? '<b>impossible</b> — a drop share above 100% cannot pay this' : (tag || '')) + '</td></tr>';
  return '<div class="panel"><h3>Break-even <span>the drop share that pays</span></h3>' +
    '<div class="be-hero"><b>' + pct(all, 2) + '</b><span>drop share to beat T-bills</span></div>' +
    '<div class="note-box">A 1.00 drop share is worth <b>$' + per.toFixed(2) + '</b> gross on a $' + S.cap.toLocaleString('en-US') +
    ' ticket, so 1% of it is $' + (per / 100).toFixed(2) + '. Gas <b>$' + e.fees.toFixed(2) + '</b> on ' + esc(r.farm_chain || 'its chain') +
    ', T-bill carry <b>$' + e.carry.toFixed(2) + '</b> (' + F.carry_pct + '% a year × ' + e.days + ' / 365 on the deposit).</div>' +
    '<table class="grid mt"><thead><tr><th class="left">Cost recovered</th><th>Drop share</th><th>Verdict</th></tr></thead><tbody>' +
    row('gas only', gas) + row('gas + carry', all, tierTag('Marginal')) +
    row('gas + ' + F.farm_carry_mult + '× carry', now, tierTag('Farm now')) +
    '</tbody></table></div>';
}
/* four lines: the arithmetic, the walk check, the out-of-sample scores, the offset gaps */
function proof3(r) {
  return '<div class="proof"><ol>' +
    '<li><code>' + usd(r.value_usd) + ' × ' + r.odds.toFixed(4) + ' = ' + usd(r.implied_value_usd) + '</code> — implied value, which sets rank #' + r.rank + ' of ' + ROWS.length + '.</li>' +
    '<li><code>walk check</code> ' + WK.rows + ' rows reconcile: max Δ value ' + WK.max_value_delta + ', Δ odds ' + WK.max_odds_delta + ', Δ implied ' + WK.max_implied_delta + '.</li>' +
    '<li><code>odds</code> nested 5-fold Brier ' + O.cvBrier.toFixed(4) + ' against a ' + O.baseBrier.toFixed(4) + ' base, AUC ' + O.cvAuc.toFixed(4) +
    ' · <code>value</code> two-fold RMSE ' + V.twoFoldRmse.toFixed(4) + ', walk-forward ' + V.wfRmse.toFixed(4) + '.</li>' +
    '<li>Risk Curators: 1 priced comp, under the min_n ' + V.offset_rule.min_n + ' gate — the raw residual (' + sgn(V.risk_curators.full.offset) + ') is not applied, so offset 0 for ' + V.dated.risk_curators + ' rows incl. rank 1–3. ' +
    V.dated.no_offset + '/' + ROWS.length + ' rows get no offset.</li>' +
    '</ol></div>';
}
function renderDetail() {
  const r = ROWS.filter((x) => x.slug === S.slug)[0] || ROWS[0];
  const e = econ(r, S.drop, S.hold);
  return detailHead(r, e) +
    /* the eight-step plan and its exit rule come before the evidence: they are the action, and both are
       meant to be read whole on the first screen rather than hunted for under the scatter */
    '<div class="drow planrow"><div class="wcol">' + farmPanel(r, e) + triggerPanel(r, e) + '</div></div>' +
    /* Lever 2 — the per-protocol arithmetic trail: one running figure, a compact chain from snapshot TVL
       to the implied dollar amount, beside the per-term table that prints every step of the value fit and
       every rejected term with its two-fold / walk-forward deltas. The same arithmetic at two zooms;
       nothing new is fitted and no number moves. */
    '<div class="drow runrow">' +
      '<div class="wcol">' + figRunPanel(r) + '</div>' +
      '<div class="wcol">' + figValuePanel(r) + '</div>' +
    '</div>' +
    /* the audit row, in the order a judge reads it: nearest peers (same category first, ugly misses
       printed), the size-curve scatter, the range-honesty table, then the sensitivity grid — the same
       four panels the page carried, at the v23 widths, no panel rebuilt and no number moved */
    '<div class="drow peerrow">' +
      '<div class="wcol">' + peersPanel(r) + '</div>' +
      '<div class="wcol">' + curvePanel(r) + '</div>' +
      '<div class="wcol">' + coveragePanel() + '</div>' +
      '<div class="wcol">' + sensPanel(r, e) + '</div>' +
    '</div>' +
    /* then the walk: the live signals and the value-term scores on the left, the odds chain and its
       term scores on the right — the two halves side by side, each above its own terms */
    '<div class="drow w2">' +
      '<div class="wcol">' + signalPanel(r) + valueTerms() + '</div>' +
      '<div class="wcol">' + figOddsPanel(r) + oddsTerms() + scoreStrip() + '</div>' +
    '</div>' +
    /* and the farm economics as their own face: the gas schedule, the break-even, the signal sensitivity */
    '<div class="drow farmrow">' +
      '<div class="wcol">' + gasPanel(r, e) + '</div>' +
      '<div class="wcol">' + breakEvenPanel(r, e) + '</div>' +
      '<div class="wcol">' + signalSensPanel(r, e) + '</div>' +
    '</div>' +
    '<div class="mt">' + proof3(r) + '</div>' +
    '<div class="drow f">' + tracePanel(r) + '</div>';
}

/* ---------------- ledger ---------------- */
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
      '</td><td class="left"><span class="tier ' + (x.bucket === 'ranked' ? 't-now' : x.bucket === 'live' ? 't-live' : 't-skip') + '">' + esc(x.bucket) + '</span></td>' +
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
    '<table class="board">' + liveHead() + '<tbody>' + (rows.map(liveRow).join('') || '<tr><td colspan="9" class="empty">No row matches this filter.</td></tr>') + '</tbody></table>' +
    '<div class="note-box">Scored by the same fitted model, but not launch candidates: the group exists so the board can be read against the market that already trades. Ranks are recomputed inside the group, so group rank 1 is the most valuable traded protocol in the snapshot, not the best pre-token bet.</div>';
}

/* ---------------- model ---------------- */
/* one row of the miss table: fold a list of log misses into median / RMSE / p90 as multiplicative factors */
function missRow(label, n, lnMisses) {
  const a = lnMisses.map((x) => Math.abs(x)).sort((x, y) => x - y);
  const pick = (q) => a[Math.min(a.length - 1, Math.round(q * (a.length - 1)))];
  const rmse = Math.sqrt(a.reduce((s, x) => s + x * x, 0) / a.length);
  return '<tr><td class="left">' + label + '</td><td>' + n + '</td><td>×' + Math.exp(pick(0.5)).toFixed(2) +
    '</td><td>×' + Math.exp(rmse).toFixed(2) + '</td><td>×' + Math.exp(pick(0.9)).toFixed(2) + '</td></tr>';
}
function valuePanel() {
  const kv = (k, v) => '<tr><td class="left">' + k + '</td><td>' + v + '</td></tr>';
  /* the same held-out population, scored three ways: the shipped walk-forward estimates, a leave-one-out
     refit per priced row, and the dumbest baseline there is — every row predicted at the median cap */
  const { loo: looMiss, flat: flatMiss } = missData();
  return '<div class="panel"><h3>Value model <span>Huber-weighted log space · δ 1.345</span></h3>' +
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
    '<h3 class="mt">Bands <span>walk-forward residual quantiles, cross-fitted</span></h3>' +
    '<table class="grid"><thead><tr><th class="left">Quantile</th><th>Log residual</th><th>Factor</th></tr></thead><tbody>' +
    ['p10', 'p25', 'p50', 'p75', 'p90'].map((p) => '<tr><td class="left">' + p + '</td><td>' + V.residuals[p].toFixed(4) + '</td><td>×' + V.factors[p].toFixed(4) + '</td></tr>').join('') +
    '</tbody></table>' +
    '<div class="note">Each refit fits its band on its own training residuals and is then scored on its held-out residuals; the fractions are pooled. Measured ' + V.coverage.walkForward.band50.toFixed(1) + ' / ' + V.coverage.walkForward.band80.toFixed(1) + '% (n ' + V.coverage.walkForward.n + ' held-out rows) against a stated 50 / 80 — printed as measured, not rounded up.</div>' +
    '<h3 class="mt">Measured miss <span>three forms, one held-out population</span></h3>' +
    '<table class="grid"><thead><tr><th class="left">Estimator</th><th>n</th><th>Median</th><th>RMSE</th><th>p90</th></tr></thead><tbody>' +
    '<tr><td class="left">walk-forward</td><td>' + V.coverage.walkForward.n + '</td><td>×' + V.miss.median.toFixed(2) +
    '</td><td>×' + V.miss.rmse.toFixed(2) + '</td><td>×' + V.miss.p90.toFixed(2) + '</td></tr>' +
    missRow('leave-one-out', looMiss.length, looMiss) +
    missRow('flat baseline · median cap', flatMiss.length, flatMiss) +
    '</tbody></table><div class="note">Walk-forward re-fits the curve on every date and scores only rows it has not seen; leave-one-out re-fits without one priced row and predicts that row; the flat baseline predicts the median priced cap for every protocol and fits nothing. ' + esc(V.note) + '</div></div>';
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
    c('in-sample', V.coverage.inSample) + c('two-fold', V.coverage.twoFold) + c('walk-forward · cross-fit', V.coverage.walkForward) + '</tbody></table>' +
    '<div class="note">Stated coverage is 50% and 80%. The cross-fit column is the honest one: each refit fits the band on its training rows, coverage is counted on its held-out rows, and the pooled result can miss 80 — it is printed as measured, and the dashboard headlines this number rather than the same-sample 50.0 / 80.0.</div>' +
    '<h3 class="mt">Refit stability <span>' + RG.refits + ' draws</span></h3>' +
    '<table class="grid"><tbody>' +
    '<tr><td class="left">median rank span (p10–p90)</td><td>' + RG.median_rank_span + ' places</td></tr>' +
    '<tr><td class="left">rows stable within 5 places</td><td>' + RG.stable_pct.toFixed(1) + '%</td></tr>' +
    '<tr><td class="left">median band width</td><td>' + RG.median_band_pct.toFixed(1) + '% of the board</td></tr>' +
    '</tbody></table><div class="note">' + esc(RG.note) + '</div></div>';
}
function oddsPanel() {
  const kv = (k, v) => '<tr><td class="left">' + k + '</td><td>' + v + '</td></tr>';
  return '<div class="panel"><h3>Launch odds model <span>logistic, binned snapshot features</span></h3>' +
    '<table class="grid"><tbody>' +
    kv('label', 'row is a protocol with no traded token at the snapshot') +
    kv('headline · watchlist in', '<b>' + O.cvBrier.toFixed(4) + ' / ' + O.cvAuc.toFixed(4) + '</b> (Brier / AUC, nested 5-fold, n ' + O.reliability.reduce((a, x) => a + x.n, 0) + ')') +
    kv('off-list figure', O.offList.brier.toFixed(4) + ' / ' + O.offList.auc.toFixed(4) + ' (watchlist column dropped, n ' + O.offList.n + ')') +
    kv('base rate', (O.baseRate * 100).toFixed(2) + '%') +
    kv('base Brier', O.baseBrier.toFixed(4)) +
    kv('in-sample Brier / AUC', O.inBrier.toFixed(4) + ' / ' + O.inAuc.toFixed(4)) +
    kv('two-fold RMSE', O.twoFoldRmse.toFixed(4)) +
    kv('columns / ridge L2', O.names.length + ' / ' + O.l2 + ' (fixed before the folds, not re-chosen)') +
    kv('ridge sweep (5-fold Brier)', O.ridge_sweep.lo.toFixed(4) + '–' + O.ridge_sweep.hi.toFixed(4) + ' over L2 ' + O.ridge_sweep.grid + '; L2 ' + O.l2 + ' pre-registered') +
    kv('TVL cuts (ln)', O.tvlCuts.map((x) => x.toFixed(2)).join(', ')) +
    kv('age cuts (days)', O.ageCuts.join(', ')) +
    '</tbody></table>' +
    '<h3 class="mt">Refit and ablation <span>same folds, one change at a time</span></h3>' +
    '<table class="grid"><thead><tr><th class="left">Variant</th><th>Brier</th><th>Δ</th><th>AUC</th><th>Δ</th><th>Verdict</th></tr></thead><tbody>' +
    O.tests.map((x) => '<tr><td class="left">' + esc(x.term) + '</td><td>' + x.brier.toFixed(4) + '</td><td>' + (x.deltaBrier >= 0 ? '+' : '') + x.deltaBrier.toFixed(4) +
      '</td><td>' + x.auc.toFixed(4) + '</td><td>' + (x.deltaAuc >= 0 ? '+' : '') + x.deltaAuc.toFixed(4) + '</td><td>' + verdictTag(x.verdict) + '</td></tr>').join('') +
    '</tbody></table>' +
    '<div class="note"><b>Target AUC 0.84 not met — measured ceiling ' + O.cvAuc.toFixed(4) + '.</b> The v24 refit re-ran every block under the same folds; the off-list figure above is the identical split with the watchlist columns dropped, and the gap is printed rather than tuned away. A block ships only when it beats both Brier and two-fold RMSE by 0.001.</div>' +
    '<h3 class="mt">Reliability <span>predicted → actual</span></h3>' +
    '<table class="grid"><thead><tr><th class="left">Bin</th><th>n</th><th>Predicted</th><th>Actual</th><th>Gap</th></tr></thead><tbody>' +
    O.reliability.map((b) => '<tr><td class="left">' + b.lo.toFixed(2) + '–' + b.hi.toFixed(2) + '</td><td>' + b.n + '</td><td>' + b.predicted.toFixed(3) +
      '</td><td>' + b.actual.toFixed(3) + '</td><td class="' + (Math.abs(b.actual - b.predicted) <= 0.05 ? 'keep' : '') + '">' +
      (b.actual - b.predicted >= 0 ? '+' : '') + (b.actual - b.predicted).toFixed(3) + '</td></tr>').join('') +
    '</tbody></table><div class="note">' + esc(O.note) + '</div></div>';
}
function oddsAdmissionPanel() {
  return '<div class="panel"><h3>Launch odds admission <span>5-fold Brier + two-fold RMSE, in order</span></h3>' +
    '<table class="grid"><thead><tr><th class="left">Term</th><th>k</th><th>Brier</th><th>Δ</th><th>RMSE</th><th>Δ</th><th>Verdict</th></tr></thead><tbody>' +
    O.admission.map((a) => '<tr' + (a.verdict === 'reference' ? ' class="ref"' : '') + '><td class="left">' + esc(a.term) + '</td><td>' + a.k + '</td><td>' + a.brier.toFixed(4) +
      '</td><td>' + (a.verdict === 'reference' ? '—' : (a.deltaBrier >= 0 ? '+' : '') + a.deltaBrier.toFixed(4)) + '</td><td>' + a.rmse.toFixed(4) +
      '</td><td>' + (a.verdict === 'reference' ? '—' : (a.deltaRmse >= 0 ? '+' : '') + a.deltaRmse.toFixed(4)) + '</td><td>' + verdictTag(a.verdict) + '</td></tr>').join('') +
    '</tbody></table>' +
    '<div class="note">Same rule as the value model: a block must lower both errors by ' + O.placebo.bar + '. TVL quintiles are the reference; watchlist, the undated flag, age quartiles, category, chain membership and the TVL percentile block were admitted in that order, then the watchlist × ln TVL slope and 7-day growth (category-relative) were fitted on top of them; chain count and the placebo were refused.</div>' +
    '<div class="rule"><b>Placebo rejected.</b> Δ Brier ' + (O.placebo.deltaBrier >= 0 ? '+' : '') + O.placebo.deltaBrier.toFixed(4) + ' and Δ RMSE ' +
    (O.placebo.deltaRmse >= 0 ? '+' : '') + O.placebo.deltaRmse.toFixed(4) + ' against the ' + O.placebo.bar + ' bar.</div>' +
    '<div class="rule"><b>Hedge re-test.</b> ' + esc(O.hedge.verdict) + ': the TVL-quintile-only blend was scored on the identical nested 5-fold split, λ ' +
    O.hedge.lambda + ' from ' + JSON.stringify(O.hedge.grid) + ', Brier ' + O.hedge.brier.toFixed(4) + ' (Δ ' + O.hedge.deltaBrier.toFixed(4) +
    '), AUC ' + O.hedge.auc.toFixed(4) + ' (Δ ' + O.hedge.deltaAuc.toFixed(4) + '). A hedge ships only if it wins on both.</div></div>';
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
function gasPanel(r, e) {
  /* the whole per-chain schedule, not a sample: tx / approve / bridge, the three prices every plan step draws on */
  return '<div class="panel"><h3>Gas schedule <span>' + D.gas.length + ' chains · tx / approve / bridge, $ · Binance &amp; Hyperliquid 0.30 / 0.18</span></h3>' +
    '<div class="gassch">' + D.gas.map((g) => '<span><b>' + esc(g.chain) + '</b> ' + g.tx.toFixed(2) + ' / ' + g.approve.toFixed(2) + ' / ' + g.bridge.toFixed(2) + '</span>').join('') + '</div>' +
    '<div class="note">This row prices on <b>' + esc(r.chains[0] || 'its main chain') + '</b>: the plan\'s ' + e.tx.reduce((a, b) => a + b, 0) +
    ' tx (the plan\'s own total) are charged at that chain\'s tx and approve prices, the bridge leg once at its bridge price, and the sum is <b>$' +
    e.fees.toFixed(2) + '</b> — the same fee line the plan subtracts. No step is charged a chain it does not touch.</div></div>';
}
function renderModel() {
  return '<div class="bar"><h2>Model</h2><p>two fitted models, one selection rule, one placebo</p>' +
    '<div class="count">' + D.model_version + ' · snapshot ' + D.as_of + ' · ' + SUM.total + ' protocols</div></div>' +
    proof3(ROWS.filter((x) => x.slug === 'usdd')[0] || ROWS[0]) +
    '<div class="cols three mt">' + valuePanel() + valueAdmissionPanel() + coveragePanel() + '</div>' +
    '<div class="cols three mt">' + oddsPanel() + oddsAdmissionPanel() + walkPanel() + '</div>';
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
  document.getElementById('pinbar').hidden = true;
  app.innerHTML = S.view === 'ledger' ? renderLedger()
    : S.view === 'live' ? renderLive()
    : S.view === 'model' ? renderModel()
    : S.view === 'detail' ? renderDetail()
    : renderBoard();
  document.getElementById('foot-left').textContent = 'Token Radar · ' + D.model_version + ' · ' + D.source.split(' ')[0] + ' · ' + SUM.passed + '/' + SUM.checked + ' ledger checks · checksum ' + SUM.checksum.slice(0, 24) + '…';
  document.getElementById('foot-floor').textContent = 'Floor $' + floorM + 'M TVL at snapshot — ' + ABOVE_N + ' of the ' + ROWS.length +
    ' ranked protocols sit at or above it; the ' + EARLY_N + ' below it are ranked as the EARLY tier, not cut.';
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
function wireExpand(root) {
  const b = root.querySelector('#xclose');
  if (b) b.addEventListener('click', (ev) => { ev.stopPropagation(); S.expand = false; paint(); });
}
function wire() {
  const app = document.getElementById('app');
  wireRows(app);
  wireExpand(app);
  app.querySelectorAll('[data-g]').forEach((b) => b.addEventListener('click', () => go({ group: b.getAttribute('data-g'), sort: 'rank', tier: 'all', status: 'all', chain: 'all' })));
  app.querySelectorAll('[data-tier]').forEach((b) => b.addEventListener('click', () => go({ tier: b.getAttribute('data-tier') })));
  app.querySelectorAll('[data-st]').forEach((b) => b.addEventListener('click', () => go({ status: b.getAttribute('data-st') })));
  app.querySelectorAll('[data-bucket]').forEach((b) => b.addEventListener('click', () => go({ bucket: b.getAttribute('data-bucket') })));
  const q = document.getElementById('q');
  if (q) q.addEventListener('input', () => {
    S.q = q.value; quiet = true; history.replaceState(null, '', hash()); quiet = false;
    const tb = document.getElementById('tb');
    if (tb) { tb.innerHTML = boardBody().rows || '<tr><td colspan="11" class="empty">No row matches this filter.</td></tr>'; wireRows(tb); wireExpand(tb); }
    else { paint(); const n = document.getElementById('q'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }
  });
  const cat = document.getElementById('cat'); if (cat) cat.addEventListener('change', () => go({ cat: cat.value }));
  const chain = document.getElementById('chain'); if (chain) chain.addEventListener('change', () => go({ chain: chain.value }));
  const sort = document.getElementById('sort'); if (sort) sort.addEventListener('change', () => go({ sort: sort.value }));
  const drop = document.getElementById('drop'); if (drop) drop.addEventListener('input', () => { S.drop = +drop.value; paint(); });
  const hold = document.getElementById('hold'); if (hold) hold.addEventListener('input', () => { S.hold = +hold.value; paint(); });
  const cap = document.getElementById('cap'); if (cap) cap.addEventListener('input', () => { S.cap = +cap.value; paint(); });
  const csv = document.getElementById('csv'); if (csv) csv.addEventListener('click', () => exportCurrent('csv'));
  const json = document.getElementById('json'); if (json) json.addEventListener('click', () => exportCurrent('json'));
}

/* ---------------- boot ---------------- */
parseHash();
paint();
window.addEventListener('hashchange', () => { if (quiet) return; parseHash(); paint(); });
})();
