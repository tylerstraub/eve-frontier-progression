'use strict';

function plannerView(){
 const goals=state.target, cfg=getCfg(), scenario=D.scenarios[state.scenario];
 const top=title('Industry / Single site','Factory planner','Plan one shared workshop. For separate inventories and transport, use '+link('fleet','Fleet & deep safe')+'.',printButton);
 const trial=state.planSettings.stock||state.planSettings.facilities;
 const machines=keys(cfg.facilities).filter(id=>cfg.facilities[id]);
 const goalList=join(keys(goals),id=>`<div class="listrow"><span class="grow">${item(id)} <small>${I[id].kind==='continuous'?'kg':'units'}</small></span>
 ${unitBox(id,'target',goals[id])}${act('dropTarget:'+id,icon('close',15),'flat','aria-label="Remove '+nm(id)+'"')}</div>`);
 const settings=`<section class="panel stack">
 ${sectionTitle('Output basket',act('clearBasket','Clear','mini'))}
 ${select('Load an example','scenario',[['','Custom basket'],...entries(D.scenarios).map(([k,[label]])=>[k,label])],state.scenario)}
 ${scenario?`<p>${esc(scenario[3])}</p>`:''}
 ${goalList?`<div class="scroll basket">${goalList}</div>`:''}
 ${act('pickGoal',icon('plus',16)+' Add product','wide')}
 ${act('toFleet','Run this order across the fleet '+icon('arrow',15),'primary wide',keys(goals).length?'':'disabled')}
 <small>Fleet orders use installed sites and their own stocks. Single-site counts stay here.</small>
 <div class="rule stack tight">
 ${select('Trace ingredients to','mode',[['refined','Refined materials'],['ore','Ore, salvage and rifts']],cfg.mode||'refined')}
 ${select('Material preference','preference',[['balanced','Reference blend'],['inventory','Use available stock first'],['light','Lower density in volume slots']],cfg.profile||'balanced')}
 <label class="check"><input type="checkbox" data-field="bootstrap" ${cfg.bootstrap===false?'':'checked'}> Build missing producers</label>
 <label class="check"><input type="checkbox" data-field="install" ${cfg.install===false?'':'checked'}> Install machines in this basket</label>
 ${number('Handoff seconds per job','overhead',cfg.overhead||0,0,1,86400)}
 ${number('Target delivery window · hours','hours',state.hours,0.01,'any',1e6)}
 </div>
 <div class="rule stack tight"><div class="spread"><b>${trial?'Trial starting state':'Starting equipment'}</b>${link('profile','Edit profile')}</div>
 ${join(machines,f=>`<div class="spread">${item(f)}<span class="mono">×${cfg.facilities[f]}</span></div>`)||tip('No starting producers.','warn')}
 <span class="muted">${keys(cfg.stock).length} inventory types · ${keys(cfg.routes||{}).length} pinned sources · ${keys(cfg.choices||{}).length} slot choices</span>
 ${trial?tip('This plan overrides profile counts. '+act('resetTrial','Use my profile','mini'),'warn'):''}</div>
 ${act('loadConfig','Import plan / settings','mini')}
 <div class="actions">${act('resetSettings','Reset assumptions','mini')}${act('exportConfig',icon('save',15)+' Inputs','mini')}</div>
 </section>`;
 let body;
 try {
  if(!keys(goals).length) return top+`<div class="plan-grid">${settings}${panel('Choose a product',scenarioCards())}</div>`;
  const factory=E.factory(goals,cfg,state.hours),p=factory[state.view];
  const repeat=state.view==='steady';
  const startup=factory.startup;
  const controls=`<div class="spread"><div class="tabs">${act('pass:startup','First delivery',repeat?'':'on')}${act('pass:steady','Repeat production',repeat?'on':'')}</div>
   ${act('exportPlan',icon('save',16)+' Export plan','mini')}</div>`;
  const line=repeat?`<p>Uses the equipment installed during first delivery. Further outputs stay uninstalled. Repeats the basket from empty stock with the same settings. Surplus does not carry into the next batch.</p>`:
   `<p>Supplies are assumed ready at the start. Installation, transfer, heat and travel delays are excluded. Times include the entered handoff per job.</p>`;
  const risks=p.errors.length?reportErrors(p.errors):
   tip(p.jobs.length?(p.external.length?'Source the listed inputs, then check stack grades, space and live job previews.':'Your entered quantities cover the modeled inputs. Verify the variants in the preview.'):'No manufacturing steps required by this configuration. Inspect external requirements and stock.',p.external.length?'':'good');
  const comparison=factory.startup.errors.length||factory.steady.errors.length?tip('Capacity estimates are unavailable until both passes clear their producer and material checks.','warn'):factory.lines.length?`<div class="stack tight">
   <div class="stats">${stat('Bottleneck',nm(factory.lines[0].id),time(factory.lines[0].work)+' work per basket','warn')}
   ${stat('Capacity ceiling',num(factory.lotsPerHour,2)+(factory.lotsPerHour!=null?' / h':''),'baskets per hour · fixed assignment')}</div>
   ${table(['Facility','Busy + handoff','Load','Have','Need'],factory.lines.map(s=>[item(s.id),time(s.work),
     `<span class="mono ${s.utilization>1?'warn':'good'}">${pc(s.utilization)}</span>${meter(s.utilization,s.utilization>1?'warn':'')}`,
     s.machines,s.copiesNeeded]))}
   ${factory.unitsPerHour?details('Hourly output at the ceiling',table(['Item','Output / h'],keys(factory.unitsPerHour).map(id=>[item(id),factory.unitsPerHour[id]==null?'External':quant(id,factory.unitsPerHour[id])])),true):''}
   <small>Need is the minimum machine count for the assigned workload in ${num(state.hours)} h, before dependencies, supply gaps and power limits. Recheck the first-basket timeline.</small>
   ${factory.steady.errors.length?tip('Repeat plan has unresolved dependencies.','bad'):''}</div>`:'<p>No production workload.</p>';
  body=`<div class="stack">${controls}
   <div class="stats">${stat(p.errors.length?'Provisional time':'Elapsed time',time(p.duration),time(p.serial)+' machine time')}
   ${stat('Jobs',num(p.jobCount),p.jobs.length+' production steps')}
   ${stat('Supply types',p.external.length,keys(p.stockUsed).length+' drawn from stock',p.external.length?'warn':'good')}
   ${stat('Online draw',num(p.onlineMW)+' MW','Facilities only')}</div>
   ${risks}${line}
   ${p.errors.length?tip('Blocked plans use placeholder lines to show the remaining dependencies. Time, power and quantities are provisional.','warn'):''}
   ${!repeat&&p.built.length?panel('Install along the way',join(p.built,x=>`<div class="listrow">${glyph(x.id,36)}<div class="grow">${item(x.id)} ×${x.n}<small>${x.goal?'In basket':'Producer prerequisite'}</small></div><span class="num">${time(x.ready)}</span></div>`)):''}
   ${repeat?panel('Line capacity',comparison):''}
   ${panel('Supply bill',supplyBill(p,cfg))}
   ${panel('Production order',schedule(p))}
   ${panel('',details('Dependency tree · '+p.jobs.length+' production steps',treeButtons()+dependencyTree(p)))}
   ${!repeat?panel('Repeat capacity',comparison):''}
   ${panel('Choices & grade checks',assumptions(p,cfg))}
   ${panel('Power budget',`<p>Listed online demand is <b>${num(p.onlineMW)} MW</b>. The sum of known action terms adds <b>${num(p.knownActionMW)} MW</b> if all machines run at once. Add the rest of the Assembly and reserve charge.</p>
    ${p.unknownDraw.length?`<p>Missing action terms for ${join(p.unknownDraw,i=>item(i),', ')}. Leave room until measured.</p>`:''}
    ${table(['Machine','Count','Online MW','Action MW'],p.stations.map(x=>[item(x.id),x.n,num(x.online),num(x.active)]))}`)}
   </div>`;
 }catch(err){body=tip(esc(err.message),'bad');}
 return top+`<div class="plan-grid">${settings}${body}</div>`;
}

function scenarioCards(){
 return `<div class="grid">${join(entries(D.scenarios),([k,[label,,,note]])=>act('scenario:'+k,`<b>${esc(label)}</b><span>${esc(note)}</span>`,'scenario-card'))}</div>`;
}

function supplyBill(p,cfg) {
 const amounts=obj=>table(['Type','Quantity'],keys(obj).sort(byName).map(id=>[item(id),quant(id,obj[id])]));
 let supply=p.external.length?table(['Acquire','Quantity','Source options'],p.external.map(x=>{
  const id=x.id,i=I[id];
  const hasMap=i.sources.some(x=>['rock','mining','rift'].includes(x.kind));
  return [item(id),`<span class="num">${quant(id,x.quantity)}</span>`,
    x.routes.some(r=>r!==299)?`<div class="actions">${join(x.routes.filter(r=>r!==299).slice(0,3),r=>recipe(r),' · ')} ${act('trace:'+id,'Trace','mini')}</div>`:
    link('item/'+id,hasMap?'Mining leads →':'Check supply →',hasMap?'':'warn')];
 })):`<p>No additional input quantity under these assumptions.</p>`;
 const external=p.external.filter(x=>D.notes[x.id]&&!x.routes.length);
 return `<div class="stack">${supply}
 ${external.length?details('Supply notes · '+external.length,join(external,x=>`<p>${item(x.id)} — ${esc(D.notes[x.id])}</p>`),external.length<=3):''}
 ${keys(p.stockUsed).length?details('Allocated stock',amounts(p.stockUsed)):''}
 ${keys(p.surplus).length?details('Leftover products · '+keys(p.surplus).length,amounts(p.surplus)):''}
 ${act('stockBill','Add requirements to a trial inventory','mini')}</div>`;
}

function schedule(p) {
 if(!p.jobs.length)return '<p>No jobs in this pass.</p>';
 return `<div class="stack tight"><small>Each bar spans the assigned lanes. Expand a step for its inputs, yields and job splits.</small>${join(p.jobs,j=>{
  const o=j.outputs.find(x=>x.id===j.product);
  const rows=entries(j.inputs).map(([slot,x])=>[slot,item(x.id),quant(x.id,x.quantity),x.sources.map(y=>typeof y==='number'?'Step '+y:esc(y)).join(', ')]);
  const info=`<div class="stack tight pad-sm">${recipe(j.recipe,'Recipe '+j.recipe+' · '+esc(R[j.recipe].label))}
   ${table(['Slot','Consume','Amount','Supply'],rows)}
   ${table(['Output','Produced'],j.outputs.map(x=>[item(x.id),quant(x.id,x.quantity)]))}
   ${table(['Lane','Start','End','Runs','Job split'],j.split.map(x=>[x.lane,time(x.start),time(x.end),x.runs,
    [Math.floor(x.runs/j.cap)?Math.floor(x.runs/j.cap)+' × '+j.cap:'',x.runs%j.cap?'1 × '+(x.runs%j.cap):''].filter(Boolean).join(' + ')]))}
   ${keys(o.props).length?details('Reference output',table(['Property','Value'],keys(o.props).map(k=>[esc(D.properties[k].name),num(o.props[k],6)]))):''}</div>`;
  return `<details class="step"><summary><span class="mono muted">${String(j.ordinal).padStart(2,'0')}</span><span class="grow"><b>${nm(j.product)}</b><small>${nm(j.facility)} · ${num(j.runs)} runs / ${num(j.count)} jobs</small><span class="gantt"><i style="left:${100*j.start/p.duration}%;width:${100*(j.end-j.start)/p.duration}%"></i></span></span><span class="mono">${time(j.start)} → ${time(j.end)}</span></summary>${info}</details>`;
 })}</div>`;
}

function assumptions(p,cfg) {
 const jobs=[...new Set(p.jobs.map(j=>j.recipe))];
 const items=[...new Set([...p.external.map(x=>x.id),...p.jobs.flatMap(j=>[j.product,...vals(j.inputs).map(x=>x.id)])])].sort(byName);
 const routes=items.filter(i=>I[i].linked.length);
 const multi=jobs.filter(r=>keys(R[r].facilities).length>1);
 return `<div class="stack">
 <p>Choose inputs and check a stock grade against its slot. Density affects the amount drawn. Recovery yields and equipment properties stay at reference values.</p>
 ${join(p.warnings,w=>tip(esc(w),'warn'))}
 ${details('Material choices · '+keysByCount(p.selected),`<div class="cols">${join(entries(p.selected),([key,id])=>{
   const [r,s]=key.split(':'),slot=R[r].inputs.find(x=>x.slot===+s);
   return select('Job '+r+' · '+nm(R[r].outputs[0].type_id)+' · slot '+s,'material:'+key,
     [[0,'Automatic · '+E.name(id)],...keys(slot.choices).sort(byName).map(i=>[i,E.name(i)+' · '+slot.choices[i]+(I[i].published?'':' · unpublished')])],cfg.choices?.[key]||0);
 })}</div>`)}
 ${details('Supply routes · '+routes.length,`<div class="cols">${join(routes,id=>select(nm(id),'route:'+id,
   [['auto','Automatic'],[0,'Buy or supply directly'],...I[id].linked.filter(r=>r!==299).map(r=>[r,'#'+r+' '+R[r].label])],cfg.routes?.[id]??'auto'))}</div>`)}
 ${details('Machine assignments · '+multi.length,`<div class="cols">${join(multi,r=>select('Job '+r+' · '+esc(R[r].label),'producer:'+r,[[0,'Automatic'],...itemOptions(keys(R[r].facilities))],cfg.producers?.[r]||0))}</div>`)}
 ${details('External samples',join(items.filter(id=>p.external.some(x=>x.id===id)||p.stockUsed[id]),id=>{
   const ps=keys(I[id].input).filter(k=>I[id].bounds[k][0]!==I[id].bounds[k][1]),raw=E.raw(id,E.options(cfg));
   return ps.length?details(nm(id),`<div class="cols">${join(ps,k=>number(esc(D.properties[k].name)+' #'+k,'raw:'+id+':'+k,raw[k],I[id].bounds[k][0],'any',I[id].bounds[k][1]))}</div>`):'';
 }))}
 </div>`;
}
