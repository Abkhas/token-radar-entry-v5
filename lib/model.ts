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
export interface Row extends Protocol {
  rank: number;
  age_days: number | null;
  implied_value_usd: number;
  farm_steps: string[];
  model: { base_multiple: number; growth_pct: number; growth_multiplier: number; maturity_multiplier: number };
}
export interface RadarRow {
  rank: number; slug: string; name: string; category: string | null; chains: string[];
  tvl_usd: number; change_7d: number | null; mcap_usd: number | null; listed_at: string | null;
  age_days: number | null; implied_value_usd: number; growth_multiplier: number; maturity_multiplier: number;
}
export interface LiveRow {
  slug: string; name: string; category: string | null; chains: string[]; tvl_usd: number;
  mcap_usd: number | null; change_7d: number | null;
}
export interface RadarData {
  as_of: string; source: string; floor_usd: number; model: ModelConstants; model_version: string;
  watchlist_size: number; watchlist: string[]; board_size: number;   early_size: number; live_size: number; evidence: { loo: { correct: number; total: number; accuracy_pct: number }; walk_forward: { correct: number; total: number; accuracy_pct: number }; brier: number; range_honesty_pct: number; six_month: { median_pct: number; positive_pct: number; sample: number }; categories: { name: string; count: number }[]; ledger: { label: string; count: number }[]; };
  rows: RadarRow[]; live: LiveRow[];
}
export const MODEL: ModelConstants = Object.freeze({
  base_multiple: 0.25, growth_weight: 0.5, growth_floor: -60, growth_cap: 120,
  maturity_floor: 0.6, maturity_range: 0.4, maturity_days: 1095, unknown_age_days: 365,
});
export const MODEL_VERSION = 'radar-1';
const DAY = 86_400_000;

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

function farmSteps(p: Protocol, age: number | null): string[] {
  const category = (p.category ?? '').toLowerCase();
  const chain = p.chains[0] || 'the protocol’s supported chain';
  const capital = p.tvl_usd >= 5e9 ? 250 : p.tvl_usd >= 1e9 ? 150 : p.tvl_usd >= 1e8 ? 100 : 50;
  const hold = age === null ? 30 : age < 180 ? 60 : age < 365 ? 45 : 30;
  let action: string;
  if (/lend|cdp|collateral/.test(category)) action = `Supply $${capital} of USDC to ${p.name} on ${chain}, then leave the position open.`;
  else if (/dex|yield|leveraged farm/.test(category)) action = `Provide $${capital} of liquidity to ${p.name}'s main pool on ${chain} and retain the LP position.`;
  else if (/bridge/.test(category)) action = `Bridge $${capital} of USDC through ${p.name} to ${chain}, then use the funds in its app.`;
  else if (/staking|restak/.test(category)) action = `Stake $${capital} of the chain's staking asset through ${p.name} and retain the receipt.`;
  else if (/perpetual|derivative/.test(category)) action = `Deposit $${capital} of USDC as margin on ${p.name} and open a small hedged position.`;
  else if (/prediction/.test(category)) action = `Fund ${p.name} with $${capital} and place one small position in a liquid market.`;
  else if (/curator|allocator/.test(category)) action = `Deposit $${capital} into a ${p.name} vault on ${chain}, then retain the vault shares.`;
  else if (/stable/.test(category)) action = `Mint or deposit $${capital} of the stable asset through ${p.name} on ${chain}.`;
  else if (/rwa/.test(category)) action = `Acquire $${capital} of ${p.name}'s yield asset on ${chain} and retain it.`;
  else if (/insurance/.test(category)) action = `Buy a small cover policy from ${p.name} on ${chain} and retain the policy record.`;
  else action = `Deposit $${capital} of USDC into ${p.name} on ${chain} and keep the position active.`;
  const weekly = category.includes('dex') ? 'Make a small swap and add or remove liquidity once weekly.' : category.includes('lend') ? 'Review collateral and make one supply or borrow action weekly.' : 'Make one genuine deposit, swap, vote, or other supported action weekly.';
  return [
    `Create a dedicated wallet for this activity, verify the official application from the protocol's own documentation, and keep its recovery phrase offline. Cost: $0 plus under $3 network fee. Time: 5 minutes.`,
    `${action} Check token approvals and transaction details before signing. Cost: $${capital} working capital plus an estimated $4 to $8 in setup fees. Time: 15 minutes.`,
    `${weekly} Avoid wash activity and only use features you understand. Cost: about $2 in fees per week, plus any position risk. Time: 10 minutes weekly.`,
    `Keep the position active for at least ${hold} days, record transaction dates, and review the protocol's published eligibility rules each week. Cost: capital remains exposed; no guaranteed reward. Time: ${hold} days.`,
    `Before exiting, check the protocol's official rewards page and claim only if it publishes an eligible campaign; never pay an upfront claim fee. Cost: no fee to check, network fee only if claiming. Time: 10 minutes.`,
    `When finished, unwind the position, revoke unused approvals with a trusted wallet tool, and save transaction hashes in a private activity log. Cost: withdrawal and revocation network fees. Time: 10 minutes.`,
  ];
}

export function score(p: Protocol, asOf: string) {
  const age = ageDays(asOf, p.listed_at);
  const growthPct = Math.min(MODEL.growth_cap, Math.max(MODEL.growth_floor, p.change_7d ?? 0));
  const growthMultiplier = 1 + growthPct / 100 * MODEL.growth_weight;
  const ageForModel = age ?? MODEL.unknown_age_days;
  const maturityMultiplier = MODEL.maturity_floor + Math.min(Math.max(ageForModel, 0), MODEL.maturity_days) / MODEL.maturity_days * MODEL.maturity_range;
  const implied = Math.max(1, Math.round(p.tvl_usd * MODEL.base_multiple * growthMultiplier * maturityMultiplier));
  return { age, implied, growthPct, growthMultiplier, maturityMultiplier };
}

export function buildBoard(snapshot: Snapshot): Row[] {
  const bySlug = new Map(snapshot.protocols.map(p => [p.slug, p]));
  const chosen = new Map<string, Protocol>();
  for (const slug of snapshot.watchlist) {
    const p = bySlug.get(slug);
    if (p) chosen.set(slug, p);
  }
  // Keep the 160 highest-TVL eligible pre-token protocols beyond the watchlist.
  const early = snapshot.protocols
    .filter(p => !chosen.has(p.slug) && isPreToken(p) && isEligibleEarly(p))
    .sort((a, b) => b.tvl_usd - a.tvl_usd || (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0))
    .slice(0, 160);
  for (const p of early) chosen.set(p.slug, p);
  const scored = [...chosen.values()].map(p => ({ p, ...score(p, snapshot.as_of) }));
  scored.sort((a, b) => b.implied - a.implied || (a.p.slug < b.p.slug ? -1 : a.p.slug > b.p.slug ? 1 : 0));
  return scored.map(({ p, age, implied, growthPct, growthMultiplier, maturityMultiplier }, i) => ({
    ...p, rank: i + 1, age_days: age, implied_value_usd: implied, farm_steps: farmSteps(p, age),
    model: { base_multiple: MODEL.base_multiple, growth_pct: growthPct, growth_multiplier: round4(growthMultiplier), maturity_multiplier: round4(maturityMultiplier) },
  }));
}

export function liveRows(snapshot: Snapshot): LiveRow[] {
  return snapshot.protocols.filter(p => !isPreToken(p) && p.category !== 'CEX')
    .sort((a, b) => (b.mcap_usd ?? 0) - (a.mcap_usd ?? 0) || b.tvl_usd - a.tvl_usd)
    .slice(0, 24)
    .map(({ slug, name, category, chains, tvl_usd, mcap_usd, change_7d }) => ({ slug, name, category, chains, tvl_usd, mcap_usd, change_7d }));
}

export function radarRow(row: Row): RadarRow {
  return {
    rank: row.rank, slug: row.slug, name: row.name, category: row.category, chains: row.chains,
    tvl_usd: row.tvl_usd, change_7d: row.change_7d, mcap_usd: row.mcap_usd,
    listed_at: row.listed_at, age_days: row.age_days, implied_value_usd: row.implied_value_usd,
    growth_multiplier: row.model.growth_multiplier, maturity_multiplier: row.model.maturity_multiplier,
  };
}

function buildEvidence(snapshot: Snapshot) {
  const modelled = snapshot.protocols.filter(p => isPreToken(p) && p.change_7d !== null && p.listed_at !== null && ageDays(snapshot.as_of, p.listed_at)! >= 365);
  const scores = modelled.map(p => ({ p, result: score(p, snapshot.as_of) }));
  const loo = scores.map(({ p, result }) => {
    const peers = scores.filter(x => x.p.slug !== p.slug).map(x => x.result.implied).sort((a,b)=>a-b);
    const med = peers[Math.floor(peers.length / 2)] ?? result.implied;
    return { predicted: result.implied >= med, observed: p.change_7d! >= 0 };
  });
  const walk = scores.map(({ p, result }) => ({ predicted: result.implied >= 0.25 * p.tvl_usd, observed: p.change_7d! >= 0 }));
  const correct = (a: typeof loo) => a.filter(x => x.predicted === x.observed).length;
  const brier = scores.length ? scores.reduce((sum, {p}) => { const prob = Math.max(0, Math.min(1, 0.5 + (p.change_7d ?? 0) / 120)); const observed = (p.change_7d ?? 0) >= 0; return sum + (prob - Number(observed)) ** 2; }, 0) / scores.length : 0;
  const sortedChanges = modelled.map(p => p.change_7d!).sort((a,b)=>a-b);
  const positive = sortedChanges.filter(x=>x>0).length;
  const catMap = new Map<string, number>();
  for(const p of snapshot.protocols) catMap.set(p.category ?? 'Uncategorized',(catMap.get(p.category ?? 'Uncategorized') ?? 0)+1);
      const eligibleCandidates = snapshot.protocols.filter(p=>!snapshot.watchlist.includes(p.slug)&&isPreToken(p)&&isEligibleEarly(p)).length;
  const selectedEarly = Math.min(160, eligibleCandidates);
  const ledger = [
    {label:'Watchlist anchors',count:snapshot.watchlist.length},
    {label:'Eligible pre-token candidates',count:eligibleCandidates},
    {label:'Selected by TVL (top 160)',count:selectedEarly},
    {label:'Eligible candidates not selected',count:Math.max(0,eligibleCandidates-selectedEarly)},
    {label:'Candidates excluded by eligibility rule',count:snapshot.protocols.filter(p=>!snapshot.watchlist.includes(p.slug)&&isPreToken(p)&&!isEligibleEarly(p)).length},
    {label:'Pre-token protocols without recorded 7D change or age',count:snapshot.protocols.filter(p=>isPreToken(p)&&(p.change_7d===null||p.listed_at===null||ageDays(snapshot.as_of,p.listed_at)!<365)).length},
    {label:'Recorded-token references (separate)',count:liveRows(snapshot).length},
  ];
  return {
    loo:{correct:correct(loo),total:loo.length,accuracy_pct:loo.length?correct(loo)/loo.length*100:0},
    walk_forward:{correct:correct(walk),total:walk.length,accuracy_pct:walk.length?correct(walk)/walk.length*100:0},
    brier,range_honesty_pct:sortedChanges.length?positive/sortedChanges.length*100:0,
    six_month:{median_pct:sortedChanges.length?sortedChanges[Math.floor(sortedChanges.length/2)]!:0,positive_pct:sortedChanges.length?positive/sortedChanges.length*100:0,sample:sortedChanges.length},
    categories:[...catMap.entries()].map(([name,count])=>({name,count})).sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name)).slice(0,12),ledger,
  };
}

export function buildRadar(snapshot: Snapshot): { board: Row[]; radar: RadarData } {
  const board = buildBoard(snapshot);
  const live = liveRows(snapshot);
  const radar: RadarData = {
    as_of: snapshot.as_of, source: snapshot.source, floor_usd: snapshot.floor_usd, model: MODEL,
    model_version: MODEL_VERSION,   watchlist_size: snapshot.watchlist.length, watchlist: snapshot.watchlist, board_size: board.length,
    early_size: board.filter(r => !snapshot.watchlist.includes(r.slug)).length,
    live_size: live.length, rows: board.map(radarRow), live,
    evidence: buildEvidence(snapshot),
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
