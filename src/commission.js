'use strict';

// Ordered construction. Every step uses the fleet as it stood before that step.
// The roster supplied by the caller stays untouched.
function createCommission(d,e,a,f){
 const ft=(typeof require==='function'?require('./fitting'):createFitting)(d);
 const keys=o=>Object.keys(o).map(Number),vals=Object.values;
 const count=o=>vals(o).reduce((n,v)=>n+v,0);
 const demand=(ok,message)=>{if(!ok)throw Error(message);};
 const add=(dest,src)=>{for(const [k,v] of Object.entries(src))dest[k]=(dest[k]||0)+v;};
 const ordered={
  outpost:['depot','factory','haul','miner'],
  shops:['yard','print','mill','home'],
  deep:['yard','print','mill','depot','haul','miner','rift','fuel','home','patrol','scout'],
  resilient:['reserve','relief','yard','print','mill','depot','haul','home','fuel','miner','rift','repair','patrol','scout','expedition']
 };
 const goals={
  annex:'First full Assembler',
  outpost:'Storage and an outpost',
  shops:'Four production sites',
  deep:'Deep safe and field fleet',
  resilient:'Backup services and specialist ships',
  design:'One assembly'
 };
 const warnings=[
  'Construction and freight in sequence. Each step starts after the prior delivery and a separate installation check. There is no modeled duration for harvesting, fitting, granting access, fueling or moving the completed assembly.',
  'The building site receives the order. Bring a refit there or arrange a verified installation path. Equipment in use stays available until handover. Credit only matching fitted counts on the same assembly.',
  'Remaining original stock carries forward once. Extra job outputs and displaced equipment are set aside for review. Each operating site needs independent power and reserves. New sites start empty.',
  'A preset adds or upgrades the named sites and keeps other assets. These are optional examples. A new yard becomes the build site and a new freight vessel can take over hauling.'
 ];
 function projects(net,goal,settings={}){
  demand(Object.hasOwn(goals,goal),'Choose a construction goal');
  if(goal==='annex')return [];
  if(goal==='design'){
   const {role,level=2,refit}=settings;
   const layout=a.design(role,level);
   const current=net.sites.find(s=>s.id===refit);
   demand(refit==null||current,'Unknown refit site');
   demand(!current||current.role==='custom'||current.role===role,'Use the same role for a refit');
   let n=1;
   while(net.sites.some(t=>t.id==='build'+n))n++;
   const target=f.makeSite(current?.id??'build'+n,current?.name??layout.title,role,level,
     current?.zone??net.sites.find(s=>s.id===net.destination).zone);
   return [{target,existing:current?.id??null}];
  }
  const template=f.preset(goal==='shops'?'deep':goal);
  const used=new Set(net.sites.map(t=>t.id));
  return ordered[goal].map(key=>{
   const target=template.sites.find(s=>s.id===key);
   if(goal==='shops'&&key==='yard')target.level=1;
   const current=net.sites.find(t=>t.id===key&&t.role===target.role);
   if(current){
    target.zone=current.zone;target.name=current.name;
   }else if(used.has(key)){
    let n=1;
    while(used.has(key+n))n++;
    target.id=key+n;
   }
   used.add(target.id);
   return {target,existing:current?.id??null};
  });
 }
 function plan(doc,goal='shops',settings={}){
  const net=f.validate(doc);
  const cfg={mode:'ore'};
  for(const k of ['mode','points','routes','choices','producers','profile','overhead'])
   if(Object.hasOwn(settings,k))cfg[k]=settings[k];
  e.options(cfg);
  const tasks=projects(net,goal,settings);
  const before=f.inspect(net);
  const out={goal,label:goals[goal],config:cfg,steps:[],skipped:[],external:{},used:{},surplus:{},needed:{},
   seconds:0,work:0,haul:0,trips:0,jobs:0,productsBefore:before.products.length,productsAfter:before.products.length,
   issues:[],warnings:[...warnings],status:'conditional',complete:false};
  const body=new Map();
  const site=id=>net.sites.find(s=>s.id===id);
  for(const t of net.sites){
   if(t.role!=='custom'&&!t.facilities&&!t.fitted)body.set(t.id,structuredClone(a.design(t.role,t.level)));
  }
  const fail=(reason,extra={})=>{out.issues.push({reason,...extra});out.status='blocked';return null;};
  const record=(kind,targets,detail={})=>{
   const at=site(net.destination);
   const step={number:out.steps.length+1,kind,targets,at:at.id,builder:at.name,carrier:net.carrier,...detail};
   out.steps.push(step);
   if(!keys(targets).length){
    step.delivery=0;step.shipments=[];step.arrivals=[];step.jobs=0;step.trips=0;
    step.ready=out.seconds;step.status='equipment matched';return step;
   }
   const run=f.plan(net,targets,cfg);
   Object.assign(step,{status:run.status,delivery:run.delivery,jobs:run.jobCount,work:run.operations,
     haul:run.haulSeconds,trips:run.comparison?.trips,arrivals:run.arrivals,issues:run.issues,errors:run.errors,
     routes:run.routes,production:run.steps,provided:run.provided,surplus:run.produced,
     cautions:run.warnings.slice(3),shipments:run.shipments});
   if(run.status==='blocked')return fail('Resolve the blocked job or handoff before proceeding.',{step:step.number});
   for(const s of net.sites){
    s.stock={...run.remaining[s.id]};
    add(out.used,run.provided[s.id]);add(out.surplus,run.produced[s.id]);
   }
   for(const x of run.arrivals)add(out.external,{[x.id]:x.quantity});
   add(out.needed,targets);out.seconds+=run.delivery;out.work+=run.operations;out.haul+=run.haulSeconds;
   out.trips+=step.trips;out.jobs+=run.jobCount;step.ready=out.seconds;
   if(run.arrivals.length)out.status='supply needed';
   return step;
  };
  // Installation is never implicit in a delivery. The temporary wing has
  // independent clearance checks against the whole original workshop.
  function commission(id){
   const t=site(net.destination),actual=f.inspect(net).byId[t.id];
   if(!t.online)return fail('The construction site is offline.',{site:t.id});
   const layout=body.get(t.id);
   let fit=null,budget=null,manual=!layout;
   if(layout){
    let check=ft.fit(layout,id);
    if(!check.count&&!check.refit&&id===98511&&t.role==='industry'&&t.level===0&&layout.parts.length===2){
     const annex=d.annex;
     const part=annex.parts.at(-1),joint=annex.joints.at(-1);
     if(!record('wing',{[part]:1},{id:part,joint,instruction:'Attach this section after checking the root connector and the existing clamp. Keep both producers operating.'}))return null;
     layout.parts.push(part);layout.joints.push(joint);layout.frames.push(annex.frames.at(-1));
     t.fitted??={...actual.fitted};
     add(t.fitted,{[part]:1});
     check=ft.fit(layout,id);
    }
    const pos=check.examples[0]??check.refit?.add;
    if(!pos)return fail('No checked position for '+e.name(id)+' at '+t.name+'. Provide another producer, free space or choose another build site.',{id,site:t.id});
    fit={add:pos,moves:check.refit?.moves??[]};
    for(const move of fit.moves)Object.assign(layout.modules[move.module],move);
    layout.modules.push({id,...fit.add});ft.sections(layout);
    const screen=a.evaluate(layout);
    budget={margin:screen.margin,peak:Math.max(...screen.loads.map(l=>l.ratio)),mass:screen.loads[0].mass};
    if(budget.peak>1||budget.margin<0)return fail('The temporary installation exceeds a reference power or load limit.',{site:t.id,id});
   }
   const detail={id,fit,budget,manual,instruction:manual?
     'Verify a real installation, connections, power and free cells before crediting this line. This site has no checked reference fit.':
     'Confirm the fit in preview, power up and run one job before scheduling the next step.'};
   const step=record('producer',{[id]:1},detail);
   if(!step)return null;
   t.fitted??={...actual.fitted};t.facilities??={...actual.facilities};
   add(t.fitted,{[id]:1});add(t.facilities,{[id]:1});
   step.products=f.inspect(net).products.length;
   return step;
  }
  function need(types){
   const info=f.inspect(net);
   const ready=keys(info.providers);
   const stored=keys(Object.assign({},...info.sites.map(s=>s.available))).filter(k=>d.items[k].facilities.length);
   const hits=types.filter(i=>stored.includes(i));
   if(hits.length)return commission(hits[0]);
   const path=e.routeTo([...new Set([...ready,...stored])],types);
   if(!path)return fail('No producer can start this chain. Obtain or borrow an available machine first.',{alternatives:types});
   const start=path.path.length?path.path[0]:path.id;
   const upstream=d.items[start].linked.flatMap(r=>keys(d.recipes[r].facilities));
   if(!upstream.some(t=>ready.includes(t))){
    const seed=stored.find(id=>upstream.includes(id));
    if(seed)return commission(seed);
   }
   if(ready.includes(start))return fail('An assignment prevents the available producer from running.',{id:start});
   return commission(start);
  }
  function prepare(targets){
   for(let attempt=0;attempt<=e.facilities.length;attempt++){
    const probe=f.plan(net,targets,cfg);
    const gap=probe.errors.find(x=>x.stage==='facility');
    if(!gap)return true;
    if(!need(gap.alternatives))return false;
   }
   return fail('Producer prerequisites did not converge. Check assignments.');
  }
  function assemble(task){
   const {target,existing}=task;
   const old=site(existing);
   if(old&&!old.online)return fail('Cannot reuse an offline assembly.',{site:old.id});
   if(goal!=='design'&&old&&old.level>=target.level&&!old.facilities&&!old.fitted){
    out.skipped.push({id:old.id,name:old.name,role:old.role,level:old.level});return true;
   }
   if(!old&&net.sites.length>=64)return fail('The roster has reached its 64 assembly limit.');
   const layout=a.design(target.role,target.level);
   const delta=()=>a.missing(layout,old?f.inspect(net).byId[old.id].fitted:{});
   const initial=delta();
   if(keys(initial.needed).length&&!prepare(initial.needed))return false;
   // Preparing a prerequisite can install it on the same hull being refitted.
   // Reprice from the current fitted counts after the temporary work.
   const diff=delta();
   const step=record(old?'refit':'new',diff.needed,{site:target.id,name:target.name,zone:target.zone,
    role:target.role,level:target.level,matched:diff.matched,total:diff.total,spare:diff.spare,
    instruction:layout.test});
   if(!step)return false;
   if(old){
    // Free space on a refit is unknown unless the vessel is emptied.
    const previous={stock:old.stock,reserve:old.reserve,send:old.send,receive:old.receive};
    net.sites[net.sites.indexOf(old)]={...target,...previous};
    if(keys(old.stock).length||old.bays)step.cautions=[...(step.cautions||[]),'Clear existing cargo or verify the new free space separately. The next step uses the design bays.'];
   }else net.sites.push(target);
   body.set(target.id,structuredClone(layout));
   if(target.role==='yard')net.destination=target.id;
   if(target.role==='hauler'&&target.id!=='relief')net.carrier=target.id;
   const info=f.inspect(net);
   step.products=info.products.length;
   return true;
  }
  if(goal==='annex'){
   for(let i=0;i<8&&!f.inspect(net).providers[98511];i++){
    if(!need([98511]))break;
   }
   if(!out.issues.length&&!f.inspect(net).providers[98511])fail('The Assembler prerequisite is unresolved.');
  }else for(const task of tasks)if(!assemble(task))break;
  const after=f.inspect(net);
  out.complete=!out.issues.length;
  out.productsAfter=after.products.length;
  out.after=out.complete?{...after.net,preset:'custom'}:null;
  out.coverage=e.coverage(keys(after.providers));
  out.layouts=Object.fromEntries([...body].filter(([id])=>site(id)?.fitted).map(([id,s])=>{
   const current=site(id);
   const design={...s,targets:current.fitted,title:current.name+' · temporary installation'};
   return [id,{design,screen:a.evaluate(design)}];
  }));
  return out;
 }
 return {goals,projects,plan};
}
if(typeof module!=='undefined')module.exports=createCommission;
