'use strict';
const assert=require('node:assert/strict');
const d=require('../src/model')(),e=require('../src/engine')(d),a=require('../src/analysis')(d,e);
const f=require('../src/fitting')(d),rec=require('../src/recovery')(d,e);
const I=d.items,R=d.recipes,vals=Object.values,ids=t=>Object.keys(t).map(Number);
const check=require('../tools/verify')(d,e,a);
assert.equal(check.integrity,'ok');
const emptyRoute={facilities:{},bootstrap:false};
const bad=e.plan({97360:1},emptyRoute);
assert.equal(bad.status,'blocked');assert(bad.errors.length);
assert.equal(e.resolve('Propulsion Engine R50'),97360);
assert.equal(e.resolve('Docking Clamp'),98692);
assert.throws(()=>e.resolve('__proto__'));
assert.throws(()=>e.options({routes:JSON.parse('{"__proto__":0}')}));
assert.throws(()=>e.options({facilities:{95302:1.5}}));
assert.throws(()=>e.options({routes:{98666:299}}));
assert.throws(()=>e.options({points:{99388:{254:60}}}));
assert.throws(()=>e.options({points:{99483:{230:20}}}));
assert.throws(()=>e.plan({97360:0.4}));
assert.throws(()=>rec.compare(97360));
assert.deepEqual(e.preview(342,{points:{99483:{230:1,258:0.44}}}).errors,[]);
assert.equal(e.preview(342,{points:{99483:{230:-1}}}).errors[0].slot,4);
assert.equal(e.preview(342,{points:{99483:{258:0.43}}}).errors[0].slot,4);
assert.deepEqual(e.preview(342,{points:{99483:{258:0.65}}}).outputs,e.preview(342).outputs);
assert.equal(e.preview(298,{},3).outputs.find(o=>o.id===99483).quantity>=5,true);
assert.equal(a.compare('power','a11').leaders[0],98997);
assert.equal(a.compare('lenses','p214').leaders[0],83896);
assert.equal(a.compare('engines','thrustLinks').leaders[0],97360);
assert.equal(a.compare('engines').rows[0].values.thrustLinks,6);
assert.deepEqual(a.gates(97360).steps.map(x=>x.id),[99663,98511,97517]);
for(const [k,group] of Object.entries(a.groups)){
  for(const basis of ['base','blend']){
    const result=a.compare(k,null,basis);
    assert.equal(result.rows.length,group[1].length);
    assert(result.rows.every(x=>vals(x.values).every(v=>v==null||Number.isFinite(v))));
  }
}
for(const id of rec.types){
  for(const row of rec.compare(id,100).rows){
    assert.equal(row.errors.length,0);
    assert(row.delivered>=100-1e-8);
    assert.equal(row.seconds,row.runs*R[row.recipe].seconds);
    assert.equal(row.jobs,Math.ceil(row.runs/row.cap));
    assert.equal(row.feed.length,1);
    assert(row.recipe!==299);
  }
}
let tested=0;
for(const r of vals(R))for(const s of r.inputs)for(const id of ids(s.choices)){
  const job=e.preview(r.recipe,{choices:{[r.recipe+':'+s.slot]:id}});
  assert.equal(job.inputs[s.slot].id,id);
  assert(job.inputs[s.slot].quantity>0);
  if(s.choices[id]==='contained')assert(!job.errors.some(x=>x.slot===s.slot));
  for(const o of job.outputs)assert(Number.isFinite(o.quantity)&&o.quantity>=0);
  tested++;
}
assert.equal(tested,1285);
const targets=d.scenarios.basket[1];
const shop=e.factory(targets,require('../examples/mixed-site.json'));
assert.equal(shop.startup.duration,4253);
assert.equal(shop.steady.bottleneck,97517);
for(const [n,layout] of d.designs.entries()){
  assert.deepEqual(f.sections(f.template(100+n)).map(h=>h.free.size),f.sections(layout).map(h=>h.free.size));
  assert.equal(a.missing(layout,a.template(100+n).fitted).matched,layout.modules.length+layout.parts.length);
  for(const mode of ['refined','ore']){
    const plan=e.plan(layout.targets,{mode});
    assert.deepEqual(plan.errors,[]);
    assert(plan.duration>0);
  }
}
const sample=a.importProfile({value:{sections:[{type_id:99225,modules:[
  {type:'Emergency Assembler',online:false},{type:'Emergency Printer',online:true},{type:'Docking Clamp'}]}],
  installed:3,location:'exclude_me'}});
assert.deepEqual(sample.profile.facilities,{95302:1});
assert.equal(sample.profile.fitted[98692],1);
assert(!JSON.stringify(sample).includes('exclude_me'));
assert.deepEqual(a.importProfile({cargo:[{type_id:99014,quantity:2},{type:'Debris',quantity:3}]}).profile.stock,{99014:5});
assert.throws(()=>a.importProfile({sections:[],installed:7}));
assert.throws(()=>a.importProfile({fitted:{95318:-1}}));
console.log('Passed · '+tested+' ingredient choices, '+rec.types.length+' recovery targets, '+d.designs.length+' layouts, grade checks, comparisons and inventory imports');
