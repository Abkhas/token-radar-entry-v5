# Token Radar radar-12 — model card

snapshot 2026-11-14 · 758 protocols · 198 ranked · 416 live · 144 set aside

The dashboard renders every number below; this file is the same evidence as text so it can be read without a browser.

**days-no-token: UNKNOWN** — 7 of 198 ranked protocols carry no listing date in the snapshot (32 of 119 priced rows). UNKNOWN is never imputed: the value model is fitted on the 87 dated priced rows only, each undated row is ranked on the rest of its signal and priced on the undated flag, and the dashboard detail head and this card print "days-no-token: UNKNOWN" instead of a median age.

## Value model

ln(market cap) = 8.9244 + 0.4087 · ln(TVL + 1) + offset[category]   n = 87 dated priced protocols, Huber δ 1.345 (IRLS), ridge L2 1e-8
in-sample RMSE 1.8147 · two-fold RMSE 1.9256 · walk-forward RMSE 1.8964
bands from walk-forward residual quantiles: p10 x0.1006 p25 x0.3666 p50 x1.1973 p75 x3.0101 p90 x8.1516
stated 50 / 80 · measured in-sample 51.7 / 82.8 · two-fold 48.3 / 80.5 · cross-fitted walk-forward 48.1 / 76.3 (n=5266 held-out rows)
the cross-fit is the honest number: bands fitted on each refit's training rows, coverage counted on its held-out rows. The band is narrower than stated at the 80% level, and the dashboard prints this measured pair, not a clean 80.
bootstrap 200 refits: a 8.9244 +/- 1.9042 [5.7498, 12.3068], b 0.4087 +/- 0.1073 [0.2127, 0.5812], fitted value at median TVL $6.20M to $10.77M
measured out-of-sample miss: median x2.85, RMSE x6.66, p90 x25.96

### Value admission — two-fold RMSE + walk-forward RMSE, a term must lower both by 0.001

term                       k  two-fold    delta  walk-fwd    delta  verdict
ln TVL                     2    1.9453        —    1.9102        —  reference
category offset            7    1.9256  -0.0197    1.8964  -0.0138  admitted
7-day growth (linear)      3    2.0469  +0.1015    1.9487  +0.0385  rejected
7-day growth (sign)        4    1.9628  +0.0175    1.9263  +0.0162  rejected
ln age                     3    2.0101  +0.0648    1.9336  +0.0234  rejected
chain count                3    1.9898  +0.0445    1.9269  +0.0168  rejected
category                   9    1.9720  +0.0267    2.0059  +0.0957  rejected
chain membership          14    1.9986  +0.0533    2.0038  +0.0936  rejected
ln TVL × growth            3    1.9627  +0.0174    1.9483  +0.0381  rejected
growth × age               3    2.0462  +0.1008    1.9390  +0.0289  rejected
ln TVL squared             3    2.0468  +0.1014    1.9387  +0.0285  rejected
ln TVL per chain           3    1.9769  +0.0316    1.9285  +0.0184  rejected
placebo                    3    1.9409  -0.0044    1.9367  +0.0265  rejected

placebo: delta two-fold -0.0044, delta walk-forward +0.0265 against the 0.001 bar -> rejected
guard: Admitted beyond ln TVL: category offset.

### Category offsets — shrunk mean residual, coefficient fixed at 1, κ 10, categories with 4+ dated protocols

category                   n  mean res  shrink   offset  multiple
Lending                   11   -0.4995   0.524  -0.2616    x0.770
RWA                        9    0.2596   0.474   0.1230    x1.131
Basis Trading              7    1.1363   0.412   0.4679    x1.597
Liquid Staking             7   -1.4344   0.412  -0.5906    x0.554
Yield                      7   -0.8662   0.412  -0.3567    x0.700
Dexs                       6   -0.3564   0.375  -0.1336    x0.875
Bridge                     5   -0.1398   0.333  -0.0466    x0.955

excluded by the 4+ rule: Privacy +0.365 (n=2), Derivatives +0.197 (n=2); Bridge (n=5, -0.047) clears the rule and ships.
a category needs 4 dated priced protocols before its shrunk mean residual is trusted; below that the mean is noise.

dated-only fit: 87 of 119 priced protocols carry a listing date (73.1%); 191 of 198 ranked rows are dated (96%).
residual comparison on the 119 priced rows, ln TVL alone (a 7.5087, b 0.4903): dated SD 1.892 / mean |res| 1.395; undated SD 2.436 / mean |res| 1.953.
two-fold RMSE 2.0989 on all 119 priced rows -> 1.9256 on the 87 dated rows (sample change) -> 1.9256 with the offset term.
slope shift: b 0.4903 on all priced rows vs 0.4087 on dated rows, so a TVL-only value falls about 17%.
122 of 198 ranked rows sit in a category with no offset and use 0.
Risk Curators: one priced row in the fit (n=1) sits below the 4+ rule, so offset 0 for all 34 ranked rows including ranks 1-3.
Risk Curators priced comps: 1 in the full priced population (raw residual +0.1709), 1 under the dated-only fit (raw residual +0.1631); 1 is below the 4-comp gate, so that residual is not applied and the offset stays 0.

### Value tests — same folds as the shipped value

category offsets · κ 20 · same two-fold and walk-forward folds, shrink n/(n+20), min_n 4
  two-fold 1.9312 (+0.0056) · walk-forward 1.8988 (+0.0024) -> tested
loss · OLS(ln) · the previous size curve: unweighted least squares, δ = ∞
  two-fold 1.9369 (+0.0000) · walk-forward 1.9077 (+0.0000) -> tested
loss · Huber δ 1.0 · IRLS on the same design, δ = 1·MAD, 30 iterations
  two-fold 1.9165 (-0.0204) · walk-forward 1.8940 (-0.0137) -> kept
loss · Huber δ 1.345 · IRLS on the same design, δ = 1.345·MAD, 30 iterations
  two-fold 1.9256 (-0.0113) · walk-forward 1.8964 (-0.0114) -> kept
loss · Huber δ 2.69 · IRLS on the same design, δ = 2.69·MAD, 30 iterations
  two-fold 1.9328 (-0.0041) · walk-forward 1.9064 (-0.0014) -> kept

## Odds model

**headline, watchlist term in the model: Brier 0.1711 · AUC 0.8202**
**off-list figure, watchlist column dropped: Brier 0.1712 · AUC 0.8202 (n=758)**
target AUC 0.84 not met — measured ceiling 0.8202 on the 10 published fields; the gap is printed rather than closed by tuning on the held-out folds.
label: launch odds — protocol has a traded token at the snapshot · base rate 54.88% · base Brier 0.2476
nested CV Brier 0.1711 · AUC 0.8202 · 58 columns · ridge L2 fixed at 3 before the folds · two-fold RMSE 0.4226
ridge: sweeping 0.003-10 across the same 5 folds moved Brier between 0.1709 and 0.4472, so the strength is fixed at 3 and not re-chosen inside the folds.
odds = sigmoid(theta · x) — the fitted logit is printed on every board row beside the odds it implies.

### Odds admission — 5-fold Brier + two-fold RMSE, a block must lower both by 0.001

term                       k    brier    delta     rmse    delta  verdict
TVL quintile               6   0.2483        —   0.4964        —  reference
watchlist membership       7   0.2300  -0.0183   0.4796  -0.0168  admitted
undated flag               8   0.2226  -0.0074   0.4719  -0.0077  admitted
days-no-token quartile    12   0.2020  -0.0206   0.4519  -0.0201  admitted
chain count               13   0.2044  +0.0025   0.4518  -0.0001  rejected
category                  40   0.1813  -0.0207   0.4372  -0.0147  admitted
chain membership          52   0.1766  -0.0046   0.4292  -0.0079  admitted
TVL percentile            55   0.1750  -0.0016   0.4281  -0.0011  admitted
watchlist × ln TVL        56   0.1731  -0.0019   0.4247  -0.0034  admitted
7-day growth (category-relative)  58   0.1711  -0.0020   0.4226  -0.0021  admitted
placebo (FNV-1a)          59   0.1714  +0.0003   0.4227  +0.0001  rejected

placebo: delta Brier +0.0003, delta RMSE +0.0001 -> rejected


### Calibration and ablation tests — nested, identical held-out rows

off-list (watchlist column dropped) · Brier 0.1712 (+0.0001) · AUC 0.8202 (+0.0000) -> tested
dated-only fit · Brier 0.1778 (+0.0067) · AUC 0.8105 (-0.0098) -> tested
continuous 7-day growth · Brier 0.1704 (-0.0007) · AUC 0.8220 (+0.0017) -> rejected
chain membership dropped, watchlist kept · Brier 0.1757 (+0.0047) · AUC 0.8133 (-0.0069) -> rejected
Platt scaling · Brier 0.1707 (-0.0004) · AUC 0.8200 (-0.0003) -> rejected
isotonic calibration · Brier 0.1732 (+0.0021) · AUC 0.8185 (-0.0017) -> rejected

hedge re-test: lambda 0 averaging the fitted logit with the TVL quintile only logit, chosen on the inner folds of the same nested 5-fold split -> Brier 0.1711 (+0.0000), AUC 0.820 (+0.0000) -> rejected; the shipped odds are the unhedged fit.

## Walk verification

198 rows, max delta value 0, max delta odds 0, max delta implied 0
rank 1 steakhouse-financial: $54.19M value x 0.5373 odds = $29.12M implied

spot check (run from the repo root after a build):

node -e "global.window={};require('./out/data.js');const D=window.RADAR,V=D.evidence.value,r=D.rows.find(x=>x.slug==='usdd'),t=r.terms,o=(V.offsets.find(x=>x.category===r.category)||{offset:0}).offset;const v=Math.round(Math.exp(V.a+V.b*Math.log(r.tvl_usd+1)+o)),s=(t.intercept+t.tvl_b+t.watch_b+t.undated_b+t.age_b+t.growth_b+t.cat_b+t.chain_b+t.chain_pct_b+t.cat_pct_b+t.age_pct_b+t.watch_ln_b+t.placebo_b).toFixed(4);console.log(r.slug,'lnTVL',Math.log(r.tvl_usd+1).toFixed(4),'offset',o,'value',v,'terms',s,'logit',t.logit,'odds',r.odds,'implied',r.implied_value_usd,'recheck',Math.round(v*r.odds),'rank',r.rank)"

## Farm economics

ticket $5000 · max concurrent 4 · reserve $5000 · 8 costed steps per plan
tiers over the 198 ranked rows at the defaults: 24 Farm now, 41 Marginal, 133 Skip
gas is priced per transaction on the cheapest chain each protocol is listed on, not from a block-space average: step 1 is 1 tx, the hold is 5 txs at the 30-day hold, the KILL revoke is 1 approval.
  per tx this snapshot: Ethereum $6.00, Base $0.12, Solana $0.01, Monad $0.02 — the same eight steps cost $62.00 on Ethereum and $0.10 on Algorand
hurdle: the deposit earns 4.3% a year in T-bills, so a hold of the plan's own length pays carry = ticket x 4.3% x hold days / 365 ($17.67 at the 30-day hold on $5000).
net = gross - gas - carry: it is what the farm earns over parking the same $5000 in bills, so the tiers read off net and not off a $/hr rate.
  Farm now when net clears a second carry (the farm beats bills by more than bills pay); Marginal when net is positive but thinner than that; Skip when the farm does not cover gas and the carry it gives up.
break-even share = (gas + carry) / exposure, with exposure = implied x ticket / max(TVL, floor); every step carries its own break-even = (that step's gas + carry accrued to that step) / exposure.
exit: day 30 or twice break-even · KILL: TVL -35% or position -35% inside 24h
