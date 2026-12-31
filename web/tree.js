'use strict';

const branches=[
 [95302,1,1,'Print starter gear'],[95486,1,3,'Recover materials'],
 [99663,2,1,'Build the Assembler'],[98511,3,1,'Open all branches'],
 [97517,4,1,'Chambers & ammo'],[97518,4,2,'Bulk processing'],[99033,4,3,'Replacement Shells']
];
// Original line illustrations. Each station is drawn from geometric primitives.
function glyph(id,size=54) {
 const block=(x,y,w,h,depth=7)=>`<path d="M${x} ${y}l${depth} -${depth*.55}h${w}l-${depth} ${depth*.55}Z" fill="currentColor" fill-opacity=".34"/>
 <path d="M${x+w} ${y}l${depth} -${depth*.55}v${h}l-${depth} ${depth*.55}Z" fill="currentColor" fill-opacity=".16"/>
 <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#16222b"/>`;
 const rail=(x,y,n)=>join(Array.from({length:n},(_,i)=>i),i=>`<path d="M${x+4*i} ${y}v5"/>`);
 const designs={
  95302:block(9,24,39,21)+block(13,17,30,8)+'<path d="M14 30h27v9H14zM19 33h16m-16 3h16"/>',
  95486:block(8,28,40,18)+block(14,15,10,16)+block(31,15,10,16)+rail(13,36,8),
  99663:block(6,35,44,12)+block(10,18,6,17)+block(40,18,6,17)+block(7,15,41,6)+'<path d="M24 21v6l4 4 4-4v-6M11 40h10m17 1h7"/>',
  98511:block(5,36,43,14)+block(7,12,9,25)+block(37,12,9,25)+block(5,9,43,8)+block(21,21,11,6)+rail(10,40,9)+'<path d="M26 27v5m-6 1h13"/>',
  97517:block(7,18,42,30)+block(13,12,29,8)+'<path d="M12 26h32v12H12zM16 30h23m-23 4h23M12 43h12m14 0h6"/>',
  97518:block(6,29,45,20)+block(9,14,9,18)+block(23,10,9,22)+block(37,14,9,18)+rail(12,38,9),
  99033:block(7,37,43,11)+join([12,26,40],x=>`<rect x="${x}" y="12" width="10" height="29" rx="5" fill="#16222b"/><path d="M${x} 19h10m-10 14h10M${x+5} 24v4"/>`)
 };
 return `<svg viewBox="0 0 64 56" width="${size}" height="${size*.875}" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round" aria-hidden="true">${designs[id]||''}</svg>`;
}
function researchSources(){
 return state.networkScope?keys(fleetData().providers):available();
}
function scopeControls(){
 const phase=FL.phases.find(p=>p.key===fleet.preset);
 const label=phase?phase.label+' example':fleet.sites.length+' assemblies';
 return `<div class="spread scope">
  <div class="tabs">${act('scope:fleet','Fleet · '+esc(label),state.networkScope?'on':'')}
  ${act('scope:workshop','Workshop · '+esc(user.label),state.networkScope?'':'on')}</div>
  ${state.networkScope?link('fleet/sites','Edit assemblies & stock →'):link('profile','Set starting gear →')}</div>`;
}
function referenceCfg(){
 if(!state.networkScope)return {facilities:user.facilities,stock:user.stock};
 return {facilities:Object.fromEntries(researchSources().map(f=>[f,1])),stock:{}};
}
function seenInSetup(id){
 if(!state.networkScope)return user.fitted[id]||user.stock[id]||user.facilities[id];
 return fleetData().sites.some(t=>t.online&&(t.available[id]||(I[id].facilities.length?t.facilities[id]:t.fitted[id])));
}
function statusTag(id) {
 const i=I[id];
 if(!i.published)return tag('Unpublished');
 if(i.linked.length)return i.linked.some(r=>researchSources().some(f=>R[r].facilities[f]))?tag('Producer ready','good'):tag('Needs facility','warn');
 return i.makes.length?tag('Unlinked'):tag('Source externally');
}
function treeView() {
 const owned=researchSources(),current=new Set(owned.flatMap(id=>E.unlocks(id).products));
 const suggested=[95302,95486,99663,98511,97517,97518,99033].find(i=>!owned.includes(i)&&I[i].linked.some(r=>owned.some(f=>R[r].facilities[f])))||(!owned.length?95302:98511);
 const id=branches.some(row=>row[0]===state.machine)?state.machine:suggested;
 const i=I[id],record=E.unlocks(id,owned),m=i.mount,r=R[i.linked[0]];
 const path=E.routeTo(owned,[id]);
 const active=owned.includes(id);
 const gain=active?E.unlocks(id,owned.filter(x=>x!==id)).gained:record.gained;
 const step=path?.path?.[0]||id;
 const target=active?record.products:gain;
 const featured={95302:[95317,95318,99034,95319],95486:[96703,96710,96713,98376],99663:[98511,99464,98686],98511:[97517,97518,99033,98996,98997,97360],97517:[98180,98687,83898],97518:[96710,96715,96705],99033:[91969,91979,91749]}[id];
 const nodes=join(branches,([key,col,row,role])=>{
   const ready=owned.includes(key), selected=id===key;
   return act('machine:'+key,`<span class="node-state">${ready?icon('check',14):selected?icon('right',15):''}</span>${glyph(key,57)}<b>${nm(key)}</b><span class="mono">${I[key].facilities.length} recipes</span>`,
   'node '+(ready?'ready ':'')+(selected?'selected ':'')+(path?.path.includes(key)?'route':''),
   `style="grid-column:${col};grid-row:${row}" aria-pressed="${selected}" title="${role}"`);
 });
 const edges=join([[95302,99663,'M12.5 16.67H37.5'],[99663,98511,'M37.5 16.67H62.5'],[98511,97517,'M62.5 16.67H87.5'],
   [98511,97518,'M62.5 16.67H75V50H87.5'],[98511,99033,'M62.5 16.67H75V83.333H87.5']],([a,b,line])=>
   `<path d="${line}" stroke="${owned.includes(b)?'#4a9a8a':path?.path.includes(b)?'#ffab61':'#475b6a'}" vector-effect="non-scaling-stroke"/>`);
 const unlockName=active?'Only here in your setup':'New to your setup';
 const related=I[id].linked.flatMap(r=>keys(R[r].facilities)).filter(f=>f!==id);
 return title('Cycle 08 / Industry','Industrial progression','Select a facility to see what it unlocks and what you need to build it.',link('fleet/construction','Build order →','btn'))+scopeControls()+
 `<div class="withside tree-wrap">
 <section class="panel flush">
   <div class="spread pad-sm"><h3>Production map</h3><div class="row muted"><span class="good"><i class="dot"></i> Available</span><span class="warn"><i class="dot"></i> Selected</span></div></div>
   <div class="tree-map"><div class="nodes">
   <svg class="edges" viewBox="0 0 100 100" preserveAspectRatio="none" fill="none" stroke-width="2" aria-hidden="true">${edges}</svg>${nodes}
   <div class="map-note"><div class="caption">Direct production coverage</div>
      <div class="big"><b>${current.size}</b> <span>/ 192 products</span></div>
      ${meter(current.size/192)}<small>${owned.length} of 7 facility types available</small>
   </div></div></div>
   <div class="pad-sm muted">Lines show first construction from an Emergency Printer. The Emergency Processor supplies ingredients. ${link('catalogue','Browse every item →')}</div>
 </section>
 <section class="panel machine-card stack"><div class="spread">${tag(active?'Available':!path?'Find a producer':path.path.length===1?'One step away':path.path.length+' steps away',active?'good':'warn')}${link('item/'+id,'#'+id,'mono')}</div>
 <h2>${nm(id)}</h2><p>${esc(D.notes[id])}</p>
 ${state.networkScope&&active?`<div class="chips">${join(fleetData().providers[id],sid=>chooseSite(sid))}</div>`:''}
 <div class="cols"><div><div class="caption">Products</div><b class="big">${record.products.length}</b></div>
 <div><div class="caption">${active?'Exclusive':'New products'}</div><b class="big warn">${active?record.exclusive.length:'+'+gain.length}</b></div></div>
 <div class="stack tight rule">
 <div class="spread"><span class="muted">Footprint · L × H × W</span><b class="mono">${m.length} × ${m.height} × ${m.width}</b></div>
 <div class="spread"><span class="muted">Online / action</span><b class="mono">${num(i.attrs[30])} / ${num(i.attrs[6466])} MW</b></div>
 <div class="spread"><span class="muted">Final job</span><b class="mono">${time(r.seconds)}</b></div></div>
 <div><small>${path?.path.length?'Construction order':'Other listed producers'}</small><div>${join(path?.path.length?path.path:related,x=>item(x),' → ')}</div></div>
 <div class="stack tight">${act('plan:'+id, (active?'Plan a second unit':'Plan this build')+' '+icon('arrow'),'primary')}
 ${state.networkScope?link('fleet/sites','Manage installed facilities →'):act((active?'removeMachine:':'addMachine:')+id,active?'Remove from starting gear':'I have this facility','flat mini')}</div></section>
 </div>
 <div class="withside gap">
 <section class="panel stack">
 ${sectionTitle('What opens up',link('item/'+id,'View facility →'))}
 <div class="chips">${join(featured,t=>link('item/'+t,nm(t),'chip'))}</div>
 <p>${gain.length?`<b class="good">${gain.length} products</b> ${active?'currently depend on this facility in your setup.':'become newly available alongside your starting equipment.'}`:'Your existing equipment already covers all product types here.'} This counts direct recipes. ${link('supply/'+id,'Check raw supply routes →')}</p>
 ${details(unlockName+' · '+gain.length,productList(gain))}
 ${details('Only this facility type can produce · '+record.exclusive.length,productList(record.exclusive))}
 ${details('All listed products · '+record.products.length,productList(record.products))}
 </section>
 <div class="panel stack"><h3>Pick an objective</h3>
 ${join(['starter','industry','basket'],key=>act('scenario:'+key,esc(D.scenarios[key][0])+icon('arrow',16),'wide'))}
 ${link('path/97360','Trace an R50 upgrade →')}${link('builds','Explore 60 assembly builds →')}</div></div>
 <div class="gap">${coveragePanel(owned)}</div>
 <div class="gap">${tip('Compare matched jobs before replacing machines. A larger run cap can save collection trips without shortening each run. '+link('compare/processors','Compare processors →'))}</div>`;
}
function productList(ids){
 return ids.length?`<div class="chips">${join([...ids].sort(byName),id=>link('item/'+id,nm(id),'chip'))}</div>`:'<p>No products in this group.</p>';
}


function coveragePanel(owned){
 const c=E.coverage(owned),all=c.coverJobs[0];
 const step=[95302,95486,99663,98511,97517,97518,99033];
 const starter=step.map((id,i)=>{
   const before=E.coverage(step.slice(0,i));
   const after=E.coverage(step.slice(0,i+1));
   return [item(id),'+'+(after.products-before.products),after.products,after.jobs];
 });
 const showRow=r=>[join(r.facilities,i=>item(i),', '),r.products,r.jobs,r.missing.length?join(r.missing,i=>item(i),', '):tag('Covered','good')];
 return `<section class="panel stack">
 <div class="spread"><h2>Industrial finish line</h2>${tag(c.jobs===196?'Every linked job':c.products+' / 192 products',c.products===192?'good':'warn')}</div>
 <p>Four producer types cover every listed job across the network. Each can run on a separate, powered assembly with a verified supply path. The Emergency Processor keeps all product types available but loses ${recipe(133)} and ${recipe(134)} and halves the standard rock batch limit.</p>
 <div class="four">${join([98511,97517,97518,99033],i=>link('item/'+i,`${glyph(i,40)}<span>${nm(i)}<small>${owned.includes(i)?'Listed in this setup':'Add access'}</small></span>`,'capability '+(owned.includes(i)?'good':'warn')))}</div>
 <div class="spread"><b>${c.products} of 192 products · ${c.jobs} of 196 recipes</b>
 ${all.missing.length?(route==='fleet'||state.networkScope?act('projectShops','Plan production sites','mini'):act('finishSet','Plan missing machines','mini')):tag('All four available','good')}</div>
 ${details('Compare the two smallest product-complete sets',table(['Facilities','Products','Jobs','Missing here'],c.coverProducts.map(showRow))+
  '<small>Checked all '+c.combinations+' facility subsets. This tests direct production access only.</small>')}
 ${details('One expansion order from scratch',table(['Add','New types','Total products','Total jobs'],starter)+'<p>The order changes which machine appears to unlock each overlapping product. Keep a fallback producer while testing replacements.</p>')}
 ${c.missingProducts.length?details('Products outside current coverage · '+c.missingProducts.length,productList(c.missingProducts)):''}
 <p>Once access is complete, measure how often you can deliver a working loadout. The ${link('fleet/dispatch','delivery plan')} separates production queues from freight.</p>
 </section>`;
}
