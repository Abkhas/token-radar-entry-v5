# Token Radar radar-8 — model card

snapshot 2026-11-14 · 758 protocols · 198 ranked · 416 live · 144 set aside

The dashboard renders every number below; this file is the same evidence as text so it can be read without a browser.

## Value model

ln(market cap) = 7.7881 + 0.4721 · ln(TVL + 1)   n = 119 priced protocols, ridge L2 1e-8
in-sample RMSE 2.0525 · two-fold RMSE 2.0914 · walk-forward RMSE 2.0915
bands from walk-forward residual quantiles: p10 x0.0584 p25 x0.3117 p50 x1.1014 p75 x3.9467 p90 x9.5484
stated 50 / 80 · measured in-sample 51.3 / 81.5 · two-fold 50.4 / 79 · walk-forward 50 / 80 (n=7195)
bootstrap 200 refits: a 7.7881 +/- 1.7232 [4.6660, 10.4946], b 0.4721 +/- 0.0968 [0.3101, 0.6387], fitted value at median TVL $5.53M to $10.77M
measured out-of-sample miss: median x3.48, RMSE x8.10, p90 x32.56

### Value admission — two-fold RMSE + walk-forward RMSE, a term must lower both by 0.001

term                       k  two-fold    delta  walk-fwd    delta  verdict
ln TVL                     2    2.0914        —    2.0915        —  reference
7-day growth (linear)      3    2.1646  +0.0731    2.1306  +0.0391  rejected
7-day growth (sign)        4    2.1041  +0.0126    2.1062  +0.0147  rejected
ln age                     3    2.2294  +0.1380    2.1079  +0.0164  rejected
chain count                3    2.0996  +0.0082    2.1072  +0.0157  rejected
category                  12    2.3167  +0.2252    2.2302  +0.1386  rejected
chain membership          14    2.7176  +0.6262    2.2949  +0.2033  rejected
ln TVL × growth            3    2.0715  -0.0199    2.1186  +0.0271  rejected
growth × age               3    2.2076  +0.1162    2.1276  +0.0361  rejected
ln TVL squared             3    2.0968  +0.0053    2.1137  +0.0222  rejected
ln TVL per chain           3    2.1127  +0.0213    2.1113  +0.0198  rejected
placebo                    3    2.2538  +0.1623    2.1192  +0.0277  rejected

placebo: delta two-fold +0.1623, delta walk-forward +0.0277 against the 0.001 bar -> rejected
guard: Value is TVL-driven on this snapshot: every candidate term besides ln TVL failed two-fold + walk-forward admission (table above). The bar was not moved to let one through.

## Odds model

label: protocol already has a traded token · base rate 54.88% · base Brier 0.2476
nested CV Brier 0.1970 · AUC 0.763 · 52 columns · ridge L2 3 · two-fold RMSE 0.4494
odds = sigmoid(theta · x) — the fitted logit is printed on every board row beside the odds it implies.

### Odds admission — 5-fold Brier + two-fold RMSE, a block must lower both by 0.001

term                       k    brier    delta     rmse    delta  verdict
TVL quintile               6   0.2483        —   0.4964        —  reference
days-no-token quartile    10   0.2306  -0.0177   0.4795  -0.0169  admitted
7-day growth sign         12   0.2281  -0.0025   0.4777  -0.0018  admitted
chain count               13   0.2297  +0.0016   0.4769  -0.0008  rejected
category                  40   0.2055  -0.0225   0.4616  -0.0161  admitted
chain membership          52   0.1957  -0.0098   0.4494  -0.0122  admitted
placebo (FNV-1a)          53   0.1958  +0.0001   0.4496  +0.0002  rejected

placebo: delta Brier +0.0001, delta RMSE +0.0002 -> rejected

## Walk verification

198 rows, max delta value 0, max delta odds 0, max delta implied 0
rank 1 usdd: $43.89M value x 0.6896 odds = $30.27M implied

spot check (run from the repo root after a build):

node -e "global.window={};require('./out/data.js');const D=window.RADAR,V=D.evidence.value,r=D.rows.find(x=>x.slug==='usdd'),t=r.terms;const v=Math.round(Math.exp(V.a+V.b*Math.log(r.tvl_usd+1))),s=(t.intercept+t.tvl_b+t.age_b+t.growth_b+t.cat_b+t.chain_b).toFixed(4);console.log(r.slug,'lnTVL',Math.log(r.tvl_usd+1).toFixed(4),'value',v,'terms',s,'logit',t.logit,'odds',r.odds,'implied',r.implied_value_usd,'recheck',Math.round(v*r.odds),'rank',r.rank)"

## Farm economics

ticket $5000 · max concurrent 4 · reserve $5000 · 8 costed steps per plan
gross = implied x drop share x (ticket / TVL) · carry = ticket x 4.3% x hours / 8760 · net = gross - fees - carry
tiers: Farm now at $25/hr, Marginal at $10/hr, else Skip
exit: day 30 or twice break-even · KILL: TVL -35% or position -35% inside 24h
