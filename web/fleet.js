'use strict';

const FL=createFleet(D,E,A),fleetKey='frontier-community-c8-fleet-1';
const zones={safe:'Deep safe',belt:'Rock field',rift:'Rift',range:'Deep space',fallback:'Fallback'};
const zoneName=s=>Object.hasOwn(zones,s)?zones[s]:s;
const crew=(s)=>s.role==='custom'?'Custom assembly':A.design(s.role,s.level).title;
const sectorIcon=(s,size=15)=>icon(s.stationary?'planner':'builds',size);
let fleet=FL.preset(),fleetSaved=true;
try{
 const raw=JSON.parse(localStorage.getItem(fleetKey));
 if(raw)fleet=FL.validate(raw);
}catch{fleetSaved=false;}
const fu={hours:1,site:fleet.destination,pass:'first',scenario:'basket',targets:{},config:{},focus:'',key:'',selected:'',results:null};
function fleetScenario(key){
 const [,targets,cfg]=D.scenarios[key];
 fu.scenario=key;fu.targets={...targets};fu.config={mode:key==='starter'||key==='salvage'?'refined':'ore',...structuredClone(cfg)};
 fu.pass='first';
}
fleetScenario(FL.phases.find(p=>p.key===fleet.preset)?.scenario||'basket');
const orderKey=fleetKey+'-order';
let lastOrder='';
function orderConfig(raw){
 return Object.fromEntries(['choices','routes','points','mode','producers','overhead','profile'].filter(k=>Object.hasOwn(raw||{},k)).map(k=>[k,raw[k]]));
}
try{
 const previous=JSON.parse(localStorage.getItem(orderKey));
 if(previous&&previous.config&&previous.targets){
   const cfg=orderConfig(previous.config);
   if(keys(previous.targets).length)FL.plan(fleet,previous.targets,cfg);
   fu.config=cfg;fu.targets=previous.targets;
   fu.scenario=Object.hasOwn(D.scenarios,previous.scenario)?previous.scenario:'';
   if(Number.isFinite(previous.hours)&&previous.hours>=.01&&previous.hours<=1e5)fu.hours=previous.hours;
 }
}catch{fleetSaved=false;}
function keepOrder(){
 const output=JSON.stringify({config:fu.config,targets:fu.targets,scenario:fu.scenario,hours:fu.hours});
 if(output===lastOrder)return;
 try{localStorage.setItem(orderKey,output);lastOrder=output;}catch{fleetSaved=false;}
}
function fleetInput(){
 return {network:fleet,targets:fu.targets,config:fu.config,hours:fu.hours};
}
function fleetData(){
 const key=JSON.stringify(fleetInput());
 if(fu.key!==key){
   const info=FL.inspect(fleet);
   let plan=null,error=null;
   if(keys(fu.targets).length){
     try{plan=FL.dispatch(fleet,fu.targets,fu.config);}
     catch(err){error=err.message;}
   }
   fu.results={info,plan,error};fu.key=key;
   if(!error)keepOrder();
 }
 const {info,plan,error}=fu.results;
 return {...info,p:plan?.[fu.pass],plan,error};
}
function siteOptions(filter=()=>true){
 return fleet.sites.filter(filter).map(s=>[s.id,s.name+' · '+zoneName(s.zone)]);
}
const sitename=id=>esc(fleet.sites.find(t=>t.id===id)?.name||id);
const chooseSite=(id,label='')=>act('site:'+id,label||sitename(id),'site-link');
function fleetHeading(){
 const phase=FL.phases.find(p=>p.key===fleet.preset);
 const tabs=[['','Network'],['sites','Assemblies & stock'],['dispatch','Delivery plan'],['shift','Production shift'],['roadmap','Expansion path'],['construction','Build order']];
 return title('Cycle 08 / Operations','Fleet & deep safe','Plan a supply chain across separate assemblies. Each site keeps its own power, equipment and inventory.',
   `<div class="actions">${link('manual','Where to start','btn mini')+act('fleetPresets',phase?'Example · '+esc(phase.label):'Load example','mini')}${act('fleetExport',icon('save',15)+' Export','mini')}</div>`)+
   `<div class="spread fleet-tabs"><div class="tabs">${join(tabs,([k,label])=>link('fleet'+(k?'/'+k:''),label,k===(param==='wing'?'construction':param||'')?'on':''))}</div>
    <div class="actions">${tag(phase?'Example setup':'Custom setup',phase?'warn':'good')}${act('fleetImport','Import','mini flat')}${printButton}</div></div>
    ${fleetSaved?'':tip('Browser storage unavailable. Export a copy of your network.','warn')}`;
}
function fleetView(){
 const x=fleetData();
 if(!x.byId[fu.site])fu.site=fleet.destination;
 const body=param==='construction'?constructionView():param==='wing'?wingView():param==='sites'?fleetSites(x):param==='dispatch'?fleetDispatch(x):param==='shift'?shiftOverview():param==='roadmap'?fleetRoadmap(x):fleetOverview(x);
 return fleetHeading()+body;
}
function basketSelect(){
 return select('Output order','fleetScenario',[['','Custom order'],...entries(D.scenarios).map(([key,[label]])=>[key,label])],fu.scenario);
}
function modeSelect(){
 return select('Source inputs','fleetMode',[['ore','From raw feedstock'],['refined','From refined inputs']],fu.config.mode||'refined');
}
function fleetMode(){
 return `<div class="tabs">${act('fleetPass:first','First delivery',fu.pass==='first'?'on':'')}${act('fleetPass:repeat','Repeat order',fu.pass==='repeat'?'on':'')}</div>`;
}
function fleetIssue(x){
 if(!x.p)return tip(esc(x.error||'Add one or more products to this order.')+' '+link('fleet/dispatch','Edit the order →'),'warn');
 const p=x.p;
 return reportErrors(p.errors)+join(p.issues.slice(0,8),i=>tip([i.site?sitename(i.site):'',i.from?sitename(i.from)+' → '+sitename(i.to):'',i.id?item(i.id):'',i.recipe?recipe(i.recipe):'',esc(i.reason)].filter(Boolean).join(' · '),'bad'))+
 (p.issues.length>8?tip((p.issues.length-8)+' more issues in the transfer list.','warn'):'')+
 (p.errors.length?tip('Only installed, enabled lines count here. Add or restore a working producer, supply the component directly, or '+act('toPlanner','plan the prerequisite build','mini')+'.','warn'):'');
}
function fleetStats(x){
 const p=x.p,repeat=x.plan?.repeat;
 const peak=p?.bottleneck;
 const bottleneck=peak?(peak.kind==='transport'?sitename(peak.site):nm(peak.id)):'—';
 return `<div class="stats">
 ${stat(fu.pass==='first'?'First delivery':'Repeat delivery',time(p?.delivery),p?.status==='blocked'?'Blocked':fu.pass==='first'?'With entered stock':'Starting empty')}
 ${stat('Freight work',time(p?.haulSeconds),p?.comparison?p.comparison.trips+' trips · '+p.routes.length+' routes':'Check transfers')}
 ${stat('Busiest service',bottleneck,peak?(peak.kind==='transport'?'Transport':sitename(peak.site)):'Check requirements','warn')}
 ${stat('Repeat ceiling',repeat?.ceiling?num(repeat.ceiling,2)+' / h':'—','Orders per hour · no carryover')}
 </div>`;
}
function compactName(s,n=20){return esc(s.length>n?s.slice(0,n-1)+'…':s);}
function siteArt(s){
 const path=s.stationary?'M5 31h30V18H5zM9 18V9h6v9m7 0V5h7v13M10 25h4m4 0h4m4 0h4M3 35h34':
  'M20 3 32 30l-12-5-12 5L20 3zm0 1v21M13 32l-2 5m16-5 2 5M20 29v5';
 return `<path d="${path}" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round" fill="none"/>`;
}
function routeMap(x){
 const p=x.p,routes=p?.routes||[];
 const involved=new Set([fleet.destination,...(p?.steps||[]).map(j=>j.site),...routes.flatMap(r=>[r.from,r.to])]);
 const marked=x.sites.filter(s=>involved.has(s.id));
 const rank={};
 // Arrange by first dispatch and receipt. A return leg uses a separate path.
 for(const s of marked)rank[s.id]=0;
 const visited=new Set();
 const visit=id=>{
   if(visited.has(id))return;
   visited.add(id);
   for(const edge of routes.filter(t=>t.to===id)){
     visit(edge.from);rank[id]=Math.max(rank[id],rank[edge.from]+1);
   }
 };
 visit(fleet.destination);
 for(const t of marked)visit(t.id);
 const ordered=[...new Set(vals(rank))].sort((a,b)=>a-b);
 const cols=ordered.map(r=>marked.filter(s=>rank[s.id]===r));
 const coord={};const w=Math.max(754,cols.length*210),h=Math.max(280,Math.max(...cols.map(c=>c.length))*121+52);
 for(const [i,col] of cols.entries())for(const [j,s] of col.entries())
   coord[s.id]=[(i+.5)*w/cols.length,(j+.5)*(h-30)/col.length+15];
 const links=join(routes,(r,i)=>{
   const [x1,y1]=coord[r.from],[x2,y2]=coord[r.to],s=x1<x2?1:-1;
   const a=x1+82*s,b=x2-86*s,mid=(a+b)/2;
   const long=Math.abs(x1-x2)>w/cols.length*1.5;
   const color=r.blocked?'red':r.local?'aqua':'orange';
   const top=y1<=h/2,sign=top?-1:1,extreme=top?-12:h+12;
   const curve=long?`M${x1} ${y1+sign*38} C${x1} ${extreme},${x2} ${extreme},${x2} ${y2+41*sign}`:
     `M${a} ${y1} C${mid} ${y1},${mid} ${y2},${b} ${y2}`;
   return `<g><title>${sitename(r.from)} → ${sitename(r.to)} · ${r.trips} trips</title>
     <path d="${curve}" stroke="var(--${color})" marker-end="url(#${color})" stroke-width="2" fill="none" ${r.local?'':'stroke-dasharray="5 4"'}/>
     ${!long&&Math.abs(y1-y2)<12?`<text class="route-count" text-anchor="middle" x="${mid}" y="${y1-9}">${r.trips}</text>`:''}</g>`;
 });
 const nodes=join(marked,s=>{
   const [cx,cy]=coord[s.id],selected=fu.site===s.id;
   const label=s.id===fleet.destination?'RECEIVER':s.stationary===null?'CUSTOM':s.stationary?'ANCHORED':'VESSEL';
   const work=p?.steps.filter(j=>j.site===s.id).reduce((n,j)=>n+j.jobs,0)||0;
   return `<g transform="translate(${cx-81} ${cy-38})" class="site-node ${selected?'selected':''} ${s.online?'':'disabled'}" tabindex="0" role="button" aria-label="Inspect ${esc(s.name)}" data-action="focusSite:${s.id}">
    <title>${esc(s.name)} · ${esc(crew(s))}</title>
    <rect width="162" height="76" rx="8" fill="#162633" stroke="#496579"/>
    <g transform="translate(9 16) scale(.87)">${siteArt(s)}</g>
    <text x="49" y="19" class="site-tag">${s.online?label:'OFFLINE'}</text>
    <text x="49" y="39" class="site-title">${compactName(s.name,14)}</text>
    <text x="49" y="59" class="site-loc">${work?work+(work===1?' job':' jobs'):compactName(zoneName(s.zone),17)}</text></g>`;
 });
 const defs=join(['aqua','orange','red'],c=>`<marker id="${c}" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0 6 3 0 6Z" fill="var(--${c})"/></marker>`);
 const carriers=p?.carriers?.length?p.carriers.map(c=>c.site):[fleet.carrier];
 const idle=x.sites.filter(s=>!involved.has(s.id)&&!carriers.includes(s.id));
 return `<section class="panel flush">
 <div class="spread pad-sm"><h3>Order routes</h3><div class="row muted"><span class="good"><i class="dot"></i> Local</span><span class="warn"><i class="dot"></i> Between locations</span></div></div>
 <div class="network-scroll scroll">
 <svg width="100%" viewBox="0 0 ${w} ${h}" style="min-width:${w*.84}px" aria-label="Assembly routes for this order"><defs>${defs}</defs>${links}${nodes}</svg>
 </div>
 <div class="pad-sm spread"><div>${icon('builds',17)} ${carriers.length>1?'Carriers':'Carrier'} · ${join(carriers,id=>act('focusSite:'+id,sitename(id),'site-link')+' <small>'+num(x.byId[id].cargo,1)+' m³ general</small>',' · ')}</div>${link('fleet/dispatch','See handoffs →')}</div>
 ${idle.length?`<div class="pad-sm rule stack tight"><div class="caption">Other assemblies</div><div class="chips">${join(idle,s=>act('focusSite:'+s.id,sectorIcon(s,13)+esc(s.name),'chip '+(fu.site===s.id?'on':'')))}</div></div>`:''}
 </section>`;
}
function sitePanel(x){
 const s=x.byId[fu.site],b=s.screen;
 const duty=x.p?.work.filter(w=>w.site===s.id)||[];
 const design=s.role==='custom'?null:A.design(s.role,s.level);
 return `<section class="panel stack site-panel">
 <div class="spread">${tag(esc(zoneName(s.zone)))}${tag(s.online?'Available':'Offline',s.online?'good':'warn')}</div>
 <div><h2>${esc(s.name)}</h2><p>${esc(crew(s))}${design?' · '+design.tier:''}</p></div>
 <p>${design?esc(design.description):'Entered capabilities. Verify the physical layout separately.'}</p>
 <div class="stack tight rule">
 ${join(keys(s.facilities).filter(i=>s.facilities[i]),i=>`<div class="spread">${item(i)}<b class="mono">×${s.facilities[i]}</b></div>`)}
 <div class="spread"><span class="muted">General cargo</span><b>${num(s.cargo,1)} m³</b></div>
 ${b?`<div class="spread"><span class="muted">Known power margin</span><b class="good">${num(b.margin,2)} MW</b></div>
 <div class="spread"><span class="muted">Peak load · empty</span><b>${pc(b.load)}</b></div>${meter(b.load,b.load>.85?'warn':'')}
 <small>Reference layout only${s.custom?' · manual overrides excluded':''}</small>`:''}
 ${duty.length?`<div class="spread"><span class="muted">Machine work</span><b>${time(duty.reduce((v,t)=>v+t.work,0))}</b></div>`:''}
 </div>
 <div class="stack tight">${chooseSite(s.id,'Edit equipment & stock →')}
 ${design?link('builds/'+s.role+'/'+s.level,'Inspect layout','btn mini'):''}</div></section>`;
}
function fleetOverview(x){
 const p=x.p;
 const fixed=x.sites.filter(s=>s.stationary).length,mobile=x.sites.filter(s=>s.stationary===false).length;
 const compare=p?.comparison,carriage=p?.bottleneck?.kind==='transport';
 return `<div class="stack">
 <div class="fleet-controls">${basketSelect()}${modeSelect()}${select('Deliver to','fleet:destination',siteOptions(),fleet.destination)}
 ${link('fleet/dispatch','Edit order '+icon('arrow',16),'btn')}</div>
 <div class="spread"><span>${fixed} anchored · ${mobile} mobile${x.sites.length>fixed+mobile?' · '+(x.sites.length-fixed-mobile)+' custom':''} · ${x.products.length} / 192 direct products</span>
 ${fleetMode()}</div>
 ${fleetIssue(x)}${fleetStats(x)}
 ${p?.arrivals.length?`<div class="spread"><span class="muted">${tag('Supply needed','warn')} ${p.arrivals.length} inputs still to source. Delivery times start after acquisition.</span>${link('fleet/dispatch','See shopping list →')}</div>`:''}
 <div class="withside">${routeMap(x)}${sitePanel(x)}</div>
 ${coveragePanel(keys(x.providers))}
 <div class="cols"><section class="panel stack tight">
 <div class="caption warn">Where to expand</div>
 <h3>${p?.issues.length||p?.errors.length?'Restore the missing service first':carriage?'Test the haul before adding a machine':'Check the busiest production lane'}</h3>
 <p>${carriage?'Stage ore by destination, shorten transfer cycles or increase usable freight space. Keep refining at the receiving end when raw loads dominate.':'Check each producer and its feedstock. A larger run cap saves handoffs. Another staffed line can do work in parallel.'}</p>
 ${compare?`<p>${fleet.staged?'Staged':'Separate'} inputs use <b>${compare.trips} trips</b> across ${time(compare.haul)}. The other policy uses ${compare.alternateTrips} trips across ${time(compare.alternateHaul)}.</p>`:''}
 ${link('fleet/roadmap','View expansion path →')}${link('fleet/shift','Schedule deliveries to several sites →')}</section>
 <section class="panel stack tight"><div class="caption good">Model assumptions</div>
 <p>${p?.carriers.length>1?p.carriers.length+' carriers require separate operators.':'One default carrier.'} Trip defaults are ${time(fleet.localSeconds)} local and ${time(fleet.remoteSeconds)} across locations. Change individual routes in Delivery plan. Separate assemblies have independent grids and inventories.</p>
 <p>${p?.arrivals.length?num(p.arrivals.length)+' input types require outside supply. ':''}The clock starts after acquisition. Verify power, transfer access, free space and actual grades.</p>
 ${link('fleet/sites','Set up your fleet →')}</section></div>
 </div>`;
}

function siteList(x){
 const groups=[[true,'Anchored sites'],[false,'Field vessels'],[null,'Custom assemblies']];
 return `<section class="panel stack">
  ${sectionTitle('Roster',act('newSite',icon('plus',15)+' Add','mini'))}
  ${join(groups,([type,label])=>{
    const group=x.sites.filter(s=>s.stationary===type);
    return group.length?`<div class="stack tight"><div class="caption">${label}</div>${join(group,s=>act('focusSite:'+s.id,`<span>${esc(s.name)}<small>${esc(zoneName(s.zone))} · ${s.online?'Online':'Offline'}</small></span>${sectorIcon(s)}`,'roster-row wide '+(s.id===fu.site?'on':'')))}</div>`:'';
  })}
  ${act('profileSite','Add from My assembly','mini')}${act('ownNetwork','Start with my assembly','mini')}
 </section>`;
}
function flag(label,field,checked){
 return `<label class="check"><input type="checkbox" data-field="${field}" ${checked?'checked':''}>${label}</label>`;
}
function textBox(label,field,value,max=64){
 return `<label class="field">${label}<input maxlength="${max}" data-field="${field}" value="${esc(value)}" autocomplete="off"></label>`;
}
function siteInventory(s){
 const rows=keys(s.stock).sort(byName).map(i=>[item(i,true),unitBox(i,'siteStock',s.stock[i]),unitBox(i,'siteReserve',s.reserve[i]||0),
   quant(i,s.available[i]||0),act('dropSupply:'+i,icon('close',15),'flat','aria-label="Remove '+nm(i)+'"')]);
 return `<section class="panel stack">
 ${sectionTitle('Loose stock at '+esc(s.name),act('siteAdd',icon('plus',15)+' Add supply','mini'))}
 <p>Only online sites open for dispatch contribute stock. Reserve amounts stay here. This is a planning copy. Calculating an order leaves counts unchanged.</p>
 ${rows.length?table(['Type','Have','Reserve','Allocatable',''],rows):tip('No loose inventory entered here. The order will flag missing goods as external supply.')}
 <small>Use kg for continuous materials and units for discrete goods. Separate incompatible grades into different plans. One sample per type applies across the network.</small>
 </section>`;
}
function fleetSites(x){
 const s=x.byId[fu.site],b=s.screen,manual=fleet.sites.find(t=>t.id===s.id);
 const levels=D.designs.filter(t=>t.role===s.role);
 const label=esc(zoneName(s.zone));
 const inputs=`<div class="cols">${textBox('Assembly name','siteName',s.name)}
 ${select('Location','siteZone',[...entries(zones),...[...new Set(fleet.sites.map(t=>t.zone))].filter(z=>!Object.hasOwn(zones,z)).map(z=>[z,z]),['+','New location…']],s.zone)}</div>
 <div class="actions">${flag('Equipment online','siteCheck:online',s.online)}${flag('Release goods','siteCheck:send',s.send)}${flag('Receive goods','siteCheck:receive',s.receive)}${s.role==='custom'?flag('Anchored site','siteCheck:stationary',s.stationary):''}</div>`;
 return `<div class="plan-grid">${siteList(x)}
 <div class="stack">
 <section class="panel stack">
 <div class="spread"><div><div class="overline">${label} / ${esc(s.id)}</div><h2>${esc(s.name)}</h2></div>
 <div class="actions">${act('duplicateSite','Duplicate fit','mini')}${act('removeSite','Remove','mini',fleet.sites.length<2?'disabled':'')}</div></div>
 ${inputs}
 ${s.role!=='custom'?`<div class="rule stack tight"><div class="spread"><h3>${esc(crew(s))}</h3>${link('builds/'+s.role+'/'+s.level,'View fit →')}</div>
 ${select('Installed reference layout','siteLevel',levels.map(t=>[t.level,t.tier+' · '+t.modules.length+' modules']),s.level)}
 <p>${esc(levels[s.level].test)}</p>
 <small>Changing stage immediately assumes the entire new layout. Plan additions before changing a stage in your working setup.</small>
 ${s.level<3?act('siteUpgrade','Price next stage · '+levels[s.level+1].tier,'mini'):''}</div>`:
 tip('Custom capability record. Power and load remain unknown. Verify both on the actual assembly.')}
 </section>
 ${siteInventory(s)}
 <section class="panel stack">
 <div class="spread"><h2>Operating capacity</h2>${s.custom&&s.role!=='custom'?act('restoreSite','Use design defaults','mini'):''}</div>
 <div class="stats">${stat('General cargo',num(s.cargo,1)+' m³',s.bays.length+' bays')+stat('Largest bay',num(s.maxBay,1)+' m³','For one packed unit')+
 (b?stat('Ore hold',num(b.ore,1)+' m³','Dedicated')+stat('Crude hold',num(b.crude,1)+' m³','Dedicated'):'')}</div>
 ${textBox('Free general bay volumes · m³ separated by commas','siteBays',s.bays.join(', '),2000)}
 <div class="grid">${join(E.facilities,f=>number(nm(f.id),'siteMachine:'+f.id,s.facilities[f.id]||0,0,1,1000))}</div>
 ${s.custom?tip('Manual counts apply to routing. Physical fit and power figures are for the reference layout and exclude those edits.','warn'):''}
 <small>Keep specialty holds and protected exchange goods separate. The carrier model counts only general bays. Confirm transfer rules and remaining space before loading.</small>
 </section>
 ${b?panel('Local power & load',`<div class="stack"><div class="stats">
 ${stat('Generation',num(b.rated,2)+' MW','Rated')+stat('Known demand',num(b.rated-b.margin,2)+' MW','Including estimated anchor')+
 stat('Restart ceiling',num(b.starved,2)+' MW','Without fuel')+stat('Peak load',pc(b.load),'Reference, empty')}</div>
 <p>${s.stationary?'Anchor allowance '+num(b.anchor,2)+' MW. ':''}This assembly must carry its own draw. Check restart fuel, heat, charging, actual holding power, shield state and docking rights before relying on it.</p>
 ${link('builds/'+s.role+'/'+s.level,'Check the physical layout and assumptions →')}</div>`):''}
 ${link('fleet/dispatch','Plan a delivery '+icon('arrow',16),'btn primary')}
 </div></div>`;
}
function routeOptions(){
 return `<section class="panel stack">
 <div class="spread"><h2>Order</h2>${act('fleetClear','Clear','mini')}</div>
 ${basketSelect()}
 ${fu.scenario?`<p>${esc(D.scenarios[fu.scenario][3])}</p>`:''}
 <div class="basket scroll">${join(keys(fu.targets),i=>`<div class="listrow"><div class="grow">${item(i)}<small>${I[i].kind==='continuous'?'kg':'units'}</small></div>${unitBox(i,'fleetTarget',fu.targets[i])}${act('fleetDrop:'+i,icon('close',15),'flat','aria-label="Remove '+nm(i)+'"')}</div>`)}</div>
 ${act('fleetAdd',icon('plus',15)+' Add product','wide')}
 ${modeSelect()}
 ${select('Deliver to','fleet:destination',siteOptions(),fleet.destination)}
 <div class="rule stack tight"><h3>External input origins</h3>
 ${join([['source','General supplies'],['ore','Mined rock'],['crude','Crude Matter']],([k,label])=>select(label,'fleet:'+k,siteOptions(),fleet[k]))}
 <small>Staging points for missing inputs. Access to a source vessel does not establish its yield or cargo stock.</small></div>
 <div class="rule stack tight"><h3>Transfer settings</h3>
 ${select('Default carrier','fleet:carrier',siteOptions(),fleet.carrier)}
 ${number('Local trip · seconds','fleet:localSeconds',fleet.localSeconds,0,1,864000)}
 ${number('Cross-location trip · seconds','fleet:remoteSeconds',fleet.remoteSeconds,0,1,864000)}
 ${number('Handoff per machine job · s','fleetOverhead',fu.config.overhead||0,0,1,86400)}
 ${flag('Stage ready loads together','fleet:staged',fleet.staged)}
 <small>Use one carrier for solo runs. Assign extra vehicles per route under Freight by route. Allow for loading, travel, docking, return and collection.</small></div>
 ${link('fleet/sites','Manage stock and bays →')}
 ${act('toPlanner','Test a single factory','mini')}
 </section>`;
}
function stockRows(map){
 return table(['Material','Quantity'],keys(map).sort(byName).map(id=>[item(id),quant(id,map[id])]));
}
function haulSettings(r){
 const pair=r.from+'>'+r.to;
 const controls=select('Carrier','routeShip:'+r.from+':'+r.to,[['','Default · '+fleet.sites.find(s=>s.id===fleet.carrier).name],...siteOptions()],fleet.haulers[pair]||'');
 return `<div class="cols">${controls}
 ${number('Seconds per round trip','routeTime:'+r.from+':'+r.to,r.roundTrip,0,1,864000)}</div>
 <div class="spread"><small>${pair in fleet.tripSeconds?'Time fixed for this route':'Uses the location default'} · ${r.local?'Local':'Cross-location'}</small>
 ${act('resetRoute:'+r.from+':'+r.to,'Use defaults','mini',pair in fleet.tripSeconds||pair in fleet.haulers?'':'disabled')}</div>`;
}
function routeRules(){
 const pairs=[...new Set([...Object.keys(fleet.haulers),...Object.keys(fleet.tripSeconds)])];
 if(!pairs.length)return '';
 return details('Custom routes · '+pairs.length,join(pairs,pair=>{
   const [a,b]=pair.split('>');
   return `<div class="listrow"><div class="grow">${sitename(a)} → ${sitename(b)}<small>${sitename(fleet.haulers[pair]||fleet.carrier)} · ${pair in fleet.tripSeconds?time(fleet.tripSeconds[pair]):'Default time'}</small></div>${act('resetRoute:'+a+':'+b,'Use defaults','mini')}</div>`;
 }));
}
function movementList(p){
 return p.routes.length?`<div class="stack tight">
 ${table(['Carrier','Routes','Trips','Work'],p.carriers.map(c=>[chooseSite(c.site),c.routes,c.trips,time(c.work)]))}
 <p>Expand a route to set a carrier or time. Trips on the same vessel run in sequence. Separate vessels require separate operators. Verify loading, free bays and positioning.</p>
 ${join(p.routes,r=>details(`<span class="${r.blocked?'bad':''}">${sitename(r.from)} → ${sitename(r.to)} · ${r.blocked?'Blocked':r.trips+' trips'} · ${num(r.volume,2)} m³</span>`,
    `<div class="stack tight">${haulSettings(r)}${stockRows(r.types)}
    <p>${r.local?'Same location':'Cross-location'} · ${time(r.seconds)} · ${r.handoffs} allocations</p>
    ${act('blockRoute:'+r.from+':'+r.to,fleet.blocked.some(([x,y])=>x===r.from&&y===r.to)?'Restore this route':'Simulate route loss','mini')}</div>`))}
 ${details('Dispatch manifest · '+p.shipments.length,
   table(['Trip group','Carrier','Pickup → drop','Goods','Trips','Window'],p.shipments.map(m=>[m.index,sitename(m.carrier),
     sitename(m.from)+' → '+sitename(m.to),join(keys(m.types),id=>item(id)+' × '+num(m.types[id],4),'<br>'),
     m.blocked?tag('Blocked','bad'):m.trips,time(m.start)+' – '+time(m.end)])))}
 </div>`:'<p>No inter-assembly movement listed for this pass.</p>';
}
function workList(x){
 const p=x.p;
 const rids=[...new Set([...p.steps.map(s=>s.recipe),...keys(fleet.assign)])];
 return `<div class="stack">
 ${p.work.length?table(['Site','Facility','Copies','Work','Work / copy'],p.work.map(w=>[chooseSite(w.site),item(w.id),w.machines,time(w.work),time(w.work/w.machines)])):'<p>No production work.</p>'}
 ${rids.length?details('Assign a recipe to a specific site',`<div class="cols">${join(rids,r=>{
   const choices=x.sites.filter(s=>keys(R[r].facilities).some(f=>s.facilities[f]>0)||fleet.assign[r]===s.id);
   return select('Job '+r+' · '+esc(R[r].label),'assign:'+r,[['','Automatic'],...choices.map(s=>[s.id,s.name+(s.online?'':' · offline')])],fleet.assign[r]||'');
 })}</div>`):''}
 ${details('Job order · '+p.steps.length+' steps',join(p.steps,j=>details(esc(j.ordinal+' · '+E.name(j.product)+' · ')+sitename(j.site)+' · '+time(j.start)+' – '+time(j.end),
  `<div class="stack tight"><p>${item(j.facility)} · ${recipe(j.recipe)} · ${num(j.runs)} runs · ${j.jobs} jobs</p>
  ${table(['Input','Quantity'],j.inputs.map(x=>[item(x.id),quant(x.id,x.n)]))}
  ${table(['Output','Quantity'],j.outputs.map(x=>[item(x.id),quant(x.id,x.n)]))}
  ${table(['Lane','Runs','Jobs','Start','End'],j.split.map(l=>[l.lane,l.runs,l.jobs,time(l.start),time(l.end)]))}
  </div>`)))}
 </div>`;
}
function siteBalances(p){
 const groups=[['Initial stock used',p.provided],['Original stock left',p.remaining],['Surplus from jobs',p.produced]];
 return join(groups,([name,map])=>{
   const rows=entries(map).filter(([,vals])=>keys(vals).length);
   return rows.length?details(name+' · '+rows.length+' locations',join(rows,([site,values])=>`<h3>${sitename(site)}</h3>${stockRows(values)}`)):'';
 });
}
function fleetDispatch(x){
 const p=x.p;
 const comparison=p?.comparison;
 const counts=siteBalances(p||{provided:{},remaining:{},produced:{}});
 return `<div class="plan-grid">${routeOptions()}
 <div class="stack">
 <div class="spread">${fleetMode()}${act('exportDispatch',icon('save',15)+' Export delivery plan','mini',p?'':'disabled')}</div>
 ${fleetIssue(x)}
 ${fleet.blocked.length?panel('Closed connections',join(fleet.blocked,([a,b])=>`<div class="listrow"><span class="grow">${sitename(a)} → ${sitename(b)}</span>${act('blockRoute:'+a+':'+b,'Reopen','mini')}</div>`)):''}
 ${p?`${fleetStats(x)}
 <p>${fu.pass==='first'?'Starting stock is allocated once.':'A new order from empty stock with the same installed lines. No leftovers or initial stock are reused.'} No new machines are installed in this mode.</p>
 ${comparison?panel('Transport comparison',`<div class="stack">
 ${table(['Method','Trips','Freight time','Delivered'],[
  [fleet.staged?'Staged':'Separate',comparison.trips,time(comparison.haul),time(comparison.delivery)],
  [fleet.staged?'Separate':'Staged',comparison.alternateTrips,time(comparison.alternateHaul),time(comparison.alternateDelivery)]])}
 ${act('switchStaging',fleet.staged?'Use separate trips':'Stage ready goods','mini')}
 <small>Staging groups available inputs for each route. Manufactured goods wait for their producing step. Verify local storage before staging. Full-load estimates assume the stated free bays.</small></div>`):''}
 ${expansionTests(x)}
 ${panel('Source before dispatch',p.arrivals.length?table(['Stage at','Input','Quantity','Evidence'],p.arrivals.map(t=>[chooseSite(t.site),item(t.id),quant(t.id,t.quantity),
 link('item/'+t.id,I[t.id].sources.length?'Source leads →':'Check supply →')])):'<p>Check the inventory allocations and any failed gates.</p>')}
 ${panel('Freight by route',routeRules()+movementList(p))}
 ${panel('Production by assembly',workList(x))}
 ${counts?panel('Inventory after delivery',counts):''}
 ${panel('Assumptions',join([...p.warnings,x.plan.assumption],v=>`<p>${esc(v)}</p>`))}
 `:panel('Choose a delivery order','<p>Use the example menu or add individual products to build your own order. The network draws only from already installed equipment.</p>')}
 </div></div>`;
}


function fleetRoadmap(x){
 const risk=S.report({providers:x.providers});
 const current=FL.phases.findIndex(p=>p.key===fleet.preset);
 const s=x.byId[fu.site],manual=s.role==='custom';
 const next=manual?A.design(fu.upgradeRole||'mining',fu.upgradeLevel??2):s.level<3?A.design(s.role,s.level+1):null;
 const change=next?FL.upgrade(fleet.sites.find(a=>a.id===s.id),next.role,next.level):null;
 return `<div class="stack">
 <div class="spread"><div><h2>From workshop to distributed industry</h2>
 <p>Choose the smallest setup that keeps your missions supplied. The four examples are independent starting points. No fixed sequence is required.</p></div></div>
 <div class="actions">${link('fleet/construction','Build a network step by step '+icon('arrow',16),'btn primary')}${link('fleet/wing','Inspect the starter extension →')}</div>
 ${coveragePanel(keys(x.providers))}
 <div class="cols">${join(FL.phases,(phase,i)=>{
    const net=FL.preset(phase.key),model=FL.inspect(net);
    const fixed=model.sites.filter(s=>s.stationary).length;
    return `<div class="panel stack ${i===current?'highlight':''}">
    <div class="spread"><div class="overline">0${i+1} / ${esc(phase.label)}</div>${tag(model.products.length+' direct products')}</div>
    <h2>${esc(phase.title)}</h2><p>${esc(phase.advice)}</p>
    <div class="chips">${join(model.sites,t=>link('builds/'+t.role+'/'+t.level,sectorIcon(t,14)+esc(t.name),'chip'))}</div>
    <small>${fixed} anchored sites · ${model.sites.length-fixed} field vessels</small>${tip('<b>Prove it.</b> '+esc(phase.test),'good')}
    ${act('loadNetwork:'+phase.key,'Try '+esc(phase.label.toLowerCase())+' example '+icon('arrow',15),'wide')}
    </div>`;
  })}</div>
  <section class="panel stack">
   ${sectionTitle('Upgrade one assembly',link('fleet/sites','Edit roster →'))}
   ${select('Current layout','siteFocus',siteOptions(),fu.site)}
   ${manual?`<div class="cols">${select('Proposed purpose','newRole',FL.roles.map(k=>[k,A.design(k,0).title]),next.role)}
 ${select('Proposed stage','newLevel',D.designs.slice(0,4).map(x=>[x.level,x.tier]),next.level)}</div>`:''}
   ${next?`<h3>${esc(next.title)} / ${esc(next.tier)}</h3><p>${esc(next.test)}</p>
    <div class="stats">${stat('Potential reuse',change.matched+' / '+change.total,'Sections and equipment')+
    stat('Additions',vals(change.needed).reduce((n,v)=>n+v,0),'Before spare stock')+
    stat('Outside new fit',vals(change.spare).reduce((n,v)=>n+v,0),'Review before removal')}</div>
    ${details('Equipment changes',stockRows(change.needed)+`<h3>Outside this fit</h3>${stockRows(change.spare)}`)}
    <div class="actions">${act('siteUpgrade','Plan additions at the yard','primary',keys(change.needed).length?'':'disabled')}${link('builds/'+next.role+'/'+next.level,'View next layout →')}</div>
    <small>${esc(change.assumption)} Fit oversized sections at the yard after verifying installation access.</small>`:
    s?.role==='custom'?tip('Choose a reference design or use My assembly for a comparison against imported fitted counts.'):
    tip('This example is at its final stage. '+esc(A.design(s.role,s.level).finish),'good')}
   </section>
   ${expansionTests(x)}
  ${panel('Where a loss would hurt',`<div class="stack">
    <p>Direct loss counts missing final producers. The raw-input test also counts downstream losses with empty stores and all 38 outside inputs available. A lost shipment or grant can still interrupt delivery.</p>
    ${table(['Assembly','Direct loss','From raw inputs','Responsibilities','Simulation'],x.exposure.map(t=>[chooseSite(t.site),
      t.lost.length?details(String(t.lost.length)+' products',productList(t.lost)):'0',
      (risk.outage.find(o=>o.site===t.site)?.lost.length||0)+' / '+risk.possible.length,
      esc(t.roles.join(', ')||'—'),act('outage:'+t.site,'Test loss','mini')]))}
    ${link('supply/order','Test scarce materials and replacement machines →')}
    <small>The loss test runs on a temporary copy. Your saved roster stays in place.</small></div>`)}
   ${panel('A useful Cycle 8 finish line',`<div class="stack">
    <p>Return from an ore run and a separate rift run. Deliver a working engine, lenses and ammunition from your own chain. Confirm field repairs, Shell recovery, independent restart fuel and an alternate transfer path.</p>
    <p>If the same order succeeds three times while a patrol can stay deployed, measure the bottleneck. Expand storage when collections stall, transport when inputs wait, or machines when queues stay busy. Stop when the operation supports the missions you actually fly.</p>
    <div class="actions">${link('goals','Track milestones','btn')}${link('compare','Choose equipment →')}</div></div>`)}
  </div>`;
}


function expansionTests(x){
 if(!x.plan)return '';
 const key=fu.key+'@'+fu.hours;
 if(fu.ranksKey!==key){
   fu.ranks=FL.alternatives(fleet,fu.targets,fu.config,fu.hours||1);
   fu.ranksKey=key;
 }
 const r=fu.ranks;
 const labels={split:'Assign route',machine:'Add one',hold:'Add one hold',combine:'Move lanes',relocate:'Move site',handling:'Faster handling',staging:'Switch staging'};
 const change=v=>v==null?'—':v>0?'+'+time(v):v<0?'−'+time(-v):'0s';
 const gain=v=>v==null?'—':(v>0?'+':'')+num(v,3);
 return `<section class="panel stack">
 <div class="spread"><div><div class="overline">One change at a time</div><h2>What would speed this up?</h2></div>${number('Repeat window · hours','fleetHours',fu.hours||1,.01,'any',100000)}</div>
 <p>${esc(r.verdict)}</p>
 ${r.options.length?`<div class="stats">${stat('Repeat delivery',time(r.reference.delivery),'From empty stock')+stat('Your window',time(r.windowSeconds),'One complete order')+stat('Workload ceiling',num(r.reference.ceiling,2)+' / h','Before changes')}</div>
 ${table(['Test','Time saved','Orders / h change','New delivery'],r.options.map(o=>[
  details(esc(labels[o.kind])+' · '+sitename(o.site)+(o.id?' · '+nm(o.id):''),`<p>${esc(o.note)}</p>`),
  `<span class="num ${o.secondsSaved>0?'good':o.secondsSaved<0?'warn':''}">${change(o.secondsSaved)}</span>`,
  `<span class="num ${o.rateGain>0?'good':o.rateGain<0?'warn':''}">${gain(o.rateGain)}</span>`,
  time(o.alternative.delivery)]))}
 <small>${esc(r.assumption)} Expand a test for the assumption it changes. Negative savings mean a later delivery.</small>`:''}
 </section>`;
}
