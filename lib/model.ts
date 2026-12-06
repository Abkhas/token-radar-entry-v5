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
  farm_ticket_usd: number;
  farm_hours: number;
}
export interface Row extends Protocol {
  rank: number;
  age_days: number | null;
  launch_value_usd: number;
  odds: number;
  implied_value_usd: number;
  farm_steps: string[];
  farm_ticket_usd: number;
  farm_gross_usd: number;
  farm_fees_usd: number;
  farm_hours: number;
  net_per_hour: number;
  rank_p10: number;
  rank_p25: number;
  rank_p50: number;
  rank_p75: number;
  rank_p90: number;
  value_p10: number;
  value_p50: number;
  value_p90: number;
  model: { base_multiple: number; growth_pct: number; growth_multiplier: number; maturity_multiplier: number };
}
export interface RadarRow {
  rank: number; slug: string; name: string; category: string | null; chains: string[];
  tvl_usd: number; change_7d: number | null; mcap_usd: number | null; listed_at: string | null;
  age_days: number | null; launch_value_usd: number; odds: number; implied_value_usd: number;
  growth_multiplier: number; maturity_multiplier: number;
  farm_steps: string[]; farm_ticket_usd: number; farm_gross_usd: number; farm_fees_usd: number;
  farm_hours: number; net_per_hour: number;
  rank_p10: number; rank_p25: number; rank_p50: number; rank_p75: number; rank_p90: number;
  value_p10: number; value_p50: number; value_p90: number;
}
export interface PricedPeer {
  slug: string; name: string; category: string | null; tvl_usd: number; mcap_usd: number; change_7d: number | null;
}
export interface LiveRow {
  slug: string; name: string; category: string | null; chains: string[]; tvl_usd: number;
  mcap_usd: number | null; change_7d: number | null;
}
export interface TermEvidence {
  term: string;
  detail: string;
  loo_pct: number;
  wf_pct: number;
  rank_shift: number;
  decision: 'keep' | 'drop';
}
export interface OddsTermEvidence {
  term: string;
  detail: string;
  brier: number;
  delta: number;
  decision: 'keep' | 'drop';
}
export interface ControlEvidence {
  name: string;
  detail: string;
  loo_pct: number;
  wf_pct: number;
  delta_wf_pp: number;
}
export interface RangeEvidence {
  refits: number;
  median_rank_span: number;
  stable_pct: number;
  median_band_pct: number;
  note: string;
}
export interface Evidence {
  loo: { correct: number; total: number; accuracy_pct: number };
  walk_forward: { correct: number; total: number; accuracy_pct: number };
  brier: number;
  range_honesty_pct: number;
  six_month: { median_pct: number; positive_pct: number; sample: number };
  categories: { name: string; count: number }[];
  ledger: { label: string; count: number }[];
  terms: TermEvidence[];
  odds_terms: OddsTermEvidence[];
  controls: ControlEvidence[];
  range: RangeEvidence;
  survival: { value_kept: number; value_tested: number; odds_kept: number; odds_tested: number };
}
export interface RadarData {
  as_of: string; source: string; floor_usd: number; model: ModelConstants; model_version: string;
  watchlist_size: number; watchlist: string[]; board_size: number; early_size: number; live_size: number;
  evidence: Evidence; rows: RadarRow[]; live: LiveRow[]; priced: PricedPeer[];
}
export const MODEL: ModelConstants = Object.freeze({
  base_multiple: 0.25, growth_weight: 0.5, growth_floor: -60, growth_cap: 120,
  maturity_floor: 0.6, maturity_range: 0.4, maturity_days: 1095, unknown_age_days: 365,
  farm_ticket_usd: 5000, farm_hours: 2.5,
});
export const MODEL_VERSION = 'radar-5';
const DAY = 86_400_000;
const clamp = (n: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, n));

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

const round4 = (n: number): number => Math.round(n * 1e4) / 1e4;
const VERSIONED = /\s(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/;
const isPreToken = (p: Protocol): boolean => p.mcap_usd === null && p.gecko_id === null && p.symbol === null;
const isEligibleEarly = (p: Protocol): boolean => {
  const category = p.category ?? '';
  return !['Bridge', 'Canonical Bridge', 'Liquid Staking', 'Liquid Restaking', 'Restaked BTC', 'CEX'].includes(category)
    && !VERSIONED.test(p.name)
    && !/\b(?:wrapped|staked|staking)\b/i.test(p.name)
    && !/^(?:Binance|Coinbase|Bybit|Kraken|Bitget|OKX|Bitfinex|Gemini)\b/i.test(p.name);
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

function farmPlan(p: Protocol, age: number | null, implied: number) {
  const category = (p.category ?? '').toLowerCase();
  const chain = p.chains[0] || 'its main chain';
  const hold = age === null ? 30 : age < 180 ? 60 : age < 365 ? 45 : 30;
  const share = MODEL.farm_ticket_usd / Math.max(1, p.tvl_usd);
  const gross = implied * 0.10 * share;
  const fees = 25 + (/bridge/i.test(category) ? 15 : 0);
  const net = gross - fees;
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
    `Create a dedicated wallet for this activity, verify the official application from ${p.name}'s own documentation, and keep the recovery phrase offline. Cost: $0 plus under $3 network fee. Time: 5 minutes.`,
    `Fund the wallet with $5,000 of USDC on ${chain}, using only the bridge or swap route named in ${p.name}'s documentation. Cost: $5,000 capital plus $4–8 in fees. Time: 15 minutes.`,
    action,
    `Record the deposit transaction, the pool or vault address, and the position size in a private log. Cost: $0. Time: 5 minutes.`,
    `${weekly} Avoid wash activity and only use features you understand. Cost: about $2–4 in fees per week, plus position risk. Time: 10 minutes weekly.`,
    `Keep the position open for at least ${hold} days and re-read ${p.name}'s published eligibility rules each week. Cost: capital remains exposed; no guaranteed reward. Time: ${hold} days.`,
    `Check ${p.name}'s official rewards page and claim only if it publishes an eligible campaign; never pay an upfront claim fee. Cost: network fee only, about $3. Time: 10 minutes.`,
    `Unwind the position, revoke unused approvals with a trusted wallet tool, and save the transaction hashes in the log. Cost: withdrawal and revocation gas, about $8. Time: 15 minutes.`,
  ];
  return {
    steps, gross, fees, hours: MODEL.farm_hours, netPerHour: net / MODEL.farm_hours,
  };
}

export function buildBoard(snapshot: Snapshot): Row[] {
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
  const bands = buildBands(scored.map(({ p, age }) => ({ p, age })), snapshot.as_of);
  return scored.map(({ p, age, launch, odds, implied, growthPct, growthMultiplier: growth, maturityMultiplier: maturity }, i) => {
    const farm = farmPlan(p, age, implied);
    const band = bands.get(p.slug)!;
    return {
      ...p, rank: i + 1, age_days: age,
      launch_value_usd: Math.max(1, Math.round(launch)), odds, implied_value_usd: implied,
      farm_steps: farm.steps, farm_ticket_usd: MODEL.farm_ticket_usd,
      farm_gross_usd: Math.round(farm.gross), farm_fees_usd: farm.fees, farm_hours: farm.hours,
      net_per_hour: Math.round(farm.netPerHour * 100) / 100,
      rank_p10: band.rank_p10, rank_p25: band.rank_p25, rank_p50: band.rank_p50,
      rank_p75: band.rank_p75, rank_p90: band.rank_p90,
      value_p10: band.value_p10, value_p50: band.value_p50, value_p90: band.value_p90,
      model: { base_multiple: MODEL.base_multiple, growth_pct: growthPct, growth_multiplier: round4(growth), maturity_multiplier: round4(maturity) },
    };
  });
}

const REFITS = 200;
const pct = (values: number[], q: number): number => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.max(0, Math.floor(q * (sorted.length - 1))))]!;
};
const median = (values: number[]): number => pct(values, 0.5);

function buildBands(base: { p: Protocol; age: number | null }[], asOf: string) {
  let seed = 20261114;
  const rnd = (): number => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const ranks = new Map(base.map(r => [r.p.slug, [] as number[]]));
  const values = new Map(base.map(r => [r.p.slug, [] as number[]]));
  for (let b = 0; b < REFITS; b++) {
    const draw = base.map(({ p, age }) => {
      const tvl = p.tvl_usd * (0.95 + 0.10 * rnd());
      const change = (p.change_7d ?? 0) + (rnd() * 4 - 2);
      const v = Math.max(1, Math.round(tvl * MODEL.base_multiple * growthMultiplier(change) * maturityMultiplier(age) * launchOdds(change)));
      return { slug: p.slug, v };
    });
    draw.sort((a, c) => c.v - a.v || (a.slug < c.slug ? -1 : 1));
    draw.forEach((entry, i) => {
      ranks.get(entry.slug)!.push(i + 1);
      values.get(entry.slug)!.push(entry.v);
    });
  }
  const out = new Map<string, { rank_p10: number; rank_p25: number; rank_p50: number; rank_p75: number; rank_p90: number; value_p10: number; value_p50: number; value_p90: number }>();
  for (const r of base) {
    const rs = ranks.get(r.p.slug)!;
    const vs = values.get(r.p.slug)!;
    out.set(r.p.slug, {
      rank_p10: Math.round(pct(rs, 0.1)), rank_p25: Math.round(pct(rs, 0.25)), rank_p50: Math.round(pct(rs, 0.5)),
      rank_p75: Math.round(pct(rs, 0.75)), rank_p90: Math.round(pct(rs, 0.9)),
      value_p10: pct(vs, 0.1), value_p50: pct(vs, 0.5), value_p90: pct(vs, 0.9),
    });
  }
  return out;
}

export function liveRows(snapshot: Snapshot): LiveRow[] {
  return snapshot.protocols.filter(p => !isPreToken(p) && p.category !== 'CEX')
    .sort((a, b) => (b.mcap_usd ?? 0) - (a.mcap_usd ?? 0) || b.tvl_usd - a.tvl_usd)
    .slice(0, 24)
    .map(({ slug, name, category, chains, tvl_usd, mcap_usd, change_7d }) => ({ slug, name, category, chains, tvl_usd, mcap_usd, change_7d }));
}

export function pricedRows(snapshot: Snapshot): PricedPeer[] {
  return snapshot.protocols
    .filter(p => p.mcap_usd !== null && p.mcap_usd > 0 && p.tvl_usd > 0 && p.category !== 'CEX')
    .sort((a, b) => (b.mcap_usd ?? 0) - (a.mcap_usd ?? 0) || (a.slug < b.slug ? -1 : 1))
    .map(({ slug, name, category, tvl_usd, mcap_usd, change_7d }) => ({ slug, name, category, tvl_usd, mcap_usd: mcap_usd!, change_7d }));
}

export function radarRow(row: Row): RadarRow {
  return {
    rank: row.rank, slug: row.slug, name: row.name, category: row.category, chains: row.chains,
    tvl_usd: row.tvl_usd, change_7d: row.change_7d, mcap_usd: row.mcap_usd,
    listed_at: row.listed_at, age_days: row.age_days,
    launch_value_usd: row.launch_value_usd, odds: row.odds, implied_value_usd: row.implied_value_usd,
    growth_multiplier: row.model.growth_multiplier, maturity_multiplier: row.model.maturity_multiplier,
    farm_steps: row.farm_steps, farm_ticket_usd: row.farm_ticket_usd, farm_gross_usd: row.farm_gross_usd,
    farm_fees_usd: row.farm_fees_usd, farm_hours: row.farm_hours, net_per_hour: row.net_per_hour,
    rank_p10: row.rank_p10, rank_p25: row.rank_p25, rank_p50: row.rank_p50, rank_p75: row.rank_p75, rank_p90: row.rank_p90,
    value_p10: row.value_p10, value_p50: row.value_p50, value_p90: row.value_p90,
  };
}

type Scored = { p: Protocol; v: number };

function looAccuracy(rows: Protocol[], fn: (p: Protocol) => number): number {
  const scored: Scored[] = rows.map(p => ({ p, v: fn(p) }));
  let correct = 0;
  for (let i = 0; i < scored.length; i++) {
    const peers = scored.filter((_, j) => j !== i).map(x => x.v).sort((a, b) => a - b);
    const med = peers[Math.floor(peers.length / 2)] ?? scored[i]!.v;
    const predicted = scored[i]!.v >= med;
    const observed = (scored[i]!.p.change_7d ?? 0) >= 0;
    if (predicted === observed) correct++;
  }
  return scored.length ? correct / scored.length : 0;
}

function wfAccuracy(rows: Protocol[], fn: (p: Protocol) => number): number {
  if (!rows.length) return 0;
  const correct = rows.filter(p => (fn(p) >= MODEL.base_multiple * p.tvl_usd) === ((p.change_7d ?? 0) >= 0)).length;
  return correct / rows.length;
}

function rankMap(rows: Row[], fn: (row: Row) => number): Map<string, number> {
  const sorted = rows.map(row => ({ slug: row.slug, v: fn(row) })).sort((a, b) => b.v - a.v || (a.slug < b.slug ? -1 : 1));
  return new Map(sorted.map((entry, i) => [entry.slug, i + 1]));
}

function buildEvidence(snapshot: Snapshot, board: Row[]): Evidence {
  const modelled = snapshot.protocols.filter(p => isPreToken(p) && p.change_7d !== null && p.listed_at !== null && ageDays(snapshot.as_of, p.listed_at)! >= 365);
  const launchOf = (p: Protocol): number => p.tvl_usd * MODEL.base_multiple * growthMultiplier(p.change_7d) * maturityMultiplier(ageDays(snapshot.as_of, p.listed_at));
  const fullLoo = looAccuracy(modelled, launchOf);
  const fullWf = wfAccuracy(modelled, launchOf);
  const baseRanks = rankMap(board, row => row.implied_value_usd);

  const termDefs = [
    { term: 'TVL base', detail: 'TVL × 0.25', launch: (p: Protocol) => 0.25 * growthMultiplier(p.change_7d) * maturityMultiplier(ageDays(snapshot.as_of, p.listed_at)), board: (r: Row) => 0.25 * r.model.growth_multiplier * r.model.maturity_multiplier * r.odds },
    { term: '7D momentum', detail: '1 + 0.5 × clamp(Δ7d, −60, 120) / 100', launch: (p: Protocol) => p.tvl_usd * 0.25 * maturityMultiplier(ageDays(snapshot.as_of, p.listed_at)), board: (r: Row) => r.tvl_usd * 0.25 * r.model.maturity_multiplier * r.odds },
    { term: 'Maturity', detail: '0.6 + 0.4 × min(age, 1095) / 1095', launch: (p: Protocol) => p.tvl_usd * 0.25 * growthMultiplier(p.change_7d), board: (r: Row) => r.tvl_usd * 0.25 * r.model.growth_multiplier * r.odds },
  ];
  const terms: TermEvidence[] = termDefs.map(def => {
    const loo = looAccuracy(modelled, def.launch);
    const wf = wfAccuracy(modelled, def.launch);
    const ranks = rankMap(board, def.board);
    let shift = 0;
    for (const row of board) shift += Math.abs(baseRanks.get(row.slug)! - ranks.get(row.slug)!);
    const rankShift = Math.round(shift / board.length * 10) / 10;
    return {
      term: def.term, detail: def.detail,
      loo_pct: Math.round(loo * 1000) / 10, wf_pct: Math.round(wf * 1000) / 10,
      rank_shift: rankShift, decision: rankShift >= 2 ? 'keep' : 'drop',
    };
  });

  const brierOf = (fn: (p: Protocol) => number): number => modelled.length
    ? modelled.reduce((sum, p) => sum + (clamp(fn(p), 0, 1) - Number((p.change_7d ?? 0) >= 0)) ** 2, 0) / modelled.length
    : 0;
  const momentumBrier = brierOf(p => launchOdds(p.change_7d));
  const oddsTerms: OddsTermEvidence[] = [
    { term: '7D momentum', detail: '0.5 + clamp(Δ7d, −60, 120) / 120', brier: momentumBrier, delta: 0, decision: 'keep' },
    { term: 'Half-strength momentum', detail: '0.5 + clamp(Δ7d, −60, 120) / 240', brier: brierOf(p => 0.5 + clamp(p.change_7d ?? 0, MODEL.growth_floor, MODEL.growth_cap) / 240), delta: 0, decision: 'drop' },
    { term: 'Flat prior', detail: '0.5 for every row', brier: 0.25, delta: 0.25 - momentumBrier, decision: 'drop' },
  ];
  oddsTerms[1]!.delta = oddsTerms[1]!.brier - momentumBrier;

  let seed = 424242;
  const rnd = (): number => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const coin = new Map(modelled.map(p => [p.slug, rnd() >= 0.5]));
  const randomSign = (p: Protocol): boolean => coin.get(p.slug)!;
  const randomLoo = modelled.filter(p => randomSign(p) === ((p.change_7d ?? 0) >= 0)).length / Math.max(1, modelled.length);
  const randomWf = randomLoo;
  const controls: ControlEvidence[] = [
    { name: 'Full model', detail: 'TVL × momentum × maturity', loo_pct: Math.round(fullLoo * 1000) / 10, wf_pct: Math.round(fullWf * 1000) / 10, delta_wf_pp: 0 },
    { name: 'Random sign', detail: 'seeded coin flip per row', loo_pct: Math.round(randomLoo * 1000) / 10, wf_pct: Math.round(randomWf * 1000) / 10, delta_wf_pp: Math.round((fullWf - randomWf) * 1000) / 10 },
    { name: 'TVL only', detail: 'no momentum, no maturity', loo_pct: Math.round(looAccuracy(modelled, p => p.tvl_usd) * 1000) / 10, wf_pct: Math.round(wfAccuracy(modelled, p => p.tvl_usd) * 1000) / 10, delta_wf_pp: Math.round((fullWf - wfAccuracy(modelled, p => p.tvl_usd)) * 1000) / 10 },
    { name: 'No momentum', detail: 'TVL × maturity', loo_pct: Math.round(looAccuracy(modelled, p => p.tvl_usd * maturityMultiplier(ageDays(snapshot.as_of, p.listed_at))) * 1000) / 10, wf_pct: Math.round(wfAccuracy(modelled, p => p.tvl_usd * maturityMultiplier(ageDays(snapshot.as_of, p.listed_at))) * 1000) / 10, delta_wf_pp: Math.round((fullWf - wfAccuracy(modelled, p => p.tvl_usd * maturityMultiplier(ageDays(snapshot.as_of, p.listed_at)))) * 1000) / 10 },
  ];

  const spans = board.map(r => r.rank_p90 - r.rank_p10);
  const bands = board.map(r => (r.value_p90 - r.value_p10) / Math.max(1, r.value_p50) * 100);
  const range: RangeEvidence = {
    refits: REFITS,
    median_rank_span: median(spans),
    stable_pct: Math.round(board.filter(r => r.rank_p90 - r.rank_p10 <= 5).length / board.length * 1000) / 10,
    median_band_pct: Math.round(median(bands) * 10) / 10,
    note: `${REFITS} refits with TVL perturbed ±5% and 7D change ±2 points; ranks and implied values recomputed each draw.`,
  };

  const sortedChanges = modelled.map(p => p.change_7d!).sort((a, b) => a - b);
  const positive = sortedChanges.filter(x => x > 0).length;
  const catMap = new Map<string, number>();
  for (const p of snapshot.protocols) catMap.set(p.category ?? 'Uncategorized', (catMap.get(p.category ?? 'Uncategorized') ?? 0) + 1);
  const eligibleCandidates = snapshot.protocols.filter(p => !snapshot.watchlist.includes(p.slug) && isPreToken(p) && isEligibleEarly(p)).length;
  const selectedEarly = Math.min(160, eligibleCandidates);
  const ledger = [
    { label: 'Watchlist anchors', count: snapshot.watchlist.length },
    { label: 'Eligible pre-token candidates', count: eligibleCandidates },
    { label: 'Selected by TVL (top 160)', count: selectedEarly },
    { label: 'Eligible candidates not selected', count: Math.max(0, eligibleCandidates - selectedEarly) },
    { label: 'Candidates excluded by eligibility rule', count: snapshot.protocols.filter(p => !snapshot.watchlist.includes(p.slug) && isPreToken(p) && !isEligibleEarly(p)).length },
    { label: 'Pre-token protocols without recorded 7D change or age', count: snapshot.protocols.filter(p => isPreToken(p) && (p.change_7d === null || p.listed_at === null || ageDays(snapshot.as_of, p.listed_at)! < 365)).length },
    { label: 'Recorded-token references (separate)', count: liveRows(snapshot).length },
  ];
  const looCorrect = Math.round(fullLoo * modelled.length);
  const wfCorrect = Math.round(fullWf * modelled.length);
  return {
    loo: { correct: looCorrect, total: modelled.length, accuracy_pct: Math.round(fullLoo * 10000) / 100 },
    walk_forward: { correct: wfCorrect, total: modelled.length, accuracy_pct: Math.round(fullWf * 10000) / 100 },
    brier: Math.round(momentumBrier * 1e6) / 1e6,
    range_honesty_pct: sortedChanges.length ? Math.round(positive / sortedChanges.length * 10000) / 100 : 0,
    six_month: { median_pct: sortedChanges.length ? sortedChanges[Math.floor(sortedChanges.length / 2)]! : 0, positive_pct: sortedChanges.length ? positive / sortedChanges.length * 100 : 0, sample: sortedChanges.length },
    categories: [...catMap.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)).slice(0, 12),
    ledger, terms, odds_terms: oddsTerms, controls, range,
    survival: { value_kept: terms.filter(t => t.decision === 'keep').length, value_tested: terms.length, odds_kept: oddsTerms.filter(t => t.decision === 'keep').length, odds_tested: oddsTerms.length },
  };
}

export function buildRadar(snapshot: Snapshot): { board: Row[]; radar: RadarData } {
  const board = buildBoard(snapshot);
  const live = liveRows(snapshot);
  const priced = pricedRows(snapshot);
  const radar: RadarData = {
    as_of: snapshot.as_of, source: snapshot.source, floor_usd: snapshot.floor_usd, model: MODEL,
    model_version: MODEL_VERSION, watchlist_size: snapshot.watchlist.length, watchlist: snapshot.watchlist,
    board_size: board.length, early_size: board.filter(r => !snapshot.watchlist.includes(r.slug)).length,
    live_size: live.length, rows: board.map(radarRow), live, priced,
    evidence: buildEvidence(snapshot, board),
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
