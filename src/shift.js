'use strict';

// A shift reserves inventory in order, then inserts later work into open
// intervals on individual physical lanes. A trip ties up its entire carrier.
function createShift(d,e,f){
 const keys=o=>Object.keys(o).map(Number),sum=xs=>xs.reduce((a,b)=>a+b,0);
 const assert=(v,s)=>{if(!v)throw Error(s);};
 const mapping=v=>v&&typeof v==='object'&&!Array.isArray(v);
 const seconds=v=>Number.isSafeInteger(v)&&v>=0&&v<=31536000;
 const limit=24;
 function validate(net,orders){
   assert(Array.isArray(orders)&&orders.length&&orders.length<=limit,'Choose 1 to 24 orders for this shift');
   const sites=new Set(net.sites.map(s=>s.id));
   return orders.map((o,n)=>{
     assert(mapping(o),'Expected an order record');
     for(const k of Object.keys(o))
       assert(['label','destination','targets','config','release','due'].includes(k),'Unknown order field '+k);
     const {label='Order '+(n+1),release=0,due=null,config={},destination,targets}=o;
     assert(typeof label==='string'&&label.trim()&&label.length<=64&&!/[\x00-\x1f]/.test(label),'Give each order a short label');
     assert(sites.has(destination),'Select an existing receiver for order '+(n+1));
     assert(seconds(release)&&(due===null||seconds(due)&&due>=release),'Use seconds from shift start and a deadline after release');
     f.policy(config);e.options({stock:targets});
     assert(mapping(targets)&&Object.values(targets).some(q=>q>0),'Enter at least one positive target per order');
     return {label:label.trim(),destination,release,due,targets:{...targets},config:{mode:'ore',...structuredClone(config)}};
   });
 }
 function repeat(net,targets,config={},count=3,interval=0){
   assert(Number.isInteger(count)&&count>0&&count<=limit&&seconds(interval),'Choose 1 to 24 copies and a whole release interval');
   return validate(net,Array.from({length:count},(_,i)=>({
     label:'Delivery '+(i+1),destination:net.destination,release:i*interval,targets,config
   })));
 }
 function field(net){
   const order=(role,label,targets)=>{
     const site=net.sites.find(x=>x.role===role&&x.online)??net.sites.find(x=>x.role===role);
     assert(site,'The field example needs a yard, miner and patrol');
     return {label,destination:site.id,targets};
   };
   return validate(net,[order('yard','Engine for the yard',{97360:1}),
     order('mining','Lenses for the miner',{83896:2}),order('combat','Patrol ammunition',{98687:50})]);
 }
 const add=(bag,id,q)=>{bag[id]=(bag[id]||0)+q;};
 const byTime=(a,b)=>a.start-b.start||a.end-b.end||a.order-b.order;
 function gap(busy,start,duration){
   if(!busy||!duration)return start;
   for(const b of busy){
     if(b.end<=start||b.end===b.start)continue;
     if(start+duration<=b.start)break;
     start=b.end;
   }
   return start;
 }
 function place(plan,index,booked,base,serial=false){
   const events=[],finished={},shipped={},groups={},travel={},local={},updates=new Map();
   const interval=key=>updates.get(key)||booked.get(key);
   let end=base;
   function reserve(task){
     assert(Number.isSafeInteger(task.end),'Shift exceeds safe time precision');
     let line=updates.get(task.resource);
     if(!line){line=[...(booked.get(task.resource)||[])];updates.set(task.resource,line);}
     line.push(task);line.sort(byTime);
     events.push(task);end=Math.max(end,task.end);
     return task.end;
   }
   for(const m of plan.movements){
     (groups[m.shipment]??=[]).push(m);
     (travel[m.consumer]??=new Set()).add(m.shipment);
   }
   for(const edge of plan.trace.edges)if(edge.kind==='ingredient'&&edge.from.startsWith('job:')){
     (local[+edge.to.split(':')[1]]??=new Set()).add(+edge.from.split(':')[1]);
   }
   function jobEnd(id){
     assert(finished[id]!=null,'Order dependency is missing');
     return finished[id];
   }
   function move(consumer){
     let ready=base;
     for(const n of travel[consumer]||[]){
       if(shipped[n]==null){
         const s=plan.shipments[n-1];
         const parents=[...new Set(groups[n].map(m=>m.origin).filter(v=>typeof v==='number'))];
         const next=Math.max(base+s.start,...parents.map(jobEnd));
         const resource='carrier/'+s.carrier;
         const start=gap(interval(resource),next,s.duration);
         shipped[n]=reserve({order:index,resource,kind:'freight',site:s.carrier,shipment:n,
            origin:s.from,destination:s.to,trips:s.trips,types:s.types,parents,start,end:start+s.duration});
       }
       ready=Math.max(ready,shipped[n]);
     }
     return ready;
   }
   const lanes=Object.fromEntries(plan.work.map(w=>[w.site+'/'+w.id,w.machines]));
   for(const j of plan.steps){
     const group=j.site+'/'+j.facility,prefix='machine/'+group+'/';
     let ready=move(j.ordinal);
     const parents=[...(local[j.ordinal]||[])];
     for(const p of parents)ready=Math.max(ready,jobEnd(p));
     const used=new Set();
     let done=ready;
     for(const part of j.split){
       const duration=part.end-part.start,earliest=Math.max(base+part.start,ready);
       let lane=part.lane,start=gap(interval(prefix+lane),earliest,duration);
       if(!serial&&(used.has(lane)||start>earliest)){
         if(used.has(lane))start=Infinity;
         for(let i=1;i<=lanes[group]&&start>earliest;i++){
           if(used.has(i))continue;
           const t=gap(interval(prefix+i),earliest,duration);
           if(t<start){lane=i;start=t;}
         }
       }
       assert(!used.has(lane)&&lane>=1&&lane<=lanes[group],'Invalid physical lane');
       used.add(lane);
       done=Math.max(done,reserve({order:index,resource:prefix+lane,kind:'production',site:j.site,facility:j.facility,
         lane,step:j.ordinal,recipe:j.recipe,product:j.product,runs:part.runs,jobs:part.jobs,
         parents,shipments:[...(travel[j.ordinal]||[])],start,end:start+duration}));
     }
     finished[j.ordinal]=done;
   }
   move('delivery');
   assert(Object.keys(shipped).length===plan.shipments.length,'Omitted a shipment');
   assert(end>=base+plan.delivery,'Shortened the isolated delivery template');
   return {events,updates,end};
 }
 function plan(network,orders){
   const net=f.validate(network),queue=validate(net,orders);
   const booked=new Map(),events=[],rows=[],raw={},delivered={},grades=new Map(),issues=[],warnings=new Set();
   let makespan=0,serial=0,bound=0,blocked=null,jobs=0,trips=0;
   for(const [n,o] of queue.entries()){
     net.destination=o.destination;
     const p=f.plan(net,o.targets,o.config,true);
     const row={order:n+1,...o,status:p.status,isolated:p.delivery,arrivals:p.arrivals,provided:p.provided,
       surplus:p.produced,jobs:p.jobCount,trips:p.comparison?.trips??null,start:null,end:null,late:null};
     rows.push(row);
     if(p.status==='blocked'){
       blocked=n+1;issues.push(...p.issues,...p.errors);break;
     }
     for(const w of p.warnings.slice(3))warnings.add(w);
     const cfg=e.options(o.config);
     for(const t of net.sites){
       for(const id of keys(p.provided[t.id])){
         const point=JSON.stringify(e.raw(id,cfg));
         assert(!grades.has(id)||grades.get(id)===point,'Do not assign different grades to the same initial stock type');
         grades.set(id,point);
       }
       t.stock={...p.remaining[t.id]};
     }
     for(const x of p.arrivals)add(raw[x.site]??={},x.id,x.quantity);
     for(const i of keys(o.targets))add(delivered[o.destination]??={},i,o.targets[i]);
     jobs+=p.jobCount;trips+=p.comparison.trips;
     const standalone=Math.max(makespan,o.release)+p.delivery;
     let placed=place(p,n+1,booked,o.release);
     if(placed.end>standalone)placed=place(p,n+1,booked,Math.max(makespan,o.release),true);
     assert(placed.end<=standalone,'Serial fallback failed');
     for(const [k,list] of placed.updates)booked.set(k,list);
     events.push(...placed.events);
     row.start=placed.events.reduce((t,x)=>Math.min(t,x.start),placed.end);
     row.end=placed.end;row.late=o.due==null?null:Math.max(0,row.end-o.due);
     makespan=Math.max(makespan,row.end);
     serial=Math.max(serial,o.release)+p.delivery;
     bound=Math.max(bound,o.release+p.delivery);
   }
   const resources=[];
   for(const [resource,list] of booked){
     const busy=list.filter(e=>e.end>e.start);
     for(let i=1;i<busy.length;i++)assert(busy[i-1].end<=busy[i].start,'Double-booked '+resource);
     const {site,kind,facility,lane}=list[0];
     const work=sum(list.map(t=>t.end-t.start));
     resources.push({resource,site,kind,facility,lane,work,utilization:makespan?work/makespan:0});
     if(kind==='freight')bound=Math.max(bound,work);
   }
   resources.sort((a,b)=>b.work-a.work||a.resource.localeCompare(b.resource));
   assert(makespan>=bound&&makespan<=serial,'Invalid shift bounds');
   const remaining=Object.fromEntries(net.sites.map(t=>[t.id,t.stock]));
   return {orders:rows,status:blocked?'blocked':Object.keys(raw).length?'supply needed':'conditional',
     completed:rows.length-(blocked?1:0),requested:queue.length,blockedAt:blocked,issues,
     delivery:blocked?null:makespan,serial:blocked?null:serial,saved:blocked?null:serial-makespan,
     lowerBound:blocked?null:bound,late:rows.filter(r=>r.late>0).length,
     jobs,trips,events:events.sort(byTime),resources,external:raw,delivered,remaining,warnings:[...warnings],
     assumption:'Separate batches in listed priority order, with no cross-order pooling of shipments, purchases or surplus. Initial stock depletes once. Release and due times are seconds from start. Each required purchase is ready by release. Machine lanes and carriers may work independently. Sufficient operators, power, transfer space and buffers are required. The timeline is one feasible resource sequence under these assumptions. A blocked shift reports only work preceding its first failure.'};
 }
 function rank(network,orders){
   const queue=validate(f.validate(network),orders);
   assert(queue.length<=4,'Compare priorities for up to four orders');
   const results=[];
   function visit(prefix,remaining){
     if(remaining.length){
       for(const i of remaining)visit([...prefix,i],remaining.filter(j=>j!==i));
       return;
     }
     const t=plan(network,prefix.map(i=>queue[i-1]));
     const finish=queue.map((_,j)=>t.orders[prefix.indexOf(j+1)]?.end??null);
     results.push({priority:prefix,status:t.status,finish,delivery:t.delivery,
       trips:t.trips,late:t.late,totalLate:sum(t.orders.map(r=>r.late||0))});
   }
   visit([],queue.map((_,j)=>j+1));
   return results.sort((a,b)=>Number(a.delivery==null)-Number(b.delivery==null)||
     a.late-b.late||a.totalLate-b.totalLate||a.delivery-b.delivery);
 }
 return {validate,field,repeat,plan,rank,limit};
}
if(typeof module!=='undefined')module.exports=createShift;
