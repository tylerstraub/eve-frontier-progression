'use strict';
const assert=require('node:assert/strict');
const d=require('../src/model')();
const e=require('../src/engine')(d),a=require('../src/analysis')(d,e),f=require('../src/fleet')(d,e,a),trace=require('../src/trace')(d);
const I=d.items,R=d.recipes,keys=x=>Object.keys(x).map(Number),vals=Object.values;
const sum=xs=>xs.reduce((n,x)=>n+x,0);
const near=(x,y)=>assert(Math.abs(x-y)<1e-5, x+' vs '+y);
function graph(p){
 const g=trace.selected(p),seen=new Set(g.nodes.map(n=>n.key));
 assert.equal(seen.size,g.nodes.length);
 assert(g.edges.every(x=>seen.has(x.to)&&seen.has(x.from)));
 for(const j of p.jobs){
   const edges=g.edges.filter(x=>x.to==='job:'+j.ordinal);
   assert(edges.some(x=>x.kind==='machine'&&x.id===j.facility));
   for(const [slot,x] of Object.entries(j.inputs))
     near(sum(edges.filter(e=>e.slot===+slot&&e.id===x.id).map(e=>e.quantity)),x.quantity);
 }
}
const g=trace.catalogue();
assert.equal(g.nodes.length,435);assert.equal(g.edges.length,1931);
assert.equal(g.edges.filter(e=>e.kind==='producer').length,347);
assert.equal(g.edges.filter(e=>e.kind==='ingredient').length,1285);
assert.equal(g.edges.filter(e=>e.kind==='output').length,299);
const net=f.preset('deep'),info=f.inspect(net);
assert.equal(info.products.length,192);
assert.equal(info.sites.filter(s=>s.stationary).length,6);
assert.equal(info.sites.filter(s=>s.stationary===false).length,5);
assert.equal(d.designs.filter(s=>s.stationary).length,28);
for(const s of d.designs){
 const b=a.evaluate(s);
 if(s.stationary){
   for(const id of [95319,95320,95326,97359,97360])assert(!s.targets[id]);
   assert.equal(s.targets[99419],1);
   assert(b.anchor>0);
 }else{
   assert(s.targets[95326]>=2&&s.targets[95319]);
 }
 assert(b.margin>0);
 assert(s.targets[98692]&&s.targets[95324]);
 if(s.level===3&&['mining','rift','explorer','combat','hauler'].includes(s.role))
   assert(!s.modules.some(m=>I[m.id].facilities.length));
}
function validate(p,n){
 const {byId}=f.inspect(n);
 assert.deepEqual(p.errors,[]);
 assert.deepEqual(p.issues,[]);
 assert(Number.isFinite(p.delivery));
 const last={};
 for(const m of p.shipments){
   assert(m.start>=(last[m.carrier]||0));last[m.carrier]=m.end;
   const key=m.from+'>'+m.to;
   assert.equal(m.carrier,n.haulers?.[key]??n.carrier);
   assert(byId[m.carrier].online&&!byId[m.carrier].stationary);
   assert(m.trips>0&&!m.blocked);
   assert(m.volume<=m.trips*byId[m.carrier].cargo+1e-5);
   assert.equal(m.end-m.start,m.trips*(n.tripSeconds?.[key]??(m.local?n.localSeconds:n.remoteSeconds)));
 }
 assert.equal(sum(p.carriers.map(c=>c.work)),p.haulSeconds);
 assert.equal(Math.max(0,...p.carriers.map(c=>c.work)),p.haulPeak);
 assert.equal(sum(p.shipments.map(m=>m.trips)),p.comparison.trips);
 assert.equal(sum(p.shipments.map(m=>m.duration)),p.haulSeconds);
 for(const m of p.movements){
   assert(m.from!==m.to);
   assert(m.start>=0&&m.end<=p.delivery);
   assert(m.volume>0);
   assert(byId[m.from].online&&byId[m.to].online);
   assert(byId[m.from].send&&byId[m.to].receive);
   if(typeof m.origin==='number')assert(p.steps[m.origin-1].end<=m.start);
   if(typeof m.consumer==='number')assert(m.end<=p.steps[m.consumer-1].start);
 }
 const timelines={},balances={};
 const adjust=(site,id,n)=>{
   const k=site+'/'+id;balances[k]=(balances[k]||0)+n;
 };
 for(const [site,stock] of Object.entries(p.provided))for(const id of keys(stock)){
   near(stock[id]+(p.remaining[site][id]||0),byId[site].stock[id]);
   assert((p.remaining[site][id]||0)>=(byId[site].reserve[id]||0)-1e-6);
   adjust(site,id,stock[id]);
 }
 for(const x of p.arrivals)adjust(x.site,x.id,x.quantity);
 for(const m of p.movements){adjust(m.from,m.id,-m.n);adjust(m.to,m.id,m.n);}
 for(const j of p.steps){
   assert(byId[j.site].online&&byId[j.site].facilities[j.facility]);
   assert.equal(sum(j.split.map(l=>l.runs)),j.runs);
   assert.equal(sum(j.split.map(l=>l.jobs)),j.jobs);
   assert.equal(Math.ceil(j.runs/R[j.recipe].facilities[j.facility]),j.jobs);
   assert(j.end<=p.delivery);
   for(const s of j.split){
     const key=j.site+'/'+j.facility+'/'+s.lane;
     assert(s.lane<=byId[j.site].facilities[j.facility]);
     assert(s.start>=(timelines[key]||0));
     timelines[key]=s.end;
   }
   for(const x of j.inputs)adjust(j.site,x.id,-x.n);
   for(const x of j.outputs)adjust(j.site,x.id,x.n);
 }
 for(const [site,stock] of Object.entries(p.produced))for(const id of keys(stock))adjust(site,id,-stock[id]);
 for(const id of keys(p.targets))adjust(n.destination,id,-p.targets[id]);
 for(const [key,n] of Object.entries(balances))assert(Math.abs(n)<1e-5,key+' balance '+n);
 assert.equal(sum(p.work.map(w=>w.work)),p.operations);
 assert.equal(sum(p.work.map(w=>w.jobs)),p.jobCount);
 return p;
}
for(const x of f.phases){
 const n=f.preset(x.key),[,goals,cfg]=d.scenarios[x.scenario];
 assert.deepEqual(f.validate(n),n);
 const result=f.dispatch(n,goals,{mode:x.key==='field'?'refined':'ore',...cfg});
 validate(result.first,n);validate(result.repeat,n);
 assert.deepEqual(result.first,result.repeat);
}
for(const i of vals(I).filter(i=>i.linked.length))for(const mode of ['ore','refined']){
 graph(e.plan({[i.id]:1},{mode}));
 validate(f.plan(net,{[i.id]:1},{mode}),net);
}
for(const [,targets,cfg] of vals(d.scenarios)){
 const plan=validate(f.plan(net,targets,{...cfg,overhead:23}),net);
 const withStock=structuredClone(net);
 for(const x of plan.arrivals)withStock.sites.find(s=>s.id===x.site).stock[x.id]=x.quantity;
 const delivery=f.dispatch(withStock,targets,{...cfg,overhead:23});
 assert.equal(validate(delivery.first,withStock).arrivals.length,0);
 assert(delivery.repeat.arrivals.length>0);
}
const basket=d.scenarios.basket[1];
const check=validate(f.plan(net,basket,{mode:'ore'}),net);
assert.equal(check.comparison.trips,23);
assert.equal(check.comparison.alternateTrips,30);
assert.equal(check.delivery,5048);
assert.equal(check.comparison.alternateDelivery,7295);
assert.equal(check.haulSeconds,2145);
assert.equal(check.bottleneck.kind,'transport');
assert.equal(check.routes.find(r=>r.from==='miner').trips,2);
assert.equal(check.routes.find(r=>r.from==='mill').trips,15);
const fast={...net,localSeconds:0,remoteSeconds:0};
const atOnce=validate(f.plan(fast,basket,{mode:'ore'}),fast);
assert.equal(atOnce.bottleneck.kind,'production');assert(atOnce.ceiling>check.ceiling);
const gate=f.plan({...net,blocked:[['miner','mill']]},basket,{mode:'ore'});
assert.equal(gate.delivery,null);assert(gate.issues.some(x=>x.reason==='Route closed'));
const lost=structuredClone(net);
lost.sites.find(t=>t.id==='haul').online=false;
assert.equal(f.plan(lost,basket).status,'blocked');
const down=structuredClone(net);
down.sites.find(t=>t.id==='yard').online=false;
assert(f.plan(down,basket).errors.some(x=>x.stage==='facility'));
const reserve=structuredClone(net);
const depot=reserve.sites.find(t=>t.id==='depot');
depot.stock[83899]=150;depot.reserve[83899]=50;
const moved=validate(f.plan(reserve,{83899:120}),reserve);
assert.equal(moved.arrivals[0].quantity,20);
assert.equal(moved.remaining.depot[83899],50);
assert.equal(depot.stock[83899],150);
depot.send=false;
reserve.source='yard';
assert.equal(f.plan(reserve,{83899:120}).arrivals[0].quantity,120);
depot.reserve[83899]=151;
assert.throws(()=>f.validate(reserve));
assert(f.plan({...net,destination:'depot'},{98308:1}).issues.some(x=>x.id===98308));
assert(f.plan({...net,destination:'depot'},{98357:1}).issues.some(x=>x.id===98357));
assert.equal(f.plan(net,{98308:1}).steps.at(-1).site,'yard');
assert.equal(f.plan(net,{98357:1}).steps.at(-1).site,'yard');
assert.equal(f.plan({...net,assign:{298:'yard'}},{98666:1}).status,'blocked');
assert.equal(f.plan({...net,assign:{298:'yard'}},{97360:1},{mode:'ore'}).status,'supply needed');
for(const field of ['assign','haulers','tripSeconds','staged','blocked']){
 assert.throws(()=>f.validate({...net,[field]:null}));
}
for(const field of ['stock','reserve','fitted','facilities']){
 for(const raw of [[],null,4,false]){
   const bad=structuredClone(net);
   bad.sites[0][field]=raw;
   assert.throws(()=>f.validate(bad));
 }
}
assert.equal(f.plan({...net,assign:{298:'fuel'}},{98666:1}).steps.at(-1).site,'fuel');
assert.equal(f.plan(net,{98666:1}).steps.at(-1).site,'fuel');
assert.equal(f.plan(net,{98666:1}).arrivals.find(m=>m.id===99388).site,'rift');
assert.equal(f.transport(99034,3,[349.8],{}).trips,2);
assert.equal(f.transport(98308,1,[349.8,349.8],{}).trips,null);
near(f.transport(99483,1200,[12.3],{4:1200}).volume,1);
assert(f.upgrade(net.sites[0],'storage',3).matched>0);
assert.throws(()=>f.validate({...net,sites:[...net.sites,net.sites[0]]}));
assert.throws(()=>f.validate({...net,carrier:'constructor'}));
assert.throws(()=>f.validate({...net,localSeconds:-2}));
console.log('Passed · 1,931 graph edges · 384 fleet paths · 4 networks · per-site balances, jobs, permissions, outages, reserves and shipment timing');
const alternatives=f.alternatives(net,basket,{mode:'ore'},1);
assert.equal(alternatives.reference.delivery,check.delivery);
assert(alternatives.options.some(o=>o.kind==='combine'&&o.rateGain>0));
assert(alternatives.options.some(o=>o.kind==='machine'&&o.secondsSaved===0));
assert(alternatives.options.some(o=>o.kind==='handling'&&o.secondsSaved>0));
assert.deepEqual(f.preset('deep'),net);
assert.equal(f.alternatives(down,basket).options.length,0);
assert(f.alternatives(net,basket,{mode:'ore'},2).verdict.includes('fits'));
const access=e.coverage([]);
assert.equal(access.combinations,128);
assert.deepEqual(access.coverProducts.map(x=>x.facilities),[[95486,97517,98511,99033],[97517,97518,98511,99033]]);
assert.deepEqual(access.coverJobs.map(x=>x.facilities),[[97517,97518,98511,99033]]);
assert.deepEqual(e.coverage(access.coverProducts[0].facilities).missingJobs,[133,134]);
for(const set of access.coverProducts){
 const facilities=Object.fromEntries(set.facilities.map(i=>[i,1]));
 for(const i of vals(I).filter(z=>z.linked.length))for(const mode of ['ore','refined']){
   const p=e.plan({[i.id]:1},{facilities,mode,install:false,bootstrap:false});
   assert.deepEqual(p.errors,[]);assert(!p.external.some(t=>t.id===i.id));
 }
}
console.log('Passed · 128 facility subsets · 768 product plans using the two minimum producer sets');

const second={...net,haulers:{'mill>print':'miner'}};
const crew=validate(f.plan(second,basket,{mode:'ore'}),second);
assert.equal(crew.carriers.length,2);
assert.equal(crew.haulPeak,1470);
assert.equal(crew.delivery,5003);
near(crew.ceiling,3600/1470);
assert(crew.shipments.some(m=>crew.shipments.some(j=>j.carrier!==m.carrier&&m.start<j.end&&j.start<m.end)));
const measured={...second,tripSeconds:{'mill>print':24}};
const faster=validate(f.plan(measured,basket,{mode:'ore'}),measured);
assert.equal(faster.carriers.find(c=>c.site==='miner').work,360);
assert.equal(f.plan({...net,haulers:{'mill>print':'depot'}},basket,{mode:'ore'}).status,'blocked');
assert.throws(()=>f.validate({...net,haulers:{'mill>unknown':'miner'}}));
assert.throws(()=>f.validate({...net,tripSeconds:{'mill>print':-2}}));
assert.equal(f.plan(net,{96715:400},{mode:'ore'}).steps[0].recipe,15);
assert.equal(f.plan(net,{96715:400},{mode:'ore',routes:{96715:133}}).steps[0].recipe,133);
const full=f.preset('resilient');
assert(f.alternatives(full,basket,{mode:'ore'}).options.some(t=>t.kind==='split'));
console.log('Passed · independent carrier clocks, individual route times, anchored carrier rejection and ore selection');
