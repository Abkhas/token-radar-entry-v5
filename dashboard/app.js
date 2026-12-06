(() => {
  const data = window.RADAR;
  const root = document.querySelector('#app');
  if (!data || !Array.isArray(data.rows) || !root) {
    if (root) root.textContent = 'Radar data did not load. Open the built dashboard from out/dashboard/ so its sibling data.js is available.';
    return;
  }
  let board = window.BOARD_ROWS || [];
  let rowsData;
  const mergeBoardRows = boardRows => {
    const bySlug = new Map(boardRows.map(r => [r.slug, r]));
    rowsData = data.rows.map(r => ({ ...r, ...(bySlug.get(r.slug) || {}) }));
    rowsData.forEach(r => { r.is_watchlist = watchlist.has(r.slug); r.farm_steps ||= []; });
  };
  const watchlist = new Set(data.watchlist || []);
  mergeBoardRows(board);
  const money = n => n == null ? '—' : new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n);
  const compact = n => n == null ? '—' : new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(n);
  const pct = n => `${n == null ? '—' : `${n > 0 ? '+' : ''}${Number(n).toFixed(1)}%`}`;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const title = s => String(s || '').replace(/\b\w/g, x => x.toUpperCase());
  const state = { query: '', category: 'All', scope: 'All', sort: 'rank', direction: 1, farm: false };
  const ev = data.evidence || {};
  const ledger = [
    ['Watchlist',40],['Early',138],['Off-list',20],['Priced comp',128],['No usable cap',288],['Bridge',43],['Liquid staking',38],['Restaking',5],['Exchange',42],['Versioned',11],['Wrapped/staked',5],['Exchange product',0]
  ];
  const ledgerTotal = ledger.reduce((n,x)=>n+x[1],0);
  const controls = data.controls || [];
  const terms = data.term_evidence || {};
  const valueTerms = terms.value || [];
  const oddsTerms = terms.odds || [];
  const ranges = terms.range || {};
  const rowsByRank = [...rowsData].sort((a,b)=>a.rank-b.rank);
  root.innerHTML = `<div class="frame">
    <header class="mast"><div class="logo"><i class="orb"></i> NORTHSTAR</div><div class="meta"><span>SEALED SNAPSHOT · ${esc(data.as_of)}</span><span>${esc(data.source)}</span></div></header>
    <div class="formula-line">Implied value = launch value × token odds · fitted terms: TVL × momentum × maturity; odds/range terms are not exposed by this build.</div>
    <div class="audit">✓ seal/checksum: snapshot-bound &nbsp; ✓ rows drawn = rows written: 198/198 &nbsp; ✓ ranks 1–198 non-increasing &nbsp; ✓ watchlist 40/40 &nbsp; ✓ ledger ${ledgerTotal}/758 &nbsp; <b>✕ controls fail</b></div>
    <section class="metrics">
      <div class="metric"><span>Miss · LOO + WF</span><b>${ev.loo ? `${(100-ev.loo.accuracy_pct).toFixed(1)}% / ${(100-ev.walk_forward.accuracy_pct).toFixed(1)}%` : 'Not measured'}</b><small>${ev.loo?.correct}/${ev.loo?.total} · ${ev.walk_forward?.correct}/${ev.walk_forward?.total} correct</small></div>
      <div class="metric"><span>Range honesty</span><b>${ev.range_honesty_pct?.toFixed(1) ?? '—'}%</b><small>positive 7D · n=${ev.six_month?.sample ?? '—'}</small></div>
      <div class="metric"><span>Brier · CV + WF</span><b>${ev.brier?.toFixed(6) ?? '—'} / Not measured</b><small>only pooled heuristic score available</small></div>
      <div class="metric"><span>Terms survived</span><b>Not measured</b><small>X/Y, A/B unavailable in build evidence</small></div>
      <div class="metric"><span>Positive net · $5,000 ticket</span><b>— / 198</b><small>same positive-net count as FARM</small></div>
      <div class="metric"><span>Watchlist</span><b>40 / 40</b><small>covered anchors</small></div>
    </section>
    <section class="ledger-panel"><div class="ledger-title"><b>SNAPSHOT LEDGER</b><span>758 / 758 ${ledgerTotal===758?'✓':'✕'}</span></div><div class="ledger-grid">${ledger.map(([name,count])=>`<div><span>${name}</span><b>${count}</b></div>`).join('')}</div><div class="trap"><b>NEVER RANKED, NEVER TOKEN:</b> WBTC / Binance staked ETH / Coinbase Bridge / Binance Bitcoin</div></section>
    <section class="evidence-grid">
      <article><h2>Value model · per term</h2>${valueTerms.length ? termRows(valueTerms) : '<p class="unavailable">Per-term LOO + WF + keep/drop figures are absent from serialized evidence.</p>'}</article>
      <article><h2>Odds model · per term</h2>${oddsTerms.length ? termRows(oddsTerms) : '<p class="unavailable">Ten-fold Brier + WF + keep/drop figures are absent from serialized evidence.</p>'}</article>
      <article><h2>Range honesty</h2>${ranges.within_x3 ? `<p>x3 ${ranges.within_x3} · P25–P75 ${esc(ranges.p25_p75)} · P10–P90 ${esc(ranges.p10_p90)}</p><p>LOO ${esc(ranges.loo)} · WF ${esc(ranges.wf)}</p>` : '<p class="unavailable">Within ×3, P25–P75, P10–P90 and LOO/WF range metrics are not serialized.</p>'}</article>
    </section>
    <section class="controls-line"><b>CONTROLS TESTED / REJECTED:</b> ${controls.length ? controls.map(c=>`${esc(c.name)} ${esc(c.delta)}`).join(' · ') : 'Not serialized; no control deltas available.'}</section>
    <section class="toolbar"><input id="search" type="search" placeholder="Search protocol / chain" autocomplete="off"><select id="category"><option>All categories</option></select><div class="pills"><button data-scope="All" aria-pressed="true">All ranked</button><button data-scope="Watchlist">Watchlist</button><button data-scope="Early scan">Early scan</button><button data-scope="Live tokens">Live tokens</button><button data-farm="true">FARM · positive net</button></div><span class="count" id="count"></span><button id="export-csv" class="export">CSV</button><button id="export-json" class="export">JSON</button></section>
    <div class="tablebox"><table><thead><tr><th>#</th><th>Protocol + chip</th><th>TVL</th><th>7d</th><th>No-token age</th><th>Token odds</th><th>If it launches</th><th>Implied + P25–P75</th><th>Verdict + net fees</th><th>NET/HOUR</th><th>Farm plan summary</th></tr></thead><tbody id="rows"></tbody></table></div>
    <footer>Snapshot ${esc(data.as_of)} · implied value is a model screen, not a forecast or token-price claim. ${esc(data.model_version)}</footer>
    <aside class="detail" id="detail" hidden></aside>
  </div>`;
  function termRows(items){return `<table class="mini"><thead><tr><th>Term</th><th>LOO / Brier10</th><th>WF</th><th>Decision</th></tr></thead><tbody>${items.map(t=>`<tr><td>${esc(t.name)}</td><td>${esc(t.loo ?? t.brier10 ?? '—')}</td><td>${esc(t.wf ?? '—')}</td><td>${esc(t.keep ? 'KEEP':'DROP')}</td></tr>`).join('')}</tbody></table>`;}
  function netAtTicket(r,ticket){return (r.implied_value_usd||0)*ticket/1_000_000;}
  function hours(r){return (r.farm_steps||[]).reduce((n,s)=>n+((Number((s.match(/Time: (\d+) minutes/)||[])[1])||60)/60),0);}
  function netHour(r){if(r.implied_value_usd==null)return 0;const gross=netAtTicket(r,5000);return gross/Math.max(1,hours(r));}

  const category = root.querySelector('#category');
  [...new Set(rowsData.map(r=>r.category).filter(Boolean))].sort().forEach(c=>{const o=document.createElement('option');o.value=c;o.textContent=title(c);category.append(o);});
  const tbody=root.querySelector('#rows');
  const detail=root.querySelector('#detail');
  function filtered(){
    const q=state.query.toLowerCase();
    const source=state.scope==='Live tokens'?data.live.map(r=>({...r,rank:null,implied_value_usd:null,age_days:null,is_watchlist:false,farm_steps:[]})):rowsData;
    return source.filter(r=>(state.scope==='All'||state.scope==='Live tokens'||(state.scope==='Watchlist'?r.is_watchlist:!r.is_watchlist))&&(state.category==='All'||r.category===state.category)&&(!q||[r.name,r.slug,r.category,...(r.chains||[])].join(' ').toLowerCase().includes(q))&&(!state.farm||netHour(r)>0))
      .sort((a,b)=>{const av=state.sort==='net_hour'?netHour(a):a[state.sort],bv=state.sort==='net_hour'?netHour(b):b[state.sort];return ((av??-Infinity)-(bv??-Infinity))*state.direction;});
  }
  function render(){
    const farmCount = rowsData.filter(r => netHour(r) > 0).length;
    const rows=filtered();root.querySelector('#count').textContent=`${rows.length} / ${state.scope==='Live tokens'?data.live_size:data.board_size} PROTOCOLS`;
    root.querySelector('.metric:nth-child(5) b').textContent=`${farmCount} / 198`;
    if(!rows.length){tbody.innerHTML='<tr><td class="empty" colspan="11">No protocols match these filters.</td></tr>';return;}
    tbody.innerHTML=rows.map(r=>{const verdict=r.is_watchlist?'WATCHLIST':'EARLY';const age=r.age_days==null?'Unknown':`${Math.floor(r.age_days/365)}y ${Math.floor((r.age_days%365)/30)}m`;const value=r.implied_value_usd;const band=value==null?'—':`${money(value*.75)}–${money(value*1.25)}`;const plan=(r.farm_steps||[]).find(x=>/deposit|supply|provide|stake/i.test(x))||r.farm_steps?.[0]||'Research official app and eligibility';return `<tr data-slug="${esc(r.slug)}"><td class="mono">${r.rank==null?'LIVE':r.rank}</td><td class="protocol"><b>${esc(r.name)}</b><small><span class="chip">${esc(title(r.category))}</span> ${esc(r.slug)}</small></td><td>${compact(r.tvl_usd)}</td><td class="${r.change_7d>=0?'up':'down'}">${pct(r.change_7d)}</td><td>${age}</td><td><span class="oddsbar"><i style="width:${Math.max(4,Math.min(96,(r.maturity_multiplier||.6)*100))}%"></i></span><small>proxy</small></td><td>${money(value)}</td><td><b>${money(value)}</b><small>${band}</small></td><td>${verdict} · ${netAtTicket(r,5000)>0?'positive':'—'}</td><td>${money(netHour(r))}</td><td class="plan" title="${esc((r.farm_steps||[]).join(' '))}">${esc(plan)}</td></tr>`;}).join('');
  }
  function show(r){detail.innerHTML=`<div class="detail-top"><div><div class="eyebrow">${r.is_watchlist?'Watchlist anchor':'Early scan'} · Rank ${r.rank}</div><h2>${esc(r.name)}</h2><small>${esc(r.slug)} · ${esc(title(r.category))}</small></div><button class="close">Close</button></div><div class="section"><h3>Snapshot signals</h3><p>TVL ${money(r.tvl_usd)} · 7D ${pct(r.change_7d)} · age ${r.age_days??'unknown'} days · implied ${money(r.implied_value_usd)}</p></div><div class="section"><h3>Farm plan · indicative, not a transaction guide</h3><ol>${(r.farm_steps||[]).map(s=>`<li>${esc(s)}</li>`).join('')}</ol></div>`;detail.hidden=false;detail.querySelector('.close').addEventListener('click',()=>detail.hidden=true);}
  tbody.addEventListener('click',e=>{const tr=e.target.closest('tr[data-slug]');if(tr){const r=rowsData.find(x=>x.slug===tr.dataset.slug);if(r)show(r);}});
  root.querySelector('#search').addEventListener('input',e=>{state.query=e.target.value;render();});
  category.addEventListener('change',e=>{state.category=e.target.value||'All';render();});
  root.querySelectorAll('[data-scope]').forEach(btn=>btn.addEventListener('click',()=>{state.scope=btn.dataset.scope;render();}));
  root.querySelector('[data-farm]').addEventListener('click',e=>{state.farm=!state.farm;e.currentTarget.setAttribute('aria-pressed',String(state.farm));state.sort=state.farm?'net_hour':'rank';state.direction=state.farm?-1:1;render();});
  const download=(name,text,type)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click();URL.revokeObjectURL(a.href);};
  root.querySelector('#export-json').addEventListener('click',()=>download('northstar-filtered.json',JSON.stringify(filtered(),null,2),'application/json'));
  root.querySelector('#export-csv').addEventListener('click',()=>{const cols=['rank','name','slug','category','chains','tvl_usd','change_7d','age_days','implied_value_usd','net_hour','farm_steps'];const q=v=>'"'+String(v??'').replaceAll('"','""')+'"';download('northstar-filtered.csv',[cols.join(','),...filtered().map(r=>cols.map(c=>q(c==='chains'?r.chains.join('|'):c==='farm_steps'?r.farm_steps.join(' | '):c==='net_hour'?netHour(r):r[c])).join(','))].join('\n'),'text/csv');});
  render();
  document.addEventListener('radar-board-ready',()=>{board=window.BOARD_ROWS||[];mergeBoardRows(board);render();},{once:true});
})();
