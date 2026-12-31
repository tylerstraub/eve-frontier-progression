'use strict';

// An assembly is an independent location, inventory owner and power domain.
// Named presets are examples, never an inference about the user's actual property.
function createFleet(d,e,a){
  const I=d.items,R=d.recipes,entries=Object.entries,vals=Object.values;
  const ids=x=>Object.keys(x).map(Number);
  const sum=xs=>xs.reduce((s,x)=>s+x,0);
  const add=(map,id,n)=>{map[id]=(map[id]||0)+n;};
  const near=1e-7;
  const assert=(condition,msg)=>{if(!condition)throw Error(msg);};
  const records=new Map();
  const roles=d.designs.filter(x=>!x.level).map(x=>x.role);
  const templates=[
    ['workshop','industry',0,'safe','Field workshop'],
    ['depot','storage',1,'safe','Stores'],
    ['factory','factory',1,'safe','Workshop'],
    ['mill','refinery',2,'safe','Refinery'],
    ['print','printworks',2,'safe','Printworks'],
    ['yard','yard',2,'safe','Shipyard'],
    ['fuel','fuel',2,'safe','Fuel works'],
    ['home','settlement',2,'safe','Recovery'],
    ['miner','mining',2,'belt','Rock miner'],
    ['rift','rift',2,'rift','Rift crew'],
    ['haul','hauler',2,'safe','Freight'],
    ['patrol','combat',2,'range','Patrol'],
    ['scout','explorer',2,'range','Deep scout'],
    ['repair','support',2,'safe','Tender'],
    ['expedition','expedition',2,'range','Expedition']
  ];
  const phases=[
    {key:'field',title:'Secure a foothold',label:'Field start',scenario:'salvage',sites:['workshop','miner'],
     advice:'Keep a functioning Emergency Printer and Processor. Test a round trip from a resource site and build a spare Emergency Assembler before splitting the workshop.',
     test:'Two loads arrive, the workshop can restart and the outbound vessel can get home.'},
    {key:'outpost',title:'Separate storage and work',label:'Small outpost',scenario:'assembler',sites:['depot','factory','miner','haul'],
     advice:'Place a separately powered depot first. Put the starter factory nearby. Keep a hauler available and prove both directions of the cargo handoff. Use the factory planner to build missing industrial equipment.',
     test:'One vessel can leave without taking the only fuel, machine or restart stock.'},
    {key:'deep',title:'Split the deep safe',label:'Deep safe',scenario:'basket',sites:['depot','mill','print','yard','fuel','home','miner','rift','haul','patrol','scout'],
     advice:'Separate bulk processing, component printing and final assembly. Keep crude grades apart and deliver them to the fuel works. Add field vessels as their missions justify them.',
     test:'Run three deliveries from raw inputs to finished products. Replenish a field ship without interrupting production.'},
    {key:'resilient',title:'Remove single points of failure',label:'Resilient network',scenario:'rail',sites:['depot','mill','print','yard','fuel','home','miner','rift','haul','patrol','scout','repair','expedition','reserve','relief'],
     advice:'Keep an independent repair and restart path at another location. Simulate loss of a permission, hauler or shop. Duplicate the service that actually stops your mission.',
     test:'A second hauler can take over and the backup workshop can rebuild the chain from separately accessible inputs.'}
  ];
  function makeSite(id,name,role,level,zone='safe'){
    return {id,name,role,level,zone,online:true,send:true,receive:true,stock:{},reserve:{}};
  }
  function preset(key='deep'){
    const phase=phases.find(p=>p.key===key);
    assert(phase,'Unknown network preset');
    const sites=phase.sites.map(i=>{
      if(i==='reserve')return makeSite(i,'Backup shop','factory',2,'fallback');
      if(i==='relief')return makeSite(i,'Backup freight','hauler',1,'fallback');
      const [id,role,level,zone,name]=templates.find(t=>t[0]===i);
      const stage=key==='resilient'?3:key==='field'?0:key==='outpost'?1:Math.max(2,level);
      return makeSite(id,name,role,stage,zone);
    });
    const start=sites[0].id;
    return {preset:key,sites,carrier:key==='field'?'miner':'haul',source:start,
      ore:'miner',crude:phase.sites.includes('rift')?'rift':start,
      destination:key==='field'?'workshop':key==='outpost'?'factory':'yard',
      localSeconds:45,remoteSeconds:600,staged:true,blocked:[],assign:{},haulers:{},tripSeconds:{}};
  }
  function record(role,level){
    const key=role+'/'+level;
    if(!records.has(key)){
      const s=a.design(role,level),screen=a.evaluate(s);
      const facilities=Object.fromEntries(ids(s.targets).filter(i=>I[i].facilities.length).map(i=>[i,s.targets[i]]));
      records.set(key,{screen,facilities,targets:s.targets,stationary:s.stationary,title:s.title});
    }
    return records.get(key);
  }
  function validName(value,label){
    assert(typeof value==='string'&&value.trim()&&value.length<=64&&!/[\x00-\x1f]/.test(value),'Invalid '+label);
    return value.trim();
  }
  function mapping(value,label){
    assert(value&&typeof value==='object'&&!Array.isArray(value),'Expected a map for '+label);
    return {...value};
  }
  const policyFields=['choices','routes','points','mode','producers','overhead','profile'];
  function policy(raw={}){
    const value=mapping(raw,'order config');
    assert(Object.keys(value).every(k=>policyFields.includes(k)),'Use only material, route, producer and handling fields in an order policy');
    e.options(value);
    return value;
  }
  function validate(doc){
    assert(doc&&Array.isArray(doc.sites)&&doc.sites.length>=1&&doc.sites.length<=64,'Choose 1 to 64 assemblies');
    const sites=[],known=new Set();
    for(const s of doc.sites){
      assert(s&&typeof s.id==='string'&&/^[a-z][a-z0-9_-]{0,31}$/.test(s.id)&&!(s.id in {})&&!known.has(s.id),'Choose unique assembly identifiers');
      known.add(s.id);
      const t={id:s.id,name:validName(s.name,'assembly label'),role:s.role,level:s.level,zone:validName(s.zone,'location')};
      assert(roles.includes(s.role)||s.role==='custom','Unknown site role');
      assert(Number.isInteger(s.level)&&s.level>=0&&s.level<4,'Unknown stage');
      for(const k of ['online','send','receive']){
        assert(typeof s[k]==='boolean','Confirm online status, dispatch and receipt for each site');
        t[k]=s[k];
      }
      for(const k of ['stock','reserve']){t[k]=s[k]===undefined?{}:mapping(s[k],k);e.options({stock:t[k]});}
      for(const i of ids(t.reserve))assert(t.reserve[i]<=(t.stock[i]||0),'Reserve exceeds stock at '+s.name);
      if(s.facilities!==undefined){t.facilities=mapping(s.facilities,'facilities');e.options({facilities:t.facilities});}
      if(s.bays!==undefined){
        assert(Array.isArray(s.bays)&&s.bays.length<=200&&s.bays.every(n=>Number.isFinite(n)&&n>0&&n<=1e8),'Invalid general bay list');
        t.bays=[...s.bays];
      }
      if(s.fitted!==undefined){
        t.fitted=mapping(s.fitted,'fitted');a.missing({targets:{}},t.fitted);
      }
      if(s.role==='custom')assert(t.facilities&&t.bays,'Custom sites need explicit facilities and bays');
      if(s.role==='custom'&&s.stationary!=null){
        assert(typeof s.stationary==='boolean','Confirm whether the custom site is anchored');
        t.stationary=s.stationary;
      }
      sites.push(t);
    }
    const net={sites,preset:phases.some(p=>p.key===doc.preset)?doc.preset:'custom',blocked:[],assign:{},haulers:{},tripSeconds:{}};
    net.staged=doc.staged===undefined?true:doc.staged;
    assert(typeof net.staged==='boolean','Unknown staging policy');
    for(const k of ['carrier','source','ore','crude','destination']){
      assert(known.has(doc[k]),'Unknown assembly for '+k);net[k]=doc[k];
    }
    for(const k of ['localSeconds','remoteSeconds']){
      assert(Number.isInteger(doc[k])&&doc[k]>=0&&doc[k]<=864000,'Enter whole seconds per transfer');
      net[k]=doc[k];
    }
    assert(doc.blocked===undefined||Array.isArray(doc.blocked),'Invalid blocked lanes');
    for(const pair of doc.blocked||[]){
      assert(Array.isArray(pair)&&pair.length===2&&pair.every(x=>known.has(x)),'Unknown blocked connection');
      net.blocked.push([...pair]);
    }
    for(const [r,id] of entries(doc.assign===undefined?{}:mapping(doc.assign,'assign'))){
      assert(Object.hasOwn(R,r)&&known.has(id),'Unknown recipe or assigned site');net.assign[r]=id;
    }
    for(const field of ['haulers','tripSeconds']){
      const map=doc[field]===undefined?{}:doc[field];
      assert(map&&typeof map==='object'&&!Array.isArray(map),'Expected a map of routes');
      for(const [route,value] of entries(map)){
        const pair=route.split('>');
        assert(pair.length===2&&pair.every(x=>known.has(x))&&pair[0]!==pair[1],'Unknown haul route');
        if(field==='haulers')assert(known.has(value),'Unknown assigned carrier');
        else assert(Number.isInteger(value)&&value>=0&&value<=864000,'Invalid route time');
        net[field][route]=value;
      }
    }
    return net;
  }
  function inspect(raw){
    const net=validate(raw);
    const sites=net.sites.map(t=>{
      const b=t.role==='custom'?null:record(t.role,t.level);
      const facilities=t.facilities??b.facilities;
      const bays=t.bays??b.screen.generalBays;
      const screen=b?.screen;
      const available={};
      if(t.online&&t.send)for(const id of ids(t.stock)){
        const n=t.stock[id]-(t.reserve[id]||0);
        if(n>near)available[id]=n;
      }
      return {...t,facilities,bays,available,cargo:sum(bays),maxBay:Math.max(0,...bays),stationary:b?.stationary??t.stationary??null,
        screen:screen?{mass:screen.loads[0].mass,load:Math.max(...screen.loads.map(l=>l.ratio)),
          online:screen.online,margin:screen.margin,anchor:screen.anchor,upkeep:screen.upkeep,activation:screen.activation,
          rated:screen.rated,starved:screen.starved,ore:screen.ore,crude:screen.crude,exchange:screen.exchange,
          exterior:screen.exterior}:null,
        custom:!!(t.facilities||t.bays),fitted:t.fitted??b?.targets??{}};
    });
    const byId=Object.fromEntries(sites.map(s=>[s.id,s]));
    const providers={};
    for(const t of sites)if(t.online)for(const f of ids(t.facilities))if(t.facilities[f]>0)(providers[f]??=[]).push(t.id);
    const products=[...new Set(ids(providers).flatMap(f=>e.unlocks(f).products))].sort((x,y)=>x-y);
    const exposure=sites.filter(s=>s.online).map(s=>{
      const left=ids(providers).filter(f=>providers[f].some(i=>i!==s.id));
      const keep=new Set(left.flatMap(f=>e.unlocks(f).products));
      const lost=products.filter(id=>!keep.has(id));
      const roles=['source','ore','crude','destination','carrier'].filter(k=>net[k]===s.id);
      for(const [route,t] of entries(net.haulers))if(t===s.id)roles.push('haul '+route);
      return {site:s.id,roles,lost};
    }).filter(x=>x.lost.length||x.roles.length).sort((x,y)=>y.lost.length-x.lost.length);
    return {net,sites,byId,providers,products,exposure};
  }
  function volume(id,quantity,props={}){
    const i=I[id],unit=i.kind==='continuous'&&props[4]>0?1/props[4]:i.volume;
    return Number.isFinite(unit)&&unit>0?unit*quantity:null;
  }
  // A conservative transport count. Keep grades/types separate per handoff.
  // Continuous draws may split, while each discrete item must fit one bay.
  function transport(id,quantity,bays,props){
    const size=volume(id,quantity,props),v=size==null?null:size/quantity;
    if(!size)return {volume:null,trips:null,error:'No positive packed volume. Confirm an on-site assembly or towing route.'};
    const units=I[id].kind==='continuous'?sum(bays)/v:sum(bays.map(b=>Math.floor(b/v+1e-10)));
    if(units<=0)return {volume:size,trips:null,error:'No eligible general bay fits one unit.'};
    return {volume:size,trips:Math.max(1,Math.ceil(quantity/units-1e-10))};
  }
  // Pack staged loads into general bays. Full homogeneous trips are counted in
  // bulk. Spare slivers on those full trips are conservatively ignored.
  function combinedTrips(rows,bays){
    if(!rows.length)return 0;
    if(!bays.length||rows.some(r=>r.errors.length||r.volume==null))return null;
    const whole=new Map(),total=sum(bays);
    let liquid=0;
    for(const r of rows){
      if(I[r.id].kind==='continuous'){liquid+=r.volume;continue;}
      const x=whole.get(r.id)||{n:0,unit:I[r.id].volume};
      x.n+=r.n;whole.set(r.id,x);
    }
    const room=[];let trips=0;
    for(const {n,unit} of [...whole.values()].sort((x,y)=>y.unit-x.unit)){
      let left=n;
      function fill(){
        for(let i=0;i<room.length&&left>0;i++){
          const qty=Math.min(left,Math.floor(room[i]/unit+1e-10));
          left-=qty;room[i]=Math.max(0,room[i]-qty*unit);
        }
      }
      fill();
      if(!left)continue;
      const per=sum(bays.map(v=>Math.floor(v/unit+1e-10)));
      if(per<1)return null;
      const full=Math.max(0,Math.floor((left-1)/per));
      trips+=full;left-=full*per;
      trips++;room.push(...bays);fill();
      assert(!left,'Could not pack discrete shipment');
    }
    return trips+Math.max(0,Math.ceil((liquid-sum(room))/total-1e-10));
  }
  function supplySite(net,id){
    if(id===99388)return net.crude;
    if(id>=97937&&id<=97953)return net.ore;
    return net.source;
  }
  const department=(rid,f)=>[298,299,300].includes(+rid)?'fuel':({
    95302:'printworks',97517:'printworks',98511:'yard',99663:'yard',95486:'refinery',97518:'refinery',99033:'settlement'
  })[f];
  function plan(doc,targets,config={},includeTrace=false){
    const {net,byId,sites,providers,products,exposure}=inspect(doc);
    const truck=(from,to)=>byId[net.haulers[from+'>'+to]??net.carrier];
    const issues=[],cautions=new Set(),stock={},producers={...config.producers},facilities={};
    const problem=(reason,extra={})=>issues.push({reason,...extra});
    const active=sites.filter(x=>x.online);
    const online=ids(providers);
    // One virtual lane per type recovers the recipe chain and capped lots.
    // Actual machine counts, times and transfers are assigned again at each site.
    for(const f of online)facilities[f]=1;
    for(const t of active)for(const [id,n] of entries(t.available))add(stock,id,n);
    const placementProblems=[];
    for(const [rid,site] of entries(net.assign)){
      const t=byId[site];
      const matches=ids(R[rid].facilities).filter(f=>t.online&&t.facilities[f]>0);
      if(!matches.length)placementProblems.push({reason:'Assigned producer unavailable',site,recipe:+rid});
      else if(producers[rid]&&!matches.includes(producers[rid]))placementProblems.push({reason:'Machine pin conflicts with site assignment',site,recipe:+rid});
      else producers[rid]??=matches.sort((a,b)=>R[rid].facilities[b]-R[rid].facilities[a]||a-b)[0];
    }
    // An anchored line is preferred when it can do the same work.
    for(const r of vals(R)){
      if(producers[r.recipe])continue;
      const types=ids(r.facilities).filter(f=>providers[f]?.length);
      const direct=r.outputs.some(o=>targets[o.type_id]>0);
      const atDestination=types.filter(f=>providers[f].includes(net.destination));
      if(direct&&atDestination.length){
        producers[r.recipe]=atDestination.sort((x,y)=>r.facilities[y]-r.facilities[x]||x-y)[0];
        continue;
      }
      const home=types.filter(f=>providers[f].some(site=>byId[site].role===department(r.recipe,f)));
      const fixed=types.filter(f=>providers[f].some(site=>byId[site].stationary));
      const eligible=home.length?home:fixed;
      if(eligible.length===1)producers[r.recipe]=eligible[0];
      if(eligible.length>1&&r.activity!=='manufacturing')
        producers[r.recipe]=eligible.sort((x,y)=>r.facilities[y]-r.facilities[x]||x-y)[0];
    }
    const cfg=e.options({...config,producers,stock,facilities,bootstrap:false,install:false});
    const p=e.plan(targets,cfg);
    issues.push(...placementProblems.filter(x=>p.jobs.some(j=>j.recipe===x.recipe)));
    const arrivals=p.external.map(x=>({...x,site:supplySite(net,x.id)}));
    const warnings=['Each example assumes the listed equipment is already installed. All transfers require actual authority, access, docking, enough free space and receipt.',
      'External supplies are staged at named origins. Mining, market availability and travel risk are outside the timetable. Same-type stock uses one grade sample across sites.',
      'Each carrier uses free general bays. Distinct carriers can run in parallel and need separate operators. Include loading, positioning, docking and return time in each trip. Staging combines ready stock and external inputs on each route. Manufactured goods move as required.'];
    const result={sites,exposure,coverage:products.length,targets,arrivals,errors:p.errors,issues,warnings,
      steps:[],movements:[],shipments:[],routes:[],work:[],remaining:{},produced:{},delivery:null,haulSeconds:null,
      operations:null,provided:{},carriers:[],haulPeak:null,status:'blocked',ceiling:null,bottleneck:null,jobCount:p.jobCount};
    if(includeTrace){
      const traces=(typeof require==='function'?require('./trace'):createTrace)(d);
      result.trace=traces.selected(p);
      for(const n of result.trace.nodes){
        if(n.kind==='job'){n.start=null;n.end=null;}
        if(n.kind==='ready')n.sites=providers[n.id]||[];
        if(n.kind==='external')n.site=supplySite(net,n.id);
        if(n.kind==='goal')n.site=net.destination;
      }
      result.trace.external=arrivals;
      result.trace.status='blocked';
      result.trace.assumption='Locations on installed machines are alternatives. Job sites and shipment IDs describe the selected policy. External goods require acquisition. Check issues and status before relying on this trace.';
    }
    if(p.errors.length||issues.length)return result;
    const lots=Object.fromEntries(sites.map(t=>[t.id,{...t.available}]));
    const ledger=Object.fromEntries(sites.map(t=>[t.id,{...t.stock}]));
    const surplus=Object.fromEntries(sites.map(t=>[t.id,{}]));
    const used=Object.fromEntries(sites.map(t=>[t.id,{}]));
    const stage=Object.fromEntries(sites.map(t=>[t.id,{}]));
    const controls=Object.fromEntries(active.map(t=>[t.id,Object.fromEntries(ids(t.facilities).filter(f=>t.facilities[f]>0)
      .map(f=>[f,Array(t.facilities[f]).fill(0)]))]));
    const moves=result.movements,steps=result.steps;
    const forbidden=new Set(net.blocked.map(([x,y])=>x+'>'+y));
    const clocks={};let finish=0;
    function handoff(from,to,id,n,props,ready,consumer,origin,slot){
      if(from===to)return ready;
      const x=byId[from],y=byId[to],local=x.zone===y.zone;
      const carrier=truck(from,to);
      const route=from+'>'+to,roundTrip=net.tripSeconds[route]??(local?net.localSeconds:net.remoteSeconds);
      const status=transport(id,n,carrier.bays,props);
      const errors=[];
      if(!x.online||!x.send)errors.push('Dispatch unavailable');
      if(!y.online||!y.receive)errors.push('Receipt unavailable');
      if(!carrier.online||!carrier.send||!carrier.receive||carrier.stationary)errors.push('Carrier unavailable');
      if(carrier.stationary==null)cautions.add('Confirm that '+carrier.name+' is a mobile carrier with an available operator.');
      if(forbidden.has(route))errors.push('Route closed');
      if(status.error)errors.push(status.error);
      const discrete=I[id].kind==='discrete';
      if(!discrete&&!(props[4]>0)&&I[id].volume>0)cautions.add(e.name(id)+' uses the declared volume per unit because there is no density property. Confirm actual hold usage.');
      if(discrete&&I[id].volume>y.maxBay+near)cautions.add(y.name+' needs a verified destination for '+e.name(id)+'. One item exceeds its largest general bay.');
      if(status.volume>y.cargo+near)cautions.add('Stage the load at '+y.name+' in smaller parcels or confirm dedicated storage.');
      const trips=status.trips,seconds=(trips||0)*roundTrip;
      const start=Math.max(clocks[carrier.id]||0,ready),clock=start+seconds;
      clocks[carrier.id]=clock;
      const row={id,n,from,to,consumer,origin,slot,local,trips,carrier:carrier.id,roundTrip,volume:status.volume,start,end:clock,errors};
      moves.push(row);
      if(errors.length)problem(errors.join(' · '),{from,to,id,consumer});
      return clock;
    }
    function deliver(target,to,consumer,slot){
      const {id}=target;
      let ready=0;
      for(const allocation of target.allocations){
        const {quantity:n,source}=allocation;
        if(source==='stock'){
          let left=n;
          const suppliers=active.filter(t=>lots[t.id][id]>near).sort((x,y)=>{
            const cost=t=>t.id===to?-1:forbidden.has(t.id+'>'+to)||!byId[to].receive?10:t.zone===byId[to].zone?0:1;
            return cost(x)-cost(y)||lots[y.id][id]-lots[x.id][id];
          });
          for(const site of suppliers){
            const q=Math.min(left,lots[site.id][id]);
            if(q<=near)continue;
            lots[site.id][id]-=q;ledger[site.id][id]-=q;
            add(used[site.id],id,q);
            left-=q;
            ready=Math.max(ready,handoff(site.id,to,id,q,e.raw(id,cfg),0,consumer,'stock',slot));
            if(left<=near)break;
          }
          assert(left<1e-5,'Inventory accounting mismatch');
        }else if(typeof source==='number'){
          const job=steps[source-1],o=p.jobs[source-1].outputs.find(x=>x.id===id);
          assert(job&&o,'Missing earlier lot');
          add(surplus[job.site],id,-n);
          ready=Math.max(ready,handoff(job.site,to,id,n,o.props,job.end,consumer,source,slot));
        }else{
          if(source!=='external')problem('Mixed-density replacement requires a manual material handoff',{id,consumer});
          const from=supplySite(net,id);
          if(!byId[from].online)problem('External supply point offline',{site:from,id});
          ready=Math.max(ready,handoff(from,to,id,n,e.raw(id,cfg),0,consumer,'external',slot));
        }
      }
      return ready;
    }
    function selectSite(j){
      const f=j.facility;
      const chosen=net.assign[j.recipe];
      if(chosen)return chosen;
      if(targets[j.product]&&providers[f].includes(net.destination))return net.destination;
      const preferred=department(j.recipe,f);
      const cost=t=>[t.role===preferred?0:t.stationary?1:2,Math.min(...controls[t.id][f]),t.id===net.destination?0:1];
      return providers[f].map(id=>byId[id]).sort((x,y)=>{
        const c=cost(x),b=cost(y);
        return c[0]-b[0]||c[1]-b[1]||c[2]-b[2]||x.id.localeCompare(y.id);
      })[0].id;
    }
    // Preserve original job boundaries to keep per-job recovery floors valid.
    // Allocate equal full jobs to the earliest lanes, then the remaining run group.
    function schedule(j,site,earliest){
      const lanes=controls[site][j.facility];
      const full=Math.floor(j.runs/j.cap),tail=j.runs%j.cap;
      const ready=lanes.map(t=>Math.max(t,earliest));
      const time=n=>n*R[j.recipe].seconds+cfg.overhead;
      const cycle=time(j.cap);
      const split=lanes.map((v,i)=>({lane:i+1,start:ready[i],end:ready[i],runs:0,jobs:0}));
      if(full){
        let low=Math.min(...ready),high=low+cycle*full;
        assert(Number.isSafeInteger(high),'Unsafe scheduling horizon');
        const capacity=(t,start)=>Math.max(0,Math.floor((t-start)/cycle));
        while(low<high){
          const mid=low+Math.floor((high-low)/2);
          if(sum(ready.map(t=>capacity(mid,t)))>=full)high=mid;else low=mid+1;
        }
        let remaining=full;
        for(const index of ids(lanes).sort((x,y)=>ready[x]-ready[y]||x-y)){
          const n=Math.min(remaining,capacity(high,ready[index]));
          if(n<=0)continue;
          remaining-=n;
          const x=split[index];x.runs+=n*j.cap;x.jobs+=n;x.end+=n*cycle;
        }
        assert(!remaining,'Incomplete lane assignment');
      }
      if(tail){
        const x=split.reduce((p,q)=>p.end<=q.end?p:q);
        x.runs+=tail;x.jobs++;x.end+=time(tail);
      }
      const active=split.filter(x=>x.runs);
      for(const x of active)lanes[x.lane-1]=x.end;
      const work=sum(active.map(x=>x.end-x.start));
      const w=stage[site][j.facility]??={site,id:j.facility,machines:lanes.length,work:0,jobs:0};
      w.work+=work;w.jobs+=j.count;
      return {start:Math.min(...active.map(x=>x.start)),end:Math.max(...active.map(x=>x.end)),split:active,work};
    }
    for(const j of p.jobs){
      const site=selectSite(j);
      const earliest=Math.max(0,...entries(j.inputs).map(([slot,x])=>deliver(x,site,j.ordinal,+slot)));
      const times=schedule(j,site,earliest);
      steps.push({site,ordinal:j.ordinal,product:j.product,facility:j.facility,recipe:j.recipe,
        runs:j.runs,cap:j.cap,jobs:j.count,...times,inputs:entries(j.inputs).map(([slot,x])=>({slot:+slot,id:x.id,n:x.quantity})),
        outputs:j.outputs.map(x=>({id:x.id,n:x.quantity}))});
      for(const x of j.outputs)add(surplus[site],x.id,x.quantity);
      finish=Math.max(finish,times.end);
    }
    if(!byId[net.destination].online)problem('Delivery destination offline',{site:net.destination});
    for(const x of vals(p.targets))finish=Math.max(finish,deliver(x,net.destination,'delivery'));
    // Replay the same location assignments under both transfer rules. Staging
    // cannot advance a manufactured output before its producing job completes.
    function replay(staged){
      for(const x of vals(controls))for(const lanes of vals(x))lanes.fill(0);
      for(const t of sites)stage[t.id]={};
      const haulClocks={};
      let end=0;
      const assigned=[],shipments=[],batches=new Map(),byStep=new Map();
      for(const [i,m] of moves.entries()){
        const ready=m.origin==='external'||m.origin==='stock';
        const key=staged&&ready?m.from+'>'+m.to:String(i);
        if(!batches.has(key))batches.set(key,[]);
        batches.get(key).push(m);
        if(!byStep.has(m.consumer))byStep.set(m.consumer,[]);
        byStep.get(m.consumer).push(key);
      }
      const sent=new Map();
      function arrival(consumer){
        let last=0;
        for(const key of byStep.get(consumer)||[]){
          if(!sent.has(key)){
            const group=batches.get(key),m=group[0],types={};
            const ready=typeof m.origin==='number'?assigned[m.origin-1].end:0;
            const carrier=byId[m.carrier];
            const start=Math.max(ready,haulClocks[m.carrier]||0);
            const trips=group.length===1?m.trips:combinedTrips(group,carrier.bays);
            const duration=(trips||0)*m.roundTrip;
            const haulClock=start+duration;
            haulClocks[m.carrier]=haulClock;
            const index=shipments.length+1;
            for(const row of group){
              add(types,row.id,row.n);
              row.shipment=index;row.start=start;row.end=haulClock;
            }
            shipments.push({index,from:m.from,to:m.to,local:m.local,carrier:m.carrier,roundTrip:m.roundTrip,trips,volume:sum(group.map(x=>x.volume||0)),
              types,duration,start,end:haulClock,handoffs:group.length,blocked:trips==null||group.some(x=>x.errors.length)});
            sent.set(key,haulClock);
          }
          last=Math.max(last,sent.get(key));
        }
        return last;
      }
      for(const j of p.jobs){
        const old=steps[j.ordinal-1];
        const parents=vals(j.inputs).flatMap(x=>x.sources.filter(s=>typeof s==='number').map(s=>assigned[s-1].end));
        const earliest=Math.max(arrival(j.ordinal),...parents);
        const times=schedule(j,old.site,earliest);
        assigned.push({...old,...times});
        end=Math.max(end,times.end);
      }
      end=Math.max(end,arrival('delivery'));
      return {end,assigned,shipments,seconds:sum(shipments.map(x=>x.duration)),trips:sum(shipments.map(x=>x.trips||0))};
    }
    const alt=replay(!net.staged),chosen=replay(net.staged);
    finish=chosen.end;
    result.steps=chosen.assigned;
    result.shipments=chosen.shipments;
    result.comparison=issues.length?null:{
      staged:net.staged,trips:chosen.trips,delivery:finish,haul:chosen.seconds,
      alternateTrips:alt.trips,alternateDelivery:alt.end,alternateHaul:alt.seconds};
    const routes={};
    for(const m of chosen.shipments){
      const k=m.from+'>'+m.to;
      const r=routes[k]??={from:m.from,to:m.to,local:m.local,carrier:m.carrier,roundTrip:m.roundTrip,trips:0,volume:0,seconds:0,handoffs:0,types:{},blocked:false};
      r.handoffs+=m.handoffs;r.volume+=m.volume;r.seconds+=m.duration;
      r.trips+=m.trips||0;r.blocked||=m.blocked;
      for(const [id,n] of entries(m.types))add(r.types,id,n);
    }
    const tidy=xs=>Object.fromEntries(entries(xs).map(([site,list])=>[site,Object.fromEntries(entries(list).filter(([,v])=>v>near))]));
    for(const row of vals(surplus))for(const n of vals(row))assert(n>=-1e-5,'Coproduct accounting mismatch');
    result.remaining=tidy(ledger);
    result.produced=tidy(surplus);
    result.provided=tidy(used);
    result.routes=vals(routes).sort((x,y)=>y.seconds-x.seconds||y.volume-x.volume);
    result.work=vals(stage).flatMap(vals).sort((x,y)=>y.work/y.machines-x.work/x.machines);
    const haulers={};
    for(const r of result.routes){
      const h=haulers[r.carrier]??={site:r.carrier,work:0,trips:0,routes:0,volume:0};
      h.work+=r.seconds;h.trips+=r.trips;h.volume+=r.volume;h.routes++;
    }
    result.carriers=vals(haulers).sort((x,y)=>y.work-x.work||x.site.localeCompare(y.site));
    const haul=chosen.seconds,haulPeak=result.carriers[0]?.work??0;
    const peak=result.work[0],limit=peak?peak.work/peak.machines:0;
    if(!issues.length){
      result.delivery=finish;
      result.haulSeconds=haul;result.haulPeak=haulPeak;
      result.operations=sum(result.work.map(x=>x.work));
      result.bottleneck=haulPeak>limit?{site:result.carriers[0].site,kind:'transport',work:haulPeak}:peak?{...peak,kind:'production'}:null;
      result.ceiling=peak&&Math.max(haulPeak,limit)>0?3600/Math.max(haulPeak,limit):null;
      result.status=arrivals.length?'supply needed':'conditional';
    }
    if(result.trace){
      const indexed=Object.fromEntries(result.trace.nodes.map(n=>[n.key,n]));
      for(const n of result.trace.nodes){
        if(n.kind==='job'){
          const row=result.steps[n.step-1];
          n.site=row.site;n.start=row.start;n.end=row.end;n.lanes=row.split;
        }
        if(n.kind==='stock')n.sites=sites.filter(t=>result.provided[t.id][n.id]>0).map(t=>t.id);
      }
      for(const edge of result.trace.edges){
        const target=indexed[edge.to],source=indexed[edge.from];
        edge.toSite=target.site;
        if(edge.kind==='machine'){edge.fromSite=target.site;continue;}
        if(source.site)edge.fromSite=source.site;
        const consumer=target.step??'delivery',origin=source.step??source.kind;
        edge.shipments=[...new Set(moves.filter(m=>m.consumer===consumer&&m.id===edge.id&&m.origin===origin&&m.slot===edge.slot).map(m=>m.shipment))];
      }
      result.trace.status=result.status;
    }
    result.warnings.push(...cautions,...p.warnings);
    return result;
  }
  function trace(doc,targets,config={}){
    const {trace,delivery,issues,warnings,routes,shipments,carriers,provided,bottleneck,jobCount}=plan(doc,targets,config,true);
    return {...trace,delivery,issues,warnings,routes,shipments,carriers,provided,bottleneck,jobCount};
  }
  function dispatch(doc,targets,config={}){
    const first=plan(doc,targets,config);
    const empty={...doc,sites:doc.sites.map(t=>({...t,stock:{},reserve:{}}))};
    const repeat=plan(empty,targets,config);
    return {first,repeat,assumption:'The repeat run resets all loose stock. No output or coproduct carryover. Workload ceiling assumes repeatable assignment, buffer space, independent powered queues, timely collection and steady incoming materials.'};
  }
  function alternatives(doc,targets,config={},hours=1){
    assert(Number.isFinite(hours)&&hours>0&&hours<=100000,'Invalid delivery window');
    const original=validate(doc);
    const clean={...original,sites:original.sites.map(t=>({...t,stock:{},reserve:{}}))};
    const base=plan(clean,targets,config);
    const summarize=p=>({delivery:p.delivery,ceiling:p.ceiling,haul:p.haulSeconds,work:p.operations,
      trips:p.comparison?.trips??null,peak:p.bottleneck,status:p.status});
    const result={reference:summarize(base),hours,windowSeconds:hours*3600,options:[],
      assumption:'Repeat the same basket with empty inventory. Each trial makes one change. New capacity assumes verified space, permissions, power and operators. Elapsed time uses the selected scheduling policy. A ceiling is a workload bound.'};
    if(base.status==='blocked'||base.delivery==null){
      result.verdict='Resolve equipment, material or transfer gates before comparing expansion.';
      return result;
    }
    const info=inspect(clean);
    const test=(kind,site,id,edit,note)=>{
      const copy=structuredClone(clean),node=copy.sites.find(t=>t.id===site);
      edit(copy,node);
      const run=plan(copy,targets,config);
      const delta=run.delivery==null?null:base.delivery-run.delivery;
      const gain=run.ceiling!=null&&base.ceiling!=null?run.ceiling-base.ceiling:null;
      result.options.push({kind,site,id,note,secondsSaved:delta,rateGain:gain,alternative:summarize(run)});
    };
    for(const w of base.work){
      const t=info.byId[w.site];
      if(w.machines>=1000)continue;
      test('machine',w.site,w.id,(_,s)=>{s.facilities={...t.facilities,[w.id]:w.machines+1};},
       'One more lane at this site. Check the actual fit and simultaneous draw. A single capped job still uses one machine.');
    }
    if(base.movements.length){
      const c=info.byId[clean.carrier];
      for(const assignment of base.carriers){
        const ship=info.byId[assignment.site];
        if(ship.bays.length<200)test('hold',ship.id,98308,(_,s)=>{s.bays=[...ship.bays,I[98308].capacity];},
          'One additional empty general hold. Loaded range and transfer time are held constant.');
      }
      const helpers=info.sites.filter(s=>s.role==='hauler'&&s.online&&s.send&&s.receive&&s.cargo>0);
      for(const r of base.routes.slice(0,3)){
        const spare=helpers.filter(s=>s.id!==r.carrier).sort((a,b)=>b.cargo-a.cargo)[0];
        if(spare)test('split',spare.id,null,n=>{n.haulers[r.from+'>'+r.to]=spare.id;},
          'Assign '+info.byId[r.from].name+' → '+info.byId[r.to].name+' to this carrier. Allow separate crew and verify the trip time.');
      }
      test('staging',c.id,null,n=>{n.staged=!n.staged;},clean.staged?
        'Dispatch ready inputs separately. Useful where staging space is scarce.':'Combine ready inputs on each route. Verify staging space.');
      if(clean.localSeconds>0&&base.routes.some(r=>r.local)){
        test('handling',c.id,null,n=>{n.localSeconds=Math.floor(clean.localSeconds/2);},
          'Halve the default handoff time for local trips. Route overrides stay fixed. This is a sensitivity check. Verify the improvement with a timed delivery.');
      }
      for(const r of base.routes.filter(x=>x.local&&x.handoffs>1).slice(0,2)){
        const origin=info.byId[r.from],dest=info.byId[r.to];
        const origins=new Set(base.movements.filter(m=>m.from===r.from&&m.to===r.to&&typeof m.origin==='number').map(m=>m.origin));
        const work=base.steps.filter(j=>origins.has(j.ordinal));
        const f=work[0]?.facility;
        if(!f||!origin.stationary||!dest.stationary||(dest.facilities[f]||0)+origin.facilities[f]>1000)continue;
        test('combine',dest.id,f,(n,t)=>{
          const old=n.sites.find(z=>z.id===origin.id);
          t.facilities={...dest.facilities,[f]:(dest.facilities[f]||0)+origin.facilities[f]};
          old.facilities={...origin.facilities,[f]:0};
          for(const j of work.filter(j=>j.facility===f))n.assign[j.recipe]=dest.id;
        },'Move the '+e.name(f)+' lanes from '+origin.name+' to this site for the linked jobs. Check spare cells, mass, power and loss of isolation.');
      }
      for(const r of base.routes.filter(x=>!x.local).slice(0,2)){
        const x=info.byId[r.from],y=info.byId[r.to];
        const move=x.stationary?x:y.stationary?y:null;
        if(!move)continue;
        const neighbor=move===x?y:x;
        test('relocate',move.id,null,(_,s)=>{s.zone=neighbor.zone;},
          'Place this service at '+neighbor.name+'’s location. Includes all changed routes. Movement, exposure and relocation cost require separate review.');
      }
    }
    result.options.sort((x,y)=>(y.secondsSaved??-Infinity)-(x.secondsSaved??-Infinity)||(y.rateGain??0)-(x.rateGain??0));
    const win=result.options.find(r=>r.secondsSaved>0);
    if(!base.work.length)result.verdict='No manufacturing workload in this repeat order. Check external sourcing and delivery.';
    else if(base.delivery<=result.windowSeconds)
      result.verdict='The repeat order fits this window under the stated assumptions. Test three deliveries before expanding.';
    else if(win)result.verdict='The repeat order exceeds the window. The first positive time saving below is the strongest tested change for delivery latency.';
    else result.verdict='No tested change shortens delivery. Review critical ingredient dependencies, transfers and collection before adding machines.';
    return result;
  }
  function upgrade(site,role,level){
    const t=inspect({sites:[site],carrier:site.id,source:site.id,ore:site.id,crude:site.id,destination:site.id,
      localSeconds:0,remoteSeconds:0}).sites[0];
    const next=a.design(role,level);
    const diff=a.missing(next,t.fitted);
    return {site:site.id,role,level,...diff};
  }
  return {roles,phases,makeSite,preset,record,validate,policy,inspect,volume,transport,combinedTrips,plan,trace,dispatch,upgrade,alternatives};
}
if(typeof module!=='undefined')module.exports=createFleet;
