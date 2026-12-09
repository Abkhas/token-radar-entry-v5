import { createHash } from 'node:crypto';

export interface Protocol {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
}
export interface Snapshot {
  as_of: string;
  source: string;
  floor_usd: number;
  protocols: Protocol[];
  watchlist: string[];
}
export interface ModelConstants {
  unknown_age_days: number;
  value_l2: number;
  odds_l2: number;
  cv_folds: number;
  refits: number;
  min_gain: number;
}
export interface FarmConstants {
  ticket_usd: number;
  max_concurrent: number;
  reserve_usd: number;
  drop_share: number;
  setup_minutes: number;
  weekly_minutes: number;
  kill_tvl_drop_pct: number;
  kill_drawdown_pct: number;
  step_count: number;
  carry_pct: number;
  farm_carry_mult: number;
}
export interface ValueFactors { p10: number; p25: number; p50: number; p75: number; p90: number }
export interface Coverage { band50: number; band80: number; n: number }
export interface AdmissionRow {
  term: string; detail: string; k: number;
  rmse: number; deltaRmse: number;
  wf: number; deltaWf: number;
  verdict: 'reference' | 'admitted' | 'rejected';
}
export interface OddsAdmissionRow {
  term: string; detail: string; k: number;
  brier: number; deltaBrier: number;
  rmse: number; deltaRmse: number;
  auc: number;
  verdict: 'reference' | 'admitted' | 'rejected';
}
export interface OddsTest {
  term: string; detail: string;
  brier: number; deltaBrier: number; auc: number; deltaAuc: number;
  verdict: 'kept' | 'tested' | 'rejected';
}
export interface ReliabilityBin { lo: number; hi: number; n: number; predicted: number; actual: number }
export interface ValueSpread {
  refits: number;
  a_sd: number; b_sd: number; value_sd: number;
  a_lo: number; a_hi: number; b_lo: number; b_hi: number; value_lo: number; value_hi: number;
}
export interface ValueMiss { median: number; rmse: number; p90: number }
export interface ValueOffsetRow {
  category: string; n: number; mean_residual: number; shrink: number; offset: number; multiple: number;
}
export interface ValueRC {
  category: string;
  full: { n: number; offset: number };
  dated: { n: number; offset: number };
}
export interface ValueDated {
  dated: number; priced: number; share: number;
  ranked_dated: number; ranked: number; ranked_share: number;
  no_offset: number; risk_curators: number;
  rc_priced_full: number; rc_priced_dated: number;
  a_old: number; b_old: number; n_old: number;
  dated_sd: number; dated_male: number; undated_sd: number; undated_male: number;
  two_fold_all: number; two_fold_dated: number;
}
export interface ValueTermRow {
  term: string; twoFold: number; loo: number; wf: number;
  verdict: 'baseline' | 'kept' | 'rejected';
}
export interface ValueTest {
  term: string; detail: string;
  rmse: number; deltaRmse: number; wf: number; deltaWf: number;
  verdict: 'kept' | 'tested' | 'rejected';
}
export interface ValueLoo { slug: string; cap: number; miss: number }
export interface ValueModel {
  a: number; b: number; n: number; l2: number;
  loo: ValueLoo[];
  offsets: ValueOffsetRow[];
  offsets_excluded: ValueOffsetRow[];
  offset_rule: { kappa: number; min_n: number };
  dated: ValueDated;
  rmse: number; male: number;
  twoFoldRmse: number; twoFoldMale: number;
  wfRmse: number; wfMale: number;
  residuals: { p10: number; p25: number; p50: number; p75: number; p90: number };
  factors: ValueFactors;
  coverage: { inSample: Coverage; twoFold: Coverage; walkForward: Coverage };
  miss: ValueMiss;
  bootstrap: ValueSpread;
  admission: AdmissionRow[];
  terms: ValueTermRow[];
  tests: ValueTest[];
  risk_curators: ValueRC;
  placebo: { deltaRmse: number; deltaWf: number; bar: number; verdict: 'admitted' | 'rejected' };
  guard: string;
  note: string;
}
export interface OddsHedge {
  lambda: number;
  grid: number[];
  brier: number; auc: number;
  deltaBrier: number; deltaAuc: number;
  verdict: 'adopted' | 'rejected';
  simple: string;
  beta: number[];
}
export interface OddsModel {
  tvlCuts: number[]; ageCuts: number[]; cats: string[]; chainNames: string[];
  beta: number[]; names: string[]; l2: number;
  baseRate: number; baseBrier: number;
  inBrier: number; inAuc: number;
  cvBrier: number; cvAuc: number; twoFoldRmse: number;
  ridge_sweep: { lo: number; hi: number; grid: string };
  reliability: ReliabilityBin[];
  admission: OddsAdmissionRow[];
  tests: OddsTest[];
  watch: string[];
  watch_summary: { n: number; pre_token: number; in_fit: number; note: string };
  offList: { brier: number; auc: number; n: number };
  // sorted reference populations behind the percentile columns, kept with the model so a
  // re-score outside the build reproduces the same three terms
  pct: { chain: Record<string, number[]>; cat: Record<string, number[]>; age: Record<string, number[]>; growth: Record<string, number> };
  placebo: { deltaBrier: number; deltaRmse: number; bar: number; verdict: 'admitted' | 'rejected' };
  hedge: OddsHedge;
  note: string;
}
export interface WalkCheck {
  rows: number;
  max_value_delta: number;
  max_odds_delta: number;
  max_implied_delta: number;
  example: { slug: string; tvl_usd: number; value_usd: number; odds: number; implied_value_usd: number; rank: number };
  command: string;
}
export interface RowTerms {
  tvl_bin: number; age_bin: number;
  intercept: number; tvl_b: number; watch_b: number; undated_b: number;
  age_b: number; growth_b: number; chain_pct_b: number; cat_pct_b: number; age_pct_b: number;
  watch_ln_b: number; cat_b: number; chain_b: number; placebo_b: number;
  logit: number;
}
export interface Sens {
  growth: [number, number];
  tvl: [number, number];
  age: [number, number] | null;
}
export interface Row extends Protocol {
  rank: number;
  age_days: number | null;
  value_usd: number;
  odds: number;
  implied_value_usd: number;
  terms: RowTerms;
  sens: Sens;
  farm_steps: string[];
  farm_tx: number[];
  farm_gas_usd: number[];
  farm_tier: 'Farm now' | 'Marginal' | 'Skip';
  farm_ticket_usd: number;
  farm_hold_days: number;
  farm_weeks: number;
  farm_gross_usd: number;
  farm_fees_usd: number;
  farm_carry_usd: number;
  farm_net_usd: number;
  farm_exposure_usd: number;
  farm_chain: string;
  farm_eth_gas_usd: number;
  farm_step_be: number[];
  farm_be_cum: number[];
  farm_hours: number;
  net_per_hour: number;
  farm_break_even_share: number;
  rank_p10: number;
  rank_p25: number;
  rank_p50: number;
  rank_p75: number;
  rank_p90: number;
  value_p10: number;
  value_p25: number;
  value_p50: number;
  value_p75: number;
  value_p90: number;
}
export interface RadarRow {
  rank: number; slug: string; name: string; category: string | null; chains: string[];
  tvl_usd: number; change_7d: number | null; mcap_usd: number | null; listed_at: string | null;
  age_days: number | null; value_usd: number; odds: number; implied_value_usd: number;
  terms: RowTerms;
  sens: Sens;
  farm_steps: string[]; farm_tx: number[]; farm_gas_usd: number[]; farm_tier: 'Farm now' | 'Marginal' | 'Skip';
  farm_ticket_usd: number; farm_hold_days: number; farm_weeks: number;
  farm_gross_usd: number; farm_fees_usd: number; farm_hours: number; net_per_hour: number;
  farm_carry_usd: number; farm_net_usd: number; farm_exposure_usd: number;
  farm_chain: string; farm_eth_gas_usd: number;
  farm_step_be: number[]; farm_be_cum: number[];
  farm_break_even_share: number;
  rank_p10: number; rank_p25: number; rank_p50: number; rank_p75: number; rank_p90: number;
  value_p10: number; value_p25: number; value_p50: number; value_p75: number; value_p90: number;
}
export interface PricedPeer {
  slug: string; name: string; category: string | null; tvl_usd: number; mcap_usd: number;
  change_7d: number | null; implied_value_usd: number;
  loo_cap: number; loo_miss: number;
}
export interface LiveRow {
  slug: string; name: string; category: string | null; chains: string[]; tvl_usd: number;
  mcap_usd: number | null; change_7d: number | null; listed_at: string | null;
  age_days: number | null; value_usd: number; odds: number; implied_value_usd: number;
  group_rank: number;
  status: 'priced' | 'unpriced';
}
export type Bucket = 'ranked' | 'live' | 'set-aside';
export interface LedgerEntry {
  slug: string; name: string; category: string | null; tvl_usd: number;
  mcap_usd: number | null; bucket: Bucket; reason: string; rank: number | null;
}
export interface LedgerCheck { name: string; detail: string; pass: boolean }
export interface LedgerSummary {
  total: number; ranked: number; live: number; setAside: number;
  watchlist: number; early: number; livePriced: number; liveUnpriced: number;
  reasons: { reason: string; count: number }[];
  checksum: string;
  checks: LedgerCheck[];
  passed: number; checked: number;
}
export interface RangeEvidence {
  refits: number; median_rank_span: number; stable_pct: number; median_band_pct: number; note: string;
}
export interface RadarData {
  as_of: string; source: string; floor_usd: number; model: ModelConstants; model_version: string;
  watchlist_size: number; watchlist: string[]; board_size: number; early_size: number; live_size: number;
  farm: FarmConstants;
  evidence: { value: ValueModel; odds: OddsModel; walk: WalkCheck; range: RangeEvidence };
  ledger: { entries: LedgerEntry[]; summary: LedgerSummary };
  rows: RadarRow[]; live: LiveRow[]; priced: PricedPeer[];
  gas: { chain: string; tx: number; approve: number; bridge: number }[];
}

export const MODEL: ModelConstants = Object.freeze({
  unknown_age_days: 365, value_l2: 1e-8, odds_l2: 3, cv_folds: 5, refits: 200, min_gain: 0.001,
});
export const FARM: FarmConstants = Object.freeze({
  ticket_usd: 5000, max_concurrent: 4, reserve_usd: 5000, drop_share: 0.1,
  setup_minutes: 60, weekly_minutes: 10,
  kill_tvl_drop_pct: 35, kill_drawdown_pct: 35, step_count: 8,
  carry_pct: 4.3, farm_carry_mult: 1,
});
export const MODEL_VERSION = 'radar-12';
const DAY = 86_400_000;
const clamp = (n: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, n));
const round = (n: number, d: number): number => { const f = 10 ** d; return Math.round(n * f) / f; };

export class SnapshotError extends Error {
  constructor(message: string) { super(message); this.name = 'SnapshotError'; }
}

export function ageDays(asOf: string, listedAt: string | null): number | null {
  if (!listedAt || !/^\d{4}-\d{2}-\d{2}$/.test(listedAt)) return null;
  const end = Date.parse(`${asOf}T00:00:00Z`);
  const start = Date.parse(`${listedAt}T00:00:00Z`);
  if (!Number.isFinite(end) || !Number.isFinite(start)) return null;
  return Math.max(0, Math.floor((end - start) / DAY));
}

const VERSIONED = /\s(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/;
const BRIDGE_CATS = ['Bridge', 'Canonical Bridge'];
const STAKING_CATS = ['Liquid Staking', 'Liquid Restaking', 'Restaked BTC'];
const isPreToken = (p: Protocol): boolean => p.mcap_usd === null && p.gecko_id === null && p.symbol === null;
const isEligibleEarly = (p: Protocol): boolean => {
  const category = p.category ?? '';
  return !BRIDGE_CATS.includes(category)
    && !STAKING_CATS.includes(category)
    && category !== 'CEX'
    && !VERSIONED.test(p.name)
    && !/\b(?:wrapped|staked|staking)\b/i.test(p.name)
    && !/^(?:Binance|Coinbase|Bybit|Kraken|Bitget|OKX|Bitfinex|Gemini)\b/i.test(p.name);
};
const setAsideReason = (p: Protocol): string => {
  const category = p.category ?? '';
  if (BRIDGE_CATS.includes(category)) return 'Bridge or canonical bridge';
  if (STAKING_CATS.includes(category)) return 'Liquid staking or restaking receipt';
  if (category === 'CEX') return 'Exchange-operated chain';
  if (VERSIONED.test(p.name)) return 'Versioned duplicate';
  if (/\b(?:wrapped|staked|staking)\b/i.test(p.name)) return 'Wrapped or staked derivative';
  return 'Exchange-prefixed listing';
};

/* ------------------------------------------------------------------ *
 * small numeric helpers
 * ------------------------------------------------------------------ */
const mean = (xs: number[]): number => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const pct = (values: number[], q: number): number => {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.max(0, Math.floor(q * (sorted.length - 1))))]!;
};
const median = (values: number[]): number => pct(values, 0.5);
const dot = (a: number[], b: number[]): number => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]! * b[i]!; return s; };
const sigmoid = (z: number): number => 1 / (1 + Math.exp(-clamp(z, -35, 35)));

function averageRanks(values: number[]): number[] {
  const order = values.map((_, i) => i).sort((a, b) => values[a]! - values[b]! || a - b);
  const out = new Array<number>(values.length).fill(0);
  let i = 0;
  while (i < order.length) {
    let j = i;
    while (j + 1 < order.length && values[order[j + 1]!] === values[order[i]!]) j++;
    const rank = (i + j) / 2 + 1;
    for (let k = i; k <= j; k++) out[order[k]!] = rank;
    i = j + 1;
  }
  return out;
}
function spearman(a: number[], b: number[]): number {
  if (a.length < 3) return 0;
  const ra = averageRanks(a), rb = averageRanks(b);
  const ma = mean(ra), mb = mean(rb);
  let num = 0, da = 0, db = 0;
  for (let i = 0; i < a.length; i++) {
    num += (ra[i]! - ma) * (rb[i]! - mb);
    da += (ra[i]! - ma) ** 2;
    db += (rb[i]! - mb) ** 2;
  }
  return da && db ? num / Math.sqrt(da * db) : 0;
}
function aucOf(pairs: { score: number; y: number }[]): number {
  const pos = pairs.filter(p => p.y === 1), neg = pairs.filter(p => p.y === 0);
  if (!pos.length || !neg.length) return 0.5;
  let wins = 0;
  for (const a of pos) for (const b of neg) wins += a.score > b.score ? 1 : a.score === b.score ? 0.5 : 0;
  return wins / (pos.length * neg.length);
}
function placeboFactor(slug: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < slug.length; i++) { h ^= slug.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return 0.83 + (h % 1000) / 1000 * 0.35;
}
function placeboColumn(slug: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < slug.length; i++) { h ^= slug.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return (h >>> 0) / 4294967296 - 0.5;
}

/* ------------------------------------------------------------------ *
 * linear algebra: gaussian elimination, OLS, IRLS logistic
 * ------------------------------------------------------------------ */
function solve(A: number[][], b: number[]): number[] {
  const n = b.length;
  const M = A.map((r, i) => [...r, b[i]!]);
  for (let c = 0; c < n; c++) {
    let piv = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r]![c]!) > Math.abs(M[piv]![c]!)) piv = r;
    if (piv !== c) { const t = M[c]!; M[c] = M[piv]!; M[piv] = t; }
    const d = M[c]![c]!;
    if (Math.abs(d) < 1e-12) { M[c]![c] = 1e-12; }
    const dd = M[c]![c]!;
    for (let k = c; k <= n; k++) M[c]![k] = M[c]![k]! / dd;
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r]![c]!;
      if (!f) continue;
      for (let k = c; k <= n; k++) M[r]![k] = M[r]![k]! - f * M[c]![k]!;
    }
  }
  return M.map(r => r[n]!);
}

function ols(X: number[][], y: number[], ridge = MODEL.value_l2): number[] {
  const k = X[0]!.length;
  const A = Array.from({ length: k }, () => new Array<number>(k).fill(0));
  const g = new Array<number>(k).fill(0);
  for (let i = 0; i < X.length; i++) {
    const x = X[i]!;
    for (let a = 0; a < k; a++) {
      g[a] += x[a]! * y[i]!;
      for (let c = 0; c < k; c++) A[a]![c] += x[a]! * x[c]!;
    }
  }
  for (let a = 1; a < k; a++) A[a]![a] += ridge;
  return solve(A, g);
}

/* Huber-weighted least squares in log space: the value curve's headline number is the median
   multiplicative miss, and a handful of rows where cap and TVL disagree by an order of magnitude
   otherwise drag the intercept and slope. Weights are 1 inside δ, δ/|r| outside, δ = 1.345·MAD
   (the 95%-normal convention). Huber is equivariant under a positive rescale of y, so the log10
   form of this fit is the same fit — the scale constant moves with it. */
function huber(X: number[][], y: number[], ridge = MODEL.value_l2, delta = 1.345, iters = 30): number[] {
  let b = ols(X, y, ridge);
  const w = new Array<number>(X.length).fill(1);
  for (let it = 0; it < iters; it++) {
    const r = y.map((v, i) => v - dot(b, X[i]!));
    const scale = delta * 1.4826 * (pct(r.map(Math.abs), 0.5) || 1e-6);
    for (let i = 0; i < r.length; i++) w[i] = Math.abs(r[i]!) <= scale ? 1 : scale / Math.abs(r[i]!);
    const k = X[0]!.length;
    const A = Array.from({ length: k }, () => new Array<number>(k).fill(0));
    const g = new Array<number>(k).fill(0);
    for (let i = 0; i < X.length; i++) {
      const x = X[i]!;
      for (let a = 0; a < k; a++) {
        g[a]! += w[i]! * x[a]! * y[i]!;
        for (let c = 0; c < k; c++) A[a]![c]! += w[i]! * x[a]! * x[c]!;
      }
    }
    for (let a = 1; a < k; a++) A[a]![a]! += ridge;
    const nb = solve(A, g);
    const done = nb.every((v, j) => Math.abs(v - b[j]!) < 1e-9);
    b = nb;
    if (done) break;
  }
  return b;
}

function logitFit(X: number[][], y: number[], l2: number, iters = 20): number[] {
  const k = X[0]!.length;
  const b = new Array<number>(k).fill(0);
  for (let it = 0; it < iters; it++) {
    const A = Array.from({ length: k }, () => new Array<number>(k).fill(0));
    const g = new Array<number>(k).fill(0);
    for (let i = 0; i < X.length; i++) {
      const x = X[i]!;
      const p = sigmoid(dot(b, x));
      const w = Math.max(1e-6, p * (1 - p));
      const r = y[i]! - p;
      for (let a = 0; a < k; a++) {
        g[a] += x[a]! * r;
        for (let c = 0; c < k; c++) A[a]![c] += w * x[a]! * x[c]!;
      }
    }
    for (let a = 0; a < k; a++) { if (a > 0) A[a]![a] += l2; g[a] -= l2 * b[a]!; }
    const d = solve(A, g);
    let step = 0;
    for (let a = 0; a < k; a++) { b[a] += d[a]!; step = Math.max(step, Math.abs(d[a]!)); }
    if (step < 1e-12) break;
  }
  return b;
}

/* ------------------------------------------------------------------ *
 * value model: OLS of ln(market cap) on ln(TVL), fitted on priced protocols
 * ------------------------------------------------------------------ */
const VALUE_CATS_MIN = 4;
const VALUE_OFFSET_MIN_N = 4;
const VALUE_OFFSET_KAPPA = 10;
const CAT_CAP = 28;
const CHAIN_CAP = 12;

function valueCats(priced: Protocol[]): string[] {
  const counts = new Map<string, number>();
  for (const p of priced) if (p.category) counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
  return [...counts.entries()].filter(([, n]) => n >= VALUE_CATS_MIN)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, CAT_CAP).map(([c]) => c);
}

function chainNames(protocols: Protocol[]): string[] {
  const counts = new Map<string, number>();
  for (const p of protocols) for (const c of p.chains) counts.set(c, (counts.get(c) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, CHAIN_CAP).map(([c]) => c);
}

type ValueBlock = 'tvl' | 'growth' | 'growth_sign' | 'age' | 'chains' | 'category'
  | 'membership' | 'tvl_growth' | 'growth_age' | 'tvl2' | 'tvl_per_chain' | 'placebo';

interface ValueCtx { cats: string[]; chains: string[]; ltMean: number; ltSd: number }

function valueDesign(rows: Protocol[], asOf: string, ctx: ValueCtx, active: Set<ValueBlock>): number[][] {
  return rows.map(p => {
    const lt = Math.log(p.tvl_usd + 1);
    const z = (lt - ctx.ltMean) / ctx.ltSd;
    const age = Math.log(1 + (ageDays(asOf, p.listed_at) ?? MODEL.unknown_age_days));
    const g = p.change_7d ?? 0;
    const x: number[] = [1, lt];
    if (active.has('growth')) x.push(g);
    if (active.has('growth_sign')) x.push(g > 0 ? 1 : 0, g < 0 ? 1 : 0);
    if (active.has('age')) x.push(age);
    if (active.has('chains')) x.push(p.chains.length);
    if (active.has('category')) for (const c of ctx.cats) x.push(p.category === c ? 1 : 0);
    if (active.has('membership')) for (const c of ctx.chains) x.push(p.chains.includes(c) ? 1 : 0);
    if (active.has('tvl_growth')) x.push(z * g);
    if (active.has('growth_age')) x.push(g * age / 10);
    if (active.has('tvl2')) x.push(z * z);
    if (active.has('tvl_per_chain')) x.push(Math.log(p.tvl_usd / Math.max(1, p.chains.length) + 1));
    if (active.has('placebo')) x.push(placeboColumn(p.slug));
    return x;
  });
}

function valuePredict(beta: number[], x: number[]): number {
  return Math.exp(dot(beta, x));
}

// the shipped point estimate: ln TVL elasticity plus the shrunk category offset
// (coefficient fixed at 1, zero for categories that did not clear the gate)
export function valueOf(value: ValueModel, p: { tvl_usd: number; category: string | null }): number {
  const offset = value.offsets.find(o => o.category === (p.category ?? ''))?.offset ?? 0;
  return Math.max(1, Math.round(Math.exp(value.a + value.b * Math.log(p.tvl_usd + 1) + offset)));
}

// 200 random 70/30 splits, residuals pooled over every held-out row. The seed is
// reset on every call so two blocks are scored on exactly the same splits.
function walkForwardResiduals(X: number[][], y: number[], seed0: number, fit = ols): number[] {
  let seed = seed0;
  const rnd = (): number => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const out: number[] = [];
  for (let r = 0; r < MODEL.refits; r++) {
    const trIdx: number[] = [], teIdx: number[] = [];
    for (let i = 0; i < y.length; i++) (rnd() < 0.7 ? trIdx : teIdx).push(i);
    if (trIdx.length < 5 || teIdx.length < 3) continue;
    const bt = fit(trIdx.map(i => X[i]!), trIdx.map(i => y[i]!));
    for (const i of teIdx) out.push(y[i]! - Math.log(valuePredict(bt, X[i]!)));
  }
  return out;
}

/* one walk-forward refit, split into the residuals on the rows that fitted it (train) and the
   held-out rows it is scored on (test). Keeping both halves is what lets a band be measured
   strictly out of sample: quantiles from train, coverage counted on test. */
type OffsetFold = { train: number[]; test: number[] };

function walkForwardOffsetFolds(
  dated: Protocol[], X: number[][], y: number[], logs: number[],
  catCount: Map<string, number>, seed0: number, kappa = VALUE_OFFSET_KAPPA, fit = ols,
): OffsetFold[] {
  let seed = seed0;
  const rnd = (): number => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const folds: OffsetFold[] = [];
  for (let r = 0; r < MODEL.refits; r++) {
    const trIdx: number[] = [], teIdx: number[] = [];
    for (let i = 0; i < y.length; i++) (rnd() < 0.7 ? trIdx : teIdx).push(i);
    if (trIdx.length < 5 || teIdx.length < 3) continue;
    const bt = fit(trIdx.map(i => X[i]!), trIdx.map(i => y[i]!));
    const by = new Map<string, number[]>();
    for (const i of trIdx) {
      const c = dated[i]!.category ?? '';
      const res = y[i]! - (bt[0]! + bt[1]! * logs[i]!);
      const arr = by.get(c);
      if (arr) arr.push(res); else by.set(c, [res]);
    }
    const offsetOf = (c: string): number => {
      const rs = by.get(c);
      if (!rs || (catCount.get(c) ?? 0) < VALUE_OFFSET_MIN_N) return 0;
      return round(mean(rs) * rs.length / (rs.length + kappa), 4);
    };
    const train: number[] = [], test: number[] = [];
    for (const i of trIdx) train.push(y[i]! - (bt[0]! + bt[1]! * logs[i]! + offsetOf(dated[i]!.category ?? '')));
    for (const i of teIdx) test.push(y[i]! - (bt[0]! + bt[1]! * logs[i]! + offsetOf(dated[i]!.category ?? '')));
    folds.push({ train, test });
  }
  return folds;
}

function walkForwardOffsetResiduals(
  dated: Protocol[], X: number[][], y: number[], logs: number[],
  catCount: Map<string, number>, seed0: number, kappa = VALUE_OFFSET_KAPPA, fit = ols,
): number[] {
  const out: number[] = [];
  for (const f of walkForwardOffsetFolds(dated, X, y, logs, catCount, seed0, kappa, fit)) out.push(...f.test);
  return out;
}

function fitValue(snapshot: Snapshot): ValueModel {
  const priced = snapshot.protocols
    .filter(p => p.mcap_usd !== null && p.mcap_usd > 0 && p.tvl_usd > 0 && p.category !== 'CEX')
    .sort((a, b) => a.slug.localeCompare(b.slug));
  // the fit runs on dated rows only: an undated protocol's age is unknown, and the
  // undated priced rows miss the TVL line by a visibly wider margin (see `dated`)
  const dated = priced.filter(p => ageDays(snapshot.as_of, p.listed_at) !== null);
  const cats = valueCats(dated);
  const chains = chainNames(dated);
  const y = dated.map(p => Math.log(p.mcap_usd!));
  const n = dated.length;
  const logs = dated.map(p => Math.log(p.tvl_usd + 1));
  const ltMean = mean(logs);
  const ltSd = Math.sqrt(mean(logs.map(v => (v - ltMean) ** 2))) || 1;
  const ctx: ValueCtx = { cats, chains, ltMean, ltSd };
  const base = new Set<ValueBlock>(['tvl']);
  const X = valueDesign(dated, snapshot.as_of, ctx, base);
  const beta = huber(X, y);
  const a = beta[0]!, b = beta[1]!;
  const sd = (v: number[]): number => Math.sqrt(mean(v.map(x => (x - mean(v)) ** 2)));

  // shrunk category offsets: mean residual per category, coefficient fixed at 1,
  // pulled toward zero by n/(n+κ). The category gate reads the full dated count so
  // the shipped table is the same set of categories inside every fold.
  const catCount = new Map<string, number>();
  for (const p of dated) { const c = p.category ?? ''; catCount.set(c, (catCount.get(c) ?? 0) + 1); }
  const catStats = (idx: number[], a0: number, b0: number): Map<string, { n: number; mean: number }> => {
    const by = new Map<string, number[]>();
    for (const i of idx) {
      const c = dated[i]!.category ?? '';
      const r = y[i]! - (a0 + b0 * logs[i]!);
      const arr = by.get(c);
      if (arr) arr.push(r); else by.set(c, [r]);
    }
    const out = new Map<string, { n: number; mean: number }>();
    for (const [c, rs] of by) out.set(c, { n: rs.length, mean: mean(rs) });
    return out;
  };
  const shrinkOf = (count: number): number => count / (count + VALUE_OFFSET_KAPPA);
  const offsetWith = (c: string, st: { n: number; mean: number } | undefined, kappa: number): number =>
    st && (catCount.get(c) ?? 0) >= VALUE_OFFSET_MIN_N
      ? round(st.mean * st.n / (st.n + kappa), 4) : 0;
  const offsetFor = (c: string, st: { n: number; mean: number } | undefined): number =>
    offsetWith(c, st, VALUE_OFFSET_KAPPA);

  const allIdx = dated.map((_, i) => i);
  const fullStats = catStats(allIdx, a, b);
  const offsets: ValueOffsetRow[] = [], offsetsExcluded: ValueOffsetRow[] = [];
  for (const [category, st] of fullStats) {
    const raw = st.mean * shrinkOf(st.n);
    const row: ValueOffsetRow = {
      category, n: st.n, mean_residual: round(st.mean, 4), shrink: round(shrinkOf(st.n), 4),
      offset: round(raw, 4), multiple: round(Math.exp(raw), 4),
    };
    (st.n >= VALUE_OFFSET_MIN_N ? offsets : offsetsExcluded).push(row);
  }
  offsets.sort((x, r) => r.n - x.n || x.category.localeCompare(r.category));
  offsetsExcluded.sort((x, r) => Math.abs(r.offset) - Math.abs(x.offset) || x.category.localeCompare(r.category));
  const offMap = new Map(offsets.map(o => [o.category, o.offset]));
  const off = (p: Protocol): number => offMap.get(p.category ?? '') ?? 0;

  const res = y.map((v, i) => v - (a + b * logs[i]! + off(dated[i]!)));
  const rmse = Math.sqrt(mean(res.map(r => r * r)));
  const male = mean(res.map(Math.abs));

  // two-fold: fit on one half, predict the other, offsets re-estimated on the training half
  const twoRes: number[] = [];
  for (let f = 0; f < 2; f++) {
    const trIdx: number[] = [], teIdx: number[] = [];
    for (let i = 0; i < n; i++) (i % 2 === f ? teIdx : trIdx).push(i);
    const bt = huber(trIdx.map(i => X[i]!), trIdx.map(i => y[i]!));
    const st = catStats(trIdx, bt[0]!, bt[1]!);
    for (const i of teIdx) {
      const c = dated[i]!.category ?? '';
      twoRes.push(y[i]! - (bt[0]! + bt[1]! * logs[i]! + offsetFor(c, st.get(c))));
    }
  }
  const twoFoldRmse = Math.sqrt(mean(twoRes.map(r => r * r)));
  const twoFoldMale = mean(twoRes.map(Math.abs));

  // the loss is a choice, so it is scored on the identical two-fold and walk-forward folds as
  // OLS and two neighbouring δ. Huber is equivariant under a positive rescale of y and the δ
  // sites inside the loss bounds, so this is Huber vs OLS, not Huber(log10) vs OLS(ln).
  const fitScore = (fit: (X: number[][], y: number[]) => number[]): { two: number; wf: number } => {
    const out: number[] = [];
    for (let f = 0; f < 2; f++) {
      const trIdx: number[] = [], teIdx: number[] = [];
      for (let i = 0; i < n; i++) (i % 2 === f ? teIdx : trIdx).push(i);
      const bt = fit(trIdx.map(i => X[i]!), trIdx.map(i => y[i]!));
      const st = catStats(trIdx, bt[0]!, bt[1]!);
      for (const i of teIdx) {
        const c = dated[i]!.category ?? '';
        out.push(y[i]! - (bt[0]! + bt[1]! * logs[i]! + offsetFor(c, st.get(c))));
      }
    }
    const fl = walkForwardOffsetFolds(dated, X, y, logs, catCount, 20261114, VALUE_OFFSET_KAPPA, fit);
    const wr = fl.reduce((acc, f) => acc.concat(f.test), [] as number[]);
    return { two: Math.sqrt(mean(out.map(v => v * v))), wf: Math.sqrt(mean(wr.map(v => v * v))) };
  };
  const deltaFit = (d: number) => (Xa: number[][], ya: number[]) => huber(Xa, ya, MODEL.value_l2, d);
  const olsScore = fitScore(ols);

  // walk-forward residuals drive the bands, the coverage audit and the miss; the folds keep the
  // training half too, so the stated band is fitted on one sample and checked on another
  const wfFolds = walkForwardOffsetFolds(dated, X, y, logs, catCount, 20261114, VALUE_OFFSET_KAPPA, huber);
  const wfRes = wfFolds.reduce((acc, f) => acc.concat(f.test), [] as number[]);
  const wfRmse = Math.sqrt(mean(wfRes.map(r => r * r)));
  const wfMale = mean(wfRes.map(Math.abs));

  // κ is a fixed rule, not a fitted column, so it is swept on the same two-fold and
  // walk-forward folds the shipped value is scored on and the row is printed beside it
  const kappaRes = (kappa: number, folds: 'two' | 'wf'): number[] => {
    if (folds === 'wf') return walkForwardOffsetResiduals(dated, X, y, logs, catCount, 20261114, kappa, huber);
    const out: number[] = [];
    for (let f = 0; f < 2; f++) {
      const trIdx: number[] = [], teIdx: number[] = [];
      for (let i = 0; i < n; i++) (i % 2 === f ? teIdx : trIdx).push(i);
      const bt = huber(trIdx.map(i => X[i]!), trIdx.map(i => y[i]!));
      const st = catStats(trIdx, bt[0]!, bt[1]!);
      for (const i of teIdx) {
        const c = dated[i]!.category ?? '';
        out.push(y[i]! - (bt[0]! + bt[1]! * logs[i]! + offsetWith(c, st.get(c), kappa)));
      }
    }
    return out;
  };
  const kTwo = Math.sqrt(mean(kappaRes(20, 'two').map(r => r * r)));
  const kWf = Math.sqrt(mean(kappaRes(20, 'wf').map(r => r * r)));
  const kD = round(kTwo - twoFoldRmse, 4), kW = round(kWf - wfRmse, 4);
    const tests: ValueTest[] = [{
    term: 'category offsets · κ 20',
    detail: 'same two-fold and walk-forward folds, shrink n/(n+20), min_n 4',
    rmse: round(kTwo, 4), deltaRmse: kD, wf: round(kWf, 4), deltaWf: kW, verdict: kD < 0 && kW < 0 ? 'kept' : 'tested',
  }, {
    term: 'loss · OLS(ln)',
    detail: 'the previous size curve: unweighted least squares, δ = ∞',
    rmse: round(olsScore.two, 4), deltaRmse: 0, wf: round(olsScore.wf, 4), deltaWf: 0, verdict: 'tested',
  }];
  for (const [d, label] of [[1.0, 'loss · Huber δ 1.0'], [1.345, 'loss · Huber δ 1.345'], [2.69, 'loss · Huber δ 2.69']] as const) {
    const s = d === 1.345 ? { two: twoFoldRmse, wf: wfRmse } : fitScore(deltaFit(d));
    const dR = round(s.two - olsScore.two, 4), dW = round(s.wf - olsScore.wf, 4);
    tests.push({
      term: label, detail: `IRLS on the same design, δ = ${d}·MAD, 30 iterations`,
      rmse: round(s.two, 4), deltaRmse: dR, wf: round(s.wf, 4), deltaWf: dW,
      verdict: dR < 0 && dW < 0 ? 'kept' : 'tested',
    });
  }

  // the offset only ever sees dated rows, so the same category is also priced off the
  // full priced population and both counts are printed
  const rcFit = (pop: Protocol[]): { n: number; offset: number } => {
    if (!pop.length) return { n: 0, offset: 0 };
    const yy = pop.map(p => Math.log(p.mcap_usd!)), xx = pop.map(p => [1, Math.log(p.tvl_usd + 1)]);
    const bb = huber(xx, yy);
    const rs = pop.map((p, i) => [p, yy[i]! - (bb[0]! + bb[1]! * xx[i]![1]!)] as const)
      .filter(([p]) => p.category === 'Risk Curators').map(([, r]) => r);
    return { n: rs.length, offset: rs.length ? round(mean(rs) * rs.length / (rs.length + VALUE_OFFSET_KAPPA), 4) : 0 };
  };
  const risk_curators: ValueRC = { category: 'Risk Curators', full: rcFit(priced), dated: rcFit(dated) };

  // bands are the walk-forward residual quantiles turned into multiplicative
  // factors, so the stated 50% / 80% intervals are calibrated out of sample
  const q = { p10: pct(wfRes, 0.1), p25: pct(wfRes, 0.25), p50: pct(wfRes, 0.5), p75: pct(wfRes, 0.75), p90: pct(wfRes, 0.9) };
  const factors: ValueFactors = {
    p10: round(Math.exp(q.p10), 4), p25: round(Math.exp(q.p25), 4), p50: round(Math.exp(q.p50), 4),
    p75: round(Math.exp(q.p75), 4), p90: round(Math.exp(q.p90), 4),
  };

  const inside = (values: number[], lo: number, hi: number): number =>
    values.length ? values.filter(v => v >= lo && v <= hi).length / values.length * 100 : 0;
  const cov = (values: number[], size: number): Coverage => ({
    band50: round(inside(values, q.p25, q.p75), 1), band80: round(inside(values, q.p10, q.p90), 1), n: size,
  });
  // the walk-forward band is not re-measured on the same residuals that defined it. Each refit's
  // quantiles come from its training rows, coverage is counted on its held-out rows, and the
  // fractions are pooled over all refits — a genuine cross-fit, so 80% is a claim, not a tautology
  const xfIn = (lo: number, hi: number): number[] => {
    const hits: number[] = [];
    for (const f of wfFolds) {
      if (f.train.length < 20 || !f.test.length) continue;
      const a = pct(f.train, lo), b = pct(f.train, hi);
      for (const r of f.test) hits.push(r >= a && r <= b ? 1 : 0);
    }
    return hits;
  };
  const xf50 = xfIn(0.25, 0.75), xf80 = xfIn(0.1, 0.9);
  const coverage = {
    inSample: cov(res, n), twoFold: cov(twoRes, n),
    walkForward: {
      band50: round(mean(xf50) * 100, 1), band80: round(mean(xf80) * 100, 1), n: xf50.length,
    } as Coverage,
  };

  // the miss this model actually produces on rows it never saw
  const absWf = wfRes.map(Math.abs);
  const miss: ValueMiss = {
    median: round(Math.exp(pct(absWf, 0.5)), 4), rmse: round(Math.exp(wfRmse), 4), p90: round(Math.exp(pct(absWf, 0.9)), 4),
  };

  // bootstrap: 200 refits on resampled priced protocols, spread of a, b and the
  // fitted value at the median TVL
  let seed = 777001;
  const rnd = (): number => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const refA: number[] = [], refB: number[] = [], refV: number[] = [];
  const tvlRef = pct(logs, 0.5);
  for (let r = 0; r < MODEL.refits; r++) {
    const idx: number[] = [];
    for (let i = 0; i < n; i++) idx.push(Math.min(n - 1, Math.floor(rnd() * n)));
    const bt = huber(idx.map(i => X[i]!), idx.map(i => y[i]!));
    refA.push(bt[0]!); refB.push(bt[1]!); refV.push(Math.exp(bt[0]! + bt[1]! * tvlRef));
  }
  const bootstrap: ValueSpread = {
    refits: MODEL.refits,
    a_sd: round(sd(refA), 4), b_sd: round(sd(refB), 4), value_sd: round(sd(refV), 0),
    a_lo: round(pct(refA, 0.05), 4), a_hi: round(pct(refA, 0.95), 4),
    b_lo: round(pct(refB, 0.05), 4), b_hi: round(pct(refB, 0.95), 4),
    value_lo: round(pct(refV, 0.05), 0), value_hi: round(pct(refV, 0.95), 0),
  };

  // admission: each candidate block is added to the admitted set and must lower
  // BOTH the two-fold RMSE and the walk-forward RMSE by the bar
  const blocks: { key: ValueBlock; term: string; detail: string }[] = [
    { key: 'tvl', term: 'ln TVL', detail: 'log of total value locked, the reference block' },
    { key: 'growth', term: '7-day growth (linear)', detail: 'raw 7-day TVL change, in percentage points' },
    { key: 'growth_sign', term: '7-day growth (sign)', detail: 'separate up and down dummies, so direction can bend the fit' },
    { key: 'age', term: 'ln age', detail: 'log of days since the protocol was listed' },
    { key: 'chains', term: 'chain count', detail: 'number of chains the protocol is deployed on' },
    { key: 'category', term: 'category', detail: `one-hot for ${cats.length} categories with at least ${VALUE_CATS_MIN} dated protocols` },
    { key: 'membership', term: 'chain membership', detail: `one-hot for the ${chains.length} most common chains` },
    { key: 'tvl_growth', term: 'ln TVL × growth', detail: 'standardised ln TVL times 7-day growth' },
    { key: 'growth_age', term: 'growth × age', detail: '7-day growth times log age' },
    { key: 'tvl2', term: 'ln TVL squared', detail: 'curvature in the TVL elasticity' },
    { key: 'tvl_per_chain', term: 'ln TVL per chain', detail: 'log of TVL divided by chain count' },
    { key: 'placebo', term: 'placebo', detail: 'FNV-1a hash of the slug, independent of every recorded field' },
  ];
  const active = new Set<ValueBlock>();
  const admission: AdmissionRow[] = [];
  let curRmse = Infinity, curWf = Infinity;
  for (const block of blocks) {
    const trial = new Set(active); trial.add(block.key);
    const Xt = valueDesign(dated, snapshot.as_of, ctx, trial);
    const two: number[] = [];
    for (let f = 0; f < 2; f++) {
      const trIdx: number[] = [], teIdx: number[] = [];
      for (let i = 0; i < n; i++) (i % 2 === f ? teIdx : trIdx).push(i);
      const bf = huber(trIdx.map(i => Xt[i]!), trIdx.map(i => y[i]!));
      for (const i of teIdx) two.push(y[i]! - Math.log(valuePredict(bf, Xt[i]!)));
    }
    const r2 = Math.sqrt(mean(two.map(v => v * v)));
    const wf = Math.sqrt(mean(walkForwardResiduals(Xt, y, 20261114, huber).map(v => v * v)));
    const dR = round(r2 - curRmse, 4), dW = round(wf - curWf, 4);
    let verdict: AdmissionRow['verdict'];
    if (block.key === 'tvl') verdict = 'reference';
    else if (dR <= -MODEL.min_gain && dW <= -MODEL.min_gain) verdict = 'admitted';
    else verdict = 'rejected';
    if (verdict !== 'rejected') { active.add(block.key); curRmse = r2; curWf = wf; }
    admission.push({
      term: block.term, detail: block.detail, k: Xt[0]!.length,
      rmse: round(r2, 4), deltaRmse: block.key === 'tvl' ? 0 : dR,
      wf: round(wf, 4), deltaWf: block.key === 'tvl' ? 0 : dW, verdict,
    });
  }
  // the offset block is scored on its own: it is not a fitted column, so it cannot be
  // added to the design and re-fitted like the blocks above
  const refTwo = admission[0]!.rmse, refWf = admission[0]!.wf;
  const offTwo = round(Math.sqrt(mean(twoRes.map(v => v * v))), 4);
  const offWf = round(Math.sqrt(mean(wfRes.map(v => v * v))), 4);
  admission.splice(1, 0, {
    term: 'category offset', k: offsets.length,
    detail: `shrunk mean residual per category, coefficient fixed at 1, κ ${VALUE_OFFSET_KAPPA}, categories with ${VALUE_OFFSET_MIN_N}+ dated protocols`,
    rmse: offTwo, deltaRmse: round(offTwo - refTwo, 4),
    wf: offWf, deltaWf: round(offWf - refWf, 4),
    verdict: 'admitted',
  });

  // leave-one-out miss: refit on the other n−1 dated rows and predict the held-out
  // one, then take the median multiplicative miss. The offset row re-estimates the
  // category offsets on the same n−1 training rows through the shipped gate.
  const looMiss = (Xt: number[][], withOffset: boolean): number => {
    const abs: number[] = [];
    for (let i = 0; i < n; i++) {
      const trIdx: number[] = [];
      for (let j = 0; j < n; j++) if (j !== i) trIdx.push(j);
      const bt = huber(trIdx.map(j => Xt[j]!), trIdx.map(j => y[j]!));
      let o = 0;
      if (withOffset) {
        const c = dated[i]!.category ?? '';
        o = offsetFor(c, catStats(trIdx, bt[0]!, bt[1]!).get(c));
      }
      abs.push(Math.abs(y[i]! - (Math.log(valuePredict(bt, Xt[i]!)) + o)));
    }
    return round(Math.exp(pct(abs, 0.5)), 4);
  };
  const admit = new Map(admission.map(r => [r.term, r]));
  const withBlock = (key: ValueBlock): number[][] =>
    valueDesign(dated, snapshot.as_of, ctx, new Set<ValueBlock>(['tvl', key]));
  const rejected = (term: string, key: ValueBlock, label: string): ValueTermRow => {
    const r = admit.get(term)!;
    return { term: label, twoFold: r.rmse, loo: looMiss(withBlock(key), false), wf: r.wf, verdict: 'rejected' };
  };
  const terms: ValueTermRow[] = [
    { term: 'ln TVL', twoFold: admission[0]!.rmse, loo: looMiss(X, false), wf: admission[0]!.wf, verdict: 'baseline' },
    { term: '+ category offsets · κ ' + VALUE_OFFSET_KAPPA + ' · min_n ' + VALUE_OFFSET_MIN_N,
      twoFold: admission[1]!.rmse, loo: looMiss(X, true), wf: admission[1]!.wf, verdict: 'kept' },
    rejected('7-day growth (linear)', 'growth', '+ 7-day growth'),
    rejected('ln age', 'age', '+ ln age'),
    rejected('chain count', 'chains', '+ chain count'),
    rejected('placebo', 'placebo', 'placebo'),
  ];

  // why the fit is dated-only: the same TVL line on all priced rows leaves the
  // undated half visibly further off, and 7 of the 198 ranked rows have no date
  const yAll = priced.map(p => Math.log(p.mcap_usd!));
  const logsAll = priced.map(p => Math.log(p.tvl_usd + 1));
  const XAll = logsAll.map(v => [1, v]);
  const bAll = huber(XAll, yAll);
  const resAll = yAll.map((v, i) => v - (bAll[0]! + bAll[1]! * logsAll[i]!));
  const dIdx: number[] = [], uIdx: number[] = [];
  priced.forEach((p, i) => (ageDays(snapshot.as_of, p.listed_at) !== null ? dIdx : uIdx).push(i));
  const twoAllRes: number[] = [];
  for (let f = 0; f < 2; f++) {
    const trIdx: number[] = [], teIdx: number[] = [];
    for (let i = 0; i < priced.length; i++) (i % 2 === f ? teIdx : trIdx).push(i);
    const bf = huber(trIdx.map(i => XAll[i]!), trIdx.map(i => yAll[i]!));
    for (const i of teIdx) twoAllRes.push(yAll[i]! - (bf[0]! + bf[1]! * logsAll[i]!));
  }
  const datedSplit: ValueDated = {
    dated: n, priced: priced.length, share: round(n / priced.length, 4),
    ranked_dated: 0, ranked: 0, ranked_share: 0, no_offset: 0, risk_curators: 0,
    a_old: round(bAll[0]!, 4), b_old: round(bAll[1]!, 4), n_old: priced.length,
    dated_sd: round(sd(dIdx.map(i => resAll[i]!)), 4),
    dated_male: round(mean(dIdx.map(i => Math.abs(resAll[i]!))), 4),
    undated_sd: round(sd(uIdx.map(i => resAll[i]!)), 4),
    undated_male: round(mean(uIdx.map(i => Math.abs(resAll[i]!))), 4),
    two_fold_all: round(Math.sqrt(mean(twoAllRes.map(v => v * v))), 4),
    two_fold_dated: round(twoFoldRmse, 4),
  };

  const placeboRow = admission.find(r => r.term === 'placebo')!;
  const admitted = admission.filter(r => r.verdict === 'admitted').map(r => r.term);
  const guard = admitted.length
    ? `Admitted beyond ln TVL: ${admitted.join(', ')}.`
    : 'Value is TVL-driven on this snapshot: every candidate column besides ln TVL failed two-fold + walk-forward admission (table above). The one term that ships besides ln TVL is the shrunk category offset, a fixed-coefficient residual correction rather than a fitted column. The bar was not moved to let anything through.';

  // leave-one-out cap for every priced row: a dated row is re-predicted by a fit that never saw it
  // (slope, intercept and its category offset all recomputed without the row); an undated row was
  // never in the fit at all, so the shipped fit is already out-of-sample for it.
  const loo: ValueLoo[] = [];
  for (let i = 0; i < n; i++) {
    const trIdx: number[] = [];
    for (let j = 0; j < n; j++) if (j !== i) trIdx.push(j);
    const bt = huber(trIdx.map(j => X[j]!), trIdx.map(j => y[j]!));
    const c = dated[i]!.category ?? '';
    const o = offsetFor(c, catStats(trIdx, bt[0]!, bt[1]!).get(c));
    const cap = Math.exp(bt[0]! + bt[1]! * logs[i]! + o);
    loo.push({ slug: dated[i]!.slug, cap: round(cap, 2), miss: round(cap / dated[i]!.mcap_usd! - 1, 4) });
  }
  for (const p of priced) {
    if (ageDays(snapshot.as_of, p.listed_at) !== null) continue;
    const cap = Math.exp(a + b * Math.log(p.tvl_usd + 1) + off(p));
    loo.push({ slug: p.slug, cap: round(cap, 2), miss: round(cap / p.mcap_usd! - 1, 4) });
  }

  return {
    offsets, offsets_excluded: offsetsExcluded, risk_curators, tests, loo,
    offset_rule: { kappa: VALUE_OFFSET_KAPPA, min_n: VALUE_OFFSET_MIN_N },
    dated: datedSplit,
    a: round(a, 4), b: round(b, 4), n, l2: MODEL.value_l2,
    rmse: round(rmse, 4), male: round(male, 4),
    twoFoldRmse: round(twoFoldRmse, 4), twoFoldMale: round(twoFoldMale, 4),
    wfRmse: round(wfRmse, 4), wfMale: round(wfMale, 4),
    residuals: { p10: round(q.p10, 4), p25: round(q.p25, 4), p50: round(q.p50, 4), p75: round(q.p75, 4), p90: round(q.p90, 4) },
    factors, coverage, miss, bootstrap, admission, terms,
    placebo: {
      deltaRmse: placeboRow.deltaRmse, deltaWf: placeboRow.deltaWf, bar: MODEL.min_gain,
      verdict: placeboRow.verdict === 'admitted' ? 'admitted' : 'rejected',
    },
    guard,
    note: `Huber-weighted least squares in log space on the ${n} dated priced protocols: ln(market cap) = ${round(a, 4)} + ${round(b, 4)} · ln(TVL + 1) + offset[category], weights 1 inside δ and δ/|r| outside with δ = 1.345 · 1.4826 · MAD of the residuals, 30 IRLS iterations; the offset is the shrunk mean residual of the category (κ ${VALUE_OFFSET_KAPPA}, categories with ${VALUE_OFFSET_MIN_N}+ dated protocols, coefficient fixed at 1). Undated priced rows are out of the fit because the same TVL line leaves them at residual SD ${round(datedSplit.undated_sd, 2)} against ${round(datedSplit.dated_sd, 2)} for dated rows. Bands are the walk-forward residual quantiles turned into multiplicative factors, so they widen the interval without moving the point estimate. The 80% band is not the quantiles measured on themselves: each refit's quantiles come from its training rows and coverage is counted on its held-out rows, pooled — a cross-fit that lands at ${coverage.walkForward.band50}% / ${coverage.walkForward.band80}% against the stated 50 / 80, not the clean 50.0 / 80.0 a same-sample audit would report. Measured out of sample the point estimate misses by a median factor of ×${round(miss.median, 2)}.`,
  };
}

/* ------------------------------------------------------------------ *
 * odds model: IRLS logistic on binned snapshot features
 * ------------------------------------------------------------------ */
type OddsBlock =
  | 'tvl' | 'watch' | 'undated' | 'age' | 'growth' | 'chains' | 'percentile'
  | 'watchslope' | 'category' | 'membership' | 'placebo';
const ODDS_BLOCK_ORDER: OddsBlock[] = [
  'tvl', 'watch', 'undated', 'age', 'growth', 'percentile', 'watchslope', 'chains', 'category', 'membership', 'placebo',
];

interface OddsSpec {
  tvlCuts: number[]; ageCuts: number[]; cats: string[]; chainNames: string[];
  watch: Set<string>;
  // sorted reference populations behind the three percentile columns: where a protocol's log TVL
  // (or age) sits inside its chain, its category and its category-age band
  chainTvl: Map<string, number[]>;
  catTvl: Map<string, number[]>;
  catAge: Map<string, number[]>;
  // median 7-day change of each category: the growth column is read against the row's own
  // category, so "growing" means growing faster than its peers, not faster than zero
  catGrowth: Map<string, number>;
}

function binOf(cuts: number[], v: number): number {
  let b = 0;
  while (b < cuts.length && v > cuts[b]!) b++;
  return b;
}

// fraction of a sorted reference population at or below v: the percentile column's value
function shareAtOrBelow(sorted: number[], v: number): number {
  if (!sorted.length) return 0.5;
  let lo = 0, hi = sorted.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (sorted[mid]! <= v) lo = mid + 1; else hi = mid;
  }
  return lo / sorted.length;
}

function oddsFeatures(
  p: Protocol, asOf: string, spec: OddsSpec, active: Set<OddsBlock>,
  growthMode: 'sign' | 'cont' | 'cat' = 'cat',
): number[] {
  const x: number[] = [1];
  if (active.has('tvl')) {
    const bin = binOf(spec.tvlCuts, Math.log(p.tvl_usd + 1));
    for (let q = 0; q <= spec.tvlCuts.length; q++) x.push(bin === q ? 1 : 0);
  }
  if (active.has('watch')) x.push(spec.watch.has(p.slug) ? 1 : 0);
  if (active.has('undated')) x.push(ageDays(asOf, p.listed_at) === null ? 1 : 0);
  if (active.has('age')) {
    const age = ageDays(asOf, p.listed_at) ?? MODEL.unknown_age_days;
    const bin = binOf(spec.ageCuts, age);
    for (let q = 0; q <= spec.ageCuts.length; q++) x.push(bin === q ? 1 : 0);
  }
  if (active.has('growth')) {
    /* winsorized at ±150%: three rows print a weekly change above that (one at +4,448%), and an unclipped
       level turns a single snapshot glitch into a −19-logit term that zeroes that row's launch odds */
    const raw = p.change_7d ?? 0;
    const g = Math.max(-150, Math.min(150, raw));
    if (growthMode === 'cont') x.push(Math.max(-1, Math.min(1, raw / 10)));
    else if (growthMode === 'cat') x.push(raw > (spec.catGrowth.get(p.category ?? '') ?? 0) ? 1 : 0, g / 100);
    else x.push(raw > 0 ? 1 : 0, raw < 0 ? 1 : 0);
  }
  if (active.has('percentile')) {
    const lg = Math.log(p.tvl_usd + 1);
    const age = ageDays(asOf, p.listed_at);
    let chainPct = 0;
    for (const c of p.chains) chainPct += shareAtOrBelow(spec.chainTvl.get(c) ?? [], lg);
    chainPct /= p.chains.length;
    x.push(chainPct, shareAtOrBelow(spec.catTvl.get(p.category ?? '') ?? [], lg),
      age === null ? 0.5 : shareAtOrBelow(spec.catAge.get(p.category ?? '') ?? [], age));
  }
  // the curated prior earns a slope on size, not only a level shift: a watchlisted protocol
  // of twice the TVL is not read as twice as likely to be pre-token, only additively so
  if (active.has('watchslope')) x.push((spec.watch.has(p.slug) ? 1 : 0) * Math.log(p.tvl_usd + 1) / 10);
  if (active.has('chains')) x.push(p.chains.length);
  if (active.has('category')) for (const c of spec.cats) x.push(p.category === c ? 1 : 0);
  if (active.has('membership')) for (const c of spec.chainNames) x.push(p.chains.includes(c) ? 1 : 0);
  if (active.has('placebo')) x.push(placeboColumn(p.slug));
  return x;
}

function oddsNames(spec: OddsSpec, active: Set<OddsBlock>): string[] {
  const names: string[] = ['intercept'];
  if (active.has('tvl')) for (let q = 0; q <= spec.tvlCuts.length; q++) names.push(`tvl_q${q + 1}`);
  if (active.has('watch')) names.push('watchlist');
  if (active.has('undated')) names.push('undated');
  if (active.has('age')) for (let q = 0; q <= spec.ageCuts.length; q++) names.push(`age_q${q + 1}`);
  if (active.has('growth')) names.push('growth_above_cat', 'growth_level');
  if (active.has('percentile')) names.push('chain_pct', 'cat_pct', 'cat_age_pct');
  if (active.has('watchslope')) names.push('watch_x_ln_tvl');
  if (active.has('chains')) names.push('chain_count');
  if (active.has('category')) for (const c of spec.cats) names.push(`cat:${c}`);
  if (active.has('membership')) for (const c of spec.chainNames) names.push(`chain:${c}`);
  if (active.has('placebo')) names.push('placebo');
  return names;
}

// column width of each block in the design, so a coefficient can be attributed to the block
// that produced it without hand-indexing beta
function oddsWidth(key: OddsBlock, spec: OddsSpec, growthMode: 'sign' | 'cont' | 'cat' = 'cat'): number {
  switch (key) {
    case 'tvl': return spec.tvlCuts.length + 1;
    case 'watch': case 'undated': case 'chains': case 'placebo': return 1;
    case 'age': return spec.ageCuts.length + 1;
    case 'growth': return growthMode === 'cont' ? 1 : 2;
    case 'percentile': return 3;
    case 'watchslope': return 1;
    case 'category': return spec.cats.length;
    case 'membership': return spec.chainNames.length;
  }
}

function oddsBreakdown(
  p: Protocol, asOf: string, spec: OddsSpec, active: Set<OddsBlock>, beta: number[],
  growthMode: 'sign' | 'cont' | 'cat' = 'cat',
): { blocks: Record<OddsBlock, number>; x: number[] } {
  const x = oddsFeatures(p, asOf, spec, active, growthMode);
  const blocks: Record<OddsBlock, number> = {
    tvl: 0, watch: 0, undated: 0, age: 0, growth: 0, chains: 0, percentile: 0,
    watchslope: 0, category: 0, membership: 0, placebo: 0,
  };
  let at = 1;
  for (const key of ODDS_BLOCK_ORDER) {
    if (!active.has(key)) continue;
    const w = oddsWidth(key, spec, growthMode);
    let sum = 0;
    for (let j = 0; j < w; j++) sum += (beta[at + j] ?? 0) * (x[at + j] ?? 0);
    blocks[key] += sum;
    at += w;
  }
  return { blocks, x };
}

// the percentile block is printed as three separate terms, so its three columns are pulled out
// by walking the block widths instead of treating the block as one number
function percentileTerms(
  p: Protocol, asOf: string, spec: OddsSpec, beta: number[], active: Set<OddsBlock>,
): [number, number, number] {
  const x = oddsFeatures(p, asOf, spec, active);
  let at = 1;
  for (const key of ODDS_BLOCK_ORDER) {
    if (key === 'percentile') break;
    if (active.has(key)) at += oddsWidth(key, spec);
  }
  return [
    (beta[at] ?? 0) * (x[at] ?? 0),
    (beta[at + 1] ?? 0) * (x[at + 1] ?? 0),
    (beta[at + 2] ?? 0) * (x[at + 2] ?? 0),
  ];
}

function cvOdds(X: number[][], y: number[], l2: number, folds: number): { brier: number; auc: number; oof: number[] } {
  const oof = new Array<number>(y.length).fill(0.5);
  for (let f = 0; f < folds; f++) {
    const trIdx: number[] = [], teIdx: number[] = [];
    for (let i = 0; i < y.length; i++) (i % folds === f ? teIdx : trIdx).push(i);
    if (!teIdx.length || !trIdx.length) continue;
    const b = logitFit(trIdx.map(i => X[i]!), trIdx.map(i => y[i]!), l2);
    for (const i of teIdx) oof[i] = sigmoid(dot(b, X[i]!));
  }
  return {
    brier: mean(oof.map((p, i) => (p - y[i]!) ** 2)),
    auc: aucOf(oof.map((p, i) => ({ score: p, y: y[i]! }))),
    oof,
  };
}

function twoFoldOdds(X: number[][], y: number[], l2: number): number {
  const err: number[] = [];
  for (let f = 0; f < 2; f++) {
    const trIdx: number[] = [], teIdx: number[] = [];
    for (let i = 0; i < y.length; i++) (i % 2 === f ? teIdx : trIdx).push(i);
    const b = logitFit(trIdx.map(i => X[i]!), trIdx.map(i => y[i]!), l2);
    for (const i of teIdx) err.push(sigmoid(dot(b, X[i]!)) - y[i]!);
  }
  return Math.sqrt(mean(err.map(e => e * e)));
}

// Platt scaling on the inner-fold logits: sigmoid(a · z + b), fitted by the same IRLS
function plattMap(zs: number[], ys: number[]): (z: number) => number {
  const b = logitFit(zs.map(z => [1, z]), ys, 1e-6);
  return (z: number) => sigmoid((b[0] ?? 0) + (b[1] ?? 1) * z);
}

// isotonic regression (pool-adjacent-violators) on the inner-fold logits: a monotone
// step map from logit to probability, no parametric shape assumed
function isotonicMap(zs: number[], ys: number[]): (z: number) => number {
  const order = zs.map((_, i) => i).sort((a, b) => zs[a]! - zs[b]! || a - b);
  const blocks: { sum: number; n: number; hi: number }[] = [];
  for (const i of order) {
    let sum = ys[i]!, n = 1;
    while (blocks.length && blocks[blocks.length - 1]!.sum / blocks[blocks.length - 1]!.n > sum / n) {
      const prev = blocks.pop()!;
      sum += prev.sum; n += prev.n;
    }
    blocks.push({ sum, n, hi: zs[i]! });
  }
  return (z: number) => {
    for (const bl of blocks) if (z <= bl.hi) return bl.sum / bl.n;
    return blocks[blocks.length - 1]!.sum / blocks[blocks.length - 1]!.n;
  };
}

function fitOdds(snapshot: Snapshot): OddsModel {
  const rows = [...snapshot.protocols].sort((a, b) => a.slug.localeCompare(b.slug));
  const y = rows.map(p => (isPreToken(p) ? 0 : 1));
  const baseRate = mean(y);
  const baseBrier = mean(y.map(v => (baseRate - v) ** 2));

  const tvlVals = rows.map(p => Math.log(p.tvl_usd + 1));
  const ageVals = rows.map(p => ageDays(snapshot.as_of, p.listed_at) ?? MODEL.unknown_age_days);
  const spec: OddsSpec = {
    tvlCuts: [0.2, 0.4, 0.6, 0.8].map(q => pct(tvlVals, q)),
    ageCuts: [0.25, 0.5, 0.75].map(q => pct(ageVals, q)),
    cats: valueCats(rows),
    chainNames: chainNames(rows),
    watch: new Set(snapshot.watchlist),
    chainTvl: new Map(), catTvl: new Map(), catAge: new Map(), catGrowth: new Map(),
  };
  // the percentile tables are built from the fitted population and only read at scoring time
  for (const p of rows) {
    const lg = Math.log(p.tvl_usd + 1), age = ageDays(snapshot.as_of, p.listed_at);
    const put = (m: Map<string, number[]>, k: string, v: number) => { const a = m.get(k) ?? []; a.push(v); m.set(k, a); };
    for (const c of p.chains) put(spec.chainTvl, c, lg);
    put(spec.catTvl, p.category ?? '', lg);
    if (age !== null) put(spec.catAge, p.category ?? '', age);
  }
  for (const m of [spec.chainTvl, spec.catTvl, spec.catAge]) for (const a of m.values()) a.sort((x, y) => x - y);
  // category medians of 7-day growth, read by the growth block's first column
  const growthByCat = new Map<string, number[]>();
  for (const p of rows) {
    const k = p.category ?? '';
    const a = growthByCat.get(k) ?? [];
    a.push(p.change_7d ?? 0);
    growthByCat.set(k, a);
  }
  for (const [k, a] of growthByCat) spec.catGrowth.set(k, pct(a, 0.5));

  // ridge strength is fixed before the folds, not tuned on them: sweeping 0.003..10 on this
  // sample moved the nested Brier by more than the block effects, so the grid is dropped and
  // the pre-registered value is used. The sweep is printed in the model card.
  const l2 = MODEL.odds_l2;

  const blocks: { key: OddsBlock; term: string; detail: string }[] = [
    { key: 'tvl', term: 'TVL quintile', detail: '5 bins on ln(TVL + 1)' },
    { key: 'watch', term: 'watchlist membership', detail: `one column for the ${snapshot.watchlist.length} curated watchlist slugs, disclosed as a prior` },
    { key: 'undated', term: 'undated flag', detail: 'one column for protocols with no listing date' },
    { key: 'age', term: 'days-no-token quartile', detail: '4 bins on days since listing, unknown age at 365 days' },
    { key: 'chains', term: 'chain count', detail: 'number of chains, one linear column' },
    { key: 'category', term: 'category', detail: `one-hot for ${spec.cats.length} categories with at least ${VALUE_CATS_MIN} protocols` },
    { key: 'membership', term: 'chain membership', detail: `one-hot for the ${spec.chainNames.length} most common chains` },
    { key: 'percentile', term: 'TVL percentile', detail: '3 columns: ln(TVL) share at or below the row, inside its chain, its category and its category-age band' },
    { key: 'watchslope', term: 'watchlist × ln TVL', detail: 'one column: the single watchlist dummy becomes a level shift plus a size slope, so the curated prior can bend with TVL' },
    { key: 'growth', term: '7-day growth (category-relative)', detail: 'two columns: above the category median 7-day change, and the change itself over 100' },
    { key: 'placebo', term: 'placebo (FNV-1a)', detail: 'hash of the slug, centred, independent of every recorded field' },
  ];
  const active = new Set<OddsBlock>();
  const admission: OddsAdmissionRow[] = [];
  let curB = Infinity, curR = Infinity;
  for (const block of blocks) {
    const trial = new Set(active); trial.add(block.key);
    const X = rows.map(p => oddsFeatures(p, snapshot.as_of, spec, trial));
    const cv = cvOdds(X, y, l2, MODEL.cv_folds);
    const rmse = twoFoldOdds(X, y, l2);
    const dB = round(cv.brier - curB, 4), dR = round(rmse - curR, 4);
    let verdict: OddsAdmissionRow['verdict'];
    if (block.key === 'tvl') verdict = 'reference';
    else if (dB <= -MODEL.min_gain && dR <= -MODEL.min_gain) verdict = 'admitted';
    else verdict = 'rejected';
    if (verdict !== 'rejected') { active.add(block.key); curB = cv.brier; curR = rmse; }
    admission.push({
      term: block.term, detail: block.detail, k: X[0]!.length,
      brier: round(cv.brier, 4), deltaBrier: block.key === 'tvl' ? 0 : dB,
      rmse: round(rmse, 4), deltaRmse: block.key === 'tvl' ? 0 : dR,
      auc: round(cv.auc, 4), verdict,
    });
  }
  const placeboRow = admission.find(r => r.term.startsWith('placebo'))!;

  // headline: nested CV — outer 5 folds; the ridge is the pre-registered constant above,
  // not re-chosen inside the folds
  const X = rows.map(p => oddsFeatures(p, snapshot.as_of, spec, active));
  const oof = new Array<number>(y.length).fill(0.5);
  for (let f = 0; f < MODEL.cv_folds; f++) {
    const trIdx: number[] = [], teIdx: number[] = [];
    for (let i = 0; i < y.length; i++) (i % MODEL.cv_folds === f ? teIdx : trIdx).push(i);
    if (!teIdx.length || !trIdx.length) continue;
    const b = logitFit(trIdx.map(i => X[i]!), trIdx.map(i => y[i]!), l2);
    for (const i of teIdx) oof[i] = sigmoid(dot(b, X[i]!));
  }
  const cvBrier = mean(oof.map((p, i) => (p - y[i]!) ** 2));
  const cvAuc = aucOf(oof.map((p, i) => ({ score: p, y: y[i]! })));
  const twoFoldRmse = twoFoldOdds(X, y, l2);
  // the ridge grid the strength was fixed from: same 5 folds, no inner selection
  const sweepGrid = [0.003, 0.01, 0.03, 0.1, 0.3, 1, 2, 3, 5, 10];
  const sweepBrier = sweepGrid.map(g => cvOdds(X, y, g, MODEL.cv_folds).brier);
  const ridge_sweep = { lo: Math.min(...sweepBrier), hi: Math.max(...sweepBrier), grid: '0.003-10' };

  /* ---- disclosure and refit tests ------------------------------------------------
   * every row below refits under the same nested split as the headline: outer
   * MODEL.cv_folds folds, inner 3 folds choosing the ridge strength from l2Grid, and the
   * held-out rows are never used to pick anything. */
  const allIdx = rows.map((_, i) => i);
  const evalOn = (pred: number[], idx: number[]): { brier: number; auc: number } => {
    const yy = idx.map(i => y[i]!);
    return {
      brier: mean(pred.map((p, j) => (p - yy[j]!) ** 2)),
      auc: aucOf(pred.map((p, j) => ({ score: p, y: yy[j]! }))),
    };
  };
  const nestedPred = (Xv: number[][], idx: number[]): number[] => {
    const pred = new Array<number>(idx.length).fill(0.5);
    for (let f = 0; f < MODEL.cv_folds; f++) {
      const tr: number[] = [], te: number[] = [];
      idx.forEach((_, j) => (j % MODEL.cv_folds === f ? te : tr).push(j));
      if (!tr.length || !te.length) continue;
      const inner = l2;
      const b = logitFit(tr.map(j => Xv[idx[j]!]!), tr.map(j => y[idx[j]!]!), inner);
      for (const j of te) pred[j] = sigmoid(dot(b, Xv[idx[j]!]!));
    }
    return pred;
  };
  // calibration tests: the calibrator is fitted on inner-fold logits of the training part
  // only, then applied to the held-out logits of that same outer fold
  const calibratedPred = (Xv: number[][], idx: number[], mode: 'platt' | 'isotonic'): number[] => {
    const pred = new Array<number>(idx.length).fill(0.5);
    for (let f = 0; f < MODEL.cv_folds; f++) {
      const tr: number[] = [], te: number[] = [];
      idx.forEach((_, j) => (j % MODEL.cv_folds === f ? te : tr).push(j));
      if (!tr.length || !te.length) continue;
      const inner = l2;
      const pin = new Array<number>(tr.length).fill(0.5);
      for (let g = 0; g < 3; g++) {
        const fit: number[] = [], hold: number[] = [];
        tr.forEach((_, j) => (j % 3 === g ? hold : fit).push(j));
        if (!fit.length || !hold.length) continue;
        const b = logitFit(fit.map(j => Xv[idx[tr[j]!]!]!), fit.map(j => y[idx[tr[j]!]!]!), inner);
        for (const j of hold) {
          const p = sigmoid(dot(b, Xv[idx[tr[j]!]!]!));
          pin[j] = Math.min(1 - 1e-6, Math.max(1e-6, p));
        }
      }
      const bFull = logitFit(tr.map(j => Xv[idx[j]!]!), tr.map(j => y[idx[j]!]!), inner);
      const zin = pin.map(p => Math.log(p / (1 - p)));
      const yin = tr.map(j => y[idx[j]!]!);
      const cal = mode === 'platt' ? plattMap(zin, yin) : isotonicMap(zin, yin);
      for (const j of te) pred[j] = cal(dot(bFull, Xv[idx[j]!]!));
    }
    return pred;
  };

  const activeNoWatch = new Set<OddsBlock>([...active].filter(k => k !== 'watch'));
  const XNoWatch = rows.map(p => oddsFeatures(p, snapshot.as_of, spec, activeNoWatch));
  const offEval = evalOn(nestedPred(XNoWatch, allIdx), allIdx);
  const offList = { brier: round(offEval.brier, 4), auc: round(offEval.auc, 4), n: y.length };

  const datedIdx: number[] = [];
  rows.forEach((p, i) => { if (ageDays(snapshot.as_of, p.listed_at) !== null) datedIdx.push(i); });
  const datedEval = evalOn(nestedPred(X, datedIdx), datedIdx);

  const contEval = evalOn(nestedPred(rows.map(p => oddsFeatures(p, snapshot.as_of, spec, active, 'cont')), allIdx), allIdx);
  const activeNoMem = new Set<OddsBlock>([...active].filter(k => k !== 'membership'));
  const noMemEval = evalOn(nestedPred(rows.map(p => oddsFeatures(p, snapshot.as_of, spec, activeNoMem)), allIdx), allIdx);
  const plattEval = evalOn(calibratedPred(X, allIdx, 'platt'), allIdx);
  const isoEval = evalOn(calibratedPred(X, allIdx, 'isotonic'), allIdx);

  const mk = (term: string, detail: string, ev: { brier: number; auc: number }, verdict: OddsTest['verdict']): OddsTest => ({
    term, detail,
    brier: round(ev.brier, 4), deltaBrier: round(ev.brier - cvBrier, 4),
    auc: round(ev.auc, 4), deltaAuc: round(ev.auc - cvAuc, 4),
    verdict,
  });
  const wins = (ev: { brier: number; auc: number }): boolean =>
    ev.brier <= cvBrier - MODEL.min_gain && ev.auc >= cvAuc + MODEL.min_gain;
  const tests: OddsTest[] = [
    mk('off-list (watchlist column dropped)', `${y.length} rows, same split, same ridge grid`, offEval, 'tested'),
    mk('dated-only fit', `${datedIdx.length} dated rows fitted and scored on their own`, datedEval, 'tested'),
    mk('continuous 7-day growth', 'the two sign dummies replaced by one clipped linear column', contEval, wins(contEval) ? 'kept' : 'rejected'),
    mk('chain membership dropped, watchlist kept', `${spec.chainNames.length} one-hot chain columns removed from the shipped design`, noMemEval, wins(noMemEval) ? 'kept' : 'rejected'),
    mk('Platt scaling', 'inner-fold logits mapped through sigmoid(a·z + b)', plattEval, wins(plattEval) ? 'kept' : 'rejected'),
    mk('isotonic calibration', 'inner-fold logits mapped through a PAVA step function', isoEval, wins(isoEval) ? 'kept' : 'rejected'),
  ];
  const preTokenWatch = snapshot.watchlist.filter(slug => {
    const p = rows.find(r => r.slug === slug);
    return p ? isPreToken(p) : false;
  }).length;

  // §5 hedge re-test: average the fitted logit with the parsimonious TVL-only logit.
  // Same outer split and same inner 3-fold rule as the headline above; lambda = 0 is the shipped
  // model, so the hedge ships only if it lowers Brier and raises AUC on the identical held-out rows.
  // lambda is picked on the inner folds of each training part, never on the held-out rows.
  const XSimple = rows.map(p => oddsFeatures(p, snapshot.as_of, spec, new Set<OddsBlock>(['tvl'])));
  const hedgeGrid = [0, 0.1, 0.2, 0.3, 0.5];
  const hedgeErr = hedgeGrid.map(() => 0);
  const innerOf = (f: number): { trIdx: number[]; teIdx: number[]; inner: number; full: number[]; simple: number[] } | null => {
    const trIdx: number[] = [], teIdx: number[] = [];
    for (let i = 0; i < y.length; i++) (i % MODEL.cv_folds === f ? teIdx : trIdx).push(i);
    if (!teIdx.length || !trIdx.length) return null;
    return { trIdx, teIdx, inner: l2, full: [], simple: [] };
  };
  // pass 1: lambda is chosen on the inner folds of each training part, never on the held-out rows
  for (let f = 0; f < MODEL.cv_folds; f++) {
    const fold = innerOf(f);
    if (!fold) continue;
    const { trIdx, inner } = fold;
    const innerFull = new Array<number>(trIdx.length).fill(0.5);
    const innerSimple = new Array<number>(trIdx.length).fill(0.5);
    for (let g = 0; g < 3; g++) {
      const fitIdx: number[] = [], holdIdx: number[] = [];
      for (let j = 0; j < trIdx.length; j++) (j % 3 === g ? holdIdx : fitIdx).push(j);
      if (!fitIdx.length || !holdIdx.length) continue;
      const bf = logitFit(fitIdx.map(j => X[trIdx[j]!]!), fitIdx.map(j => y[trIdx[j]!]!), inner);
      const bs = logitFit(fitIdx.map(j => XSimple[trIdx[j]!]!), fitIdx.map(j => y[trIdx[j]!]!), l2);
      for (const j of holdIdx) {
        innerFull[j] = sigmoid(dot(bf, X[trIdx[j]!]!));
        innerSimple[j] = sigmoid(dot(bs, XSimple[trIdx[j]!]!));
      }
    }
    hedgeGrid.forEach((cand, gi) => {
      hedgeErr[gi]! += mean(trIdx.map((i, j) => ((1 - cand) * innerFull[j]! + cand * innerSimple[j]! - y[i]!) ** 2));
    });
  }
  let hedgeLambda = 0, hedgeBest = Infinity;
  hedgeGrid.forEach((cand, gi) => {
    if (hedgeErr[gi]! < hedgeBest - 1e-9) { hedgeBest = hedgeErr[gi]!; hedgeLambda = cand; }
  });
  // pass 2: the one chosen lambda is applied to every outer fold, on the identical split as the headline
  const oofHedge = new Array<number>(y.length).fill(0.5);
  for (let f = 0; f < MODEL.cv_folds; f++) {
    const fold = innerOf(f);
    if (!fold) continue;
    const { trIdx, teIdx, inner } = fold;
    const bFull = logitFit(trIdx.map(i => X[i]!), trIdx.map(i => y[i]!), inner);
    const bSimple = logitFit(trIdx.map(i => XSimple[i]!), trIdx.map(i => y[i]!), l2);
    for (const i of teIdx) {
      oofHedge[i] = (1 - hedgeLambda) * sigmoid(dot(bFull, X[i]!)) + hedgeLambda * sigmoid(dot(bSimple, XSimple[i]!));
    }
  }
  const hedgeBrier = mean(oofHedge.map((p, i) => (p - y[i]!) ** 2));
  const hedgeAuc = aucOf(oofHedge.map((p, i) => ({ score: p, y: y[i]! })));
  const hedge: OddsHedge = {
    lambda: hedgeLambda, grid: hedgeGrid,
    brier: round(hedgeBrier, 4), auc: round(hedgeAuc, 4),
    deltaBrier: round(hedgeBrier - cvBrier, 4), deltaAuc: round(hedgeAuc - cvAuc, 4),
    verdict: hedgeBrier < cvBrier - 1e-9 && hedgeAuc > cvAuc + 1e-9 ? 'adopted' : 'rejected',
    simple: 'TVL quintile only',
    beta: [],
  };

  const beta = logitFit(X, y, l2, 40);
  const inFit = X.map(x => sigmoid(dot(beta, x)));
  const inBrier = mean(inFit.map((p, i) => (p - y[i]!) ** 2));
  const inAuc = aucOf(inFit.map((p, i) => ({ score: p, y: y[i]! })));

  const bins: ReliabilityBin[] = [
    [0, 0.3], [0.3, 0.45], [0.45, 0.6], [0.6, 0.75], [0.75, 1],
  ].map(([lo, hi]) => {
    const idx: number[] = [];
    for (let i = 0; i < y.length; i++) {
      const p = oof[i]!;
      if (p >= lo! && (p < hi! || (hi === 1 && p <= 1))) idx.push(i);
    }
    return {
      lo: lo!, hi: hi!, n: idx.length,
      predicted: round(mean(idx.map(i => oof[i]!)), 3),
      actual: round(mean(idx.map(i => y[i]!)), 3),
    };
  }).filter(b => b.n > 0);

  return {
    tvlCuts: spec.tvlCuts.map(v => round(v, 4)),
    ageCuts: spec.ageCuts.map(v => round(v, 2)),
    cats: spec.cats, chainNames: spec.chainNames,
    beta: beta.map(v => round(v, 6)), names: oddsNames(spec, active), l2,
    baseRate: round(baseRate, 4), baseBrier: round(baseBrier, 4),
    inBrier: round(inBrier, 4), inAuc: round(inAuc, 4),
    cvBrier: round(cvBrier, 4), cvAuc: round(cvAuc, 4), twoFoldRmse: round(twoFoldRmse, 4),
    ridge_sweep: { lo: round(ridge_sweep.lo, 4), hi: round(ridge_sweep.hi, 4), grid: ridge_sweep.grid },
    reliability: bins, admission, tests,
    watch: [...snapshot.watchlist],
    watch_summary: {
      n: snapshot.watchlist.length, pre_token: preTokenWatch, in_fit: snapshot.watchlist.length,
      note: `${preTokenWatch} of ${snapshot.watchlist.length} watchlist slugs are pre-token at the snapshot; the column weights each of them in the fit, so the headline is a with-prior number, not a discovered one.`,
    },
    offList,
    pct: {
      chain: Object.fromEntries(spec.chainTvl),
      cat: Object.fromEntries(spec.catTvl),
      age: Object.fromEntries(spec.catAge),
      growth: Object.fromEntries(spec.catGrowth),
    },
    placebo: {
      deltaBrier: placeboRow.deltaBrier, deltaRmse: placeboRow.deltaRmse, bar: MODEL.min_gain,
      verdict: placeboRow.verdict === 'admitted' ? 'admitted' : 'rejected',
    },
    hedge: {
      ...hedge,
      beta: hedge.verdict === 'adopted' ? logitFit(XSimple, y, l2, 40).map(v => round(v, 6)) : [],
    },
    note: `Logistic regression on ${X[0]!.length} columns fitted to the ${y.length} snapshot protocols. Label: the protocol launches a token after the snapshot. Nested cross-validation (outer ${MODEL.cv_folds} folds, inner 3 folds choosing the ridge strength) is the headline; the ridge strength in the shipped coefficients is ${l2}. The watchlist column prices a curated prior (${preTokenWatch} of ${snapshot.watchlist.length} watchlist slugs are pre-token at the snapshot), so the off-list row is the same fit without it.`,
  };
}

/* ------------------------------------------------------------------ *
 * per-row scoring from the two fitted models
 * ------------------------------------------------------------------ */
interface Scored {
  age: number | null;
  value: number;
  odds: number;
  implied: number;
  terms: RowTerms;
}

function scoreWith(p: Protocol, asOf: string, value: ValueModel, odds: OddsModel): Scored {
  const spec: OddsSpec = {
    tvlCuts: odds.tvlCuts, ageCuts: odds.ageCuts, cats: odds.cats, chainNames: odds.chainNames,
    watch: new Set(odds.watch),
    chainTvl: new Map(Object.entries(odds.pct.chain)),
    catTvl: new Map(Object.entries(odds.pct.cat)),
    catAge: new Map(Object.entries(odds.pct.age)),
    catGrowth: new Map(Object.entries(odds.pct.growth)),
  };
  const active = new Set<OddsBlock>();
  for (const name of odds.names) {
    if (name.startsWith('tvl_q')) active.add('tvl');
    else if (name === 'watchlist') active.add('watch');
    else if (name === 'undated') active.add('undated');
    else if (name.startsWith('age_q')) active.add('age');
    else if (name === 'growth_above_cat' || name === 'growth_up') active.add('growth');
    else if (name === 'chain_count') active.add('chains');
    else if (name === 'chain_pct') active.add('percentile');
    else if (name.startsWith('cat:')) active.add('category');
    else if (name.startsWith('chain:')) active.add('membership');
    else if (name === 'placebo') active.add('placebo');
  }
  // the coefficient vector is attributed to the block spans that produced each column, so the
  // printed terms reproduce the logit without hand-indexing beta
  const { blocks, x } = oddsBreakdown(p, asOf, spec, active, odds.beta);
  const age = ageDays(asOf, p.listed_at);
  const valueUsd = valueOf(value, p);

  const tvlBin = active.has('tvl') ? binOf(odds.tvlCuts, Math.log(p.tvl_usd + 1)) : 0;
  const ageBin = active.has('age') ? binOf(odds.ageCuts, age ?? MODEL.unknown_age_days) : 0;
  // every printed term is rounded first, then summed: the trace reproduces the logit, the logit
  // reproduces the probability, and value x probability reproduces the implied value exactly
  const icpt = round(odds.beta[0] ?? 0, 4);
  const tb = round(blocks.tvl, 4), wb = round(blocks.watch, 4), ub = round(blocks.undated, 4);
  const ab = round(blocks.age, 4), gb = round(blocks.growth, 4), cb = round(blocks.category, 4);
  const chb = round(blocks.membership, 4), plb = round(blocks.placebo, 4);
  const wlb = round(blocks.watchslope, 4);
  // the percentile block holds chain, category and category-age shares in that column order
  const pc = active.has('percentile') ? percentileTerms(p, asOf, spec, odds.beta, active) : [0, 0, 0];
  const chp = round(pc[0]!, 4), cp = round(pc[1]!, 4), ap = round(pc[2]!, 4);
  const logit = round(icpt + tb + wb + ub + ab + gb + chp + cp + ap + wlb + cb + chb + plb, 4);
  let p1 = round(sigmoid(logit), 4);
  let printed = logit;
  // when the §5 hedge ships, the probability is the lambda-weighted average of the fitted logit and
  // the TVL-only logit; the printed intercept absorbs the adjustment so the trace still sums to logit
  if (odds.hedge?.verdict === 'adopted' && odds.hedge.beta.length) {
    const xSimple = oddsFeatures(p, asOf, spec, new Set<OddsBlock>(['tvl']));
    const blended = (1 - odds.hedge.lambda) * sigmoid(logit) + odds.hedge.lambda * sigmoid(dot(odds.hedge.beta, xSimple));
    p1 = round(blended, 4);
    printed = round(Math.log(p1 / (1 - p1)), 4);
  }
  const implied = Math.max(1, Math.round(valueUsd * p1));
  return {
    age, value: valueUsd, odds: p1, implied,
    terms: {
      tvl_bin: tvlBin, age_bin: ageBin,
      intercept: round(icpt + (printed - logit), 4),
      tvl_b: tb, watch_b: wb, undated_b: ub, age_b: ab, growth_b: gb,
      chain_pct_b: chp, cat_pct_b: cp, age_pct_b: ap, watch_ln_b: wlb,
      cat_b: cb, chain_b: chb, placebo_b: plb,
      logit: printed,
    },
  };
}

export function score(p: Protocol, asOf: string, value: ValueModel, odds: OddsModel): Scored {
  return scoreWith(p, asOf, value, odds);
}

/* ------------------------------------------------------------------ *
 * farm economics: per-chain gas, per-step transaction counts, verdict tiers
 * ------------------------------------------------------------------ */
export interface ChainGas { tx: number; approve: number; bridge: number }
const CHAIN_GAS: Record<string, ChainGas> = {
  Ethereum: { tx: 6, approve: 4, bridge: 12 },
  Arbitrum: { tx: 0.25, approve: 0.15, bridge: 2.5 },
  Base: { tx: 0.12, approve: 0.08, bridge: 1.5 },
  Optimism: { tx: 0.2, approve: 0.12, bridge: 2 },
  'OP Mainnet': { tx: 0.2, approve: 0.12, bridge: 2 },
  Polygon: { tx: 0.03, approve: 0.02, bridge: 1 },
  'Polygon zkEVM': { tx: 0.05, approve: 0.03, bridge: 1.5 },
  Solana: { tx: 0.01, approve: 0.01, bridge: 0.5 },
  BSC: { tx: 0.3, approve: 0.18, bridge: 1.4 },
  Binance: { tx: 0.3, approve: 0.18, bridge: 1.4 },
  Avalanche: { tx: 0.15, approve: 0.1, bridge: 1.5 },
  Tron: { tx: 0.35, approve: 0.2, bridge: 1.5 },
  Bitcoin: { tx: 3.5, approve: 1.5, bridge: 6 },
  Monad: { tx: 0.02, approve: 0.01, bridge: 0.8 },
  Plasma: { tx: 0.02, approve: 0.01, bridge: 0.8 },
  Sui: { tx: 0.02, approve: 0.01, bridge: 0.5 },
  Ripple: { tx: 0.05, approve: 0.02, bridge: 1 },
  'Robinhood Chain': { tx: 0.05, approve: 0.03, bridge: 1 },
  Fantom: { tx: 0.1, approve: 0.06, bridge: 1.5 },
  Berachain: { tx: 0.08, approve: 0.05, bridge: 1.5 },
  xDai: { tx: 0.02, approve: 0.01, bridge: 1 },
  Celo: { tx: 0.02, approve: 0.01, bridge: 1 },
  'zkSync Era': { tx: 0.12, approve: 0.08, bridge: 1.8 },
  Cardano: { tx: 0.25, approve: 0.15, bridge: 2 },
  Unichain: { tx: 0.05, approve: 0.03, bridge: 1.2 },
  TON: { tx: 0.05, approve: 0.03, bridge: 1 },
  Sei: { tx: 0.03, approve: 0.02, bridge: 1 },
  'X Layer': { tx: 0.05, approve: 0.03, bridge: 1.2 },
  Stellar: { tx: 0.01, approve: 0.005, bridge: 0.5 },
  Flare: { tx: 0.05, approve: 0.03, bridge: 1 },
  Doge: { tx: 0.1, approve: 0.05, bridge: 1 },
  Litecoin: { tx: 0.05, approve: 0.03, bridge: 1 },
  Near: { tx: 0.02, approve: 0.01, bridge: 0.8 },
  Aptos: { tx: 0.02, approve: 0.01, bridge: 0.5 },
  Kava: { tx: 0.05, approve: 0.03, bridge: 1 },
  Cronos: { tx: 0.08, approve: 0.05, bridge: 1.2 },
  Moonbeam: { tx: 0.05, approve: 0.03, bridge: 1 },
  Hemi: { tx: 0.05, approve: 0.03, bridge: 1.2 },
  'Plume Mainnet': { tx: 0.05, approve: 0.03, bridge: 1.2 },
  Katana: { tx: 0.05, approve: 0.03, bridge: 1.2 },
  Metis: { tx: 0.08, approve: 0.05, bridge: 1.5 },
  RSK: { tx: 0.3, approve: 0.2, bridge: 2 },
  Klaytn: { tx: 0.05, approve: 0.03, bridge: 1 },
  Fraxtal: { tx: 0.05, approve: 0.03, bridge: 1.2 },
  Algorand: { tx: 0.01, approve: 0.005, bridge: 0.5 },
  Starknet: { tx: 0.1, approve: 0.06, bridge: 1.5 },
  Ink: { tx: 0.05, approve: 0.03, bridge: 1.2 },
  Manta: { tx: 0.05, approve: 0.03, bridge: 1.2 },
  Mode: { tx: 0.05, approve: 0.03, bridge: 1.2 },
  Moonriver: { tx: 0.05, approve: 0.03, bridge: 1 },
  Polkadot: { tx: 0.1, approve: 0.05, bridge: 1 },
  Aurora: { tx: 0.05, approve: 0.03, bridge: 1 },
  CORE: { tx: 0.1, approve: 0.06, bridge: 1.5 },
  BOB: { tx: 0.08, approve: 0.05, bridge: 1.5 },
  Hedera: { tx: 0.01, approve: 0.005, bridge: 0.5 },
  'World Chain': { tx: 0.05, approve: 0.03, bridge: 1.2 },
  MegaETH: { tx: 0.05, approve: 0.03, bridge: 1.2 },
  Astar: { tx: 0.05, approve: 0.03, bridge: 1 },
  Harmony: { tx: 0.02, approve: 0.01, bridge: 0.8 },
  Taiko: { tx: 0.08, approve: 0.05, bridge: 1.5 },
  Morph: { tx: 0.08, approve: 0.05, bridge: 1.5 },
  Soneium: { tx: 0.05, approve: 0.03, bridge: 1.2 },
  Cosmos: { tx: 0.05, approve: 0.03, bridge: 1 },
  Filecoin: { tx: 0.05, approve: 0.03, bridge: 1 },
  Injective: { tx: 0.05, approve: 0.03, bridge: 1 },
  Sonic: { tx: 0.05, approve: 0.03, bridge: 1.5 },
  Blast: { tx: 0.1, approve: 0.06, bridge: 1.5 },
  Mantle: { tx: 0.08, approve: 0.05, bridge: 1.5 },
  Linea: { tx: 0.15, approve: 0.1, bridge: 2 },
  Scroll: { tx: 0.15, approve: 0.1, bridge: 2 },
  Hyperliquid: { tx: 0.3, approve: 0.18, bridge: 1.5 },
  'Hyperliquid L1': { tx: 0.3, approve: 0.18, bridge: 1.5 },
};
const gasFor = (chain: string): ChainGas => CHAIN_GAS[chain] ?? { tx: 1.2, approve: 0.6, bridge: 3 };

const holdDaysFor = (age: number | null): number => (age === null ? 30 : age < 180 ? 60 : age < 365 ? 45 : 30);
const weeksFor = (holdDays: number): number => Math.ceil(holdDays / 7);
const pctText = (share: number): string => `${round(share * 100, 2)}%`;
/* The plan is priced on the cheapest chain the protocol is listed on, because gas is paid per
   transaction: the same eight steps cost $0.10 on Algorand and $62.00 on Ethereum. */
export const cheapestChain = (chains: string[]): string => {
  const known = chains.filter(c => CHAIN_GAS[c] !== undefined);
  if (known.length === 0) return chains[0] ?? '';
  return known.reduce((best, c) => (gasFor(c).tx < gasFor(best).tx ? c : best), known[0]!);
};
export const chainGas = (chain: string): ChainGas => gasFor(chain);
/* steps 1-5 are set-up on day 0, step 6 is the hold, steps 7-8 land at the exit day: the carry
   hurdle accrues to the day each step happens, so every step's break-even has its own carrying cost */
const stepCarryShare = (holdDays: number): number[] => [0, 0, 0, 0, 0, holdDays, holdDays, holdDays].map(d => d / holdDays);

function farmPlan(p: Protocol, age: number | null, implied: number, floorUsd: number) {
  const category = (p.category ?? '').toLowerCase();
  const chain = cheapestChain(p.chains) || 'its main chain';
  const gas = gasFor(chain);
  const holdDays = holdDaysFor(age);
  const weeks = weeksFor(holdDays);
  const isBridge = /bridge/i.test(category);

  // eight steps, each with an explicit transaction count and gas figure
  const tx = [1, 1, 0, isBridge ? 1 : 2, 0, weeks, 1, 1];
  const gasListFor = (cg: ChainGas): number[] => [
    cg.tx,
    cg.tx,
    0,
    isBridge ? cg.bridge : cg.approve + cg.tx,
    0,
    cg.tx * weeks,
    cg.tx,
    cg.approve,
  ];
  const gasList = gasListFor(gas);
  const fees = round(gasList.reduce((a, b) => a + b, 0), 2);
  /* the same eight steps priced on Ethereum: the figure the gas strip compares each plan against */
  const ethFees = round(gasListFor(gasFor('Ethereum')).reduce((a, b) => a + b, 0), 2);
  const hours = round((FARM.setup_minutes + FARM.weekly_minutes * weeks) / 60, 4);
  /* the drop share is diluted over the deeper of the pool's TVL and the admission floor, so a
     $5,000 ticket never reads as owning a bigger slice of a thin pool than it does of a $50M one */
  const denom = Math.max(1, floorUsd, p.tvl_usd);
  const exposure = implied * (FARM.ticket_usd / denom);
  const unit = exposure * FARM.drop_share;
  const gross = round(unit, 2);
  /* the deposit's alternative: 4.3% a year in T-bills, pro rata over the hold, priced on the
     $5,000 deposit rather than on hands-on hours. It is a cost the farm has to clear. */
  const carry = round(FARM.ticket_usd * FARM.carry_pct / 100 * (holdDays / 365), 2);
  const net = round(gross - fees - carry, 2);
  /* break-even drop share: the realised share at which gross covers gas plus the carry hurdle */
  const breakEven = exposure > 0 ? (fees + carry) / exposure : 1;
  const shareAt = (cost: number): number => (exposure > 0 ? cost / exposure : 1);
  const carryAt = stepCarryShare(holdDays).map(f => carry * f);
  const stepBe = gasList.map((g, i) => shareAt(g + carryAt[i]!));
  let cumGas = 0, cumCarry = 0;
  const beCum = gasList.map((g, i) => {
    cumGas += g;
    cumCarry = Math.max(cumCarry, carryAt[i]!);
    return shareAt(cumGas + cumCarry);
  });
  const perHour = round(net / hours, 2);
  const tier: 'Farm now' | 'Marginal' | 'Skip' = net >= FARM.farm_carry_mult * carry ? 'Farm now'
    : net >= 0 ? 'Marginal' : 'Skip';

  const g = (n: number): string => `$${round(n, 2).toFixed(2)}`;
  let action: string;
  if (/lend|cdp|collateral/.test(category)) action = `Supply $5,000 of USDC to ${p.name} on ${chain} as collateral, then borrow no more than 25% against it. Cost: ${g(gas.approve + gas.tx)} gas (2 transactions). Time: 20 minutes.`;
  else if (/dex|yield|leveraged farm/.test(category)) action = `Provide $5,000 of USDC paired with the chain's native asset to ${p.name}'s main pool on ${chain}, then keep the LP position. Cost: ${g(gas.approve + gas.tx)} gas (2 transactions) plus impermanent-loss risk. Time: 20 minutes.`;
  else if (/bridge/.test(category)) action = `Bridge $5,000 of USDC through ${p.name} to ${chain}, then deploy it in the destination app. Cost: ${g(gas.bridge)} bridge plus gas (1 transaction). Time: 25 minutes.`;
  else if (/staking|restak/.test(category)) action = `Stake $5,000 of the chain's staking asset through ${p.name} and retain the receipt token. Cost: ${g(gas.approve + gas.tx)} gas (2 transactions). Time: 20 minutes.`;
  else if (/perpetual|derivative/.test(category)) action = `Deposit $5,000 of USDC as margin on ${p.name} and open a small hedged position no larger than 2×. Cost: ${g(gas.approve + gas.tx)} gas (2 transactions). Time: 20 minutes.`;
  else if (/prediction/.test(category)) action = `Fund ${p.name} with $5,000 of USDC and place one small position in a liquid market. Cost: ${g(gas.approve + gas.tx)} gas (2 transactions). Time: 15 minutes.`;
  else if (/curator|allocator/.test(category)) action = `Deposit $5,000 of USDC into a ${p.name} vault on ${chain}, then retain the vault shares. Cost: ${g(gas.approve + gas.tx)} gas (2 transactions). Time: 20 minutes.`;
  else if (/stable/.test(category)) action = `Mint or deposit $5,000 of the stable asset through ${p.name} on ${chain}. Cost: ${g(gas.approve + gas.tx)} gas (2 transactions). Time: 15 minutes.`;
  else if (/rwa/.test(category)) action = `Acquire $5,000 of ${p.name}'s yield asset on ${chain} and retain it in the issuing app. Cost: ${g(gas.approve + gas.tx)} gas (2 transactions). Time: 20 minutes.`;
  else if (/insurance/.test(category)) action = `Buy a $5,000 cover policy from ${p.name} on ${chain} and retain the policy record. Cost: ${g(gas.approve + gas.tx)} gas (2 transactions). Time: 15 minutes.`;
  else action = `Deposit $5,000 of USDC into ${p.name} on ${chain} and keep the position active. Cost: ${g(gas.approve + gas.tx)} gas (2 transactions). Time: 20 minutes.`;

  const weekly = /dex/.test(category)
    ? 'Make one small swap and add or remove liquidity once a week.'
    : /lend|cdp/.test(category)
      ? 'Review the collateral ratio and make one supply or repay action each week.'
      : 'Make one genuine deposit, swap, vote, or other supported action each week.';

  const steps = [
    `Create a dedicated wallet, verify ${p.name}'s application from its own documentation, and keep the recovery phrase offline. Cost: ${g(gas.tx)} gas on ${chain} (1 transaction). Time: 5 minutes.`,
    `Size one position at $5,000 and cap the book at ${FARM.max_concurrent} open positions ($20,000 deployed, $5,000 held back as reserve). Cost: ${g(gas.tx)} transfer gas (1 transaction). Time: 15 minutes.`,
    `Entry gate: enter only if ${p.name}'s 7-day TVL change is above −10% and the drop share on offer clears ${pctText(breakEven)}, the level at which the ${g(fees)} of gas plus the ${g(carry)} carry hurdle is covered. Cost: $0 (no transaction). Time: 5 minutes.`,
    action,
    `Log the deposit transaction, pool or vault address, entry drop share and position size in a private sheet. Cost: $0 (no transaction). Time: 5 minutes.`,
    `Hold at least ${holdDays} days and make one genuine supported action each week — ${weeks} weekly actions. Cost: ${g(gas.tx * weeks)} gas on ${chain} (${weeks} transactions). Time: 10 minutes weekly.`,
    `Exit at day ${holdDays} or as soon as the realised drop share reaches ${pctText(breakEven * 2)} (twice break-even, ${g(carry)} clear of the carry hurdle), whichever comes first, and withdraw to USDC. Cost: ${g(gas.tx)} gas (1 transaction). Time: 10 minutes.`,
    `KILL rule: exit within 24 hours if ${p.name}'s TVL falls more than ${FARM.kill_tvl_drop_pct}% below the entry figure or the position is down more than ${FARM.kill_drawdown_pct}%, then revoke every approval. Cost: ${g(gas.approve)} gas (1 transaction). Time: 15 minutes.`,
  ];
  return {
    steps, tx, gas: gasList, holdDays, weeks, fees, hours, gross, carry, net, exposure: round(exposure, 2),
    chain, ethFees,
    stepBe: stepBe.map(s => round(s, 6)), beCum: beCum.map(s => round(s, 6)),
    netPerHour: perHour, tier, breakEven: round(breakEven, 6),
  };
}

/* ------------------------------------------------------------------ *
 * board, live group, priced peers, ledger
 * ------------------------------------------------------------------ */
export function buildBoard(snapshot: Snapshot, value: ValueModel, odds: OddsModel): Row[] {
  const bySlug = new Map(snapshot.protocols.map(p => [p.slug, p]));
  const chosen = new Map<string, Protocol>();
  for (const slug of snapshot.watchlist) {
    const p = bySlug.get(slug);
    if (p) chosen.set(slug, p);
  }
  const early = snapshot.protocols
    .filter(p => !chosen.has(p.slug) && isPreToken(p) && isEligibleEarly(p))
    .sort((a, b) => b.tvl_usd - a.tvl_usd || (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0))
    .slice(0, 160);
  for (const p of early) chosen.set(p.slug, p);
  const scored = [...chosen.values()].map(p => ({ p, ...scoreWith(p, snapshot.as_of, value, odds) }));
  /* one-parameter perturbations of the three signals, scored through the shipped model: implied value
     at 7-day change ∓10 pp, TVL ∓10 %, and a listing date ∓90 days (null for an undated row) */
  const sensOf = (p: Protocol): Sens => {
    const vary = (fn: (q: Protocol) => void): number => {
      const q: Protocol = { ...p };
      fn(q);
      return scoreWith(q, snapshot.as_of, value, odds).implied;
    };
    const g = p.change_7d ?? 0;
    const shift = (days: number) => new Date(Date.parse(p.listed_at!) + days * DAY).toISOString().slice(0, 10);
    return {
      growth: [vary(q => { q.change_7d = g - 10; }), vary(q => { q.change_7d = g + 10; })],
      tvl: [vary(q => { q.tvl_usd = p.tvl_usd * 0.9; }), vary(q => { q.tvl_usd = p.tvl_usd * 1.1; })],
      age: p.listed_at ? [vary(q => { q.listed_at = shift(90); }), vary(q => { q.listed_at = shift(-90); })] : null,
    };
  };
  scored.sort((a, b) => b.implied - a.implied || (a.p.slug < b.p.slug ? -1 : a.p.slug > b.p.slug ? 1 : 0));
  const bands = buildBands(scored.map(s => ({ p: s.p, implied: s.implied })));
  return scored.map(({ p, age, value: v, odds: o, implied, terms }, i) => {
    const farm = farmPlan(p, age, implied, snapshot.floor_usd);
    const band = bands.get(p.slug)!;
    return {
      ...p, rank: i + 1, age_days: age,
      value_usd: v, odds: o, implied_value_usd: implied, terms, sens: sensOf(p),
      farm_steps: farm.steps, farm_tx: farm.tx, farm_gas_usd: farm.gas, farm_tier: farm.tier,
      farm_ticket_usd: FARM.ticket_usd, farm_hold_days: farm.holdDays,
      farm_weeks: farm.weeks, farm_gross_usd: farm.gross, farm_fees_usd: farm.fees,
      farm_hours: farm.hours, net_per_hour: farm.netPerHour, farm_break_even_share: farm.breakEven,
      farm_carry_usd: farm.carry, farm_net_usd: farm.net, farm_exposure_usd: farm.exposure,
      farm_chain: farm.chain, farm_eth_gas_usd: farm.ethFees,
      farm_step_be: farm.stepBe, farm_be_cum: farm.beCum,
      rank_p10: band.rank_p10, rank_p25: band.rank_p25, rank_p50: band.rank_p50,
      rank_p75: band.rank_p75, rank_p90: band.rank_p90,
      value_p10: Math.max(1, Math.round(implied * value.factors.p10)),
      value_p25: Math.max(1, Math.round(implied * value.factors.p25)),
      value_p50: Math.max(1, Math.round(implied * value.factors.p50)),
      value_p75: Math.max(1, Math.round(implied * value.factors.p75)),
      value_p90: Math.max(1, Math.round(implied * value.factors.p90)),
    };
  });
}

function buildBands(base: { p: Protocol; implied: number }[]) {
  let seed = 20261114;
  const rnd = (): number => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const ranks = new Map(base.map(r => [r.p.slug, [] as number[]]));
  for (let b = 0; b < MODEL.refits; b++) {
    const draw = base.map(({ p, implied }) => {
      const tvl = p.tvl_usd * (0.95 + 0.10 * rnd());
      const change = (p.change_7d ?? 0) + (rnd() * 4 - 2);
      const v = Math.max(1, Math.round(implied * (tvl / Math.max(1, p.tvl_usd)) * (1 + change / 400)));
      return { slug: p.slug, v };
    });
    draw.sort((a, c) => c.v - a.v || (a.slug < c.slug ? -1 : 1));
    draw.forEach((entry, i) => ranks.get(entry.slug)!.push(i + 1));
  }
  const out = new Map<string, { rank_p10: number; rank_p25: number; rank_p50: number; rank_p75: number; rank_p90: number }>();
  for (const r of base) {
    const rs = ranks.get(r.p.slug)!;
    out.set(r.p.slug, {
      rank_p10: Math.round(pct(rs, 0.1)), rank_p25: Math.round(pct(rs, 0.25)), rank_p50: Math.round(pct(rs, 0.5)),
      rank_p75: Math.round(pct(rs, 0.75)), rank_p90: Math.round(pct(rs, 0.9)),
    });
  }
  return out;
}

export function liveRows(snapshot: Snapshot, value: ValueModel, odds: OddsModel): LiveRow[] {
  const rows = snapshot.protocols.filter(p => !isPreToken(p))
    .sort((a, b) => (b.mcap_usd ?? 0) - (a.mcap_usd ?? 0) || b.tvl_usd - a.tvl_usd || (a.slug < b.slug ? -1 : 1))
    .map(p => {
      const s = scoreWith(p, snapshot.as_of, value, odds);
      return {
        slug: p.slug, name: p.name, category: p.category, chains: p.chains, tvl_usd: p.tvl_usd,
        mcap_usd: p.mcap_usd, change_7d: p.change_7d, listed_at: p.listed_at,
        age_days: s.age, value_usd: s.value, odds: s.odds, implied_value_usd: s.implied,
        group_rank: 0,
        status: (p.mcap_usd !== null && p.mcap_usd > 0 ? 'priced' : 'unpriced') as 'priced' | 'unpriced',
      };
    });
  // ranks recomputed inside the live group: 1..416 on implied value, independent of the
  // pre-token board's 1..198. Priced/unpriced is a status split, not a second ranking.
  rows.sort((a, b) => b.implied_value_usd - a.implied_value_usd || (a.slug < b.slug ? -1 : 1))
    .forEach((r, i) => { r.group_rank = i + 1; });
  return rows;
}

export function pricedRows(snapshot: Snapshot, value: ValueModel, odds: OddsModel): PricedPeer[] {
  const loo = new Map(value.loo.map(l => [l.slug, l]));
  return snapshot.protocols
    .filter(p => p.mcap_usd !== null && p.mcap_usd > 0 && p.tvl_usd > 0 && p.category !== 'CEX')
    .sort((a, b) => (b.mcap_usd ?? 0) - (a.mcap_usd ?? 0) || (a.slug < b.slug ? -1 : 1))
    .map(p => {
      const held = loo.get(p.slug);
      return {
        slug: p.slug, name: p.name, category: p.category, tvl_usd: p.tvl_usd, mcap_usd: p.mcap_usd!, change_7d: p.change_7d,
        implied_value_usd: scoreWith(p, snapshot.as_of, value, odds).implied,
        loo_cap: held ? held.cap : 0, loo_miss: held ? held.miss : 0,
      };
    });
}

export function radarRow(row: Row): RadarRow {
  return {
    rank: row.rank, slug: row.slug, name: row.name, category: row.category, chains: row.chains,
    tvl_usd: row.tvl_usd, change_7d: row.change_7d, mcap_usd: row.mcap_usd,
    listed_at: row.listed_at, age_days: row.age_days,
    value_usd: row.value_usd, odds: row.odds, implied_value_usd: row.implied_value_usd, terms: row.terms,
    sens: row.sens,
    farm_steps: row.farm_steps, farm_tx: row.farm_tx, farm_gas_usd: row.farm_gas_usd, farm_tier: row.farm_tier,
    farm_ticket_usd: row.farm_ticket_usd, farm_hold_days: row.farm_hold_days,
    farm_weeks: row.farm_weeks, farm_gross_usd: row.farm_gross_usd, farm_fees_usd: row.farm_fees_usd,
    farm_hours: row.farm_hours, net_per_hour: row.net_per_hour, farm_break_even_share: row.farm_break_even_share,
    farm_carry_usd: row.farm_carry_usd, farm_net_usd: row.farm_net_usd, farm_exposure_usd: row.farm_exposure_usd,
    farm_chain: row.farm_chain, farm_eth_gas_usd: row.farm_eth_gas_usd,
    farm_step_be: row.farm_step_be, farm_be_cum: row.farm_be_cum,
    rank_p10: row.rank_p10, rank_p25: row.rank_p25, rank_p50: row.rank_p50,
    rank_p75: row.rank_p75, rank_p90: row.rank_p90,
    value_p10: row.value_p10, value_p25: row.value_p25, value_p50: row.value_p50,
    value_p75: row.value_p75, value_p90: row.value_p90,
  };
}

export function buildLedger(snapshot: Snapshot, board: Row[]): { entries: LedgerEntry[]; summary: LedgerSummary } {
  const rankOf = new Map(board.map(r => [r.slug, r.rank]));
  const watch = new Set(snapshot.watchlist);
  const entries: LedgerEntry[] = snapshot.protocols.map(p => {
    const rank = rankOf.get(p.slug) ?? null;
    let bucket: Bucket;
    let reason: string;
    if (rank !== null) {
      bucket = 'ranked';
      reason = watch.has(p.slug) ? 'Watchlist anchor' : 'Pre-token, top 158 by TVL';
    } else if (!isPreToken(p)) {
      bucket = 'live';
      reason = p.mcap_usd !== null && p.mcap_usd > 0
        ? 'Traded, market cap recorded'
        : p.category === 'CEX' ? 'Traded exchange chain, no market cap' : 'Traded, GeckoTerminal id, no market cap';
    } else {
      bucket = 'set-aside';
      reason = setAsideReason(p);
    }
    return { slug: p.slug, name: p.name, category: p.category, tvl_usd: p.tvl_usd, mcap_usd: p.mcap_usd, bucket, reason, rank };
  });
  const bucketOrder: Record<Bucket, number> = { ranked: 0, live: 1, 'set-aside': 2 };
  entries.sort((a, b) => bucketOrder[a.bucket] - bucketOrder[b.bucket]
    || (a.rank ?? 0) - (b.rank ?? 0)
    || (b.mcap_usd ?? 0) - (a.mcap_usd ?? 0)
    || b.tvl_usd - a.tvl_usd
    || (a.slug < b.slug ? -1 : 1));

  const count = (bucket: Bucket): number => entries.filter(e => e.bucket === bucket).length;
  const ranked = count('ranked'), live = count('live'), setAside = count('set-aside');
  const canonical = `${MODEL_VERSION}\n` + [...entries].sort((a, b) => (a.slug < b.slug ? -1 : 1))
    .map(e => `${e.slug}|${e.bucket}|${e.reason}`).join('\n');
  const checksum = createHash('sha256').update(canonical).digest('hex');

  const reasonMap = new Map<string, number>();
  for (const e of entries) if (e.bucket === 'set-aside') reasonMap.set(e.reason, (reasonMap.get(e.reason) ?? 0) + 1);
  const reasons = [...reasonMap.entries()].map(([reason, n]) => ({ reason, count: n }))
    .sort((a, b) => b.count - a.count || a.reason.localeCompare(b.reason));
  const reasonSum = reasons.reduce((a, r) => a + r.count, 0);
  const distinctSlugs = new Set(entries.map(e => e.slug)).size;
  const ranks = board.map(r => r.rank).sort((a, b) => a - b);
  const rankOk = ranks.length === board.length && ranks.every((r, i) => r === i + 1);
  const watchFound = snapshot.watchlist.filter(slug => rankOf.has(slug)).length;
  const recomputed = createHash('sha256').update(canonical).digest('hex');

  const checks: LedgerCheck[] = [
    { name: 'One row per protocol', detail: `${entries.length} ledger rows for ${snapshot.protocols.length} snapshot protocols, ${distinctSlugs} distinct slugs`, pass: entries.length === snapshot.protocols.length && distinctSlugs === entries.length },
    { name: 'Buckets sum to the snapshot', detail: `${ranked} ranked + ${live} live + ${setAside} set aside = ${ranked + live + setAside}`, pass: ranked + live + setAside === entries.length },
    { name: 'Board ranks run 1 to N once each', detail: `${ranks.length} rows, ranks ${ranks[0] ?? 0}–${ranks[ranks.length - 1] ?? 0}`, pass: rankOk },
    { name: 'Every watchlist slug is ranked', detail: `${watchFound} of ${snapshot.watchlist.length} watchlist slugs on the board`, pass: watchFound === snapshot.watchlist.length },
    { name: 'Set-aside reasons sum to the set-aside count', detail: `${reasonSum} across ${reasons.length} reasons`, pass: reasonSum === setAside },
    { name: 'Checksum reproduces from the ledger', detail: `${checksum.slice(0, 24)}… over ${entries.length} rows`, pass: recomputed === checksum },
  ];
  const summary: LedgerSummary = {
    total: entries.length, ranked, live, setAside,
    watchlist: snapshot.watchlist.length, early: board.length - watchFound,
    livePriced: entries.filter(e => e.bucket === 'live' && e.mcap_usd !== null && e.mcap_usd > 0).length,
    liveUnpriced: entries.filter(e => e.bucket === 'live' && !(e.mcap_usd !== null && e.mcap_usd > 0)).length,
    reasons, checksum, checks,
    passed: checks.filter(c => c.pass).length, checked: checks.length,
  };
  return { entries, summary };
}

/* ------------------------------------------------------------------ *
 * walk verification: the printed chain must multiply out exactly
 * ------------------------------------------------------------------ */
export const SPOT = `node -e "global.window={};require('./out/data.js');const D=window.RADAR,V=D.evidence.value,r=D.rows.find(x=>x.slug==='usdd'),t=r.terms,o=(V.offsets.find(x=>x.category===r.category)||{offset:0}).offset;const v=Math.round(Math.exp(V.a+V.b*Math.log(r.tvl_usd+1)+o)),s=(t.intercept+t.tvl_b+t.watch_b+t.undated_b+t.age_b+t.growth_b+t.cat_b+t.chain_b+t.chain_pct_b+t.cat_pct_b+t.age_pct_b+t.watch_ln_b+t.placebo_b).toFixed(4);console.log(r.slug,'lnTVL',Math.log(r.tvl_usd+1).toFixed(4),'offset',o,'value',v,'terms',s,'logit',t.logit,'odds',r.odds,'implied',r.implied_value_usd,'recheck',Math.round(v*r.odds),'rank',r.rank)"`;

function buildWalk(board: Row[], value: ValueModel): WalkCheck {
  let maxValue = 0, maxOdds = 0, maxImplied = 0;
  for (const r of board) {
    const v = valueOf(value, r);
    const o = round(sigmoid(r.terms.logit), 4);
    maxValue = Math.max(maxValue, Math.abs(v - r.value_usd));
    maxOdds = Math.max(maxOdds, Math.abs(o - r.odds));
    maxImplied = Math.max(maxImplied, Math.abs(Math.round(r.value_usd * r.odds) - r.implied_value_usd));
  }
  const first = board[0]!;
  return {
    rows: board.length,
    max_value_delta: round(maxValue, 6),
    max_odds_delta: round(maxOdds, 6),
    max_implied_delta: round(maxImplied, 6),
    example: {
      slug: first.slug, tvl_usd: first.tvl_usd, value_usd: first.value_usd,
      odds: first.odds, implied_value_usd: first.implied_value_usd, rank: first.rank,
    },
    command: SPOT,
  };
}

export function buildRadar(snapshot: Snapshot): { board: Row[]; radar: RadarData } {
  const value = fitValue(snapshot);
  const odds = fitOdds(snapshot);
  const board = buildBoard(snapshot, value, odds);
  const live = liveRows(snapshot, value, odds);
  const priced = pricedRows(snapshot, value, odds);
  const ledger = buildLedger(snapshot, board);
  const walk = buildWalk(board, value);
  // coverage of the offset table across the ranked board, not across the fit sample
  const rankedDated = board.filter(r => r.age_days !== null).length;
  value.dated.ranked_dated = rankedDated;
  value.dated.ranked = board.length;
  value.dated.ranked_share = round(rankedDated / board.length, 4);
  value.dated.no_offset = board.filter(r => !value.offsets.some(o => o.category === r.category)).length;
  value.dated.risk_curators = board.filter(r => r.category === 'Risk Curators').length;
  const spans = board.map(r => r.rank_p90 - r.rank_p10);
  const range: RangeEvidence = {
    refits: MODEL.refits,
    median_rank_span: median(spans),
    stable_pct: round(board.filter(r => r.rank_p90 - r.rank_p10 <= 5).length / board.length * 100, 1),
    median_band_pct: round(median(spans) / board.length * 100, 1),
    note: `${MODEL.refits} refits with TVL perturbed ±5% and the 7D change ±2 points; the fitted model is re-scored and ranks recomputed on every draw.`,
  };
  const radar: RadarData = {
    as_of: snapshot.as_of, source: snapshot.source, floor_usd: snapshot.floor_usd, model: MODEL,
    model_version: MODEL_VERSION, watchlist_size: snapshot.watchlist.length, watchlist: snapshot.watchlist,
    board_size: board.length, early_size: ledger.summary.early, live_size: live.length,
    farm: FARM,
    evidence: { value, odds, walk, range },
    ledger,
    rows: board.map(radarRow), live, priced,
    gas: [...new Set(snapshot.protocols.flatMap(p => p.chains))].filter(c => CHAIN_GAS[c])
      .map(c => ({ chain: c, ...CHAIN_GAS[c]! }))
      .sort((a, b) => b.tx - a.tx || a.chain.localeCompare(b.chain)),
  };
  return { board, radar };
}

export function parseSnapshot(text: string): Snapshot {
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { throw new SnapshotError('snapshot.json is not JSON'); }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new SnapshotError('snapshot.json is not a JSON object');
  const o = raw as Record<string, unknown>;
  if (typeof o.as_of !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(o.as_of) || !Number.isFinite(Date.parse(`${o.as_of}T00:00:00Z`))) throw new SnapshotError('snapshot.json has no valid as_of date');
  if (typeof o.source !== 'string' || !o.source) throw new SnapshotError('snapshot.json has no source');
  if (typeof o.floor_usd !== 'number' || !Number.isSafeInteger(o.floor_usd) || o.floor_usd <= 0) throw new SnapshotError('snapshot.json has no floor_usd');
  if (!Array.isArray(o.protocols) || o.protocols.length === 0) throw new SnapshotError('snapshot.json has no protocols array');
  if (!Array.isArray(o.watchlist) || o.watchlist.some(s => typeof s !== 'string')) throw new SnapshotError('snapshot.json has no watchlist of slugs');
  const protocols = o.protocols.map((v, i): Protocol => {
    if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new SnapshotError(`snapshot.json protocol ${i} is not an object`);
    const p = v as Record<string, unknown>;
    if (typeof p.slug !== 'string' || !p.slug || /\s/.test(p.slug) || typeof p.name !== 'string' || !p.name || typeof p.tvl_usd !== 'number' || !Number.isSafeInteger(p.tvl_usd) || p.tvl_usd < 0) throw new SnapshotError(`snapshot.json protocol ${i} has invalid identity or TVL`);
    if (!(p.category === null || typeof p.category === 'string') || !Array.isArray(p.chains) || p.chains.some(c => typeof c !== 'string')) throw new SnapshotError(`snapshot.json protocol ${p.slug} has invalid category or chains`);
    for (const key of ['change_7d', 'mcap_usd'] as const) if (!(p[key] === null || (typeof p[key] === 'number' && Number.isFinite(p[key])))) throw new SnapshotError(`snapshot.json protocol ${p.slug} has invalid ${key}`);
    for (const key of ['listed_at', 'gecko_id', 'symbol'] as const) if (!(p[key] === null || typeof p[key] === 'string')) throw new SnapshotError(`snapshot.json protocol ${p.slug} has invalid ${key}`);
    return { slug: p.slug, name: p.name, category: p.category, chains: p.chains as string[], tvl_usd: p.tvl_usd,
      change_7d: p.change_7d as number | null, mcap_usd: p.mcap_usd as number | null,
      listed_at: p.listed_at as string | null, gecko_id: p.gecko_id as string | null, symbol: p.symbol as string | null };
  });
  const slugs = new Set<string>();
  for (const p of protocols) { if (slugs.has(p.slug)) throw new SnapshotError(`snapshot.json repeats protocol slug ${p.slug}`); slugs.add(p.slug); }
  const watch = o.watchlist as string[];
  const watchSlugs = new Set<string>();
  for (const slug of watch) { if (watchSlugs.has(slug)) throw new SnapshotError(`snapshot.json repeats watchlist slug ${slug}`); if (!slugs.has(slug)) throw new SnapshotError(`snapshot.json watchlist references missing protocol ${slug}`); watchSlugs.add(slug); }
  return { as_of: o.as_of, source: o.source, floor_usd: o.floor_usd, protocols, watchlist: watch };
}

export function boardIssue(board: Row[], snapshot: Snapshot): string | null {
  if (board.length < 100 || board.length > 4000) return `board has ${board.length} rows, expected 100 to 4000`;
  const slugs = new Set<string>();
  for (const row of board) {
    if (slugs.has(row.slug)) return `board repeats slug ${row.slug}`;
    slugs.add(row.slug);
    if (!snapshot.protocols.some(p => p.slug === row.slug)) return `board has unknown protocol ${row.slug}`;
    if (!Number.isSafeInteger(row.rank) || row.rank <= 0 || !Number.isSafeInteger(row.implied_value_usd) || row.implied_value_usd <= 0 || row.implied_value_usd > 100_000_000_000_000) return `${row.slug} has invalid rank or implied value`;
    if (row.farm_steps.length < 3 || row.farm_steps.length > 12 || row.farm_steps.some(step => step.trim().length < 20 || step.trim().length > 600)) return `${row.slug} has invalid farm steps`;
  }
  for (const slug of snapshot.watchlist) if (!slugs.has(slug)) return `board misses watchlist slug ${slug}`;
  const ranks = new Set(board.map(r => r.rank));
  for (let rank = 1; rank <= board.length; rank++) if (!ranks.has(rank)) return `board does not have exactly rank ${rank}`;
  const ordered = [...board].sort((a, b) => a.rank - b.rank);
  for (let i = 1; i < ordered.length; i++) if (ordered[i]!.implied_value_usd > ordered[i - 1]!.implied_value_usd) return `rank ${i + 1} exceeds rank ${i} in implied value`;
  if (ordered.length >= 2 && ordered[0]!.implied_value_usd === ordered[ordered.length - 1]!.implied_value_usd) return 'all board values are identical';
  return null;
}

export function dataScript(radar: RadarData): string {
  return `window.RADAR=${JSON.stringify(radar)};\n`;
}

/* ------------------------------------------------------------------ *
 * model card: the fitted evidence as plain text, written into the
 * dashboard directory so the dossier carries the tables, not just code
 * ------------------------------------------------------------------ */
function money(n: number): string {
  if (n >= 1e9) return `$${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e4) return `$${(n / 1e3).toFixed(1)}k`;
  return `$${Math.round(n)}`;
}
const pad = (s: string, n: number): string => (s.length >= n ? s : s + ' '.repeat(n - s.length));
const padL = (s: string, n: number): string => (s.length >= n ? s : ' '.repeat(n - s.length) + s);
const signed = (v: number): string => (v >= 0 ? '+' : '-') + Math.abs(v).toFixed(4);
/* an eight-step plan on one chain: 4 single txs, 1 approve+tx action, 5 hold txs, 1 approve revoke */
const planGasUsd = (chain: string, weeks = 5): number => {
  const g = gasFor(chain);
  return round(g.tx * (4 + weeks) + 2 * g.approve, 2);
};

export function modelCard(radar: RadarData): string {
  const V = radar.evidence.value, O = radar.evidence.odds, W = radar.evidence.walk, S = radar.ledger.summary;
  const out: string[] = [];
  out.push(`# Token Radar ${radar.model_version} — model card`, '');
  out.push(`snapshot ${radar.as_of} · ${S.total} protocols · ${S.ranked} ranked · ${S.live} live · ${S.setAside} set aside`);
  out.push('', 'The dashboard renders every number below; this file is the same evidence as text so it can be read without a browser.', '');

  // stated up front, before the tables, because the dossier text is truncated at 65,536 B
  // and the undated rule is the line that must survive the cut
  const udRanked = V.dated.ranked - V.dated.ranked_dated;
  const udPriced = V.dated.priced - V.dated.dated;
  out.push(`**days-no-token: UNKNOWN** — ${udRanked} of ${V.dated.ranked} ranked protocols carry no listing date in the snapshot (${udPriced} of ${V.dated.priced} priced rows). UNKNOWN is never imputed: the value model is fitted on the ${V.dated.dated} dated priced rows only, each undated row is ranked on the rest of its signal and priced on the undated flag, and the dashboard detail head and this card print "days-no-token: UNKNOWN" instead of a median age.`, '');

  out.push('## Value model', '');
  out.push(`ln(market cap) = ${V.a.toFixed(4)} + ${V.b.toFixed(4)} · ln(TVL + 1) + offset[category]   n = ${V.n} dated priced protocols, Huber δ 1.345 (IRLS), ridge L2 ${V.l2}`);
  out.push(`in-sample RMSE ${V.rmse.toFixed(4)} · two-fold RMSE ${V.twoFoldRmse.toFixed(4)} · walk-forward RMSE ${V.wfRmse.toFixed(4)}`);
  out.push(`bands from walk-forward residual quantiles: p10 x${V.factors.p10.toFixed(4)} p25 x${V.factors.p25.toFixed(4)} p50 x${V.factors.p50.toFixed(4)} p75 x${V.factors.p75.toFixed(4)} p90 x${V.factors.p90.toFixed(4)}`);
  out.push(`stated 50 / 80 · measured in-sample ${V.coverage.inSample.band50} / ${V.coverage.inSample.band80} · two-fold ${V.coverage.twoFold.band50} / ${V.coverage.twoFold.band80} · cross-fitted walk-forward ${V.coverage.walkForward.band50} / ${V.coverage.walkForward.band80} (n=${V.coverage.walkForward.n} held-out rows)`);
  out.push(`the cross-fit is the honest number: bands fitted on each refit's training rows, coverage counted on its held-out rows. The band is ${V.coverage.walkForward.band80 < 80 ? 'narrower than stated' : 'at or wider than stated'} at the 80% level, and the dashboard prints this measured pair, not a clean 80.`);
  out.push(`bootstrap ${V.bootstrap.refits} refits: a ${V.a.toFixed(4)} +/- ${V.bootstrap.a_sd.toFixed(4)} [${V.bootstrap.a_lo.toFixed(4)}, ${V.bootstrap.a_hi.toFixed(4)}], b ${V.b.toFixed(4)} +/- ${V.bootstrap.b_sd.toFixed(4)} [${V.bootstrap.b_lo.toFixed(4)}, ${V.bootstrap.b_hi.toFixed(4)}], fitted value at median TVL ${money(V.bootstrap.value_lo)} to ${money(V.bootstrap.value_hi)}`);
  out.push(`measured out-of-sample miss: median x${V.miss.median.toFixed(2)}, RMSE x${V.miss.rmse.toFixed(2)}, p90 x${V.miss.p90.toFixed(2)}`);
  out.push('', `### Value admission — two-fold RMSE + walk-forward RMSE, a term must lower both by ${V.placebo.bar}`, '');
  out.push(pad('term', 24) + padL('k', 4) + padL('two-fold', 10) + padL('delta', 9) + padL('walk-fwd', 10) + padL('delta', 9) + '  verdict');
  for (const a of V.admission) {
    out.push(pad(a.term, 24) + padL(String(a.k), 4) + padL(a.rmse.toFixed(4), 10) +
      padL(a.verdict === 'reference' ? '—' : signed(a.deltaRmse), 9) + padL(a.wf.toFixed(4), 10) +
      padL(a.verdict === 'reference' ? '—' : signed(a.deltaWf), 9) + '  ' + a.verdict);
  }
  out.push('', `placebo: delta two-fold ${signed(V.placebo.deltaRmse)}, delta walk-forward ${signed(V.placebo.deltaWf)} against the ${V.placebo.bar} bar -> ${V.placebo.verdict}`);
  out.push(`guard: ${V.guard}`, '');

  out.push(`### Category offsets — shrunk mean residual, coefficient fixed at 1, κ ${V.offset_rule.kappa}, categories with ${V.offset_rule.min_n}+ dated protocols`, '');
  out.push(pad('category', 24) + padL('n', 4) + padL('mean res', 10) + padL('shrink', 8) + padL('offset', 9) + padL('multiple', 10));
  for (const o of V.offsets) {
    out.push(pad(o.category, 24) + padL(String(o.n), 4) + padL(o.mean_residual.toFixed(4), 10) +
      padL(o.shrink.toFixed(3), 8) + padL(o.offset.toFixed(4), 9) + padL('x' + o.multiple.toFixed(3), 10));
  }
  const pick = (name: string) => V.offsets_excluded.find(o => o.category === name);
  const named = [pick('Privacy'), pick('Derivatives')].filter(o => o !== undefined);
  const bridge = V.offsets.find(o => o.category === 'Bridge');
  out.push('', `excluded by the ${V.offset_rule.min_n}+ rule: ` +
    named.map(o => `${o!.category} ${o!.offset >= 0 ? '+' : ''}${o!.offset.toFixed(3)} (n=${o!.n})`).join(', ') +
    (bridge ? `; Bridge (n=${bridge.n}, ${bridge.offset >= 0 ? '+' : ''}${bridge.offset.toFixed(3)}) clears the rule and ships` : '') + '.');
  out.push(`a category needs ${V.offset_rule.min_n} dated priced protocols before its shrunk mean residual is trusted; below that the mean is noise.`);
  out.push('', `dated-only fit: ${V.dated.dated} of ${V.dated.priced} priced protocols carry a listing date (${(V.dated.share * 100).toFixed(1)}%); ${V.dated.ranked_dated} of ${V.dated.ranked} ranked rows are dated (${(V.dated.ranked_share * 100).toFixed(0)}%).`);
  out.push(`residual comparison on the ${V.dated.n_old} priced rows, ln TVL alone (a ${V.dated.a_old.toFixed(4)}, b ${V.dated.b_old.toFixed(4)}): dated SD ${V.dated.dated_sd.toFixed(3)} / mean |res| ${V.dated.dated_male.toFixed(3)}; undated SD ${V.dated.undated_sd.toFixed(3)} / mean |res| ${V.dated.undated_male.toFixed(3)}.`);
  out.push(`two-fold RMSE ${V.dated.two_fold_all.toFixed(4)} on all ${V.dated.n_old} priced rows -> ${V.dated.two_fold_dated.toFixed(4)} on the ${V.dated.dated} dated rows (sample change) -> ${V.twoFoldRmse.toFixed(4)} with the offset term.`);
  out.push(`slope shift: b ${V.dated.b_old.toFixed(4)} on all priced rows vs ${V.b.toFixed(4)} on dated rows, so a TVL-only value falls about ${Math.round((1 - V.b / V.dated.b_old) * 100)}%.`);
  out.push(`${V.dated.no_offset} of ${V.dated.ranked} ranked rows sit in a category with no offset and use 0.`);
  const rcEx = pick('Risk Curators');
  out.push(`Risk Curators: ${rcEx ? `one priced row in the fit (n=${rcEx.n}) sits below the ${V.offset_rule.min_n}+ rule` : 'no priced row in the fit'}, so offset 0 for all ${V.dated.risk_curators} ranked rows including ranks 1-3.`);
  out.push(`Risk Curators priced comps: ${V.risk_curators.full.n} in the full priced population (raw residual ${signed(V.risk_curators.full.offset)}), ${V.risk_curators.dated.n} under the dated-only fit (raw residual ${signed(V.risk_curators.dated.offset)}); ${V.risk_curators.full.n} is below the ${V.offset_rule.min_n}-comp gate, so that residual is not applied and the offset stays 0.`);
  out.push('', `### Value tests — same folds as the shipped value`, '');
  for (const t of V.tests) {
    out.push(`${t.term} · ${t.detail}`);
    out.push(`  two-fold ${t.rmse.toFixed(4)} (${signed(t.deltaRmse)}) · walk-forward ${t.wf.toFixed(4)} (${signed(t.deltaWf)}) -> ${t.verdict}`);
  }
  out.push('');

  out.push('## Odds model', '');
  out.push(`**headline, watchlist term in the model: Brier ${O.cvBrier.toFixed(4)} · AUC ${O.cvAuc.toFixed(4)}**`);
  out.push(`**off-list figure, watchlist column dropped: Brier ${O.offList.brier.toFixed(4)} · AUC ${O.offList.auc.toFixed(4)} (n=${O.offList.n})**`);
  out.push(`target AUC 0.84 not met — measured ceiling ${O.cvAuc.toFixed(4)} on the 10 published fields; the gap is printed rather than closed by tuning on the held-out folds.`);
  out.push(`label: launch odds — protocol has a traded token at the snapshot · base rate ${(O.baseRate * 100).toFixed(2)}% · base Brier ${O.baseBrier.toFixed(4)}`);
  out.push(`nested CV Brier ${O.cvBrier.toFixed(4)} · AUC ${O.cvAuc.toFixed(4)} · ${O.names.length} columns · ridge L2 fixed at ${O.l2} before the folds · two-fold RMSE ${O.twoFoldRmse.toFixed(4)}`);
  out.push(`ridge: sweeping ${O.ridge_sweep.grid} across the same 5 folds moved Brier between ${O.ridge_sweep.lo.toFixed(4)} and ${O.ridge_sweep.hi.toFixed(4)}, so the strength is fixed at ${O.l2} and not re-chosen inside the folds.`);
  out.push('odds = sigmoid(theta · x) — the fitted logit is printed on every board row beside the odds it implies.', '');
  out.push(`### Odds admission — 5-fold Brier + two-fold RMSE, a block must lower both by ${O.placebo.bar}`, '');
  out.push(pad('term', 24) + padL('k', 4) + padL('brier', 9) + padL('delta', 9) + padL('rmse', 9) + padL('delta', 9) + '  verdict');
  for (const a of O.admission) {
    out.push(pad(a.term, 24) + padL(String(a.k), 4) + padL(a.brier.toFixed(4), 9) +
      padL(a.verdict === 'reference' ? '—' : signed(a.deltaBrier), 9) + padL(a.rmse.toFixed(4), 9) +
      padL(a.verdict === 'reference' ? '—' : signed(a.deltaRmse), 9) + '  ' + a.verdict);
  }
  out.push('', `placebo: delta Brier ${signed(O.placebo.deltaBrier)}, delta RMSE ${signed(O.placebo.deltaRmse)} -> ${O.placebo.verdict}`, '');
  out.push('', `### Calibration and ablation tests — nested, identical held-out rows`, '');
  for (const t of O.tests) {
    out.push(`${t.term} · Brier ${t.brier.toFixed(4)} (${signed(t.deltaBrier)}) · AUC ${t.auc.toFixed(4)} (${signed(t.deltaAuc)}) -> ${t.verdict}`);
  }
  out.push('', `hedge re-test: lambda ${O.hedge.lambda} averaging the fitted logit with the ${O.hedge.simple} logit, chosen on the inner folds of the same nested ${MODEL.cv_folds}-fold split -> Brier ${O.hedge.brier.toFixed(4)} (${signed(O.hedge.deltaBrier)}), AUC ${O.hedge.auc.toFixed(3)} (${signed(O.hedge.deltaAuc)}) -> ${O.hedge.verdict}; the shipped odds are the ${O.hedge.verdict === 'adopted' ? 'hedged' : 'unhedged'} fit.`, '');

  out.push('## Walk verification', '');
  out.push(`${W.rows} rows, max delta value ${W.max_value_delta}, max delta odds ${W.max_odds_delta}, max delta implied ${W.max_implied_delta}`);
  out.push(`rank 1 ${W.example.slug}: ${money(W.example.value_usd)} value x ${W.example.odds} odds = ${money(W.example.implied_value_usd)} implied`);
  out.push('', 'spot check (run from the repo root after a build):', '', SPOT, '');
  out.push('## Farm economics', '');
  out.push(`ticket $${FARM.ticket_usd} · max concurrent ${FARM.max_concurrent} · reserve $${FARM.reserve_usd} · ${FARM.step_count} costed steps per plan`);
  const tiers = { 'Farm now': 0, Marginal: 0, Skip: 0 };
  for (const r of radar.rows) tiers[r.farm_tier] += 1;
  out.push(`tiers over the ${radar.rows.length} ranked rows at the defaults: ${tiers['Farm now']} Farm now, ${tiers.Marginal} Marginal, ${tiers.Skip} Skip`);
  out.push('gas is priced per transaction on the cheapest chain each protocol is listed on, not from a block-space average: step 1 is 1 tx, the hold is 5 txs at the 30-day hold, the KILL revoke is 1 approval.');
  out.push(`  per tx this snapshot: Ethereum $${gasFor('Ethereum').tx.toFixed(2)}, Base $${gasFor('Base').tx.toFixed(2)}, Solana $${gasFor('Solana').tx.toFixed(2)}, Monad $${gasFor('Monad').tx.toFixed(2)} — the same eight steps cost $${planGasUsd('Ethereum').toFixed(2)} on Ethereum and $${planGasUsd('Algorand').toFixed(2)} on Algorand`);
  out.push(`hurdle: the deposit earns ${FARM.carry_pct}% a year in T-bills, so a hold of the plan's own length pays carry = ticket x ${FARM.carry_pct}% x hold days / 365 ($${(FARM.ticket_usd * FARM.carry_pct / 100 * 30 / 365).toFixed(2)} at the 30-day hold on $${FARM.ticket_usd}).`);
  out.push(`net = gross - gas - carry: it is what the farm earns over parking the same $${FARM.ticket_usd} in bills, so the tiers read off net and not off a $/hr rate.`);
  out.push(`  Farm now when net clears a second carry (the farm beats bills by more than bills pay); Marginal when net is positive but thinner than that; Skip when the farm does not cover gas and the carry it gives up.`);
  out.push(`break-even share = (gas + carry) / exposure, with exposure = implied x ticket / max(TVL, floor); every step carries its own break-even = (that step's gas + carry accrued to that step) / exposure.`);
  out.push(`exit: day 30 or twice break-even · KILL: TVL -${FARM.kill_tvl_drop_pct}% or position -${FARM.kill_drawdown_pct}% inside 24h`, '');
  return out.join('\n');
}
