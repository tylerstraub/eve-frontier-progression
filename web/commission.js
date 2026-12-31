'use strict';
const CM=createCommission(D,E,A,FL);
const cp={start:'field',goal:'shops',role:'refinery',level:2,refit:'',mode:'ore'};
let projectCache=null;
function constructionStart(){
 return cp.start==='current'?fleet:FL.preset(cp.start);
}
function constructionData(){
 const source=constructionStart();
 const settings={...cp,refit:cp.refit||undefined};
 if(cp.start==='current')Object.assign(settings,orderConfig(fu.config),{mode:cp.mode});
 const key=JSON.stringify([source,settings]);
 if(key!==projectCache?.key){
   const result=CM.plan(source,cp.goal,settings);
   projectCache={key,result};
 }
 return projectCache.result;
}
function constructionView(){
 const net=constructionStart(),selected=cp.start==='current';
 const host=net.sites.find(s=>s.id===net.destination);
 const controls=`<section class="panel stack">
 ${sectionTitle('Build order',link('fleet/wing','View the starter extension →'))}
 <p>Price one new assembly, a refit or a whole network. Each step can only use producers already commissioned. This preview leaves your saved fleet unchanged.</p>
 <div class="grid">${select('Starting roster','project:start',[['current','My current roster'],...FL.phases.map(p=>[p.key,p.label+' example'])],cp.start)}
 ${select('Project','project:goal',entries(CM.goals),cp.goal)}
 ${select('Source inputs','project:mode',[['ore','Raw feedstock'],['refined','Refined materials']],cp.mode)}</div>
 ${cp.goal==='design'?`<div class="grid">
 ${select('Role','project:role',FL.roles.map(r=>[r,A.design(r,0).title]),cp.role)}
 ${select('Stage','project:level',D.designs.filter(s=>s.role===cp.role).map(s=>[s.level,s.tier]),cp.level)}
 ${select('Build or reuse','project:refit',[['','New assembly'],...net.sites.filter(t=>t.role===cp.role||t.role==='custom').map(t=>[t.id,'Refit · '+t.name])],cp.refit)}
 </div>`:''}
 <small>Start construction at ${esc(host.name)} · ${net.sites.length} assemblies · ${time(net.localSeconds)} local · ${time(net.remoteSeconds)} cross-location. ${selected?'Uses the current transfer rules, assignments and delivery order’s material choices.':'Uses only the example roster and reference materials.'}</small></section>`;
 let p;
 try{p=constructionData();}catch(err){return controls+tip(esc(err.message),'warn');}
 const n=p.steps.length;
 const stepName=s=>s.id?E.name(s.id):s.name;
 const heading=s=>s.kind==='wing'?'Attach section':s.kind==='producer'?'Install machine':s.kind==='refit'?'Refit':'Commission';
 return `<div class="stack">${controls}
 ${join(p.issues,r=>tip(esc(r.reason)+(r.alternatives?' '+join(r.alternatives,i=>item(i),', '):''),'bad'))}
 <div class="stats">${stat('Direct products',p.productsBefore+' → '+p.productsAfter,p.coverage.jobs+' of 196 linked jobs')}
 ${stat('Serial stages',time(p.seconds),p.complete?'After external sourcing':'Completed steps only')}
 ${stat('Production',num(p.jobs)+' jobs',time(p.work)+' of machine work')}
 ${stat('Freight',num(p.trips)+' trips',time(p.haul)+' of transfers')}</div>
 <div class="spread"><span>${tag(!p.complete?'Blocked':keys(p.external).length?'Supply needed':'Conditional',keys(p.external).length?'warn':!p.complete?'bad':'good')} ${keys(p.external).length} outside input types · ${p.skipped.length} sites already at stage</span>
 <div class="actions">${act('saveProject',icon('save',15)+' Full build order','mini')}
 ${p.after?act('saveAfter','Projected roster','mini'):''}</div></div>
 ${n?`<section class="panel stack">
 ${sectionTitle('Order of work',tag(n+' steps'))}
 <p>Inspect each step for the equipment, outside inputs, placement, freight and handover test. Clear a blocked step before using later estimates.</p>
 ${table(['#','Step','Build at','Jobs','Trips','Delivery','Products after'],p.steps.map(s=>[s.number,
 '<b>'+esc(stepName(s))+'</b><br><small>'+heading(s)+'</small>',esc(s.builder),num(s.jobs),num(s.trips),
 s.status==='blocked'?tag('Blocked','bad'):time(s.delivery),s.products??'—']))}
 ${selected&&keys(p.steps[0].targets).length?act('useProjectStep','Open step 1 in Delivery plan '+icon('arrow',15),'primary'):''}
 </section>`:p.complete?tip('The selected sites already cover this project. Check supplies and actual delivery time before adding capacity.','good'):''}
 ${n?panel('Materials for completed steps',`<div class="stack tight">
 ${details('Acquire outside the network · '+keys(p.external).length+' types',stockRows(p.external),true)}
 ${keys(p.used).length?details('Withdraw from original stock',stockRows(p.used)):''}
 ${details('Equipment and sections to deliver',stockRows(p.needed))}
 ${details('Extra output held aside',stockRows(p.surplus))}</div>`):''}
 ${n?panel('Handover checks',join(p.steps,s=>details('Step '+s.number+' · '+heading(s)+' · '+esc(stepName(s)),constructionStep(s),s.number===1))):''}
 ${panel('What the order assumes',join(p.warnings,w=>`<p>${esc(w)}</p>`)+
  '<p>Times include full return allowances. The projected roster is a separate estimate. Check fitted space, grants, load, thermal limits and free bays before adopting it.</p>')}
 </div>`;
}
function constructionStep(s){
 const fit=s.fit;
 return `<div class="stack tight">
 <p>${esc(s.instruction)}</p>
 ${s.role?link('builds/'+s.role+'/'+s.level,'Inspect '+esc(A.design(s.role,s.level).title)+' layout →'):''}
 ${s.role?`<p>${s.matched} / ${s.total} equipment and section matches. Fit at ${esc(s.builder)}, then deploy to ${esc(zoneName(s.zone))}.</p>`:''}
 ${s.joint?`<p>Use S0 port ${s.joint[1]} → S${s.joint[2]} port ${s.joint[3]} · ${s.joint[4]}°. ${link('fleet/wing','View placement →')}</p>`:''}
 ${fit?table(['Action','Section','Cell','XYZ degrees'],[...fit.moves.map(m=>['Move #'+m.module+' · '+item(m.id),'S'+m.section,vector(m.anchor),vector(m.angles)]),
  ['Fit '+item(s.id),'S'+fit.add.section,vector(fit.add.anchor),vector(fit.add.angles)]]):''}
 ${s.budget?`<p>Reference peak load ${pc(s.budget.peak)} · known margin ${num(s.budget.margin,2)} MW. Check the physical move order and actual draw.</p>`:''}
 ${reportErrors(s.errors||[])}
 ${join(s.issues||[],i=>tip(esc(i.reason)+(i.id?' '+item(i.id):''),'bad'))}
 ${join(s.cautions||[],c=>tip(esc(c),'warn'))}
 ${details('Deliver to '+esc(s.builder),stockRows(s.targets))}
 ${keys(s.spare||{}).length?details('Outside the proposed fit',stockRows(s.spare)):''}
 ${s.arrivals.length?details('External inputs',table(['Origin','Type','Quantity'],s.arrivals.map(t=>[esc(t.site),item(t.id),quant(t.id,t.quantity)])),true):''}
 ${s.routes?.length?details('Freight · '+s.routes.length+' routes',table(['From','To','Trips','Time'],s.routes.map(t=>[esc(t.from),esc(t.to),t.trips,time(t.seconds)]))):''}
 ${s.production?.length?details('Production sequence',table(['Step','Assembly','Recipe','Product','Runs','Ready'],s.production.map(t=>[t.ordinal,esc(t.site),recipe(t.recipe),item(t.product),num(t.runs),time(t.end)]))):''}
 </div>`;
}
function wingView(){
 const w=D.annex,b=A.evaluate(w),j=w.joints.at(-1),small=w.modules.at(-2),large=w.modules.at(-1);
 const field=A.design('industry',0);
 const before=F.sections(field).reduce((n,h)=>n+h.free.size,0);
 return `<div class="stack"><section class="panel stack">
 ${sectionTitle('The first full Assembler',act('saveAnnex',icon('save',15)+' Layout','mini'))}
 <p>This extension fits the ${link('builds/industry/0','field workshop example')}. It preserves every original placement. If another site already has full Assembler access, skip this project.</p>
 <div class="grid">
 <div class="stack tight"><div class="overline">01 / Start small</div><h3>${item(small.id)}</h3><p>Use the Emergency Printer. Fit in S1 at ${vector(small.anchor)} with zero rotation. The original ${before} open cells now have ${before-16} left.</p></div>
 <div class="stack tight"><div class="overline">02 / Make room</div><h3>${item(w.parts.at(-1))}</h3><p>The Emergency Printer can make this section. Attach S0 port ${j[1]} to S2 port ${j[3]} at ${j[4]}°. Keep the dock clear.</p></div>
 <div class="stack tight"><div class="overline">03 / Open the yard</div><h3>${item(large.id)}</h3><p>Use the Emergency Assembler. Install at ${vector(large.anchor)} on S2 with zero rotation. Prove an Anchor and a D-Reactor job before moving on.</p></div>
 </div>${link('fleet/construction','Return to build order →')}</section>
 ${packing(w,b)}${panel('Placement and connections',manifest(w))}${budgetView(b)}</div>`;
}
