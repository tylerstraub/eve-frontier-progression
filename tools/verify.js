'use strict';

const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');

module.exports=function verify(d,e,a){
  const keys=o=>Object.keys(o).map(Number),values=Object.values;
  const I=d.items,R=d.recipes;
  assert.deepEqual(d.counts,{items:239,recipes:196,links:347,candidates:1285,inputs:503,outputs:299,
    designs:60,gradeChecks:31,products:192,external:38,facilities:7});
  assert.equal(keys(I).length,d.counts.items,'Duplicate type');
  assert.equal(keys(R).length,d.counts.recipes,'Duplicate job');
  const digest=crypto.createHash('sha256');
  const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8').replaceAll('\r\n','\n');
  for(const file of ['items','jobs','metrics','checks','guidance','designs'])
    digest.update(read('reference/'+file+'.js'));
  const playbook=crypto.createHash('sha256').update(read('docs/PLAYBOOK.md')).digest('hex');
  assert(read('web/playbook.js').includes('// sha256 '+playbook),'Refresh the browser guide with python3 tools/playbook.py');
  for(const i of values(I)){
    assert.equal(e.resolve(i.name),i.id);
    assert.equal(i.published,true);
    for(const p of keys(i.bounds))assert(d.properties[p]);
    for(const k of keys(i.attrs))assert(d.attributes[k]);
    for(const c of i.charges||[])assert(I[c.charge].launchers.includes(i.id));
    // Externally obtained equipment may list limits without a manufacturing sample.
    const point=e.raw(i.id,e.options());
    const present=i.linked.length?i.bounds:Object.fromEntries(keys(point).map(p=>[p,i.bounds[p]]));
    assert.deepEqual(e.chemistry.failures(point,present),[],'Invalid reference for '+i.id);
  }
  for(const r of values(R)){
    assert(Number.isInteger(r.seconds)&&r.seconds>0);
    assert(keys(r.facilities).length>0&&r.inputs.length>0&&r.outputs.length>0);
    for(const id of keys(r.facilities)){
      assert(I[id].facilities.includes(r.recipe));
      assert(Number.isInteger(r.facilities[id])&&r.facilities[id]>0);
    }
    assert.equal(new Set(r.inputs.map(x=>x.slot)).size,r.inputs.length);
    for(const s of r.inputs){
      assert(keys(s.choices).length);
      assert((s.quantity>0)!==(s.volume>0));
      if(s.type_id)assert.deepEqual(keys(s.choices),[s.type_id]);
      for(const id of keys(s.choices)){
        assert(I[id].uses.some(([job,slot])=>job===r.recipe&&slot===s.slot));
        let overlap=false;
        if(s.volume)assert(I[id].input[4]>0);
        for(const t of s.traits)for(const [p,[min,max]] of Object.entries(d.traits[t].bounds)){
          const [low,high]=I[id].bounds[p];
          assert(Object.hasOwn(I[id].input,p)&&low<=max&&high>=min);
          overlap||=low<min||high>max;
        }
        assert.equal(s.choices[id],overlap?'overlap':'contained','Check '+r.recipe+' slot '+s.slot+' for '+id);
      }
    }
    for(const o of r.outputs){
      assert(I[o.type_id].linked.includes(r.recipe));
      assert(Number.isFinite(o.quantity)&&o.quantity>=0);
      assert.deepEqual(e.chemistry.failures(o.props,I[o.type_id].bounds),[],'Output '+o.type_id+' in '+r.recipe);
    }
    assert.deepEqual(e.preview(r.recipe).errors,[]);
  }
  const graph=require('../src/trace')(d).catalogue();
  const available=new Set(graph.nodes.map(n=>n.key));
  for(const edge of graph.edges)assert(available.has(edge.from)&&available.has(edge.to));
  assert.equal(graph.edges.length,1931);
  const fit=require('../src/fitting')(d);
  for(const layout of [...d.designs,d.annex]){
    fit.sections(layout);
    const counts={};
    for(const id of [...layout.parts,...layout.modules.map(m=>m.id)])counts[id]=(counts[id]||0)+1;
    assert.deepEqual(layout.targets,counts,'Check parts list in '+layout.title);
    const check=a.evaluate(layout);
    assert(check.loads.every(l=>l.ratio<=1)&&check.margin>=0&&check.exterior<=15&&check.modules<=200,layout.title);
  }
  for(const [name,targets,config] of values(d.scenarios))assert.deepEqual(e.plan(targets,config).errors,[],name);
  const all=e.coverage(e.facilities.map(i=>i.id));
  assert.equal(all.combinations,128);
  assert.equal(all.products,192);
  assert.equal(all.jobs,196);
  return {integrity:'ok',referenceSha256:digest.digest('hex'),counts:d.counts,
    graph:{nodes:available.size,edges:graph.edges.length},producerCombinations:all.combinations,scenarios:values(d.scenarios).length,
    checks:'Reference ranges, input alternatives, graph links, layout counts and loads, worked orders, embedded guide and producer coverage. Compare release checksums separately.'};
};
