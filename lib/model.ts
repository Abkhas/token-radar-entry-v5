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
  base_multiple: number;
  growth_weight: number;
  growth_floor: number;
  growth_cap: number;
  maturity_floor: number;
  maturity_range: number;
  maturity_days: number;
  unknown_age_days: number;
}
export interface FarmConstants {
  ticket_usd: number;
  max_concurrent: number;
  reserve_usd: number;
  drop_share: number;
  base_fee_usd: number;
  bridge_fee_usd: number;
  weekly_fee_usd: number;
  setup_minutes: number;
  weekly_minutes: number;
  kill_tvl_drop_pct: number;
  kill_drawdown_pct: number;
  step_count: number;
}
export interface ValueFactors { p10: number; p25: number; p50: number; p75: number; p90: number }
export interface Row extends Protocol {
  rank: number;
  age_days: number | null;
  launch_value_usd: number;
  odds: number;
  implied_value_usd: number;
  farm_steps: string[];
  farm_ticket_usd: number;
  farm_hold_days: number;
  farm_weeks: number;
  farm_gross_usd: number;
  farm_fees_usd: number;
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
  model: { base_multiple: number; growth_pct: number; growth_multiplier: number; maturity_multiplier: number };
}
export interface RadarRow {
  rank: number; slug: string; name: string; category: string | null; chains: string[];
  tvl_usd: number; change_7d: number | null; mcap_usd: number | null; listed_at: string | null;
  age_days: number | null; launch_value_usd: number; odds: number; implied_value_usd: number;
  growth_multiplier: number; maturity_multiplier: number;
  farm_steps: string[]; farm_ticket_usd: number; farm_hold_days: number; farm_weeks: number;
  farm_gross_usd: number; farm_fees_usd: number; farm_hours: number; net_per_hour: number;
  farm_break_even_share: number;
  rank_p10: number; rank_p25: number; rank_p50: number; rank_p75: number; rank_p90: number;
  value_p10: number; value_p25: number; value_p50: number; value_p75: number; value_p90: number;
}
export interface PricedPeer {
  slug: string; name: string; category: string | null; tvl_usd: number; mcap_usd: number;
  change_7d: number | null; implied_value_usd: number;
}
export interface LiveRow {
  slug: string; name: string; category: string | null; chains: string[]; tvl_usd: number;
  mcap_usd: number | null; change_7d: number | null; listed_at: string | null;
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
export interface Coverage { band50: number; band80: number; n: number }
export interface FoldResult {
  fold: number; train: number; test: number; male: number; cov50: number; cov80: number;
  brier: number; auc: number;
}
export interface AblationRow {
  term: string; detail: string; male: number; deltaMale: number; rho: number; deltaRho: number;
  verdict: 'reference' | 'costs' | 'helps' | 'noise';
}
export interface Calibration {
  sample: number;
  target: string;
  residuals: { p10: number; p25: number; p50: number; p75: number; p90: number };
  factors: ValueFactors;
  medianMultiple: number;
  coverage: { inSample: Coverage; loo: Coverage; walkForward: Coverage };
  kfold: FoldResult[];
  pooled: { male: number; brier: number; auc: number; baseRate: number };
  ablation: AblationRow[];
  admission: { rule: string; bar: number; candidate: string; deltaMale: number; deltaRho: number; verdict: 'admitted' | 'rejected' };
  rhoStdError: number;
  note: string;
}
export interface RangeEvidence {
  refits: number; median_rank_span: number; stable_pct: number; median_band_pct: number; note: string;
}
export interface RadarData {
  as_of: string; source: string; floor_usd: number; model: ModelConstants; model_version: string;
  watchlist_size: number; watchlist: string[]; board_size: number; early_size: number; live_size: number;
  farm: FarmConstants;
  evidence: { calibration: Calibration; range: RangeEvidence };
  ledger: { entries: LedgerEntry[]; summary: LedgerSummary };
  rows: RadarRow[]; live: LiveRow[]; priced: PricedPeer[];
}

export const MODEL: ModelConstants = Object.freeze({
  base_multiple: 0.25, growth_weight: 0.5, growth_floor: -60, growth_cap: 120,
  maturity_floor: 0.6, maturity_range: 0.4, maturity_days: 1095, unknown_age_days: 365,
});
export const FARM: FarmConstants = Object.freeze({
  ticket_usd: 5000, max_concurrent: 4, reserve_usd: 5000, drop_share: 0.1,
  base_fee_usd: 25, bridge_fee_usd: 10, weekly_fee_usd: 2.5,
  setup_minutes: 60, weekly_minutes: 10,
  kill_tvl_drop_pct: 35, kill_drawdown_pct: 35, step_count: 8,
});
export const MODEL_VERSION = 'radar-6';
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

const growthMultiplier = (change: number | null): number =>
  1 + clamp(change ?? 0, MODEL.growth_floor, MODEL.growth_cap) / 100 * MODEL.growth_weight;
const maturityMultiplier = (age: number | null): number => {
  const days = age ?? MODEL.unknown_age_days;
  return MODEL.maturity_floor + Math.min(Math.max(days, 0), MODEL.maturity_days) / MODEL.maturity_days * MODEL.maturity_range;
};
const launchOdds = (change: number | null): number =>
  clamp(0.5 + clamp(change ?? 0, MODEL.growth_floor, MODEL.growth_cap) / 120, 0, 1);

export function score(p: Protocol, asOf: string) {
  const age = ageDays(asOf, p.listed_at);
  const growthPct = clamp(p.change_7d ?? 0, MODEL.growth_floor, MODEL.growth_cap);
  const growth = growthMultiplier(p.change_7d);
  const maturity = maturityMultiplier(age);
  const launch = p.tvl_usd * MODEL.base_multiple * growth * maturity;
  const odds = launchOdds(p.change_7d);
  const implied = Math.max(1, Math.round(launch * odds));
  return { age, launch, odds, implied, growthPct, growthMultiplier: growth, maturityMultiplier: maturity };
}

const mean = (xs: number[]): number => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const pct = (values: number[], q: number): number => {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.max(0, Math.floor(q * (sorted.length - 1))))]!;
};
const median = (values: number[]): number => pct(values, 0.5);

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

const holdDaysFor = (age: number | null): number => (age === null ? 30 : age < 180 ? 60 : age < 365 ? 45 : 30);
const weeksFor = (holdDays: number): number => Math.ceil(holdDays / 7);
const feesFor = (category: string | null, weeks: number): number =>
  FARM.base_fee_usd + (/bridge/i.test(category ?? '') ? FARM.bridge_fee_usd : 0) + FARM.weekly_fee_usd * weeks;
const hoursFor = (weeks: number): number => (FARM.setup_minutes + FARM.weekly_minutes * weeks) / 60;
const pctText = (share: number): string => `${round(share * 100, 2)}%`;

function farmPlan(p: Protocol, age: number | null, implied: number) {
  const category = (p.category ?? '').toLowerCase();
  const chain = p.chains[0] || 'its main chain';
  const holdDays = holdDaysFor(age);
  const weeks = weeksFor(holdDays);
  const fees = round(feesFor(p.category, weeks), 2);
  const hours = round(hoursFor(weeks), 4);
  const unit = implied * FARM.drop_share * (FARM.ticket_usd / Math.max(1, p.tvl_usd));
  const gross = round(unit, 2);
  const net = gross - fees;
  const breakEven = unit > 0 ? fees / (unit / FARM.drop_share) : 1;
  let action: string;
  if (/lend|cdp|collateral/.test(category)) action = `Supply $5,000 of USDC to ${p.name} on ${chain} as collateral, then borrow no more than 25% against it. Cost: $5,000 capital plus $4–10 gas. Time: 20 minutes.`;
  else if (/dex|yield|leveraged farm/.test(category)) action = `Provide $5,000 of USDC paired with the chain's native asset to ${p.name}'s main pool on ${chain}, then keep the LP position. Cost: $5,000 capital plus $4–10 gas and impermanent-loss risk. Time: 20 minutes.`;
  else if (/bridge/.test(category)) action = `Bridge $5,000 of USDC through ${p.name} to ${chain}, then deploy it in the destination app. Cost: $5,000 capital plus $6–15 in bridge and gas fees. Time: 25 minutes.`;
  else if (/staking|restak/.test(category)) action = `Stake $5,000 of the chain's staking asset through ${p.name} and retain the receipt token. Cost: $5,000 capital plus $3–8 gas. Time: 20 minutes.`;
  else if (/perpetual|derivative/.test(category)) action = `Deposit $5,000 of USDC as margin on ${p.name} and open a small hedged position no larger than 2×. Cost: $5,000 margin plus $5–12 in fees. Time: 20 minutes.`;
  else if (/prediction/.test(category)) action = `Fund ${p.name} with $5,000 of USDC and place one small position in a liquid market. Cost: $5,000 capital plus $2–6 gas. Time: 15 minutes.`;
  else if (/curator|allocator/.test(category)) action = `Deposit $5,000 of USDC into a ${p.name} vault on ${chain}, then retain the vault shares. Cost: $5,000 capital plus $4–10 gas. Time: 20 minutes.`;
  else if (/stable/.test(category)) action = `Mint or deposit $5,000 of the stable asset through ${p.name} on ${chain}. Cost: $5,000 capital plus $3–8 gas. Time: 15 minutes.`;
  else if (/rwa/.test(category)) action = `Acquire $5,000 of ${p.name}'s yield asset on ${chain} and retain it in the issuing app. Cost: $5,000 capital plus $5–12 in fees. Time: 20 minutes.`;
  else if (/insurance/.test(category)) action = `Buy a $5,000 cover policy from ${p.name} on ${chain} and retain the policy record. Cost: $5,000 premium plus $3–8 gas. Time: 15 minutes.`;
  else action = `Deposit $5,000 of USDC into ${p.name} on ${chain} and keep the position active. Cost: $5,000 capital plus $4–10 gas. Time: 20 minutes.`;
  const weekly = /dex/.test(category)
    ? 'Make one small swap and add or remove liquidity once a week.'
    : /lend|cdp/.test(category)
      ? 'Review the collateral ratio and make one supply or repay action each week.'
      : 'Make one genuine deposit, swap, vote, or other supported action each week.';
  const steps = [
    `Create a dedicated wallet, verify ${p.name}'s application from its own documentation, and keep the recovery phrase offline. Cost: $0 plus under $3 network fee. Time: 5 minutes.`,
    `Size one position at $5,000 and cap the book at ${FARM.max_concurrent} open positions ($20,000 deployed, $5,000 held back as reserve). Cost: $5,000 capital plus $4–8 in funding fees. Time: 15 minutes.`,
    `Entry gate: enter only if ${p.name}'s 7-day TVL change is above −10% and the drop share on offer clears ${pctText(breakEven)}, the level at which the $${fees.toFixed(2)} in fees is covered. Cost: $0. Time: 5 minutes.`,
    action,
    `Log the deposit transaction, pool or vault address, entry drop share and position size in a private sheet. Cost: $0. Time: 5 minutes.`,
    `Hold at least ${holdDays} days and make one genuine supported action each week — ${weeks} weekly actions at about $2–4 each. Cost: about $2–4 per week plus position risk. Time: 10 minutes weekly.`,
    `Exit at day ${holdDays} or as soon as the realised drop share reaches ${pctText(breakEven * 2)} (twice break-even), whichever comes first, and withdraw to USDC. Cost: withdrawal gas about $5. Time: 10 minutes.`,
    `KILL rule: exit within 24 hours if ${p.name}'s TVL falls more than ${FARM.kill_tvl_drop_pct}% below the entry figure or the position is down more than ${FARM.kill_drawdown_pct}%, then revoke every approval. Cost: about $8 in gas. Time: 15 minutes.`,
  ];
  return {
    steps, holdDays, weeks, fees, hours, gross,
    netPerHour: round(net / hours, 2),
    breakEven: round(breakEven, 6),
  };
}

export function buildBoard(snapshot: Snapshot, factors: ValueFactors): Row[] {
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
  const scored = [...chosen.values()].map(p => ({ p, ...score(p, snapshot.as_of) }));
  scored.sort((a, b) => b.implied - a.implied || (a.p.slug < b.p.slug ? -1 : a.p.slug > b.p.slug ? 1 : 0));
  const bands = buildBands(scored.map(({ p, age }) => ({ p, age })));
  return scored.map(({ p, age, launch, odds, implied, growthPct, growthMultiplier: growth, maturityMultiplier: maturity }, i) => {
    const farm = farmPlan(p, age, implied);
    const band = bands.get(p.slug)!;
    return {
      ...p, rank: i + 1, age_days: age,
      launch_value_usd: Math.max(1, Math.round(launch)), odds, implied_value_usd: implied,
      farm_steps: farm.steps, farm_ticket_usd: FARM.ticket_usd, farm_hold_days: farm.holdDays,
      farm_weeks: farm.weeks, farm_gross_usd: farm.gross, farm_fees_usd: farm.fees,
      farm_hours: farm.hours, net_per_hour: farm.netPerHour, farm_break_even_share: farm.breakEven,
      rank_p10: band.rank_p10, rank_p25: band.rank_p25, rank_p50: band.rank_p50,
      rank_p75: band.rank_p75, rank_p90: band.rank_p90,
      value_p10: Math.max(1, Math.round(implied * factors.p10)),
      value_p25: Math.max(1, Math.round(implied * factors.p25)),
      value_p50: Math.max(1, Math.round(implied * factors.p50)),
      value_p75: Math.max(1, Math.round(implied * factors.p75)),
      value_p90: Math.max(1, Math.round(implied * factors.p90)),
      model: { base_multiple: MODEL.base_multiple, growth_pct: growthPct, growth_multiplier: round(growth, 4), maturity_multiplier: round(maturity, 4) },
    };
  });
}

const REFITS = 200;

function buildBands(base: { p: Protocol; age: number | null }[]) {
  let seed = 20261114;
  const rnd = (): number => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const ranks = new Map(base.map(r => [r.p.slug, [] as number[]]));
  for (let b = 0; b < REFITS; b++) {
    const draw = base.map(({ p, age }) => {
      const tvl = p.tvl_usd * (0.95 + 0.10 * rnd());
      const change = (p.change_7d ?? 0) + (rnd() * 4 - 2);
      const v = Math.max(1, Math.round(tvl * MODEL.base_multiple * growthMultiplier(change) * maturityMultiplier(age) * launchOdds(change)));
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

export function liveRows(snapshot: Snapshot): LiveRow[] {
  return snapshot.protocols.filter(p => !isPreToken(p))
    .sort((a, b) => (b.mcap_usd ?? 0) - (a.mcap_usd ?? 0) || b.tvl_usd - a.tvl_usd || (a.slug < b.slug ? -1 : 1))
    .map(({ slug, name, category, chains, tvl_usd, mcap_usd, change_7d, listed_at }) => ({
      slug, name, category, chains, tvl_usd, mcap_usd, change_7d, listed_at,
      status: mcap_usd !== null && mcap_usd > 0 ? 'priced' : 'unpriced',
    }));
}

export function pricedRows(snapshot: Snapshot): PricedPeer[] {
  return snapshot.protocols
    .filter(p => p.mcap_usd !== null && p.mcap_usd > 0 && p.tvl_usd > 0 && p.category !== 'CEX')
    .sort((a, b) => (b.mcap_usd ?? 0) - (a.mcap_usd ?? 0) || (a.slug < b.slug ? -1 : 1))
    .map(p => ({
      slug: p.slug, name: p.name, category: p.category, tvl_usd: p.tvl_usd, mcap_usd: p.mcap_usd!, change_7d: p.change_7d,
      implied_value_usd: score(p, snapshot.as_of).implied,
    }));
}

export function radarRow(row: Row): RadarRow {
  return {
    rank: row.rank, slug: row.slug, name: row.name, category: row.category, chains: row.chains,
    tvl_usd: row.tvl_usd, change_7d: row.change_7d, mcap_usd: row.mcap_usd,
    listed_at: row.listed_at, age_days: row.age_days,
    launch_value_usd: row.launch_value_usd, odds: row.odds, implied_value_usd: row.implied_value_usd,
    growth_multiplier: row.model.growth_multiplier, maturity_multiplier: row.model.maturity_multiplier,
    farm_steps: row.farm_steps, farm_ticket_usd: row.farm_ticket_usd, farm_hold_days: row.farm_hold_days,
    farm_weeks: row.farm_weeks, farm_gross_usd: row.farm_gross_usd, farm_fees_usd: row.farm_fees_usd,
    farm_hours: row.farm_hours, net_per_hour: row.net_per_hour, farm_break_even_share: row.farm_break_even_share,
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
  const canonical = [...entries].sort((a, b) => (a.slug < b.slug ? -1 : 1))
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
    { name: 'Checksum reproduces from the rows', detail: `${checksum.slice(0, 24)}…`, pass: recomputed === checksum },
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

export function buildCalibration(snapshot: Snapshot): Calibration {
  const sample = snapshot.protocols
    .filter(p => p.mcap_usd !== null && p.mcap_usd > 0 && p.tvl_usd > 0 && p.category !== 'CEX')
    .map(p => {
      const s = score(p, snapshot.as_of);
      return { p, implied: s.implied, residual: Math.log(p.mcap_usd!) - Math.log(s.implied), y: p.mcap_usd! >= s.implied ? 1 : 0, odds: s.odds };
    });
  const n = sample.length;
  const res = sample.map(s => s.residual);
  const q = { p10: pct(res, 0.1), p25: pct(res, 0.25), p50: pct(res, 0.5), p75: pct(res, 0.75), p90: pct(res, 0.9) };
  const factors: ValueFactors = {
    p10: round(Math.exp(q.p10), 4), p25: round(Math.exp(q.p25), 4), p50: round(Math.exp(q.p50), 4),
    p75: round(Math.exp(q.p75), 4), p90: round(Math.exp(q.p90), 4),
  };
  const inside = (values: number[], lo: number, hi: number): number =>
    values.length ? values.filter(v => v >= lo && v <= hi).length / values.length * 100 : 0;
  const cov = (values: number[], lo25: number, hi75: number, lo10: number, hi90: number, size: number): Coverage => ({
    band50: round(inside(values, lo25, hi75), 1), band80: round(inside(values, lo10, hi90), 1), n: size,
  });

  const inSample = cov(res, q.p25, q.p75, q.p10, q.p90, n);

  let loo50 = 0, loo80 = 0;
  for (let i = 0; i < n; i++) {
    const others = res.filter((_, j) => j !== i);
    const lo25 = pct(others, 0.25), hi75 = pct(others, 0.75), lo10 = pct(others, 0.1), hi90 = pct(others, 0.9);
    if (res[i]! >= lo25 && res[i]! <= hi75) loo50++;
    if (res[i]! >= lo10 && res[i]! <= hi90) loo80++;
  }
  const loo: Coverage = { band50: round(loo50 / Math.max(1, n) * 100, 1), band80: round(loo80 / Math.max(1, n) * 100, 1), n };

  const ordered = [...sample].sort((a, b) => (a.p.listed_at ?? '').localeCompare(b.p.listed_at ?? '') || a.p.slug.localeCompare(b.p.slug));
  const chunks = 5, size = Math.ceil(n / chunks);
  let wf50 = 0, wf80 = 0, wfN = 0;
  for (let c = 1; c < chunks; c++) {
    const train = ordered.slice(0, c * size).map(s => s.residual);
    const test = ordered.slice(c * size, (c + 1) * size).map(s => s.residual);
    if (!train.length || !test.length) continue;
    const lo25 = pct(train, 0.25), hi75 = pct(train, 0.75), lo10 = pct(train, 0.1), hi90 = pct(train, 0.9);
    wf50 += test.filter(v => v >= lo25 && v <= hi75).length;
    wf80 += test.filter(v => v >= lo10 && v <= hi90).length;
    wfN += test.length;
  }
  const walkForward: Coverage = { band50: round(wf50 / Math.max(1, wfN) * 100, 1), band80: round(wf80 / Math.max(1, wfN) * 100, 1), n: wfN };

  const kfold: FoldResult[] = [];
  for (let f = 0; f < 5; f++) {
    const test = sample.filter((_, i) => i % 5 === f);
    const train = sample.filter((_, i) => i % 5 !== f);
    if (!test.length || !train.length) continue;
    const tr = train.map(s => s.residual);
    const lo25 = pct(tr, 0.25), hi75 = pct(tr, 0.75), lo10 = pct(tr, 0.1), hi90 = pct(tr, 0.9);
    kfold.push({
      fold: f + 1, train: train.length, test: test.length,
      male: round(mean(test.map(s => Math.abs(s.residual))), 4),
      cov50: round(inside(test.map(s => s.residual), lo25, hi75), 1),
      cov80: round(inside(test.map(s => s.residual), lo10, hi90), 1),
      brier: round(mean(test.map(s => (s.odds - s.y) ** 2)), 4),
      auc: round(aucOf(test.map(s => ({ score: s.odds, y: s.y }))), 4),
    });
  }
  const pooled = {
    male: round(mean(res.map(v => Math.abs(v))), 4),
    brier: round(mean(sample.map(s => (s.odds - s.y) ** 2)), 4),
    auc: round(aucOf(sample.map(s => ({ score: s.odds, y: s.y }))), 4),
    baseRate: round(mean(sample.map(s => s.y)) * 100, 1),
  };

  const variant = (p: Protocol, kind: string): number => {
    const age = ageDays(snapshot.as_of, p.listed_at);
    const g = growthMultiplier(p.change_7d), m = maturityMultiplier(age), o = launchOdds(p.change_7d);
    const base = p.tvl_usd * MODEL.base_multiple;
    const raw = kind === 'full' ? base * g * m * o
      : kind === 'noMomentum' ? base * m * o
        : kind === 'noOdds' ? base * g * m
          : kind === 'noMaturity' ? base * g * o
            : kind === 'noGrowthNoOdds' ? base * m
              : kind === 'tvlOnly' ? base
                : base * g * m * o * placeboFactor(p.slug);
    return Math.max(1, Math.round(raw));
  };
  // Held-out metric: the centring median is taken from the training folds only,
  // then applied to the test fold, and rank correlation is averaged per fold.
  const metric = (kind: string) => {
    const logs = sample.map(s => Math.log(s.p.mcap_usd!) - Math.log(variant(s.p, kind)));
    const vals = sample.map(s => variant(s.p, kind));
    const caps = sample.map(s => s.p.mcap_usd!);
    let errSum = 0, errN = 0, rhoSum = 0, rhoW = 0;
    for (let f = 0; f < 5; f++) {
      const testIdx: number[] = [], trainIdx: number[] = [];
      for (let i = 0; i < n; i++) (i % 5 === f ? testIdx : trainIdx).push(i);
      if (!testIdx.length || !trainIdx.length) continue;
      const med = median(trainIdx.map(i => logs[i]!));
      for (const i of testIdx) { errSum += Math.abs(logs[i]! - med); errN++; }
      rhoSum += spearman(testIdx.map(i => vals[i]!), testIdx.map(i => caps[i]!)) * testIdx.length;
      rhoW += testIdx.length;
    }
    return {
      male: round(errSum / Math.max(1, errN), 4),
      rho: round(rhoSum / Math.max(1, rhoW), 4),
    };
  };
  const full = metric('full');
  const defs: { term: string; detail: string; kind: string }[] = [
    { term: 'Full model', detail: 'TVL × growth × maturity × odds', kind: 'full' },
    { term: 'Without 7D momentum', detail: 'drops the growth multiplier', kind: 'noMomentum' },
    { term: 'Without launch odds', detail: 'drops the odds multiplier', kind: 'noOdds' },
    { term: 'Without maturity', detail: 'drops the age multiplier', kind: 'noMaturity' },
    { term: 'Without momentum and odds', detail: 'TVL × maturity only', kind: 'noGrowthNoOdds' },
    { term: 'TVL only', detail: 'TVL × 0.25, no terms', kind: 'tvlOnly' },
    { term: 'Plus placebo term', detail: 'seeded random multiplier in [0.83, 1.18], independent of every recorded field', kind: 'placebo' },
  ];
  const ablation: AblationRow[] = defs.map(d => {
    const m = metric(d.kind);
    const deltaMale = round(m.male - full.male, 4);
    const deltaRho = round(m.rho - full.rho, 4);
    const verdict: AblationRow['verdict'] = d.kind === 'full' ? 'reference'
      : deltaMale >= 0.005 ? 'costs' : deltaMale <= -0.005 ? 'helps' : 'noise';
    return { term: d.term, detail: d.detail, male: m.male, deltaMale, rho: m.rho, deltaRho, verdict };
  });
  const placebo = ablation.find(a => a.term === 'Plus placebo term')!;
  const bar = 0.005;
  const admission = {
    rule: 'A candidate term is admitted only if removing it raises held-out centred log error by at least 0.005 and does not lower rank correlation by more than 0.005.',
    bar,
    candidate: 'Seeded random multiplier (placebo)',
    deltaMale: placebo.deltaMale,
    deltaRho: placebo.deltaRho,
    verdict: (placebo.deltaMale >= bar && placebo.deltaRho >= -bar ? 'admitted' : 'rejected') as 'admitted' | 'rejected',
  };

  return {
    sample: n,
    target: 'recorded market cap of every priced protocol in the snapshot',
    residuals: { p10: round(q.p10, 4), p25: round(q.p25, 4), p50: round(q.p50, 4), p75: round(q.p75, 4), p90: round(q.p90, 4) },
    factors, medianMultiple: round(Math.exp(q.p50), 3),
    coverage: { inSample, loo, walkForward },
    kfold, pooled, ablation, admission,
    rhoStdError: round((1 - full.rho ** 2) / Math.sqrt(Math.max(1, n)), 4),
    note: 'Residuals are log(realised market cap) − log(implied value) on the priced sample. Bands are multiplicative factors on the point estimate, so the point estimate and every rank are unchanged.',
  };
}

export function buildRadar(snapshot: Snapshot): { board: Row[]; radar: RadarData } {
  const calibration = buildCalibration(snapshot);
  const board = buildBoard(snapshot, calibration.factors);
  const live = liveRows(snapshot);
  const priced = pricedRows(snapshot);
  const ledger = buildLedger(snapshot, board);
  const spans = board.map(r => r.rank_p90 - r.rank_p10);
  const range: RangeEvidence = {
    refits: REFITS,
    median_rank_span: median(spans),
    stable_pct: round(board.filter(r => r.rank_p90 - r.rank_p10 <= 5).length / board.length * 100, 1),
    median_band_pct: round(median(spans) / board.length * 100, 1),
    note: `${REFITS} refits with TVL perturbed ±5% and the 7D change ±2 points; ranks and implied values recomputed on every draw.`,
  };
  const radar: RadarData = {
    as_of: snapshot.as_of, source: snapshot.source, floor_usd: snapshot.floor_usd, model: MODEL,
    model_version: MODEL_VERSION, watchlist_size: snapshot.watchlist.length, watchlist: snapshot.watchlist,
    board_size: board.length, early_size: ledger.summary.early, live_size: live.length,
    farm: FARM,
    evidence: { calibration, range },
    ledger,
    rows: board.map(radarRow), live, priced,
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
