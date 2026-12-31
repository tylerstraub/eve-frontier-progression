'use strict';

// Regenerate the readable indexes and the six public, read-only projections.
// All inputs live in this checkout. No client or player profile is consulted.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const project=require('../src/project'),d=require('../src/model')();
const e=require('../src/engine')(d),a=require('../src/analysis')(d,e);
const fleet=require('../src/fleet')(d,e,a),supply=require('../src/supply')(d,e);
const graph=require('../src/trace')(d).catalogue();
const verify=require('./verify')(d,e,a);
const all=supply.report({targets:supply.products});
const objects=Object.values,ids=x=>Object.keys(x).map(Number);
const digest=value=>crypto.createHash('sha256').update(value).digest('hex');
const site=project.site,write=process.argv.includes('--write');
const out=(name,text)=>{
  const target=path.join(__dirname,'..',name);
  if(write){
    fs.mkdirSync(path.dirname(target),{recursive:true});
    fs.writeFileSync(target,text);
  }else if(!fs.existsSync(target)||fs.readFileSync(target,'utf8').replaceAll('\r\n','\n')!==text)
    throw Error('Stale '+name+'. Refresh with node tools/public-data.js --write');
};
// Retain short arrays on one line. This keeps diffs readable on GitHub.
function json(value,n=0){
  const s=JSON.stringify(value);
  if(s.length<=152||typeof value!=='object')return s;
  const array=Array.isArray(value),indent='  '.repeat(n);
  const body=Object.entries(value).map(([k,v])=>indent+'  '+(array?'':JSON.stringify(k)+': ')+json(v,n+1));
  return (array?'[':'{')+'\n'+body.join(',\n')+'\n'+indent+(array?']':'}');
}
const meta={schema:d.schema,cycle:d.cycle,version:project.version,snapshot:d.evidence.snapshot};
const resources={};
function resource(name,description,body){
  const text=json({...meta,...body})+'\n';
  const file='agent/'+name+'.json';
  out(file,text);
  resources[name]={url:site+file,description,bytes:Buffer.byteLength(text),sha256:digest(text)};
}
resource('items','Look up a product, producer, module or external input by type ID.',{
  items:Object.fromEntries(objects(d.items).map(i=>{
    const {cells,connectors,makes,...fields}=i;
    return [i.id,{...fields,interiorCells:cells?.length??0,connections:connectors?.length??0,note:d.notes[i.id]??null}];
  }))
});
resource('recipes','Read job requirements, alternative inputs, yields, seconds per run and caps by producer.',{recipes:d.recipes});
resource('graph','Follow producer, ingredient and output edges. Cycles need an initial supply.',graph);
resource('guide','Resolve metric IDs and grade checks. Read comparisons, decision notes, objectives and example orders.',{
  properties:d.properties,attributes:d.attributes,traits:d.traits,metrics:a.metrics,
  comparisons:Object.fromEntries(Object.keys(a.groups).map(group=>[group,a.compare(group)])),
  milestones:d.milestones,scenarios:d.scenarios,notes:d.notes,references:d.references
});
resource('layouts','Inspect per-role assemblies, the first workshop extension and four independent example rosters.',{
  designs:d.designs.map((s,n)=>({...s,template:100+n,screen:a.evaluate(s)})),annex:d.annex,
  sections:Object.fromEntries(require('../reference/items').filter(i=>i.section).map(i=>[i.id,i.section])),
  networks:Object.fromEntries(fleet.phases.map(({key})=>[key,fleet.preset(key)]))
});
resource('supply','Find minimal outside input sets with all producers available. Quantities, grades and travel are separate.',{
  external:supply.external,facilities:supply.facilities,products:supply.catalogue(),
  full:{minimum:all.goal.minimumSize,unavoidable:all.goal.unavoidable,sets:all.goal.available},
  gradeSensitive:all.gradeSensitive
});
const manifest={
  ...meta,name:'Frontier Progression',description:'Unofficial EVE Frontier Cycle 8 production and fleet reference',
  evidence:d.evidence,counts:d.counts,referenceSha256:verify.referenceSha256,
  links:{planner:site,agents:site+'#agents',repository:project.repo,guide:site+'docs/AGENT.md',
    playbook:site+'docs/PLAYBOOK.md',method:site+'docs/METHOD.md',inputs:site+'schema/inputs.json',
    example:site+'examples/deep-safe.json',orders:site+'examples/orders.json',
    bundle:project.download+project.pack,checksums:project.download+'SHA256SUMS'},
  resources,
  use:[
    'Read only the resources needed. Check cycle, snapshot and version. Fetch the release bundle for exact offline replay.',
    'Use numeric type IDs. items.items[id].linked holds job IDs. recipes.recipes[id].facilities maps producers to run caps.',
    'Choose one producer and one ingredient per slot. All slots are required. Outputs share a run. Overlap needs a grade check.',
    'Continuous quantities use kg and discrete quantities use units. Volume inputs use cubic metres. Times use seconds.',
    'Separate ships, anchored sites, reserves, access and freight. Presets are hypothetical. No live access is provided.',
    'Distinguish direct coverage, input feasibility, delivery, repeat ceilings and failure exposure. Name assumptions and in-game checks.',
    'Cite the snapshot, relevant type, job and slot IDs. Use the agent guide for command examples and blocked results.'
  ],
  example:{question:'Which outside inputs are indispensable for one R50?',type:97360,
    answer:'Catalytic Dust is common to all 65 minimal input sets. One reference route uses 120 Dust and 522 Adamant.',
    url:site+'#supply/97360',command:'node progression supply 97360 --pick 1 --network examples/deep-safe.json'}
};
out('agent.json',JSON.stringify(manifest,null,2)+'\n');
out('llms.txt',[
 '# Frontier Progression','',
 '> Unofficial EVE Frontier Cycle 8 reference for fleet expansion, modular builds and production planning.','',
 '- [Read the manifest first]('+project.agent+'). It lists the current snapshot, file schemas, URLs and hashes.',
 '- [Agent guide]('+manifest.links.guide+') for queries and interpretation.',
 '- [Expansion playbook]('+manifest.links.playbook+') for decisions.',
 '- [Method]('+manifest.links.method+') for assumptions and exclusions.',
 '- [Offline data and CLI]('+manifest.links.bundle+') for local calculation and SQLite.',
 '', 'Use one site per assembly. The example roster is hypothetical. Distinguish access, throughput, freight and loss recovery.',
 'Reference grades hold output properties fixed. Recheck all fits, actual grades and permissions in game.',''
].join('\n'));

const link=(p,name)=>'['+name+']('+site+'#'+p+')';
const item=id=>link('item/'+id,e.name(id));
const safe=x=>String(x).replaceAll('|','∣');
const insert=(rows,header,records)=>rows.push('| '+header.join(' | ')+' |','| '+header.map(()=>'---').join(' | ')+' |',
  ...records.map(row=>'| '+row.map(safe).join(' | ')+' |'),'');
const index=['# Cycle 8 field index','',
  'Search for an English name or numeric ID. Item links open the planner. Job numbers jump to the [recipe book](JOBS.md).',
  '', '[Expansion playbook](PLAYBOOK.md) · [How the model works](METHOD.md) · [Agent guide](AGENT.md)','',
  '## Producers','',
  'The full Assembler, Printer, Matter Processor and Nursery cover all 196 linked jobs across separate assemblies. An Emergency Processor can cover the same 192 products in place of a Matter Processor, with two fewer recovery jobs and smaller standard rock batches.',''];
insert(index,['Producer','Type','Jobs','Products','Exclusive'],e.facilities.map(f=>{
  const u=e.unlocks(f.id);
  return [item(f.id),f.id,u.recipes.length,u.products.length,u.exclusive.length];
}));
const groups=Object.groupBy(objects(d.items),x=>x.category);
const categories=Object.keys(groups).sort();
index.push('## Items','',categories.map(k=>'['+k+'](#'+k.toLowerCase()+')').join(' · '),'',
 'Outside inputs have no production job here. Additional equipment and charge matches are included for planning. The supply column counts inclusion-minimal input sets across all producers.','');
const supports=supply.catalogue();
for(const group of categories){
  index.push('### '+group,'');
  const entries=groups[group].toSorted((i,j)=>i.name.localeCompare(j.name,'en')||i.id-j.id);
  insert(index,['ID','Name','Family','Production jobs','Supply sets'],entries.map(i=>[i.id,item(i.id),i.family,
    i.linked.map(r=>'['+r+'](JOBS.md#job-'+r+')').join(', ')||(i.uses.length?'Outside input':'Other source'),
    i.linked.length?link('supply/'+i.id,supports[i.id].length):'—']));
}
out('docs/INDEX.md',index.join('\n'));
const jobs=['# Cycle 8 recipe book','',
 '[Find an item](INDEX.md) · [Reference grades and limits](METHOD.md#materials) · [Planner]('+site+')','',
 'Jobs are sorted by ID. Run limits are per producer and per job. Select one ingredient in every slot. A † marks a candidate that needs a grade check. Outputs from a run arrive together. Figures use reference materials and display up to six decimals before per-job rounding. Check grades and yields in game.',''];
const fmt=x=>String(+x.toFixed(6));
const quantity=(id,n)=>fmt(n)+(d.items[id].kind==='continuous'?' kg':' ×');
for(const r of objects(d.recipes)){
  jobs.push('## Job '+r.recipe,'',
    '**'+link('recipe/'+r.recipe,r.label)+'** · '+r.seconds+' s per run · '+ids(r.facilities).map(i=>item(i)+' up to '+r.facilities[i]).join(' or '),'');
  for(const slot of r.inputs){
    const options=ids(slot.choices);
    const amount=slot.volume?fmt(slot.volume)+' m³':quantity(options[0],slot.quantity);
    jobs.push('- Slot '+slot.slot+' · '+amount+' · '+options.map(i=>item(i)+(slot.choices[i]==='overlap'?'†':'')).join(' or '));
  }
  jobs.push('', '**Outputs** · '+r.outputs.map(o=>item(o.type_id)+' '+quantity(o.type_id,o.quantity)+(o.yield_op?' estimated':'')).join(' · '),'');
}
out('docs/JOBS.md',jobs.join('\n'));
console.log((write?'Wrote':'Verified')+' the field index, recipe book, agent manifest and six JSON resources.');
