'use strict';

function compareView(){
 if(param&&Object.hasOwn(A.groups,param)&&param!==state.group){
   state.group=param;state.sort='';state.order='';
 }
 const g=state.group,c=A.compare(g,state.sort,state.basis,state.order),col=c.columns.find(x=>x.key===c.sort);
 const known=c.rows.filter(r=>r.values[c.sort]!=null);
 const scale=Math.max(0,...known.map(r=>Math.abs(r.values[c.sort])));
 const lead=known.length?`<div class="leader">
 <div class="overline">${c.order==='min'?'Lowest':'Highest'} · ${esc(col.label)}</div>
 <h2>${join(c.leaders.slice(0,5),id=>item(id),' · ')}${c.leaders.length>5?' + '+(c.leaders.length-5):''}</h2>
 <div class="big">${num(known[0].values[c.sort],5)}</div><small>${c.leaders.length>1?'Tied across '+c.leaders.length+' types':'Among '+known.length+' measured types'}</small></div>`:
 tip('No comparable values for this basis. Try the manufactured blend or another column.','warn');
 const cols=c.columns.map(({label,key})=>act('sort:'+key,esc(label)+(c.sort===key?c.order==='min'?' ↑':' ↓':''),'sort '+(key===c.sort?'active':'')));
 const body=c.rows.map(r=>[item(r.id,true),...c.columns.map(({key})=>{
   const val=r.values[key],hi=key===c.sort&&c.leaders.includes(r.id);
   return `<span class="num ${hi?'good':''}">${num(val,5)}</span>${key===c.sort&&val!=null&&scale?meter(Math.abs(val)/scale,hi?'':'sub'):''}`;
 }),act('plan:'+r.id,'Plan','mini')]);
 const choices=entries(A.groups).map(([k,[name,ids]])=>[k,name+' · '+ids.length]);
 return title('Equipment / Comparisons','Compare gear','Choose a role, then sort any column to see the leaders and the trade-offs.',printButton)+scopeControls()+
 `<div class="stack"> <div class="tabs">${join(['power','engines','storage','weapons','lenses','sections','printers','processors','assemblers'],k=>link('compare/'+k,esc(A.groups[k][0]),k===g?'on':''))}</div>
 <div class="panel stack">
 <div class="three">${select('Compare group','group',choices,g)}
 ${select('Values','basis',[['blend','Manufactured reference blend'],['base','Base declarations only']],state.basis)}
 ${select('Sort direction','order',[['max','Largest first'],['min','Smallest first']],c.order)}</div>
 <div class="compare-intro">${lead}<div class="stack tight"><h3>How to choose</h3><p>${esc(c.advice)}</p>
 <small>Advice uses the reference blend. Check the chosen variant, fit and operating conditions. Empty cells mean no declaration for the basis. Preview range includes the first listed equipment factor.</small></div></div>
 ${table(['Type',...cols,''],body,'comparison')}
 <small>${state.basis==='blend'?'Each item uses a complete manufacturing chain at the default material points. Values include explicit base attributes where no variant bridge applies.':'Raw declarations omit properties that exist only after manufacturing.'} Column leaders apply to this group and selected metric only.</small>
 </div>
 ${tip('Open an item for key properties, compatible charges and sources. Use the '+link('lab','recovery comparison')+' to price alternative feedstocks.')}
 </div>`;
}

const recovery=createRecovery(D,E);
function labView(){
 const id=state.labId,amount=state.recoverAmount,plan=recovery.compare(id,amount);
 const fastest=plan.rows.find(x=>x.status!=='blocked');
 return title('Refinery / Sourcing','Compare recovery','Choose a material and compare the feedstock, time and coproducts for every source.',printButton)+
 `<div class="stack">
 <section class="panel stack">
 <div class="three">${select('Material','labId',itemOptions([...recovery.types]),id)}
 ${number(I[id].kind==='continuous'?'Target kg':'Target units','recoverAmount',amount,I[id].kind==='continuous'?0.0001:1,I[id].kind==='continuous'?0.0001:1,1e7)}
 <div class="actions">${act('exportLab','Export JSON','mini')}${link('supply/'+id,'Check supply →','btn mini')}</div></div>
 ${fastest?`<div class="stats">${stat('Source jobs',new Set(plan.rows.map(x=>x.recipe)).size)}
 ${stat('Fastest lane',time(fastest.seconds),nm(fastest.facility))}
 ${stat('Input at that rate',join(fastest.feed,x=>quant(x.id,x.quantity)),join(fastest.feed,x=>nm(x.id)))}
 ${stat('Recovered',quant(id,fastest.delivered),nm(id))}</div>`:''}
 <p>${esc(plan.assumption)}</p>
 ${table(['Job & producer','Input','Runs / jobs','Time','Recovered','Also keep',''],plan.rows.map(x=>[
 recipe(x.recipe)+'<small>'+item(x.facility)+'</small>',
 join(x.feed,f=>item(f.id)+'<small>'+quant(f.id,f.quantity)+'</small>'),
 num(x.runs)+' / '+num(x.jobs)+'<small>Cap '+num(x.cap)+'</small>',time(x.seconds),
 quant(id,x.delivered)+(x.estimated?'<small>Reference</small>':''),
 x.coproducts.length?details(x.coproducts.length+' coproducts',join(x.coproducts,y=>`<div>${item(y.id)} · ${quant(y.id,y.quantity)}</div>`)):'—',
 x.errors.length?reportErrors(x.errors):act('recoverPlan:'+x.recipe+':'+x.facility,'Plan','mini')]))}
 </section>
 ${tip('Plan pins the recipe and producer in My assembly. Your inventory can reduce the order. Check the available stack in the job preview, then use Fleet & deep safe to schedule transfers.')}
 </div>`;
}

function goalsView(){
 const groups=[...new Set(D.milestones.map(x=>x[0]))];
 return title('Cycle 08 / Objectives','Milestones','Use these field tests to decide where to stop. Mark a goal after you have demonstrated it.',printButton)+scopeControls()+
 `<div class="stack"><div class="panel stack tight"><div class="spread"><h3>Cycle readiness</h3><b>${user.done.length} / ${D.milestones.length}</b></div>
 ${meter(user.done.length/D.milestones.length)}<small>Personal checklist for a sandbox. Skip branches you have no use for. ${persistent?'Checks are saved in this browser.':'Export your profile to keep your checks.'}</small></div>
 ${join(groups,(g,n)=>panel('0'+(n+1)+' / '+g,join(D.milestones,([category,title,ids,test],i)=>{
  if(category!==g)return '';
  const ok=user.done.includes(i),seen=ids.filter(seenInSetup);
  return `<div class="listrow goal"><label class="check"><input type="checkbox" aria-label="${esc(title)}" data-field="goal:${i}" ${ok?'checked':''}></label>
  <div class="grow stack tight"><h3 class="${ok?'good':''}">${esc(title)}</h3><p>${esc(test)}</p>
  <div class="chips">${join(ids,id=>link('item/'+id,(seen.includes(id)?'✓ ':'')+nm(id),'chip'))}</div></div>
  ${act('milestone:'+i,'Plan items','mini')}</div>`;
 })))}
 ${tip('An item check means the selected setup lists stock or equipment for that type. Fleet examples are hypothetical. “Plan items” requests one of each unlisted type. Verify quantities for your mission.')}
 <div class="actions">${link('builds','Choose an endgame build','btn primary')}${act('scenario:basket','Test the hourly basket')}</div></div>`;
}

function profileList(field){
 const ids=keys(user[field]).sort(byName),fit=field==='fitted';
 return `<section class="panel stack">
 ${sectionTitle(fit?'Fitted equipment':'Loose inventory',act(fit?'addFit':'addStock',icon('plus',15)+' Add type','mini'))}
 <small>${fit?'Count sections and mounted equipment for upgrade comparisons. Set usable producers separately.':'Use units or kg. Plans draw from this inventory without altering it. Set grades inside planner assumptions.'}</small>
 <div class="scroll profile-list">${join(ids,i=>`<div class="listrow"><span class="grow">${item(i)}
 <small>${I[i].kind==='continuous'?'kg':'units'} · ${i}</small></span>
 ${unitBox(i,field,user[field][i])}${act('remove:'+field+':'+i,icon('close',15),'flat','aria-label="Remove '+nm(i)+'"')}</div>`)||'<p>No types listed.</p>'}</div></section>`;
}
function templateMenu(){
 const id=state.template||100,t=D.templates[id];
 const selected=A.template(id);
 const ordered=keys(D.templates);
 return `<section class="panel stack">
 <h2>Try a starting template</h2>
 <div class="spread"><div class="grow">${select('Inspect an authored layout','template',ordered.map(n=>[n,n+' · '+D.templates[n].name]),id)}</div>
 ${act('useTemplate','Use this fit','mini')}</div>
 <p>${t.sections.length} sections · ${t.modules.length} modules · ${join(keys(selected.facilities),i=>item(i)+' ×'+selected.facilities[i],', ')||'No fitted producers'}</p>
 <small>Templates are original example builds for specific roles. Loading it replaces the fitted counts and assumes the producers are available. Your inventory and checklist stay in place.</small>
 ${details('Inspect the module list',table(['Section','Module','Count'],t.sections.flatMap(s=>{
    const c={};for(const m of t.modules.filter(m=>m.section===s.section))c[m.type_id]=(c[m.type_id]||0)+1;
    return [[s.section,item(s.part),'Hull'],...keys(c).map(i=>[s.section,item(i),c[i]])];
 })))}
 <div class="rule"><h3>Test a module on template ${id}</h3></div>
 ${fitTool(F.template(id),'template')}
 </section>`;
}
function profileView(){
 const have=available(),coverage=new Set(have.flatMap(id=>E.unlocks(id).products));
 const gains=E.facilities.filter(f=>!have.includes(f.id)).map(f=>({...E.unlocks(f.id,have),path:E.routeTo(have,[f.id])})).filter(x=>x.path?.path.length===1)
 .sort((x,y)=>y.gained.length-x.gained.length);
 return title('Personal / Starting state','My assembly','Set what you can actually use. The default is a working Emergency Printer and Emergency Processor with empty stock.',act('importProfile','Import profile','primary'))+
 `<div class="stack">
 <div class="spread"><h2>${esc(user.label)}</h2><div class="actions">${act('exportProfile',icon('save',16)+' Export','mini')}${act('resetProfile','Reset profile','mini')}</div></div>
 ${!persistent?tip('Local storage unavailable. Export a profile before closing.','warn'):''}
 <div class="withside">
 <section class="panel stack"><h2>Available producers</h2><div class="grid">${join(E.facilities,f=>number(nm(f.id),'facilities:'+f.id,user.facilities[f.id]||0,0,1,1000))}</div>
 <small>Count usable machines, including any shared lines. Inventory equipment stays loose until installed. Changing the facility counts leaves your fit untouched.</small></section>
 <div class="stack">
 <div class="stat"><div class="caption">Direct coverage</div><strong>${coverage.size} / 192</strong>${meter(coverage.size/192)}<small>Equipment gates only</small></div>
 <section class="panel stack tight"><h3>Next facilities by access</h3>
 ${join(gains,x=>act('machineGo:'+x.id,nm(x.id)+' <span>+'+x.gained.length+'</span>','wide mini'))||'<p>'+(have.length===7?'Every machine is represented. Compare throughput next.':'Source an initial producer or check the settings.')+'</p>'}
 <small>Counts new products for facilities one step away.</small></section>
 </div></div>
 <div class="cols">${profileList('fitted')}${profileList('stock')}</div>
 <section class="panel stack"><div class="spread"><h3>Plan with other assemblies</h3>${act('profileSite','Copy to roster','mini')}</div>
 <p>${user.bays?'Last reported free general space · '+num(user.bays.reduce((a,b)=>a+b,0))+' m³ across '+user.bays.length+' eligible bays.':'No separate free-space report. Adjust cargo room in the fleet roster.'} Copy this profile only once per actual vessel.</p></section>
 ${templateMenu()}
 ${tip('Stored locally in this browser if supported. Import a saved profile or a fit or cargo report. Only counts, eligible free-space figures, checklist marks and a label stay in the profile. No connection to a running game.')}
 </div>`;
}

function evidenceView(){
 const ev=D.evidence,c=D.counts;
 return title('Reference / Cycle 08','Sources & limits','An unofficial, offline production guide. It cannot see your pilot, cargo or access rights.',printButton)+
 `<div class="stack">
 ${panel('What the planner covers',`<div class="stats">${stat('Planning items',c.items)}${stat('Products',c.products)}
 ${stat('Jobs',c.recipes)}${stat('Original builds',c.designs)}</div>
 <p>${c.facilities} producer types, ${c.links} producer links, ${c.inputs} input slots, ${num(c.candidates)} eligible input choices, ${c.outputs} outputs and ${c.external} external inputs. The index includes items that support manufacturing, fitting and sourcing.</p>
 <p>Cycle 8 reference <code>${esc(ev.snapshot)}</code>. Baseline ${ev.baseline}, compared with ${ev.compared}. Names use the baseline. Check the displayed IDs and the in-game preview after any update.</p>`)}
 ${panel('Before committing a build',`<div class="stack">
 ${tip('<b>Reference grades.</b> '+esc(ev.materials)+' Brine starts at parity 1 and non-locality 0.8. C-Salt starts at 0.9. Crude recovery uses age 85, texture 75 and band 50. Check your own stack.','warn')}
 <p>Durations are nominal seconds per run. The schedule adds your transfer times and any handoff overhead. Verify access, arrival times, collection, power, cooling, storage and simultaneous queues.</p>
 <p>Layouts check interior cells and estimate empty loads. Independently confirm exterior mounts, orientation, clearances, power and every link. Presets describe examples. They say nothing about your actual ship or crew.</p>
 <p>Profiles and networks use local browser storage where available. Export a backup before moving folders or clearing storage. Keep personal profiles out of public bug reports.</p></div>`)}
 ${panel('Local tools',`<p>From this folder, use Node.js 22 or newer for JSON results.</p>
 <pre>node progression status
node progression gates 97360
node progression compare lenses --sort p214
node progression shift --network examples/deep-safe.json --orders examples/orders.json --rank</pre>
 <div class="actions">${join([['README.md','Start here'],['docs/AGENT.md','Agent guide'],['docs/METHOD.md','Method'],['docs/PLAYBOOK.md','Playbook'],['docs/INDEX.md','Field index'],['schema/inputs.json','Input schema']],([href,name])=>`<a class="chip" href="${docLink(href)}" target="_blank" rel="noopener">${name}</a>`)}</div>`)}
 ${panel('Further reading',`<p>Official background on game mechanics. The numbers and layouts above are community planning estimates. These links open the web only when selected.</p>`+join(D.references,([label,href,desc])=>`<div class="listrow"><div class="grow"><a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a><small>${esc(desc)}</small></div>${tag('Web')}</div>`))}
 </div>`;
}

function manualView(){
 const index=Number.isInteger(+param)&&manualChapters[+param]?+param:0;
 const names=['Start here','Mission tests','Production access','Deep safe','Vessels','Gear choices','Factory output','Recovery'];
 const page=manualChapters[index];
 const actions=[['fleet/construction','Price an expansion'],['goals','Track my goals'],['tree','Open the tech tree'],['fleet/sites','Edit my roster'],['builds/mining/2','Inspect builds'],['compare','Compare gear'],['fleet/dispatch','Plan an order'],['fleet/roadmap','Test a loss']];
 const targets=[
   ['fleet/construction','I need a working yard','Start with the emergency pair, fit the larger machine and build the first dedicated sites.'],
   ['fleet/dispatch','My factory falls behind','Trace a shipment and compare extra machines, storage and transport.'],
   ['builds/explorer/2','I need a specialist vessel','Choose a role, inspect its layout and price additions across your network.'],
   ['compare/lenses','I want the best equipment','Compare a specific property on a matched material blend. Check the feed it needs.']
 ];
 return title('Cycle 08 / Field guide','Expansion playbook','Choose a mission, check the limiting service and set a stopping point.',printButton)+
 `<div class="stack">
 <div class="tabs">${join(names,(label,i)=>link('manual/'+i,label,index===i?'on':''))}</div>
 ${index===0?`<div class="cols">${join(targets,([href,label,desc])=>link(href,`<span class="spread"><b>${label}</b>${icon('arrow')}</span><small>${desc}</small>`,'panel decision'))}</div>`:''}
 <article class="panel reading">
 ${sectionTitle(esc(page.title),link(actions[index][0],actions[index][1]+' '+icon('arrow',15),'btn mini'))}
 ${page.body.replace(/href="((?:docs|examples)\/[^"]*)"/g,(_,path)=>'href="'+docLink(path)+'"')}
 </article>
 <div class="spread">${index?link('manual/'+(index-1),icon('left',14)+names[index-1],'btn mini'):link('evidence','Sources and limits')}
 ${index<names.length-1?link('manual/'+(index+1),names[index+1]+icon('arrow',15),'btn primary'):link('fleet','Return to fleet '+icon('arrow',15),'btn primary')}</div>
 </div>`;
}
