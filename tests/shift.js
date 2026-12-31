'use strict';
const assert=require('node:assert/strict');
const d=require('../src/model')();
const e=require('../src/engine')(d),a=require('../src/analysis')(d,e),f=require('../src/fleet')(d,e,a);
const sh=require('../src/shift')(d,e,f);
const deep=f.preset('deep'),orders=sh.field(deep),basket=d.scenarios.basket[1];
const keys=o=>Object.keys(o).map(Number),values=Object.values;
const sum=xs=>xs.reduce((a,b)=>a+b,0);
function replay(network,list){
 const original=structuredClone(network),net=f.validate(network),resolved=f.inspect(net),orders=sh.validate(net,list);
 const p=sh.plan(network,list);
 assert.deepEqual(network,original);
 assert.equal(p.completed,list.length);assert.equal(p.requested,list.length);assert(!p.blockedAt);
 assert(p.lowerBound<=p.delivery&&p.delivery<=p.serial);
 assert.equal(p.delivery,Math.max(...p.orders.map(x=>x.end)));
 assert.equal(p.saved,p.serial-p.delivery);
 assert.equal(p.events.filter(x=>x.kind==='production').reduce((a,x)=>a+x.jobs,0),p.jobs);
 assert.equal(p.events.filter(x=>x.kind==='freight').reduce((a,x)=>a+x.trips,0),p.trips);
 const seen=new Map(),ext={},out={};
 let serial=0;
 for(const item of p.events){
   assert(item.order>0&&item.order<=orders.length);
   if(item.kind==='production'){
     const j=d.recipes[item.recipe];
     assert(j.facilities[item.facility]>0);
     assert(item.lane>=1&&item.lane<=resolved.byId[item.site].facilities[item.facility]);
     assert.equal(item.resource,'machine/'+item.site+'/'+item.facility+'/'+item.lane);
     assert.equal(item.end-item.start,item.runs*j.seconds+item.jobs*(orders[item.order-1].config.overhead||0));
   }else{
     assert.equal(item.resource,'carrier/'+item.site);
     const route=item.origin+'>'+item.destination;
     assert.equal(item.site,net.haulers[route]||net.carrier);
     const local=resolved.byId[item.origin].zone===resolved.byId[item.destination].zone;
     assert.equal(item.end-item.start,item.trips*(net.tripSeconds[route]??(local?net.localSeconds:net.remoteSeconds)));
   }
   if(item.end>item.start){
     assert(item.start>=(seen.get(item.resource)||0));
     seen.set(item.resource,item.end);
   }
   assert(item.start>=orders[item.order-1].release);
 }
 for(const r of p.resources){
   const busy=sum(p.events.filter(x=>x.resource===r.resource).map(x=>x.end-x.start));
   assert.equal(r.work,busy);assert(busy<=p.delivery);
 }
 for(const [i,o] of orders.entries()){
   const row=p.orders[i],q=f.plan({...net,destination:o.destination},o.targets,o.config,true);
   assert.equal(row.isolated,q.delivery);
   serial=Math.max(serial,o.release)+q.delivery;
   for(const t of net.sites){
     t.stock={...q.remaining[t.id]};
     for(const id of keys(t.reserve))assert(t.stock[id]>=t.reserve[id]-1e-6);
   }
   assert.deepEqual(row.provided,q.provided);
   for(const v of q.arrivals){
     const r=ext[v.site]??={};r[v.id]=(r[v.id]||0)+v.quantity;
   }
   for(const id of keys(o.targets)){
     const r=out[o.destination]??={};r[id]=(r[id]||0)+o.targets[id];
   }
   const events=p.events.filter(x=>x.order===i+1);
   assert.equal(row.end,Math.max(o.release,...events.map(x=>x.end)));
   assert.equal(row.start,Math.min(row.end,...events.map(x=>x.start)));
   assert.equal(row.late,o.due==null?null:Math.max(0,row.end-o.due));
   const ship=n=>events.find(e=>e.shipment===n),steps=n=>events.filter(e=>e.step===n);
   const end=n=>Math.max(...steps(n).map(e=>e.end));
   const start=n=>Math.min(...steps(n).map(e=>e.start));
   for(const s of q.shipments){
     assert.deepEqual(ship(s.index).types,s.types);
     assert.equal(s.duration,ship(s.index).end-ship(s.index).start);
   }
   for(const j of q.steps){
     assert.equal(steps(j.ordinal).length,j.split.length);
     assert.equal(sum(steps(j.ordinal).map(e=>e.runs)),j.runs);
     assert.equal(sum(steps(j.ordinal).map(e=>e.jobs)),j.jobs);
   }
   // Derive precedence again from the original lot allocations and movements.
   for(const edge of q.trace.edges){
     if(!edge.from.startsWith('job:'))continue;
     const earlier=end(+edge.from.slice(4));
     const later=edge.to.startsWith('job:')?start(+edge.to.slice(4)):row.end;
     assert(earlier<=later);
   }
   for(const m of q.movements){
     const load=ship(m.shipment);
     if(typeof m.origin==='number')assert(end(m.origin)<=load.start);
     if(typeof m.consumer==='number')assert(start(m.consumer)>=load.end);
     else assert(row.end>=load.end);
   }
   if(i===0)assert.equal(row.end,row.release+row.isolated);
 }
 assert.deepEqual(p.remaining,Object.fromEntries(net.sites.map(t=>[t.id,t.stock])));
 assert.equal(serial,p.serial);assert.deepEqual(p.external,ext);assert.deepEqual(p.delivered,out);
 return p;
}
assert.deepEqual(orders,require('../examples/orders.json'));
const x=replay(deep,orders);
assert.deepEqual([x.delivery,x.serial,x.trips,x.jobs],[5641,8685,21,50]);
assert.deepEqual(x.orders.map(t=>t.end),[5000,3639,5641]);
assert.equal(x.external.miner[97944],1381);
const priorities=sh.rank(deep,orders);
assert.deepEqual(priorities[0].priority,[1,3,2]);
assert.equal(priorities[0].delivery,5461);
assert.equal(priorities.length,6);
for(const r of priorities){
 const res=replay(deep,r.priority.map(i=>orders[i-1]));
 assert.equal(res.delivery,r.delivery);
 for(const [n,i] of r.priority.entries())assert.equal(res.orders[n].end,r.finish[i-1]);
}
const urgent=structuredClone(orders);urgent[2].due=2400;
assert.equal(replay(deep,urgent).late,1);
const best=sh.rank(deep,urgent)[0];
assert.equal(best.priority[0],3);assert.equal(best.late,0);assert.equal(best.finish[2],2002);
const copies=sh.repeat(deep,basket);
assert.equal(replay(deep,copies).delivery,11893);
const two=require('../examples/two-crews.json').network;
const double=replay(two,copies);
assert.equal(double.delivery,9434);
assert.equal(double.remaining.depot[83899],50);
assert.equal(double.external.depot[83899],260);
assert.equal(replay(two,orders).delivery,5000);
const single=f.preset('field');
single.destination=single.source=single.carrier=single.ore=single.crude='workshop';
single.sites[0].stock={99014:380};
const local=replay(single,sh.repeat(single,{99014:90},{},4,30));
assert.equal(local.delivery,90);assert.equal(local.remaining.workshop[99014],20);
const noTrip=f.preset();noTrip.remoteSeconds=noTrip.localSeconds=0;
replay(noTrip,sh.repeat(noTrip,basket,{overhead:15},4));
replay(deep,sh.repeat(deep,basket,{overhead:5},6,3600));
replay(deep,sh.repeat(deep,{98687:1},{},24));
replay({...deep,staged:false},orders);
const blockedNet=structuredClone(deep);blockedNet.sites.find(x=>x.id==='patrol').online=false;
const blocked=sh.plan(blockedNet,orders);
assert(blocked.issues.length);assert.equal(blocked.status,'blocked');
assert.equal(blocked.blockedAt,3);assert.equal(blocked.completed,2);assert.equal(blocked.delivery,null);
assert(!blocked.delivered.patrol);
const q=orders[0];
for(const bad of [{destination:'missing'},{targets:{}},{release:2,due:1},{config:{stock:{}}},{bad:'key'},{release:.1}]){
 assert.throws(()=>sh.validate(deep,[{...q,...bad}]));
}
assert.throws(()=>sh.repeat(deep,basket,{},25));
assert.throws(()=>sh.rank(deep,sh.repeat(deep,basket,{},5)));
const custom=f.preset();custom.sites[0].stock={99483:2};
assert.throws(()=>sh.plan(custom,[1,0].map(parity=>({...q,targets:{99483:1},config:{points:{99483:{230:parity}}}}))));
for(const key of Object.keys(d.scenarios)){
 const [,targets,config]=d.scenarios[key];
 replay(deep,sh.repeat(deep,targets,config));
}
for(let i=0;i<12;i++){
 const roles=['yard','patrol','miner','depot','home','scout'];
 const targets=[97360,83896,98687,99034,98180,98325,96713,99014,98666,99663,99033,91749];
 const batch=Array.from({length:5},(_,n)=>({targets:{[targets[(i+5*n)%12]]:n+1},
   destination:roles[(i+n)%roles.length],release:(i*13+n*445)%1000,config:{mode:'ore',overhead:i%4}}));
 replay(i%2?deep:two,batch);
}
console.log('Passed · mixed destinations, six priority orders, release and due times, inventory carryover, fleet precedence and exclusive resource booking');
