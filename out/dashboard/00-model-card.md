# Token Radar radar-11 — model card

snapshot 2026-11-14 · 758 protocols · 198 ranked · 416 live · 144 set aside

The dashboard renders every number below; this file is the same evidence as text so it can be read without a browser.

**days-no-token: UNKNOWN** — 7 of 198 ranked protocols carry no listing date in the snapshot (32 of 119 priced rows). UNKNOWN is never imputed: the value model is fitted on the 87 dated priced rows only, each undated row is ranked on the rest of its signal and priced on the undated flag, and the dashboard detail head and this card print "days-no-token: UNKNOWN" instead of a median age.

## Value model

ln(market cap) = 9.6570 + 0.3649 · ln(TVL + 1) + offset[category]   n = 87 dated priced protocols, ridge L2 1e-8
in-sample RMSE 1.8131 · two-fold RMSE 1.9369 · walk-forward RMSE 1.9077
bands from walk-forward residual quantiles: p10 x0.1014 p25 x0.3737 p50 x1.2388 p75 x3.1698 p90 x8.8440
stated 50 / 80 · measured in-sample 51.7 / 82.8 · two-fold 48.3 / 80.5 · cross-fitted walk-forward 47.6 / 76.4 (n=5266 held-out rows)
the cross-fit is the honest number: bands fitted on each refit's training rows, coverage counted on its held-out rows. The band is narrower than stated at the 80% level, and the dashboard prints this measured pair, not a clean 80.
bootstrap 200 refits: a 9.6570 +/- 2.1430 [6.3338, 13.0638], b 0.3649 +/- 0.1194 [0.1736, 0.5452], fitted value at median TVL $5.81M to $10.99M
measured out-of-sample miss: median x2.93, RMSE x6.74, p90 x25.94

### Value admission — two-fold RMSE + walk-forward RMSE, a term must lower both by 0.001

term                       k  two-fold    delta  walk-fwd    delta  verdict
ln TVL                     2    1.9596        —    1.9213        —  reference
category offset            7    1.9369  -0.0227    1.9077  -0.0136  admitted
7-day growth (linear)      3    2.1095  +0.1499    1.9843  +0.0629  rejected
7-day growth (sign)        4    1.9749  +0.0153    1.9381  +0.0168  rejected
ln age                     3    1.9901  +0.0305    1.9461  +0.0248  rejected
chain count                3    2.0179  +0.0583    1.9400  +0.0187  rejected
category                   9    1.9947  +0.0351    2.0409  +0.1196  rejected
chain membership          14    2.0885  +0.1289    2.0263  +0.1050  rejected
ln TVL × growth            3    2.0057  +0.0461    1.9826  +0.0613  rejected
growth × age               3    2.1008  +0.1412    1.9700  +0.0487  rejected
ln TVL squared             3    2.0624  +0.1028    1.9554  +0.0341  rejected
ln TVL per chain           3    1.9976  +0.0380    1.9419  +0.0206  rejected
placebo                    3    1.9593  -0.0003    1.9438  +0.0224  rejected

placebo: delta two-fold -0.0003, delta walk-forward +0.0224 against the 0.001 bar -> rejected
guard: Admitted beyond ln TVL: category offset.

### Category offsets — shrunk mean residual, coefficient fixed at 1, κ 10, categories with 4+ dated protocols

category                   n  mean res  shrink   offset  multiple
Lending                   11   -0.4893   0.524  -0.2563    x0.774
RWA                        9    0.3108   0.474   0.1472    x1.159
Basis Trading              7    1.1764   0.412   0.4844    x1.623
Liquid Staking             7   -1.3878   0.412  -0.5715    x0.565
Yield                      7   -0.8735   0.412  -0.3597    x0.698
Dexs                       6   -0.3571   0.375  -0.1339    x0.875
Bridge                     5   -0.0889   0.333  -0.0296    x0.971

excluded by the 4+ rule: Privacy +0.377 (n=2), Derivatives +0.191 (n=2); Bridge (n=5, -0.030) clears the rule and ships.
a category needs 4 dated priced protocols before its shrunk mean residual is trusted; below that the mean is noise.

dated-only fit: 87 of 119 priced protocols carry a listing date (73.1%); 191 of 198 ranked rows are dated (96%).
residual comparison on the 119 priced rows, ln TVL alone (a 7.7881, b 0.4721): dated SD 1.889 / mean |res| 1.396; undated SD 2.442 / mean |res| 1.956.
two-fold RMSE 2.0914 on all 119 priced rows -> 1.9369 on the 87 dated rows (sample change) -> 1.9369 with the offset term.
slope shift: b 0.4721 on all priced rows vs 0.3649 on dated rows, so a TVL-only value falls about 23%.
122 of 198 ranked rows sit in a category with no offset and use 0.
Risk Curators: one priced row in the fit (n=1) sits below the 4+ rule, so offset 0 for all 34 ranked rows including ranks 1-3.
Risk Curators priced comps: 1 in the full priced population (raw residual +0.1725), 1 under the dated-only fit (raw residual +0.1613); 1 is below the 4-comp gate, so that residual is not applied and the offset stays 0.

### Value tests — same folds as the shipped value

category offsets · κ 20 · same two-fold and walk-forward folds, shrink n/(n+20), min_n 4
  two-fold 1.9438 (+0.0069) · walk-forward 1.9100 (+0.0023) -> tested

## Odds model

**headline, watchlist term in the model: Brier 0.1730 · AUC 0.8179**
**off-list figure, watchlist column dropped: Brier 0.1850 · AUC 0.7920 (n=758)**
target AUC 0.83 not met — measured ceiling 0.8179 on the 10 published fields; the gap is printed rather than closed by tuning on the held-out folds.
label: launch odds — protocol has a traded token at the snapshot · base rate 54.88% · base Brier 0.2476
nested CV Brier 0.1730 · AUC 0.8179 · 57 columns · ridge L2 fixed at 3 before the folds · two-fold RMSE 0.4259
ridge: the 0.003-10 sweep moved nested Brier between 0.1750 and 0.1857, so the strength is fixed at 3 and not re-chosen inside the folds.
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
7-day growth (category-relative)  57   0.1730  -0.0020   0.4259  -0.0022  admitted
placebo (FNV-1a)          58   0.1732  +0.0002   0.4259  +0.0000  rejected

placebo: delta Brier +0.0002, delta RMSE +0.0000 -> rejected


### Calibration and ablation tests — nested, identical held-out rows

off-list (watchlist column dropped) · Brier 0.1850 (+0.0120) · AUC 0.7920 (-0.0259) -> tested
dated-only fit · Brier 0.1800 (+0.0070) · AUC 0.8070 (-0.0109) -> tested
continuous 7-day growth · Brier 0.1723 (-0.0007) · AUC 0.8195 (+0.0016) -> rejected
chain membership dropped, watchlist kept · Brier 0.1780 (+0.0050) · AUC 0.8102 (-0.0077) -> rejected
Platt scaling · Brier 0.1721 (-0.0010) · AUC 0.8182 (+0.0003) -> rejected
isotonic calibration · Brier 0.1733 (+0.0002) · AUC 0.8182 (+0.0003) -> rejected

hedge re-test: lambda 0 averaging the fitted logit with the TVL quintile only logit, chosen on the inner folds of the same nested 5-fold split -> Brier 0.1730 (+0.0000), AUC 0.818 (+0.0000) -> rejected; the shipped odds are the unhedged fit.

## Walk verification

198 rows, max delta value 0, max delta odds 0, max delta implied 0
rank 1 bitfi-basis: $27.85M value x 0.8882 odds = $24.74M implied

spot check (run from the repo root after a build):

node -e "global.window={};require('./out/data.js');const D=window.RADAR,V=D.evidence.value,r=D.rows.find(x=>x.slug==='usdd'),t=r.terms,o=(V.offsets.find(x=>x.category===r.category)||{offset:0}).offset;const v=Math.round(Math.exp(V.a+V.b*Math.log(r.tvl_usd+1)+o)),s=(t.intercept+t.tvl_b+t.watch_b+t.undated_b+t.age_b+t.growth_b+t.cat_b+t.chain_b+t.chain_pct_b+t.cat_pct_b+t.age_pct_b+t.placebo_b).toFixed(4);console.log(r.slug,'lnTVL',Math.log(r.tvl_usd+1).toFixed(4),'offset',o,'value',v,'terms',s,'logit',t.logit,'odds',r.odds,'implied',r.implied_value_usd,'recheck',Math.round(v*r.odds),'rank',r.rank)"

## Farm economics

ticket $5000 · max concurrent 4 · reserve $5000 · 8 costed steps per plan
gross = implied x drop share x (ticket / TVL) · carry = ticket x 4.3% x hours / 8760 · net = gross - fees - carry
tiers: Farm now at $25/hr, Marginal at $10/hr, else Skip
exit: day 30 or twice break-even · KILL: TVL -35% or position -35% inside 24h
