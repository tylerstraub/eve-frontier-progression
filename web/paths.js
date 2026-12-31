'use strict';
const T=createTrace(D);
function dependencyTree(plan,trace=T.selected(plan)){
 const nodes=Object.fromEntries(trace.nodes.map(n=>[n.key,n]));
 const links={};for(const edge of trace.edges)(links[edge.to]??=[]).push(edge);
 const seen=new Set();
 const row=(key,edge,depth=0)=>{
   const n=nodes[key],machine=edge?.kind==='machine',consumed=edge?.id??n.id;
   const info={ready:['Installed','good'],unresolved:['Missing','bad'],stock:['In stock','good'],
     external:['Supply','warn'],excess:['Returned',''],goal:['Target','blue']}[n.kind];
   const done=seen.has(key),made=n.kind==='job',branch=made&&!done||n.kind==='goal';
   const amount=machine?'':quant(consumed,edge?.quantity??n.quantity);
   const title=made?tag('Step '+n.step,done?'':'good'):tag(...info);
   const desc=machine?'Use as producer':edge?.slot!=null?'Slot '+edge.slot:n.kind==='goal'?'Deliver':'';
   const heading=`<span class="dep-label">${title}<span class="dep-name">${nm(consumed)}</span><span class="num">${amount}</span></span>`;
   const sites=n.site?[n.site]:n.sites||[];
   const where=sites.length?' · '+join(sites,sitename,', '):'';
   const via=edge?.shipments?.length?' · Shipment '+edge.shipments.join(', '):'';
   const suffix=`<div class="dep-caption"><small>${desc}${made?(desc?' · ':'')+recipe(n.recipe)+' · '+num(n.runs)+(n.runs===1?' run · ':' runs · ')+nm(n.facility):''}${done&&made?' · Shared output':''}${where}${via}</small>${itemLink(consumed)}</div>`;
   if(!branch)return `<div class="dep-leaf">${heading}${suffix}</div>`;
   seen.add(key);
   const list=[...(links[key]||[])].sort((a,b)=>Number(a.kind==='machine')-Number(b.kind==='machine'));
   const inner=join(list,x=>row(x.from,x,depth+1));
   return `<details class="dep" ${depth<=2||machine&&depth<4?'open':''}><summary>${heading}</summary>${suffix}<div class="dep-children">${inner}</div></details>`;
 };
 const itemLink=id=>link('item/'+id,'#'+id,'mono');
 return `<div class="tree-scroll scroll">${join(trace.goals,key=>row(key,null))}</div>`;
}
function treeButtons(){
 return `<div class="actions">${act('unfold','Open all','mini')}${act('fold','Collapse','mini')}</div>`;
}
function fleetTrace(targets){
 const n=state.ignoreStock?{...fleet,sites:fleet.sites.map(t=>({...t,stock:{},reserve:{}}))}:fleet;
 const settings={...orderConfig(fu.config),mode:state.pathMode};
 return {targets,cfg:settings,network:true,plan:FL.trace(n,targets,settings)};
}
function pathPlan(){
 const cfg={mode:state.pathMode,stock:state.ignoreStock?{}:user.stock,facilities:user.facilities};
 const targets={[state.pathId]:state.pathAmount||1};
 if(state.networkScope)return fleetTrace(targets);
 return {cfg,targets,plan:E.plan(targets,cfg)};
}
function pathView(){
 if(param&&production.includes(+param)&&+param!==state.pathId){
   state.pathId=+param;state.pathAmount=1;
 }
 const id=state.pathId;
 let p;
 try {p=pathPlan().plan;}catch(err){
   return title('Industry / Dependencies','Product paths')+scopeControls()+tip(esc(err.message),'bad')+
     '<div class="gap">'+act('resetPath','Reset quantity')+' '+link('profile','Review starting equipment →')+'</div>';
 }
 const fast=[99663,98511,97360,99034,98997,98686,91979];
 const missing=p.built.filter(x=>!x.goal);
 const jobs=p.jobs||p.nodes.filter(n=>n.kind==='job');
 const producers=[...new Set(jobs.map(j=>j.facility))];
 const final=jobs.findLast(j=>(j.product??j.id)===id);
 const tools=`<section class="panel stack">
 <div class="four">${select('Target product','pathId',itemOptions([...production]),id)}
 ${number(I[id].kind==='continuous'?'Mass · kg':'Units','pathAmount',state.pathAmount||1,I[id].kind==='continuous'?0.0001:1,I[id].kind==='continuous'?'any':1, I[id].facilities.length?999:10000000)}
 ${select('Expand to','pathMode',[['refined','Refined inputs'],['ore','Raw feedstock']],state.pathMode)}
 <label class="check"><input type="checkbox" data-field="ignoreStock" ${state.ignoreStock?'checked':''}> Ignore loose inventory</label></div>
 <div class="chips">${join(fast,i=>link('path/'+i,nm(i),'chip '+(id===i?'on':'')))}</div>${link('supply/'+id,'Compare outside input sets and test scarce supplies →')}</section>`;
 const top=title('Industry / Dependencies','Product paths','Trace a planned order back through intermediate products, machines and source materials.',printButton)+scopeControls();
 if(state.networkScope)return top+fleetPathView(p,tools,id,final);
 return top+
 `<div class="stack">${tools}
 <div class="spread"><h2>${item(id)}</h2><div class="actions">${act('exportPath',icon('save',15)+' Graph','mini')}
 ${act('pathPlan','Customize in planner '+icon('arrow',16),'primary')}</div></div>
 <div class="stats">${stat('Final producer',final?nm(final.facility):'—',final?time(final.busy)+' final work':'Check stock or supply')+
 stat('Missing machines',missing.length,producers.length+' types used')+stat('External types',p.external.length,'One selected route')+stat('First delivery',p.errors.length?'Blocked':time(p.duration),p.jobCount+' jobs')}</div>
 ${reportErrors(p.errors)}
 <div class="withside"><section class="panel stack">
 ${sectionTitle('Dependency tree',treeButtons())}
 <small>Open each step for its inputs. A producer stays installed. Repeated step numbers share output. Quantities shown are allocations to that branch.</small>
 ${dependencyTree(p)}
 </section>
 <div class="stack">
 ${panel('Producer order',`<div class="stack tight">
 ${join(missing,(m,j)=>`<div class="listrow">${glyph(m.id,40)}<div class="grow">${j+1}. ${item(m.id)}<small>Ready at ${time(m.ready)}</small></div></div>`)||'<p>No new producers in this order.</p>'}
 ${final?`<div class="rule"><small>Final operation</small><p>${recipe(final.recipe)} on ${item(final.facility)}</p></div>`:''}
 ${link('profile','Edit starting equipment →')}</div>`)}
 ${panel('Source separately',join(p.external,x=>`<div class="listrow"><span class="grow">${item(x.id)}</span><span class="num">${quant(x.id,x.quantity)}</span></div>`)||'<p>Quantities covered by your inventory.</p>')}
 ${tip('One route with the reference material choices. Adjust routes, producers and grades in the planner. Durations exclude installation, sourcing and transit.')}
 </div></div></div>`;
}

function fleetPathView(p,tools,id,final){
 const sites=Object.fromEntries(fleet.sites.map(s=>[s.id,s]));
 const jobs=p.nodes.filter(s=>s.kind==='job'&&s.site);
 const bySite=[...new Set(jobs.map(s=>s.site))];
 const active=final?.site?sites[final.site]:null;
 const delivery=p.status==='blocked'?'Blocked':time(p.delivery);
 const level=p.status==='blocked'?'bad':p.external.length?'warn':'good';
 return `<div class="stack">${tools}
 <div class="spread"><h2>${item(id)}</h2><div class="actions">${act('exportPath',icon('save',15)+' Graph','mini')}
 ${act('dispatchPath','Open delivery plan '+icon('arrow',16),'primary')}</div></div>
 <div class="stats">${stat('Final operation',active?esc(active.name):'—',final?nm(final.facility):'Check stock or supply')+
 stat('Work sites',bySite.length,p.jobCount+' machine jobs')+stat('Transfer groups',p.shipments.length,p.carriers.length+(p.carriers.length===1?' carrier used':' carriers used'))+
 stat('Delivery',delivery,'To '+sitename(fleet.destination))}</div>
 ${fleetIssue({p})}
 <div class="withside"><section class="panel stack">
 ${sectionTitle('Dependency tree',treeButtons())}
 <small>${tag(esc(p.status),level)} ${state.ignoreStock?'Empty-stock repeat.':'With entered inventory.'} Uses current routes, grades and assignments. Each job names its own assembly. A repeated step shares an earlier output.</small>
 ${dependencyTree(null,p)}
 </section>
 <div class="stack">
 ${panel('Production by location',join(bySite,s=>`<div class="listrow"><div class="grow">${chooseSite(s)}<small>${join([...new Set(jobs.filter(j=>j.site===s).map(j=>j.facility))],i=>item(i),', ')}</small></div><b>${jobs.filter(j=>j.site===s).reduce((v,j)=>v+j.jobs,0)} jobs</b></div>`)||'<p>No operating line allocated.</p>')}
 ${panel('Source separately',join(p.external,x=>`<div class="listrow"><span class="grow">${item(x.id)}<small>${sitename(x.site)}</small></span><span class="num">${quant(x.id,x.quantity)}</span></div>`)||'<p>No additional supply listed. Check any failed gates.</p>')}
 ${p.routes.length?panel('Movement',join(p.routes,r=>`<div class="listrow"><div class="grow">${sitename(r.from)} → ${sitename(r.to)}<small>${sitename(r.carrier)} · ${time(r.seconds)}</small></div><b>${r.blocked?'Blocked':r.trips+' trips'}</b></div>`)):''}
 ${tip('The fleet uses installed facilities only. Use '+link('fleet/construction','Build order')+' to install missing equipment or switch to Workshop to study the complete construction chain.')}
 </div></div>
 ${p.shipments.length?panel('Shipment references',table(['Group','Origin','Receiver','Carrier','Window'],p.shipments.map(m=>[m.index,sitename(m.from),sitename(m.to),sitename(m.carrier),m.blocked?'Blocked':time(m.start)+' – '+time(m.end)]))):''}
 </div>`;
}
