'use strict';

function createTrace(d){
  const vals=Object.values,entries=Object.entries;
  const I=d.items;
  function catalogue(){
    const nodes=[],edges=[];
    for(const i of vals(I))nodes.push({key:'item:'+i.id,id:i.id,kind:'item',name:i.name,published:!!i.published});
    for(const r of vals(d.recipes)){
      const key='recipe:'+r.recipe;
      nodes.push({key,kind:'recipe',id:r.recipe,name:r.label,activity:r.activity,seconds:r.seconds,linked:!!Object.keys(r.facilities).length});
      for(const [facility,max_runs] of entries(r.facilities))edges.push({from:'item:'+facility,to:key,kind:'producer',max_runs});
      for(const s of r.inputs)for(const [id,verdict] of entries(s.choices))edges.push({from:'item:'+id,to:key,kind:'ingredient',
        slot:s.slot,quantity:s.quantity,volume:s.volume,fixed:!!s.type_id,traits:s.traits,verdict});
      for(const o of r.outputs)edges.push({from:key,to:'item:'+o.type_id,kind:'output',output:o.output,quantity:o.quantity,yield_op:o.yield_op});
    }
    return {nodes,edges,assumption:'Within each ingredient slot and the producer group, edges are alternatives. Distinct required slots are conjunctive. Outputs share the run. Estimated yields use the reference sample. Cycles need an initial supply.'};
  }
  // Material and machine provenance for a chosen plan. Repeated dependent jobs
  // remain distinct. Multiple consumers can refer to the same earlier job.
  function selected(p){
    const nodes={},edges=[],goals=[];
    const node=(key,kind,id,extras={})=>{
      nodes[key]={key,id,kind,name:I[id].name,...extras};
      return key;
    };
    function input(to,kind,id,allocations,slot){
      for(const {source,quantity} of allocations){
        const from=typeof source==='number'?'job:'+source:node(source+':'+id,source,id);
        if(!Object.hasOwn(nodes,from))throw Error('Unknown source for '+to);
        edges.push({from,to,kind,id,quantity,slot});
      }
    }
    for(const j of p.jobs){
      const key=node('job:'+j.ordinal,'job',j.product,{step:j.ordinal,recipe:j.recipe,runs:j.runs,facility:j.facility,
        start:j.start,end:j.end,jobs:j.count,outputs:j.outputs.map(({id,quantity})=>({id,quantity}))});
      const f=j.facility,begin=p.starting[f]||0;
      if(j.split.some(l=>l.lane<=begin)){
        const station=node('ready:'+f,'ready',f,{count:begin});
        edges.push({from:station,to:key,kind:'machine',id:f});
      }
      if(j.split.some(l=>l.lane>begin)){
        const built=p.built.find(m=>m.id===f&&m.ready<=j.start&&m.source.every(src=>typeof src!=='number'||src<j.ordinal));
        if(!built){
          const station=node('unresolved:'+f,'unresolved',f);
          edges.push({from:station,to:key,kind:'machine',id:f});
        }else input(key,'machine',f,built.allocations);
      }
      for(const [slot,x] of entries(j.inputs))input(key,'ingredient',x.id,x.allocations,+slot);
    }
    for(const x of vals(p.targets)){
      const key=node('goal:'+x.id,'goal',x.id,{quantity:x.quantity});
      goals.push(key);
      input(key,'delivery',x.id,x.allocations);
    }
    return {goals,nodes:Object.values(nodes),edges,external:p.external,built:p.built,errors:p.errors,status:p.status,
      assumption:'One selected plan. Edges point from dependency to consumer. Machine references show installation, never consumption. Repeated references share a production step.'};
  }
  return {catalogue,selected};
}
if(typeof module!=='undefined') module.exports=createTrace;
