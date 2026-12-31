'use strict';
const assert=require('node:assert/strict');
const d=require('../src/model')();
const e=require('../src/engine')(d),a=require('../src/analysis')(d,e),f=require('../src/fleet')(d,e,a);
const cm=require('../src/commission')(d,e,a,f),fit=require('../src/fitting')(d);
const field=f.preset('field');
function validate(result){
 assert.deepEqual(result.issues,[]);
 assert(result.complete);
 assert.equal(f.inspect(result.after).products.length,result.productsAfter);
 let time=0,jobs=0,trips=0;
 const external={};
 for(const s of result.steps){
  assert(!s.errors?.length&&!s.issues?.length);
  time+=s.delivery;jobs+=s.jobs;trips+=s.trips;
  assert.equal(s.ready,time);
  for(const a of s.arrivals)external[a.id]=(external[a.id]||0)+a.quantity;
  for(const j of s.production||[]){
   assert(j.start>=0&&j.end<=s.delivery);
   assert(d.recipes[j.recipe].facilities[j.facility]>0);
  }
  assert.equal(s.trips,s.shipments.reduce((n,m)=>n+m.trips,0));
 }
 assert.equal(time,result.seconds);assert.equal(jobs,result.jobs);assert.equal(trips,result.trips);
 assert.deepEqual(external,result.external);
 for(const {design,screen} of Object.values(result.layouts)){
   fit.sections(design);
   assert(screen.margin>=0&&screen.loads.every(x=>x.ratio<1));
 }
 return result;
}
const small=validate(cm.plan(field,'annex'));
assert.deepEqual(small.steps.map(s=>s.id),[99663,99409,98511]);
assert.deepEqual(small.layouts.workshop.design.modules,d.annex.modules);
assert.deepEqual(small.layouts.workshop.design.joints,d.annex.joints);
assert.deepEqual(small.layouts.workshop.design.targets,d.annex.targets);
assert.deepEqual(small.steps[0].production.map(s=>s.facility).filter(i=>![95302,95486].includes(i)),[]);
assert(small.steps[2].production.some(s=>s.facility===99663));
assert.equal(small.productsAfter,156);
const alternate=validate(cm.plan(f.preset('outpost'),'annex'));
assert.equal(alternate.steps.length,1);
assert.equal(alternate.steps[0].fit.moves[0].id,98308);
for(const goal of ['outpost','shops','deep','resilient']){
 const p=validate(cm.plan(field,goal));
 assert.equal(p.productsAfter,goal==='outpost'?156:192);
 if(goal==='shops'){
  assert.deepEqual(p.steps.slice(3).map(s=>s.site),['yard','print','mill','home']);
  assert.deepEqual(p.steps.slice(3).map(s=>s.products),[156,187,187,192]);
  assert.equal(p.coverage.jobs,196);
  assert(!p.external[89088]);
 }
}
for(const level of [1,2,3]){
 const upgrade=validate(cm.plan(field,'design',{role:'industry',level,refit:'workshop'}));
 assert.equal(upgrade.needed[99663],1);
 assert(!upgrade.steps.at(-1).targets[99663]);
 if(level>1)for(const id of [98511,97517]){
   const planned=a.design('industry',level).targets[id];
   assert.equal(upgrade.needed[id],planned);
   assert.equal(upgrade.steps.at(-1).targets[id]||0,planned-1);
 }
}
const stock=f.preset('field');
stock.sites[0].stock={99663:2,98511:1,99409:1};stock.sites[0].reserve={99663:1};
const fitted=validate(cm.plan(stock,'annex'));
assert.deepEqual(fitted.used,{98511:1,99409:1});assert.equal(fitted.seconds,0);
assert.equal(fitted.after.sites[0].stock[99663],2);assert.equal(stock.sites[0].stock[99663],2);
delete stock.sites[0].stock[98511];
const seedOnly=validate(cm.plan(stock,'annex'));
assert.equal(seedOnly.after.sites[0].stock[99663],1);
assert.equal(seedOnly.used[99663],1);
const noSeed=f.preset('field');
noSeed.sites.forEach(s=>{s.facilities={};});
assert.equal(cm.plan(noSeed,'annex').status,'blocked');
assert.equal(cm.plan({...field,blocked:[['miner','workshop']]},'annex').status,'blocked');
assert.equal(cm.plan(f.preset('deep'),'deep').steps.length,0);
const refit=validate(cm.plan(f.preset('deep'),'design',{role:'hauler',level:3,refit:'haul'}));
assert.equal(refit.steps[0].kind,'refit');assert(refit.steps[0].matched);
assert.equal(refit.after.sites.length,11);
assert.throws(()=>cm.plan(field,'design',{role:'hauler',level:2,refit:'workshop'}));
for(const layout of d.designs){
 const p=validate(cm.plan(f.preset('deep'),'design',{role:layout.role,level:layout.level}));
 assert.equal(p.steps.length,1);
 assert.deepEqual(p.steps[0].targets,layout.targets);
}
assert.deepEqual(f.preset('field'),field);
console.log('Passed · 60 new assemblies, refit, conditional startup, protected stock and 4 expansion orders');
