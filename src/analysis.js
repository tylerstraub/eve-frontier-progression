'use strict';

function createAnalysis(d,e) {
  const {items:I,recipes:R}=d;
  const all=Object.values(I),keys=x=>Object.keys(x).map(Number);
  const sum=xs=>xs.reduce((a,b)=>a+b,0);
  const count=ids=>ids.reduce((a,i)=>{a[i]=(a[i]||0)+1;return a;},{});
  const cells=i=>i.mount?i.mount.length*i.mount.height*i.mount.width:i.cells?.length??0;
  const published=all.filter(i=>i.published&&i.linked.length);
  const mounts=published.filter(i=>i.mount);
  function sample(id) {
    if(!I[id])throw Error('Unknown reference type');
    return I[id].reference;
  }
  function attrs(i,props={}) {
    const a={...i.attrs};
    for(const k of keys(props)) {
      const bridge=d.properties[k].attribute;
      if(bridge) a[bridge]=props[k];
    }
    return a;
  }
  // An explicit question and a direction for each metric. Empty cells remain unknown.
  const groups={
    power:['Generators',[95318,98996,98997],['a11','mwCell','a6617','mass','cells'],
      'The C-Reactor leads on rated output if you can supply suitable C-Fuel. Use a D-Reactor for a D-Fuel line. Keep an Emergency Generator for a smaller footprint. Check the actual temperature limit and the fuel in each bay.'],
    engines:['Propulsion engines',[95320,97359,97360],['thrustLinks','a6252','mass','cells','a6413','a6415'],
      'R50 supports six thrusters. R25 supports four in a smaller space. Each additional thruster spends an exterior slot. The fuel curve and loaded mass can change the better choice. A multiplier is not measured speed.'],
    boosts:['Leap boosters',[98872,98873],['a6560','cells','mass','a30'],
      'The twin offers a larger boost. Both need an available Leap output. Its two ports and the exterior limit constrain how many you can use.'],
    storage:['Cargo holds',[95315,98308,98833,99029,99201],['capacity','cargoCell','cells','mass'],
      'The Cargo Hold is the large general option. An Ore Hold adds little extra nominal volume and restricts what it takes. Reserve crude storage for the extractor. The exterior Cargo Container uses an exterior slot.'],
    weapons:['Weapon platforms',[98686,95753,95317],['reach','a30','a6','a669','cells','charges'],
      'Railgun leads preview reach. Stuttergun trades reach for lower online draw and a shorter base delay. Check slugs versus chemical rounds, charge buffers, linked rooms and cooling. Range alone cannot rank damage per second.'],
    mining:['Mining tools',[95317,95503],['reach','a77','a5803','a6','a30','a73'],
      'A Cutting Laser targets rock. The Crude Matter Extractor targets rifts. Different feedstocks and lenses prevent a direct yield comparison. Budget coolant and space for the matching rack.'],
    lenses:['Doped mining lenses',[83895,83896,83897,83898],['p212','p214','p213','p218','p217','p215'],
      'On the reference blend, Eclipsite leads thermal damage and Gravionite minimizes wear per event. The wear chance, beam tick and target determine the practical trade. Compare delivered material over one trip.'],
    repair:['Repair systems',[95316,98295],['a83','a6','a30','a73','reach','cells'],
      'Use an internal unit for section repair. The exterior unit has a different target and charge requirement. Verify shielding state, activation cost and actual restored integrity.'],
    sections:['Body sections',published.filter(i=>i.part==='part').map(i=>i.id),['cells','connectors','surfaces','mass','p257','cellsPerT'],
      'R02 has the most interior cells in the catalogue. A utility section may offer better cells per tonne. Check contiguous blocks, joints and every ancestor load before adding mass.'],
    roots:['Root sections',published.filter(i=>i.part==='root').map(i=>i.id),['p257','cells','connectors','mass','cellsPerT'],
      'The root carries the entire tree. Compare a matched set of manufactured properties. Independent limits do not describe a real hull.'],
    joints:['Joints',published.filter(i=>i.part==='adaptor').map(i=>i.id),['connectors','p257','mass','cells'],
      'An adaptor can bottleneck a branch even when the root has room. Check joint orientation and the child rating after parent limits.'],
    printers:['Printers',[95302,97517],['exclusive','products','recipes','cells','a30','a6466'],
      'Add the Printer for chambers, optics and ammunition. Retain access to Emergency Printer products through a working Assembler before retiring a machine.'],
    processors:['Processors',[95486,97518],['rockBatch','recipes','products','cells','a30','a6466'],
      'A full processor accepts two additional stack sources. The 17 standard rock jobs double their run cap. Each run still lists one second. Two lines increase simultaneous processing capacity.'],
    assemblers:['Assemblers',[99663,98511],['products','exclusive','cells','a30','a6466'],
      'The full Assembler covers every Emergency Assembler product plus 42 more. It occupies twice as many cells and lists twice the active draw. Keep a second lane if assembly is the bottleneck.'],
    shell:['Shells',published.filter(i=>i.category==='Shell').map(i=>i.id),['p261','p262','p259','p260','mass'],
      'Compare tolerance and mass alongside the required frame, C-Salt and Nursery access. Confirm which Shell is actually available for recovery.'],
    charge:['Ammunition',[82126,82128,98687],['a117','a118','volume','mass'],
      'Slug Round belongs to the Stuttergun. Railgun Slug belongs to the Railgun. Damage channels are individual declarations before hit resolution.'],
    defense:['Defense and cooling',[99034,99551,95763,95759],['cells','a30','a6466','a6638','a6305','a2688','mass'],
      'The shield, Quench, scrambler and brace solve different problems. Quench adds thermal conductance. Non-locality has no demonstrated direct bridge to shield strength.'],
    sensors:['Sensors',[95322,95718,95678,98847,98670],['a30','a6','reach','a6619','a6621','cells','mass'],
      'Choose a Gravity Sensor and link the scanner or detector for the signal you need. The Material Analyzer answers a different question about composition.'],
    modules:['All modules',mounts.map(i=>i.id),['cells','mass','a30','a6466','a6','volume'],
      'Filter by role before using a cost ranking. A blank is an absent declaration. Compare the specific attributes and port types on the item pages.']
  };
  for(const system of new Set(mounts.map(i=>i.mount.system))) {
    const label=system[0].toUpperCase()+system.slice(1);
    const ids=mounts.filter(i=>i.mount.system===system).map(i=>i.id);
    groups['system-'+system]=[label+' modules',ids,['mass','cells','a30','volume','a6','a6466'],
      'This is a catalogue system. Check the job, placement side and links of each candidate before substituting it.'];
  }
  const metrics={
    mass:['Mass · kg','min'],volume:['Packed m³','min'],cells:['Cells','min'],capacity:['Storage m³','max'],
    cargoCell:['m³ / cell','max'],mwCell:['MW / cell','max'],thrustLinks:['Thruster ports','max'],
    reach:['Preview m','max'],charges:['Charge types','max'],connectors:['Connectors','max'],surfaces:['Plating cells','max'],
    cellsPerT:['Cells / t','max'],products:['Products','max'],recipes:['Jobs listed','max'],
    exclusive:['Exclusive','max'],rockBatch:['Rock cap','max']
  };
  const labels={6:'Activation MJ',11:'Rated MW',30:'Online MW',73:'Cycle ms',77:'Mining m³',83:'Repair HP',
    117:'Kinetic',118:'Thermal',669:'Delay ms',5803:'Efficiency %',6252:'Thrust factor',6305:'EM reduction',
    6413:'Fuel knee',6415:'Fuel reach',6466:'Active MW',6560:'Leap boost',6617:'Unfuelled MW',6619:'Depth m',
    6621:'Scan rate',6638:'Heat rejection',2688:'Structure HP'};
  for(const a of Object.values(d.attributes)) metrics['a'+a.attribute]=[labels[a.attribute]||a.name,
    [4,6,30,73,669,1795,6466,6554,6641].includes(a.attribute)?'min':'max'];
  for(const p of Object.values(d.properties)) metrics['p'+p.prop]=[p.name,
    [142,179,182,184,187,213,214,217,251,264,267,271,272,279].includes(p.prop)?'min':'max'];
  function metric(i,key,basis) {
    const props=basis==='blend'?sample(i.id):{};
    const a=attrs(i,props),n=cells(i);
    const mass=props[142]??i.mass;
    if(/^a\d+$/.test(key)) return a[key.slice(1)]??null;
    if(/^p\d+$/.test(key)) {
      const p=key.slice(1);
      return basis==='blend'?props[p]??null:(a[d.properties[p]?.attribute]??null);
    }
    switch(key) {
      case 'mass':return mass;
      case 'cells':return n;
      case 'volume':return i.volume;
      case 'capacity':return i.capacity;
      case 'cargoCell':return n?i.capacity/n:null;
      case 'mwCell':return n&&a[11]!=null?a[11]/n:null;
      case 'reach':return i.reach?.length&&a[54]?a[54]*i.reach[0].factor:null;
      case 'charges':return i.charges?.filter(c=>c.published).length??null;
      case 'thrustLinks':return i.ports.find(p=>p.direction==='output'&&p.kind===4)?.max_links??null;
      case 'connectors':return i.connectors?.length??0;
      case 'surfaces':return i.surfaces??0;
      case 'cellsPerT':return mass>0?1000*n/mass:null;
      case 'products':return i.facilities.length?e.unlocks(i.id).products.length:null;
      case 'exclusive':return i.facilities.length?e.unlocks(i.id).exclusive.length:null;
      case 'recipes':return i.facilities.length||null;
      case 'rockBatch':return R[12].facilities[i.id]??null;
      default:throw Error('Unknown comparison column');
    }
  }
  function compare(group,sort,basis='blend',direction,subset) {
    if(!Object.hasOwn(groups,group)) throw Error('Unknown comparison '+group);
    const [label,ids,fields,advice]=groups[group];
    const selected=subset||ids;
    const cols=[...fields]; sort=sort||cols[0];
    if(!Object.hasOwn(metrics,sort)||!['blend','base'].includes(basis)) throw Error('Unknown metric or basis');
    if(!cols.includes(sort))cols.unshift(sort);
    const order=direction||(['sections','roots','joints'].includes(group)&&sort==='cells'?'max':metrics[sort][1]);
    if(!['min','max'].includes(order)) throw Error('Unknown direction');
    const rows=selected.map(id=>({id,name:e.name(id),values:Object.fromEntries(cols.map(c=>[c,metric(I[id],c,basis)]))}));
    rows.sort((a,b)=>{
      const x=a.values[sort],y=b.values[sort];
      return (x==null)-(y==null)||(order==='min'?1:-1)*(x-y)||a.id-b.id;
    });
    const leaders=rows.filter(r=>r.values[sort]!=null&&r.values[sort]===rows[0].values[sort]).map(r=>r.id);
    return {group,label,basis,sort,order,leaders,advice,columns:cols.map(c=>({key:c,label:metrics[c][0]})),rows};
  }

  function evaluate(spec,props=sample) {
    const modules=spec.modules, parts=spec.parts;
    const loads=parts.map((id,s)=>{
      const installed=modules.filter(m=>m.section===s).map(m=>I[m.id]);
      const group=[I[id],...installed];
      const mass=sum(group.map(i=>props(i.id)[142]??i.mass));
      const high=sum(group.map(i=>i.bounds[142]?.[1]??i.mass));
      const capacity=props(id)[257]??6000000;
      const lower=I[id].bounds[257]?.[0]??6000000;
      const used=sum(installed.filter(i=>i.mount.placement==='interior').map(cells));
      return {section:s,id,mass,high,capacity,lower,used,total:cells(I[id])};
    });
    // Original designs are a star rooted at section zero.
    const root=loads[0];
    root.mass=sum(loads.map(x=>x.mass));root.high=sum(loads.map(x=>x.high));
    for(const l of loads) {
      if(l.section) {
        l.capacity=Math.min(l.capacity,root.capacity*0.8);
        l.lower=Math.min(l.lower,root.lower*0.8);
      }
      l.ratio=l.mass/l.capacity;
      l.stress=l.high/l.lower;
    }
    const installed=modules.map(m=>I[m.id]);
    const a=installed.map(i=>attrs(i,props(i.id)));
    const total=key=>sum(a.map(v=>v[key]??0));
    const online=total(30);
    const rated=total(11);
    const upkeep=sum(a.map(v=>(v[6417]||0)*(v[6641]||0)/6000));
    const starved=Math.max(0,...a.map(v=>Math.min(v[11]??0,v[6617]??0)));
    const activation=total(6466), burst=total(6), energy=total(6417);
    const general=sum(installed.filter(i=>[98308,95315,99029].includes(i.id)).map(i=>i.capacity));
    const held=key=>sum(installed.filter(i=>i.id===key).map(i=>i.capacity));
    const exterior=installed.filter(i=>i.mount.placement==='exterior').length;
    const fuel=total(5679);
    const anchor=total(6616)*root.mass/1e6;
    const generalBays=installed.filter(i=>[98308,95315,99029].includes(i.id)).map(i=>i.capacity).sort((x,y)=>y-x);
    const margin=rated-online-upkeep-activation-anchor;
    const openDraw=installed.filter(i=>i.facilities.length&&i.attrs[6466]==null).map(i=>i.id);
    const warnings=['Confirm exterior orientation, hatch access, pointing, occupied ports, links and feature gates in the fitting preview.',
      'Rated output assumes sufficient fuel and thermal headroom. Anchor, capacitor recharge and active effects need a fitted quote.'];
    if(loads.some(l=>l.stress>1))warnings.push('Heavy material endpoints exceed at least one load limit. Inspect actual mass and load rating before committing.');
    if(loads.some(l=>l.ratio>0.85))warnings.push('Less than 15% structural margin on the modeled build. Recheck all branches under load.');
    if(online+upkeep+anchor>starved)warnings.push('Unfuelled ceiling below estimated upkeep. Keep a restart plan and independent fuel.');
    if(anchor)warnings.push('Anchor estimate uses empty mass and the variant power per kilotonne. Verify braking, actual holding draw, fuel access and the powered state before leaving the site.');
    if(margin<0)warnings.push('Known demand exceeds rated generation. Reduce the simultaneous workload or change the power plant.');
    if(openDraw.length) warnings.push('No explicit activation draw on '+[...new Set(openDraw)].map(e.name).join(', ')+'.');
    if(installed.some(i=>i.id===98686))warnings.push('Bring Railgun Slugs and coolant. Manufacturing a gun does not supply ammunition.');
    if(installed.some(i=>i.id===95503))warnings.push('Source a compatible C-Lens separately.');
    return {loads,exterior,modules:modules.length,online,rated,upkeep,starved,activation,
      margin,anchor,generalBays,energy,burst,quench:total(6638),fuel,
      cargo:general,ore:held(98833),crude:held(99201),exchange:held(98662),warnings,
      assumption:'Reference output properties. Independent local power. Per-assembly load screen excludes cargo, damage, mesh clearance and live grants. Stress combines independent extremes.'};
  }

  function heat({mass,start=500,ambient=295,heat=0,seconds=60,quench=0,capacity=2.5,conductance=0.625,threshold=500}) {
    if(![mass,start,ambient,heat,seconds,quench,capacity,conductance,threshold].every(x=>Number.isFinite(x)&&x>=0&&x<=1e14)||!mass||!capacity||!conductance)
      throw Error('Invalid thermal input');
    const tonnes=mass/1000, C=capacity*tonnes, G=conductance*tonnes**(2/3)+42*quench/0.625;
    const equilibrium=ambient+heat/G, tau=C/G, end=equilibrium+(start-equilibrium)*Math.exp(-seconds/tau);
    const crosses=(start-threshold)*(equilibrium-threshold)<0;
    return {end,equilibrium,tau,crossing:start===threshold?0:crosses?tau*Math.log((start-equilibrium)/(threshold-equilibrium)):null,
      assumption:'Constant-load screen. Heat is a synthetic rate in client units, independent of MW. Check actual coefficients, environment and fitted rejection.'};
  }

  function design(role,tier) {
    const s=d.designs.find(x=>x.role===role&&x.level===+tier);
    if(!s)throw Error('Unknown design or stage');
    return s;
  }
  function missing(spec,fitted) {
    for(const [id,n] of Object.entries(fitted)) {
      if(!Object.hasOwn(I,id)||!Number.isInteger(n)||n<0||n>100000) throw Error('Invalid fitted count');
    }
    const diff=(a,b)=>Object.fromEntries(keys(a).filter(id=>a[id]>(b[id]||0)).map(id=>[id,a[id]-(b[id]||0)]));
    const needed=diff(spec.targets,fitted),spare=diff(fitted,spec.targets);
    const total=sum(Object.values(spec.targets));
    return {needed,spare,total,matched:total-sum(Object.values(needed)),
      assumption:'Type counts only. Reuse depends on removal, permissions, working condition, variants, packing and access. Never remove a sole producer on this basis.'};
  }
  function template(id) {
    const t=d.templates[id];
    if(!Object.hasOwn(d.templates,id))throw Error('Unknown template');
    return {fitted:count([...t.sections.map(s=>s.part),...t.modules.map(m=>m.type_id)]),
      facilities:count(t.modules.filter(x=>I[x.type_id].facilities.length).map(x=>x.type_id)),
      stock:{},assumption:'Template inventory excluded. Confirm equipment access and online state.'};
  }

  // Parse only the type-level fields. Discard host, identity, stack and location data.
  function importProfile(raw) {
    if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('Expected a profile or inventory report');
    const doc=raw.value??raw;
    const stock={},fitted={},facilities={},warnings=[];
    const lookup=row=>{
      const key=row.type_id??row.type_name??row.type;
      try {return e.resolve(key);}
      catch {
        const matches=all.filter(i=>i.published&&i.name.toLowerCase()===String(key).trim().toLowerCase());
        if(matches.length===1){
          const id=matches[0].id;
          warnings.push('Ambiguous label resolved to the only published match, type '+id+'. Verify before using.');
          return id;
        }
        throw Error('Unknown or ambiguous type. Use an explicit catalogue type ID.');
      }
    };
    if(Array.isArray(doc.cargo)) {
      for(const row of doc.cargo) {
        const id=lookup(row);
        if(!Number.isFinite(row.quantity)||row.quantity<0)throw Error('Invalid cargo quantity');
        stock[id]=(stock[id]||0)+row.quantity;
      }
      warnings.push('Cargo totals only. Dock and container stocks excluded. Verify variants and transfer access.');
    }
    if(Array.isArray(doc.sections)) {
      const modules=[...(doc.unplaced||[])];
      for(const section of doc.sections){
        const id=lookup(section);
        if(!I[id].part||!Array.isArray(section.modules))throw Error('Expected a section with modules');
        fitted[id]=(fitted[id]||0)+1;
        modules.push(...section.modules);
      }
      if(doc.installed!=null&&doc.installed!==modules.length) throw Error('Incomplete fit report');
      for(const row of modules) {
        const id=lookup(row);
        if(!I[id].mount)throw Error('Expected a fitted module');
        fitted[id]=(fitted[id]||0)+1;
        if(row.online===true&&I[id].facilities.length)facilities[id]=(facilities[id]||0)+1;
      }
      warnings.push('All fitted equipment counted. Only explicitly online producers assumed usable.');
    }
    const profile={};
    for(const [field,values,present] of [['stock',stock,doc.cargo],['fitted',fitted,doc.sections],['facilities',facilities,doc.sections]]) {
      if(Array.isArray(present))profile[field]=values;
      else if(doc[field]!==undefined) {
        if(!doc[field]||typeof doc[field]!=='object'||Array.isArray(doc[field]))throw Error('Invalid '+field);
        profile[field]={};
        for(const [key,n] of Object.entries(doc[field])) {
          const id=e.resolve(key);
          if(profile[field][id]!==undefined)throw Error('Repeated type '+id);
          profile[field][id]=n;
        }
      }
    }
    if(Array.isArray(doc.cargo)){
      if(Array.isArray(doc.containers)){
        const available=doc.containers.filter(c=>c.dedicated===false&&Number.isFinite(c.free_m3)&&c.free_m3>0);
        profile.bays=available.map(c=>c.free_m3);
        warnings.push('Free bay volumes use explicitly non-dedicated containers only. Check reservations, previous loads and actual transfer rules.');
        if(doc.containers.some(c=>c.free_m3<0))warnings.push('A container reported an overfill. Verify it before assigning freight.');
      }else profile.bays=null;
    }else if(Object.hasOwn(doc,'bays'))profile.bays=doc.bays;
    if(profile.bays!=null&&(!Array.isArray(profile.bays)||profile.bays.length>200||
       profile.bays.some(n=>!Number.isFinite(n)||n<=0||n>1e8)))throw Error('Invalid free bay list');
    if(!Object.keys(profile).length)throw Error('No supported profile fields found');
    e.options(profile);
    if(profile.fitted)missing({targets:{}},profile.fitted);
    return {profile,warnings:[...new Set(warnings)]};
  }
  function source(id) {
    const i=I[id];
    if(!i) throw Error('Unknown item');
    const routes=i.makes.map(rid=>{
      const r=R[rid],o=r.outputs.find(o=>o.type_id===+id);
      return {recipe:rid,activity:r.activity,facilities:r.facilities,seconds:r.seconds,quantity:o.quantity,variable:o.yield_op,
        inputs:r.inputs.map(x=>({id:x.type_id,quantity:x.quantity,volume:x.volume,slot:x.slot})),linked:!!keys(r.facilities).length};
    });
    return {id:i.id,name:i.name,published:!!i.published,routes,sources:i.sources,
      note:d.notes?.[i.id]||null,
      status:i.linked.length?'listed producer':i.makes.length?'no linked producer':'no output recipe'};
  }
  function deficits(id,settings) {
    const cfg=e.options(settings);
    const owned=keys(cfg.facilities).filter(i=>cfg.facilities[i]>0);
    return I[id].linked.map(r=>{
      const f=keys(R[r].facilities);
      return {recipe:r,choices:f,path:e.routeTo(owned,f)};
    });
  }
  function gates(id,settings={}){
    const direct=deficits(id,settings);
    const p=e.plan({[id]:1},settings);
    const final=new Set(direct.flatMap(r=>r.choices));
    const steps=p.built.filter(m=>!m.goal).map(m=>({
      id:m.id,name:e.name(m.id),ready:m.ready,
      gate:final.has(m.id)?'final producer':'intermediate',
      jobs:p.jobs.filter(j=>j.facility===m.id).map(j=>({recipe:j.recipe,product:j.product}))
    }));
    return {id,name:e.name(id),direct,steps,required:p.stations.filter(s=>p.jobs.some(j=>j.facility===s.id)).map(s=>s.id),
      external:p.external,errors:p.errors,status:p.status,assumption:'One unit with current stock and route choices. Direct edges omit ingredient and job dependencies.'};
  }
  return {gates,sample,attrs,groups,metrics,metric,compare,evaluate,heat,design,missing,template,importProfile,source,deficits,cells};
}
if(typeof module!=='undefined') module.exports=createAnalysis;
