'use strict';

function createEngine(data) {
  const chemistry=(typeof require==='function'?require('./chemistry'):createChemistry)(data);
  const {items:I,recipes:R}=data;
  const list=Object.values(I), recipes=Object.values(R);
  const ids=obj=>Object.keys(obj).map(Number);
  const name=id=>I[id]?.name||('Type '+id);
  const sum=a=>a.reduce((x,y)=>x+y,0);
  const facilities=list.filter(i=>i.facilities.length);
  const facilitiesById=Object.fromEntries(facilities.map(i=>[i.id,i]));
  const base={95302:1,95486:1};
  const epsilon=1e-8;
  const asc=(a,b)=>a-b;
  const sorted=seq=>[...new Set(seq)].sort(asc);
  const batchCap=1000000000;
  const balances=[96703,96713,96715,96710,96702,96717,96700,96697,96711];
  const preferences={'69:1':96713,'301:1':96713,'197:0':96715,'198:1':96713,
    '35:0':96700,'34:0':96700,'33:0':96700,'68:0':96700,'73:0':96717};
  function demand(condition,message) { if(!condition) throw Error(message); }
  function resolve(value) {
    const key=String(value).trim().toLowerCase();
    const result=Object.hasOwn(I,key)?[I[key]]:list.filter(i=>i.name.toLowerCase()===key);
    if(result.length!==1) throw Error(result.length?'Ambiguous name. Select a type ID from '+result.map(i=>i.id).join(', '):'Unknown type '+value);
    return result[0].id;
  }
  function search(term='',all=true) {
    const first=term.trim().toLowerCase();
    const words=first.split(/\s+/);
    const rank=i=>i.name.toLowerCase()===first||String(i.id)===first?0:i.name.toLowerCase().startsWith(first)?1:2;
    return list.filter(i=>(all||i.published)&&words.every(s=>[i.name,i.id,i.family,i.category,i.mount?.system].join(' ').toLowerCase().includes(s)))
      .sort((a,b)=>rank(a)-rank(b)||b.published-a.published||a.name.localeCompare(b.name)||a.id-b.id);
  }
  function checkMap(obj,table,where,integer=false) {
    demand(obj&&typeof obj==='object'&&!Array.isArray(obj),where+' must be a map');
    for(const [id,n] of Object.entries(obj)) {
      demand(/^\d+$/.test(id)&&table[id], 'Unknown '+where+' type '+id);
      demand(Number.isFinite(n)&&n>=0&&n<=1e12, 'Invalid quantity for '+where+' '+id);
      if(integer||I[id].kind==='discrete') demand(Number.isInteger(n),'Whole units required for '+name(id));
      if(integer) demand(n<=1000,'Too many machines');
    }
  }
  function options(settings={}) {
    const cfg={facilities:base,stock:{},points:{},choices:{},routes:{},producers:{},
      mode:'refined',profile:'balanced',bootstrap:true,install:true,overhead:0,...settings};
    for(const field of ['points','choices','routes','producers'])
      demand(cfg[field]&&typeof cfg[field]==='object'&&!Array.isArray(cfg[field]),field+' must be a map');
    demand(typeof cfg.install==='boolean','install must be boolean');
    demand(typeof cfg.bootstrap==='boolean','bootstrap must be boolean');
    checkMap(cfg.facilities,facilitiesById,'facility',true);
    checkMap(cfg.stock,I,'stock');
    demand(['refined','ore'].includes(cfg.mode),'Unknown source mode');
    demand(['balanced','inventory','light'].includes(cfg.profile),'Unknown profile');
    demand(Number.isInteger(cfg.overhead)&&cfg.overhead>=0&&cfg.overhead<=86400,'Invalid handoff time');
    for(const [id,p] of Object.entries(cfg.points)) {
      demand(Object.hasOwn(I,id)&&p&&typeof p==='object'&&!Array.isArray(p),'Invalid sample '+id);
      chemistry.sample(id,p);
    }
    for(const [key,id] of Object.entries(cfg.choices)) {
      const [r,s]=key.split(':');
      demand(/^\d+:\d+$/.test(key)&&Number.isInteger(id)&&R[r]?.inputs.find(x=>x.slot===+s)?.choices[id], 'Invalid material for '+key);
    }
    for(const [id,r] of Object.entries(cfg.routes)) {
      demand(Object.hasOwn(I,id)&&(r===0||I[id].linked.includes(r)),'No linked route '+r+' for '+id);
      demand(r!==299,'299 consumes C-Fuel. Use the single-job calculator for upgrading stock.');
    }
    for(const [rid,f] of Object.entries(cfg.producers)) demand(Number.isInteger(f)&&Object.hasOwn(R,rid)&&R[rid].facilities[f],'Producer mismatch for '+rid);
    return cfg;
  }
  function raw(id,cfg) {
    return chemistry.sample(id,cfg.points[id]);
  }
  function pick(r,s,cfg,available={}) {
    const key=r.recipe+':'+s.slot, choice=cfg.choices[key]??s.type_id;
    if(choice) return choice;
    const candidates=ids(s.choices);
    const score=id=>{
      const sample=raw(id,cfg);
      const need=s.quantity??s.volume*sample[4];
      const penalty=chemistry.checkSlot(s,sample).length?1e9:0;
      const stock=cfg.profile==='inventory'?Math.min(1,(available[id]||0)/need)*1e6:0;
      const pref=preferences[key]===id?-2:balances.includes(id)?balances.indexOf(id):20;
      const light=cfg.profile==='light'&&s.volume?sample[4]*10:0;
      return penalty-stock+(I[id].published?0:1e7)+(s.choices[id]==='overlap'?500:0)+light+pref;
    };
    return candidates.sort((a,b)=>score(a)-score(b)||a-b)[0];
  }
  function preview(rid,settings={},runs=1) {
    const cfg=options(settings),r=R[rid];
    demand(Object.hasOwn(R,rid),'Unknown recipe '+rid);
    demand(Number.isInteger(runs)&&runs>0&&runs<=batchCap,'Invalid run count');
    const chosen={};
    for(const s of r.inputs) {
      const id=pick(r,s,cfg,cfg.stock);
      chosen[s.slot]={id,props:raw(id,cfg)};
    }
    const result=chemistry.assess(r,chosen);
    for(const out of result.outputs) out.quantity=chemistry.amount(out.id,out.rate,runs);
    return {...result,recipe:+rid,runs,seconds:runs*r.seconds,
      producers:ids(r.facilities).map(id=>({id,cap:r.facilities[id],jobs:Math.ceil(runs/r.facilities[id])}))};
  }
  function unlocks(id,owned=[]) {
    const machine=I[id];
    demand(machine?.facilities?.length&&owned.every(f=>facilitiesById[f]),'Choose a facility');
    const products=sorted(machine.facilities.flatMap(r=>R[r].outputs.map(o=>o.type_id)));
    const byOthers=tid=>sorted(I[tid].linked.flatMap(r=>ids(R[r].facilities))).filter(f=>f!==+id);
    const exclusive=products.filter(t=>!byOthers(t).length);
    const productSet=fs=>new Set(fs.flatMap(f=>I[f].facilities.flatMap(r=>R[r].outputs.map(o=>o.type_id))));
    const current=productSet(owned);
    return {id:+id,recipes:machine.facilities,products,exclusive,
      gained:products.filter(t=>!current.has(t)),lost:[...current].filter(t=>!products.includes(t)).sort(asc)};
  }

  // Search the finite producer graph separately. A self recipe needs a seed.
  function routeTo(owned,targets) {
    const done=new Set(owned), paths=new Map(owned.map(i=>[i,[]]));
    while(true) {
      const hit=targets.find(i=>done.has(i));
      if(hit) return {id:hit,path:paths.get(hit)};
      const additions=[];
      for(const f of facilities) if(!done.has(f.id)) {
        const src=f.linked.flatMap(r=>ids(R[r].facilities)).find(x=>done.has(x));
        if(src) additions.push([f.id,[...paths.get(src),f.id]]);
      }
      if(!additions.length) return null;
      for(const [id,path] of additions) {done.add(id);paths.set(id,path);}
    }
  }

  let combinations;
  function coverage(owned=ids(base)){
    demand(Array.isArray(owned)&&owned.every(id=>facilitiesById[id]),'Choose only facility types');
    if(!combinations){
      combinations=[];
      for(let mask=0;mask<2**facilities.length;mask++){
        const group=facilities.filter((_,j)=>mask&(1<<j)).map(f=>f.id);
        const jobs=sorted(group.flatMap(f=>I[f].facilities));
        const products=sorted(jobs.flatMap(r=>R[r].outputs.map(o=>o.type_id)));
        combinations.push({facilities:group,jobs,products});
      }
    }
    const full=combinations.at(-1);
    const key=sorted(owned).join(',');
    const current=combinations.find(x=>x.facilities.join(',')===key);
    function minimal(k){
      const all=combinations.filter(x=>x[k].length===full[k].length);
      return all.filter(x=>!all.some(y=>y!==x&&y.facilities.every(f=>x.facilities.includes(f))))
        .map(x=>({facilities:x.facilities,missing:x.facilities.filter(i=>!owned.includes(i)),jobs:x.jobs.length,products:x.products.length}));
    }
    const next=facilities.filter(f=>!owned.includes(f.id)).map(f=>{
      const station=unlocks(f.id,owned),path=routeTo(owned,[f.id]);
      return {id:f.id,name:f.name,gain:station.gained.length,extraJobs:f.facilities.filter(r=>!current.jobs.includes(r)),path:path?.path??null};
    }).sort((a,b)=>(a.path==null)-(b.path==null)||(a.path?.length??0)-(b.path?.length??0)||b.gain-a.gain||a.id-b.id);
    return {combinations:combinations.length,owned:current.facilities,jobs:current.jobs.length,products:current.products.length,
      missingProducts:full.products.filter(i=>!current.products.includes(i)),missingJobs:full.jobs.filter(r=>!current.jobs.includes(r)),
      coverProducts:minimal('products'),coverJobs:minimal('jobs'),next,
      assumption:'Direct coverage across available facility types. Installed capacity, materials, power, permissions and custody are separate. A path describes producer access only.'};
  }
  function plan(targets,settings={}) {
    const cfg=options(settings);
    checkMap(targets,I,'goal');
    demand(Object.values(targets).some(n=>n>0),'Choose a positive target');
    const errors=[],warnings=new Set(), needs={}, stockUsed={}, jobs=[], built=[], selected={};
    const lots={}, lines={}, summary={}, outputGoals={}, autoRoutes={}, simulated=new Set();
    const starting=ids(cfg.facilities).filter(id=>cfg.facilities[id]>0);
    const total=id=>sum((lots[id]||[]).map(l=>l.quantity));
    const add=(id,quantity,props,ready,source)=>{
      if(quantity>epsilon) (lots[id]??=[]).push({id:+id,quantity,props,ready,source});
    };
    const online=(id,n,ready)=>{
      demand(Number.isInteger(n)&&n>0&&n+(lines[id]?.length||0)<=1000,'Limit of 1000 lanes per type. Disable target installation for export lots.');
      (lines[id]??=[]).push(...Array(n).fill(ready));
    };
    for(const f of starting) online(f,cfg.facilities[f],0);
    for(const id of ids(cfg.stock)) add(id,cfg.stock[id],raw(id,cfg),0,'stock');
    function selectRoute(id,goal=false) {
      if(id in cfg.routes) return cfg.routes[id];
      const rs=I[id].linked.map(r=>R[r]);
      const make=rs.find(r=>r.activity==='manufacturing');
      if(make) return make.recipe;
      if(!rs.length||(!goal&&cfg.mode==='refined')) return 0;
      if(id in autoRoutes) return autoRoutes[id];
      const candidates=[];
      for(const r of rs) {
        if(r.recipe===299) continue;
        const s=r.inputs[0];
        const g=preview(r.recipe,cfg).outputs.find(o=>o.id===id);
        if(g.quantity>epsilon) candidates.push({rid:r.recipe,rate:g.quantity/s.quantity,rock:r.recipe>=12&&r.recipe<=28,
          onsite:ids(r.facilities).some(f=>lines[f]),stocked:total(s.type_id)>=s.quantity,clean:!g.failures.length});
      }
      const preferred=candidates.sort((a,b)=>b.clean-a.clean||b.onsite-a.onsite||b.stocked-a.stocked||b.rock-a.rock||b.rate-a.rate||a.rid-b.rid)[0];
      if(preferred) autoRoutes[id]=preferred.rid;
      return preferred?.rid||0;
    }

    function consume(id,quantity) {
      const parts=[];
      for(const lot of lots[id]||[]) {
        if(lot.quantity<epsilon||quantity<=epsilon) continue;
        const n=Math.min(quantity,lot.quantity);
        lot.quantity-=n; quantity-=n;
        if(lot.source==='stock') stockUsed[id]=(stockUsed[id]||0)+n;
        parts.push({...lot,quantity:n});
      }
      return parts;
    }

    function supply(id,quantity,chain=[],goal=false) {
      demand(Number.isFinite(quantity)&&quantity>0,'Invalid request for '+name(id));
      const parts=consume(id,quantity);
      let short=quantity-sum(parts.map(x=>x.quantity));
      if(short>epsilon) {
        const rid=selectRoute(id,goal);
        if(rid&&!chain.includes(id)) {
          craft(id,short,R[rid],[...chain,id]);
          const made=consume(id,short);
          parts.push(...made);
          short-=sum(made.map(x=>x.quantity));
        } else if(rid) errors.push({stage:'cycle',id,chain});
        if(short>epsilon) {
          needs[id]=(needs[id]||0)+short;
          parts.push({id,quantity:short,props:raw(id,cfg),ready:0,source:'external'});
        }
      }
      if(!parts.length) throw Error('Quantity below precision for '+name(id));
      const props=chemistry.merge(parts);
      if(parts.length>1 && parts.some(p=>Object.keys(p.props).some(k=>Math.abs(p.props[k]-props[k])>1e-9)))
        warnings.add('Mixed lots of '+name(id)+'. Verify the actual stack draw and blended properties.');
      return {id,quantity,props,ready:Math.max(...parts.map(p=>p.ready)),sources:[...new Set(parts.map(p=>p.source))],
        allocations:parts.map(({quantity,source})=>({quantity,source}))};
    }

    function producer(r,chain) {
      const choices=cfg.producers[r.recipe]?[cfg.producers[r.recipe]]:ids(r.facilities);
      const available=choices.filter(f=>lines[f]);
      if(available.length) return available.sort((a,b)=>Math.min(...lines[a])-Math.min(...lines[b])||
        r.facilities[b]-r.facilities[a]||a-b)[0];
      const seed=facilities.map(f=>f.id).filter(f=>total(f)>=1);
      const path=routeTo([...ids(lines),...seed],choices);
      if(!path||!cfg.bootstrap) {
        errors.push({stage:'facility',recipe:r.recipe,alternatives:choices});
        simulated.add(choices[0]);online(choices[0],1,0);
        return choices[0];
      }
      // Install only the missing link. Its own supply call finds its producer.
      const f=path.id;
      if(chain.includes(f)&&total(f)<1) {
        errors.push({stage:'cycle',id:f,chain});
        simulated.add(f);online(f,1,0);
      } else {
        const delivered=supply(f,1,chain);
        if(!lines[f]) online(f,1,delivered.ready);
        built.push({id:f,n:1,ready:delivered.ready,source:delivered.sources,allocations:delivered.allocations});
      }
      return f;
    }

    function schedule(fid,r,runs,ready) {
      const lanes=lines[fid], cap=r.facilities[fid], per=r.seconds;
      const start=lanes.map(t=>Math.max(t,ready));
      // Earliest common completion for integral runs and per-job handoff costs.
      const time=n=>n*per+Math.ceil(n/cap)*cfg.overhead;
      const capacity=t=>{
        const cycle=cap*per+cfg.overhead;
        const batches=Math.floor(t/cycle);
        return batches*cap+Math.max(0,Math.floor((t-batches*cycle-cfg.overhead)/per));
      };
      let lo=0,hi=Math.ceil(Math.min(...start)+time(runs));
      demand(Number.isSafeInteger(hi),'Schedule exceeds safe precision');
      while(lo<hi) {
        const mid=Math.floor((lo+hi)/2);
        if(sum(start.map(t=>capacity(Math.max(0,mid-t))))>=runs) hi=mid;
        else lo=mid+1;
      }
      let left=runs;
      const split=[];
      for(const i of ids(start).sort((a,b)=>start[a]-start[b]||a-b)) {
        const n=Math.min(left,capacity(Math.max(0,hi-start[i])));
        if(n<=0) continue;
        left-=n;
        lanes[i]=start[i]+time(n);
        split.push({lane:i+1,start:start[i],end:lanes[i],runs:n,jobs:Math.ceil(n/cap)});
      }
      demand(left===0,'Incomplete schedule');
      const busy=runs*per, count=sum(split.map(l=>l.jobs)), work=busy+count*cfg.overhead;
      const s=summary[fid]??={id:fid,machines:lanes.length,busy:0,jobs:0,work:0};
      s.jobs+=count;s.work+=work;s.busy+=busy;
      return {facility:fid,runs,cap,count,busy,start:Math.min(...split.map(l=>l.start)),end:Math.max(...split.map(l=>l.end)),split};
    }

    function craft(id,short,r,chain) {
      const fid=producer(r,chain);
      const choices={},probe={};
      for(const s of r.inputs) {
        const key=r.recipe+':'+s.slot;
        const pickId=selected[key]??pick(r,s,cfg,Object.fromEntries(ids(s.choices).map(i=>[i,total(i)])));
        if(!s.type_id) selected[key]=pickId;
        choices[s.slot]=pickId;
        probe[s.slot]={id:pickId,props:raw(pickId,cfg)};
      }
      const product=r.outputs.find(x=>x.type_id===id);
      const rate=product.yield_op ? chemistry.assess(r,probe).outputs.find(o=>o.id===id).rate : product.quantity;
      const cap=r.facilities[fid];
      const nFor=(rate,n)=>Math.floor(n/cap)*chemistry.amount(id,rate,cap)+chemistry.amount(id,rate,n%cap);
      if(!(rate>0&&nFor(rate,cap)>0)) {
        errors.push({stage:'yield',recipe:r.recipe,id});
        return;
      }
      let runs=Math.max(1,Math.ceil((short-epsilon)/rate));
      if(product.yield_op) {
        const full=chemistry.amount(id,rate,cap);
        const groups=Math.floor((short-epsilon)/full);
        runs=groups*cap+Math.max(1,Math.ceil((short-full*groups-epsilon)/rate));
        while(nFor(rate,runs)<short-epsilon&&runs<=batchCap)runs++;
      }
      demand(Number.isSafeInteger(runs)&&runs<=batchCap,'Excessive production lot');
      const inputs={};
      for(const s of r.inputs) {
        const tid=choices[s.slot];
        // Draw exact mass in FIFO order. The density aggregate is total mass
        // divided by total volume. Every route for a volume input in this
        // snapshot is a one-hop recovery from fixed, external inputs.
        const volume=s.volume==null?null:runs*s.volume;
        let amount=volume==null?runs*s.quantity:0;
        if(volume!=null){
          let left=volume;
          for(const portion of lots[tid]||[]){
            if(left<=0)break;
            if(portion.quantity<epsilon)continue;
            const mass=Math.min(portion.quantity,left*portion.props[4]);
            amount+=mass;left-=mass/portion.props[4];
          }
          if(left>0){
            const rid=selectRoute(tid);
            const density=rid?preview(rid,cfg).outputs.find(o=>o.id===tid).props[4]:probe[s.slot].props[4];
            amount+=left*density;
          }
        }
        const lot=supply(tid,amount,chain);
        if(volume!=null&&Math.abs(volume*lot.props[4]-amount)>Math.max(epsilon,amount*1e-10))
          errors.push({stage:'density',id:tid,recipe:r.recipe,slot:s.slot});
        inputs[s.slot]=lot;
        if(s.choices[tid]==='overlap') warnings.add('Check '+name(tid)+' against the trait limits in recipe '+r.recipe+', slot '+s.slot+'.');
      }
      const result=chemistry.assess(r,inputs);
      errors.push(...result.errors.map(x=>({...x,recipe:r.recipe})));
      const timing=schedule(fid,r,runs,Math.max(0,...Object.values(inputs).map(x=>x.ready)));
      const ordinal=jobs.length+1;
      const yields=result.outputs.map(o=>{
        const quantity=sum(timing.split.map(l=>Math.floor(l.runs/cap)*chemistry.amount(o.id,o.rate,cap)+
          chemistry.amount(o.id,o.rate,l.runs%cap)));
        if(quantity>epsilon) add(o.id,quantity,o.props,timing.end,ordinal);
        return {id:o.id,quantity,props:o.props};
      });
      if(yields.find(o=>o.id===id).quantity<short-epsilon)
        errors.push({stage:'yield',recipe:r.recipe,id,detail:'Batch floors or input variants reduced yield.'});
      jobs.push({ordinal,recipe:r.recipe,product:id,...timing,inputs,outputs:yields});
    }
    const goals=ids(targets).filter(id=>targets[id]>0);
    const fRank=id=>[95302,95486,99663,98511,97517,97518,99033].indexOf(id);
    for(const id of goals.sort((a,b)=>(fRank(a)<0?20:fRank(a))-(fRank(b)<0?20:fRank(b))||a-b)) {
      const result=supply(id,targets[id],[],true);
      outputGoals[id]=result;
      if(facilitiesById[id]&&cfg.install) {
        online(id,targets[id],result.ready);
        built.push({id,n:targets[id],ready:result.ready,source:result.sources,allocations:result.allocations,goal:true});
      }
    }
    const surplus=Object.fromEntries(ids(lots).map(id=>[id,sum(lots[id].filter(x=>x.source!=='stock').map(x=>x.quantity))])
      .filter(([,n])=>n>epsilon));
    for(const m of Object.values(summary))m.machines=lines[m.id].length;
    const byMachine=Object.values(summary).sort((a,b)=>b.work/b.machines-a.work/a.machines||a.id-b.id);
    const duration=Math.max(0,...jobs.map(j=>j.end));
    const errorsByStep=[...new Map(errors.map(e=>[JSON.stringify(e),e])).values()];
    const external=ids(needs).map(id=>({id,quantity:needs[id],name:name(id),unit:I[id].kind==='continuous'?'kg':'units',
      routes:I[id].linked}));
    const stations=ids(lines).map(id=>{
      const a=I[id].attrs, n=lines[id].length;
      return {id,n,placeholder:simulated.has(id),online:n*(a[30]??0),active:a[6466]==null?null:n*a[6466]};
    });
    return {targets:outputGoals,starting:cfg.facilities,built,jobs,external,stockUsed,surplus,
      duration,serial:sum(byMachine.map(x=>x.busy)),jobCount:sum(byMachine.map(x=>x.jobs)),
      stations,onlineMW:sum(stations.map(x=>x.online)),knownActionMW:sum(stations.map(x=>x.active??0)),
      unknownDraw:stations.filter(x=>x.active===null).map(x=>x.id),byMachine,
      bottleneck:byMachine[0]?.id??null,selected,autoRoutes,
      errors:errorsByStep,warnings:[...warnings],status:errors.length?'blocked':external.length?'supply needed':'conditional',
      assumption:'Input grades affect checks and density. Recovery and output stats use reference points. External inputs available at time zero. New facilities require installation. No server or fit guarantee.'};
  }

  function factory(targets,settings={},hours=1) {
    demand(Number.isFinite(hours)&&hours>0,'Invalid time budget');
    const startup=plan(targets,settings);
    // Repeat the demand from scratch with installed machines. Do not count initial inventory twice.
    const installed={...(settings.facilities??base)};
    for(const f of startup.built) installed[f.id]=(installed[f.id]||0)+f.n;
    const steady=plan(targets,{...settings,facilities:installed,stock:{},bootstrap:false,install:false});
    const lines=steady.byMachine.map(m=>({...m,
      copiesNeeded:Math.ceil(m.work/(3600*hours)),
      utilization:m.work/(3600*hours*m.machines),
      lotsPerHour:3600*m.machines/m.work}));
    const rate=lines.length&&!startup.errors.length&&!steady.errors.length?Math.min(...lines.map(x=>x.lotsPerHour)):null;
    return {startup,steady,lines,hours,lotsPerHour:rate,unitsPerHour:rate==null?null:
      Object.fromEntries(ids(steady.targets).map(i=>[i,steady.targets[i].sources.includes('external')?null:rate*targets[i]])),
      assumption:'Fixed assignment, steady-state workload ceiling. Requires feedstock, overlap, power, space and buffers. Rounded jobs repeat without carrying surplus.'};
  }

  return {coverage,chemistry,resolve,search,name,plan,preview,unlocks,routeTo,options,facilities,factory,raw,base};
}
if(typeof module!=='undefined') module.exports=createEngine;
