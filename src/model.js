'use strict';

// The same six reference files work in Node and directly from a local browser.
// Reconstruct both directions of the graph so each link is maintained only once.
function createModel(){
  const node=typeof module!=='undefined'&&module.exports;
  const cards=node?require('../reference/items'):itemCards;
  const jobs=node?require('../reference/jobs'):jobCards;
  const checks=node?require('../reference/checks'):gradeChecks;
  const [{props,attrs}]=node?require('../reference/metrics'):metricCards;
  const layouts=node?require('../reference/designs'):designCards;
  const [guide]=node?require('../reference/guidance'):guideCards;
  const index=(xs,key)=>Object.fromEntries(xs.map(x=>[x[key],x]));
  const ids=o=>Object.keys(o).map(Number);
  const items={},recipes={},templates={};
  const designs=layouts.slice(0,-1),annex=layouts.at(-1);
  const counts={items:cards.length,recipes:jobs.length,links:0,candidates:0,inputs:0,outputs:0,
    designs:designs.length,gradeChecks:checks.length};
  for(const card of cards){
    const {stats,input,reference,ranges,ports,range,charges,section,rocks,...base}=card;
    const i=items[card.id]={...base,published:true,attrs:stats||{},bounds:ranges||{},
      input:input||{},reference:reference||{},facilities:[],makes:[],linked:[],uses:[],
      ports:(ports||[]).map(([kind,direction,max_links,required])=>({kind,direction,max_links,required})),
      sources:(rocks||[]).map(([rock,abundance])=>({kind:'rock',rock,abundance}))};
    if(range)i.reach=[{preview_m:range[0],factor:range[1]}];
    if(charges)i.charges=charges.map(charge=>({charge,published:true}));
    if(section){
      i.part=section.part;
      i.connectors=Array.from({length:section.connections},(_,n)=>n);
      i.surfaces=section.plating;
      i.cells=section.rows.flatMap(([y,z,first,last])=>Array.from({length:last-first+1},(_,n)=>[first+n,y,z]))
        .sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]);
    }
  }
  for(const i of Object.values(items))for(const {charge} of i.charges||[])
    (items[charge].launchers??=[]).push(i.id);
  for(const {job,operation,seconds,lanes,slots,result} of jobs){
    for(const id of ids(lanes))items[id].facilities.push(job);
    counts.links+=ids(lanes).length;
    const inputs=slots.map(s=>{
      const options=s.alternatives||[s.item];
      const choices=Object.fromEntries(options.map(id=>{
        items[id].uses.push([job,s.slot]);
        return [id,s.conditional?.includes(id)?'overlap':'contained'];
      }));
      counts.candidates+=options.length;
      return {slot:s.slot,type_id:s.item??null,quantity:s.amount??null,volume:s.m3??null,
        traits:s.checks||[],choices};
    });
    const outputs=result.map(out=>{
      const i=items[out.item];
      i.linked.push(job);
      i.makes.push(job);
      return {type_id:i.id,output:out.output,quantity:out.perRun,yield_op:out.estimated?'reference':null,
        props:{...i.reference,...out.recovered}};
    });
    const recycle=operation==='recover';
    const label=recycle?'Process '+items[inputs[0].type_id??ids(inputs[0].choices)[0]].name:'Build '+items[outputs[0].type_id].name;
    recipes[job]={recipe:job,label,activity:recycle?'reprocessing':'manufacturing',seconds,facilities:lanes,inputs,outputs};
    counts.inputs+=inputs.length;
    counts.outputs+=outputs.length;
  }
  const list=Object.values(items);
  counts.products=list.filter(i=>i.linked.length).length;
  counts.external=list.filter(i=>!i.linked.length&&i.uses.length).length;
  counts.facilities=list.filter(i=>i.facilities.length).length;
  for(const [n,s] of designs.entries()){
    const template=100+n;
    templates[template]={template,name:s.title+' · '+s.tier,role:s.role,level:s.level,
      sections:s.parts.map((part,section)=>({part,section})),
      modules:s.modules.map(({id,section,anchor:[x,y,z],angles:[rx,ry,rz]},n)=>
        ({type_id:id,module:n,section,x,y,z,rx,ry,rz}))};
  }
  const evidence={snapshot:'cycle-8-community-1',baseline:3873431,compared:3879321,
    scope:'Offline reference grades. Quantities and timing are planning estimates. No live access or server checks.',
    materials:'Supplied properties affect input checks and density. Output properties and recovery rates stay at reference values.'};
  return {schema:1,cycle:8,evidence,counts,items,recipes,properties:index(props,'prop'),attributes:index(attrs,'attribute'),
    traits:index(checks,'trait'),designs,annex,templates,...guide};
}
if(typeof module!=='undefined')module.exports=createModel;
