'use strict';

// Price each one-step recovery route independently, with one producer and
// no starting inventory. Multiple outputs are retained in the same lot.
function createRecovery(d,e){
  const canStart=r=>r.activity==='reprocessing'&&r.recipe!==299;
  const types=Object.values(d.items).filter(i=>i.linked.some(id=>canStart(d.recipes[id]))).map(i=>i.id);
  function compare(id,quantity=1){
    if(!types.includes(id))throw Error('Choose an output with a recovery route');
    if(!(quantity>0))throw Error('Choose a positive quantity');
    const rows=[];
    for(const rid of d.items[id].linked){
      const r=d.recipes[rid];
      if(!canStart(r))continue;
      const product=r.outputs.find(x=>x.type_id===id);
      for(const fid of Object.keys(r.facilities).map(Number)){
        const config={mode:'refined',routes:{[id]:rid},facilities:{[fid]:1},bootstrap:false,install:false};
        const plan=e.plan({[id]:quantity},config);
        const job=plan.jobs[0];
        rows.push({recipe:rid,facility:fid,cap:r.facilities[fid],seconds:plan.duration,estimated:!!product.yield_op,
          runs:job?.runs??0,jobs:plan.jobCount,feed:plan.external,
          delivered:job?.outputs.find(o=>o.id===id)?.quantity??0,
          coproducts:(job?.outputs||[]).filter(o=>o.id!==id&&o.quantity>0).map(({id,quantity})=>({id,quantity})),
          status:plan.status,errors:plan.errors});
      }
    }
    rows.sort((a,b)=>(a.status==='blocked')-(b.status==='blocked')||a.seconds-b.seconds||a.jobs-b.jobs||a.recipe-b.recipe||a.facility-b.facility);
    return {id,quantity,rows,assumption:'One installed lane per comparison, without inventory or handoff time. No travel or mining time. Recovery uses reference yields. Recipe 299 requires C-Fuel to start and is excluded.'};
  }
  return {types,compare};
}
if(typeof module!=='undefined')module.exports=createRecovery;
