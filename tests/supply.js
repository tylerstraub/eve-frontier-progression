'use strict';
const assert=require('node:assert/strict');
const d=require('../src/model')();
const e=require('../src/engine')(d),a=require('../src/analysis')(d,e),fl=require('../src/fleet')(d,e,a);
const s=require('../src/supply')(d,e),keys=o=>Object.keys(o).map(Number),vals=Object.values;
const cat=s.catalogue(),all=s.report({targets:s.products});
assert.equal(s.external.length,38);
assert.equal(s.products.length,192);
assert.equal(vals(cat).flat().length,7240);
assert.equal(all.gradeSensitive.length,17);
assert.equal(all.goal.unavoidable.length,13);
assert.equal(all.goal.available.length,368);
assert.equal(all.goal.minimumSize,18);
assert.equal(all.possible.length,192);
assert.equal(all.jobs.length,196);
assert(!s.closure(s.facilities,[]).jobs.length);
assert(!s.closure(s.facilities,s.external.filter(i=>i!==99388)).jobs.includes(299));
assert(!s.closure(s.facilities,[83899]).products.includes(97360));
assert.throws(()=>s.report({sources:[99483]}));
assert.throws(()=>s.report({targets:[99014]}));
assert.throws(()=>s.report({owned:[99388]}));

// Verify all supports and every single removal independently. Here each bit
// represents a test case, not a resource. Propagate all cases together.
const testCases=new Map(),cases=[];
function instance(sources){
 const key=sources.join(',');
 if(!testCases.has(key)){
   testCases.set(key,1n<<BigInt(testCases.size));cases.push(sources);
 }
 return testCases.get(key);
}
const supports=[...s.products.flatMap(i=>cat[i].map(set=>[[i],set])),...all.goal.available.map(set=>[s.products,set])];
for(const [,set] of supports){
 instance(set);
 for(const i of set)instance(set.filter(x=>x!==i));
}
const bits={},universe=(1n<<BigInt(cases.length))-1n;
for(const set of cases)for(const i of set)bits[i]=(bits[i]||0n)|instance(set);
for(let pass=0;pass<d.counts.recipes;pass++){
 let changed=false;
 for(const r of vals(d.recipes).reverse())if(keys(r.facilities).length){
   let can=universe;
   for(const slot of r.inputs)can&=keys(slot.choices).reduce((v,i)=>v|(bits[i]||0n),0n);
   if(can)for(const out of r.outputs){
     const i=out.type_id,prior=bits[i]||0n;
     if((prior|can)!==prior)changed=true;
     bits[i]=prior|can;
   }
 }
 if(!changed)break;
 assert(pass<d.counts.recipes-1);
}
for(const [want,set] of supports){
 const can=want.reduce((v,i)=>v&bits[i],universe);
 assert(can&instance(set));
 for(const x of set)assert(!(can&instance(set.filter(i=>i!==x))));
}
for(const id of s.products){
 const indexed=cat[id];
 assert.equal(new Set(indexed.map(x=>x.join(','))).size,indexed.length);
 const union=indexed.reduce((v,set)=>v|set.reduce((m,i)=>m&bits[i],universe),0n);
 assert.equal(union,bits[id]);
}
console.log('Passed · 7,240 product supports and 368 full covers across '+cases.length+' independent input combinations');
const deep=fl.preset(),info=fl.inspect(deep);
const y=s.report({providers:info.providers,targets:[97360]});
const mill=y.outage.find(x=>x.site==='mill'),yard=y.outage.find(x=>x.site==='yard');
assert.deepEqual([mill.direct.length,mill.downstream.length,mill.lost.length],[21,163,184]);
assert.deepEqual([yard.direct.length,yard.downstream.length,yard.lost.length],[57,1,58]);
assert.deepEqual(mill.recovery.map(o=>[o.id,o.restored.length]),[[95486,184],[97518,184]]);
assert.equal(y.impact.find(x=>x.id===99388).affected.length,23);
assert.equal(y.impact.find(x=>x.id===99020).affected.length,8);
assert.equal(y.impact.find(x=>x.id===83899).affected.length,3);
assert.deepEqual(y.goal.requiredNow,[83899]);
assert.equal(y.goal.available.length,65);
assert.equal(y.goal.minimumSize,2);
const sample=s.example(y);
assert(sample.passed);
assert.deepEqual(sample.arrivals.map(x=>[x.id,x.quantity]),[[83899,120],[97940,522]]);
assert.equal(fl.plan(deep,sample.targets,sample.config).delivery,4572);
const shut=s.report({sources:s.external.filter(i=>i!==83899),targets:[97360]});
assert(!shut.goal.reachable);
assert.deepEqual(shut.goal.additions,[[83899]]);
assert.throws(()=>s.example(shut));
const alone=s.report({sources:[97940,83899],targets:[97360]});
assert.equal(alone.goal.available.length,1);
assert.deepEqual(alone.goal.requiredNow,[83899,97940]);
assert.deepEqual(alone.goal.unavoidable,[83899]);
const field=s.report({owned:[95302,95486],targets:[97360]});
assert.equal(field.direct.length,99);
assert.equal(field.possible.length,98);
assert.deepEqual(field.upstreamGaps.map(e.name),['Psyche Inoculation']);
assert.deepEqual(field.goal.producerGaps,[97360]);
const goal=s.report({targets:keys(d.scenarios.basket[1])});
assert.equal(goal.goal.available.length,214);
assert.deepEqual(goal.goal.unavoidable,[83891,83899]);
const ref=s.example(goal,1,d.scenarios.basket[1]);
assert.deepEqual(ref.targets,d.scenarios.basket[1]);assert(ref.passed);
for(const targets of [[97360],[99419],keys(d.scenarios.basket[1])]){
 const subset=targets[0]===97360?[97940]:[99014,97940,97950,97942];
 const x=s.report({targets,sources:subset});
 for(const add of x.goal.additions){
   const possible=s.closure(s.facilities,[...subset,...add]).products;
   assert(targets.every(i=>possible.includes(i)));
   for(const id of add){
     const less=s.closure(s.facilities,[...subset,...add.filter(t=>t!==id)]).products;
     assert(targets.some(i=>!less.includes(i)));
   }
 }
}
for(let i=0;i<128;i++){
 const owned=s.facilities.filter((_,n)=>i&(1<<n)),sets=s.catalogue(owned);
 for(const sources of [s.external,s.external.filter((_,k)=>(i+3*k)%7<3)]){
   const solved=s.closure(owned,sources);
   assert.deepEqual(solved.products,s.products.filter(id=>sets[id].some(t=>t.every(x=>sources.includes(x)))));
 }
}
for(const id of s.products){
 const result=s.report({targets:[id]});
 const run=s.example(result);
 assert(run.errors.length||run.passed);
 assert(!run.other.length);
 assert(run.steps.length);
}
console.log('Passed · source graph for 128 facility subsets, 192 reference routes, outage recovery and R50 replay');
