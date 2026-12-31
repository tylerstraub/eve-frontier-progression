'use strict';

// Treat a recipe as AND across its slots and OR within each slot. A set of
// ingredients is sufficient here only in the published type graph. This says
// nothing about grades, quantities, access, storage or shipment feasibility.
function createSupply(d,e){
  const I=d.items,R=d.recipes,ids=o=>Object.keys(o).map(Number);
  const asc=(a,b)=>a-b,unique=xs=>[...new Set(xs)].sort(asc);
  const linked=Object.values(R).filter(r=>ids(r.facilities).length);
  const facilities=e.facilities.map(f=>f.id).sort(asc);
  const products=unique(linked.flatMap(r=>r.outputs.map(o=>o.type_id)));
  const external=Object.values(I).filter(i=>i.published&&!i.linked.length&&
    i.uses.some(([r])=>ids(R[r].facilities).length)).map(i=>i.id).sort(asc);
  const pins=Object.fromEntries(external.map((id,i)=>[id,1n<<BigInt(i)]));
  const mask=xs=>xs.reduce((m,x)=>m|pins[x],0n);
  const unpack=m=>external.filter(id=>m&pins[id]);
  const subset=(x,y)=>(x&y)===x;
  const has=(maps,m)=>maps.some(x=>subset(x,m));
  const cache=new Map();
  const check=(condition,label)=>{if(!condition)throw Error(label);};
  function valid(arr,list,label){
    check(Array.isArray(arr)&&arr.every(id=>list.includes(id)),'Choose only '+label);
    return unique(arr);
  }
  function minimize(masks){
    let out=[];
    for(const m of masks){
      if(has(out,m))continue;
      out=out.filter(x=>!subset(m,x));
      out.push(m);
    }
    return out;
  }
  function intersect(a,b){
    if(!a.length||!b.length)return [];
    if(a.every(x=>has(b,x)))return a;
    if(b.every(x=>has(a,x)))return b;
    // Retain already-sufficient sets first to bound the cross product.
    const first=a.filter(x=>has(b,x)),second=b.filter(x=>has(a,x));
    const keep=minimize([...first,...second]);
    const left=a.filter(x=>!has(keep,x)),right=b.filter(x=>!has(keep,x));
    return minimize([...keep,...left.flatMap(x=>right.map(y=>x|y))]);
  }
  const rocks=xs=>xs.filter(i=>I[i].family.endsWith('Regoliths')).length;
  function sets(masks){
    return masks.map(unpack).sort((x,y)=>{
      if(x.length!==y.length)return x.length-y.length;
      const diff=rocks(y)-rocks(x);
      if(diff)return diff;
      for(let i=0;i<x.length;i++)if(x[i]!==y[i])return x[i]-y[i];
      return 0;
    });
  }
  const rules=owned=>linked.filter(r=>owned.some(f=>r.facilities[f]));
  function closure(owned=facilities,sources=external,strict=false){
    const pool=new Set(sources),jobs=new Set(),enabled=rules(owned);
    let size=-1;
    while(pool.size!==size){
      size=pool.size;
      for(const r of enabled)if(!jobs.has(r.recipe)&&r.inputs.every(s=>ids(s.choices).some(i=>
        pool.has(i)&&(!strict||s.choices[i]==='contained')))){
        jobs.add(r.recipe);
        for(const o of r.outputs)pool.add(o.type_id);
      }
    }
    return {products:products.filter(i=>pool.has(i)),jobs:[...jobs].sort(asc)};
  }
  // Each distinct, inclusion-minimal support is a bit mask. Supersets can be
  // discarded after each OR or pairwise union because all rules are monotone.
  // Start with external sources alone, so a cycle can never seed itself.
  function index(owned){
    const key=owned.join(',');
    if(cache.has(key))return cache.get(key);
    const found=Object.fromEntries(external.map(i=>[i,[pins[i]]])),enabled=rules(owned);
    let changed;
    do{
      changed=false;
      for(const r of enabled){
        let masks=[0n];
        const options=r.inputs.map(s=>minimize(ids(s.choices).flatMap(i=>found[i]||[]))).sort((a,b)=>a.length-b.length);
        for(const slot of options){
          masks=intersect(masks,slot);
          if(!masks.length)break;
        }
        if(!masks.length)continue;
        for(const o of r.outputs){
          const old=found[o.type_id]||[];
          if(masks.every(m=>has(old,m)))continue;
          found[o.type_id]=minimize([...old,...masks]);
          changed=true;
        }
      }
    }while(changed);
    if(cache.size>=4)cache.delete(cache.keys().next().value);
    cache.set(key,found);
    return found;
  }
  function combine(found,wanted){
    let masks=[0n];
    const buckets=wanted.map(i=>found[i]||[]).sort((a,b)=>a.length-b.length);
    for(const next of buckets){
      masks=intersect(masks,next);
      if(!masks.length)break;
    }
    return masks;
  }
  function catalogue(owned=facilities){
    const found=index(valid(owned,facilities,'producer types'));
    return Object.fromEntries(products.map(i=>[i,sets(found[i]||[])]));
  }
  function report({owned=facilities,sources=external,targets=[],providers=null}={}){
    if(providers)owned=ids(providers);
    owned=valid(owned,facilities,'producer types');
    sources=valid(sources,external,'published external inputs to linked recipes');
    targets=valid(targets,products,'products with a linked recipe');
    const all=mask(external),now=mask(sources);
    const found=index(owned);
    const base=closure(owned,sources);
    const contained=closure(owned,sources,true).products;
    const potential=products.filter(i=>found[i]);
    const direct=unique(rules(owned).flatMap(r=>r.outputs.map(o=>o.type_id)));
    const possible=products.filter(i=>found[i]&&has(found[i],now));
    check(possible.join()===base.products.join(),'Disagreement in source graph');
    const impact=external.map(id=>{
      const trial=now^pins[id],enabled=sources.includes(id);
      const affected=potential.filter(i=>has(found[i],trial)!==possible.includes(i));
      return {id,name:e.name(id),enabled,affected};
    });
    const recovery=(remaining,current,lost)=>facilities.filter(i=>!remaining.includes(i)).map(id=>{
      const after=closure([...remaining,id],sources).products;
      return {id,restored:(lost||after).filter(i=>!current.includes(i)&&after.includes(i))};
    }).filter(x=>x.restored.length).sort((a,b)=>b.restored.length-a.restored.length||a.id-b.id);
    const outage=providers?uniqueSites(providers).map(site=>{
      const remaining=owned.filter(f=>providers[f].some(s=>s!==site));
      const retained=closure(remaining,sources).products;
      const lost=possible.filter(i=>!retained.includes(i));
      const direct=lost.filter(i=>!I[i].linked.some(r=>remaining.some(f=>R[r].facilities[f])));
      return {site,remaining,lost,direct,downstream:lost.filter(i=>!direct.includes(i)),
        recovery:lost.length?recovery(remaining,retained,lost):[]};
    }).sort((a,b)=>b.lost.length-a.lost.length):[];
    let goal=null;
    if(targets.length){
      const masks=combine(found,targets),usable=masks.filter(m=>subset(m,now));
      const required=xs=>xs.length?unpack(xs.reduce((a,b)=>a&b,all)):[];
      goal={targets,reachable:!!usable.length,producerGaps:targets.filter(i=>!found[i]),
        unavoidable:required(masks),requiredNow:required(usable),allSets:masks.length,
        minimumSize:masks.length?Math.min(...masks.map(m=>unpack(m).length)):null,
        available:sets(usable),additions:usable.length?[]:sets(minimize(masks.map(m=>m&~now)))};
    }
    return {owned,sources,direct,possible,jobs:base.jobs,
      gradeSensitive:possible.filter(i=>!contained.includes(i)),
      upstreamGaps:direct.filter(i=>!potential.includes(i)),supplyGaps:potential.filter(i=>!possible.includes(i)),
      gains:recovery(owned,possible),impact,outage,goal,
      assumption:'From empty stock with existing producers. Unlimited selected published external types, possible grades, positive yields and free transfers. Each set is inclusion-minimal. Check a specific recipe plan for quantities, grades, access and freight.'};
  }
  function uniqueSites(providers){
    return [...new Set(Object.values(providers).flat())].sort();
  }

  // Recover one concrete recipe per type without changing producer access. A
  // co-product may satisfy a later draw. The ordinary planner rechecks actual
  // sample properties and batch floors, and can reject the proposed route.
  function example(result,number=1,quantities={}){
    const {owned,goal}=result;
    const sources=goal?.available[number-1];
    check(Number.isInteger(number)&&sources,'Choose an available source set by its 1-based number');
    const stock=new Map(sources.map(i=>[i,null])),enabled=rules(owned);
    let size=-1;
    while(stock.size!==size){
      size=stock.size;
      for(const r of enabled){
        if(r.outputs.every(o=>stock.has(o.type_id)))continue;
        const selections=r.inputs.map(s=>{
          const allowed=ids(s.choices).filter(i=>stock.has(i));
          return allowed.sort((a,b)=>(s.choices[a]==='overlap')-(s.choices[b]==='overlap')||a-b)[0];
        });
        if(!selections.every(Boolean))continue;
        for(const o of r.outputs)if(!stock.has(o.type_id))stock.set(o.type_id,{r,selections});
      }
    }
    const routes={},choices={},order={};
    function trace(id){
      if(routes[id]||pins[id])return;
      const {r,selections}=stock.get(id);
      routes[id]=r.recipe;
      r.inputs.forEach((s,n)=>{
        if(!s.type_id)choices[r.recipe+':'+s.slot]=selections[n];
        trace(selections[n]);
      });
    }
    for(const id of goal.targets){trace(id);order[id]=quantities[id]??1;}
    const config={mode:'ore',routes,choices};
    const machines=Object.fromEntries(owned.map(i=>[i,1]));
    const p=e.plan(order,{...config,facilities:machines,bootstrap:false,install:false});
    const other=p.external.filter(x=>!sources.includes(x.id));
    return {number,sources,targets:order,config,passed:!p.errors.length&&!other.length,
      arrivals:p.external,other,errors:p.errors,warnings:p.warnings,
      properties:Object.fromEntries(goal.targets.map(i=>[i,p.targets[i].props])),
      serialSeconds:p.serial,steps:p.jobs.map(j=>({
        recipe:j.recipe,product:j.product,facility:j.facility,runs:j.runs})),
      assumption:'One sample route under the reference grades. One lane per installed type, empty inventory, no freight. Failure here does not eliminate other grades, recipes or slot selections.'};
  }
  return {external,products,facilities,closure,catalogue,report,example};
}
if(typeof module!=='undefined')module.exports=createSupply;
