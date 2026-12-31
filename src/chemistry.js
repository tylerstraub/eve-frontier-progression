'use strict';

// Reference-grade estimates. The amount drawn for a volume slot can change with
// the supplied density. Changing a stock point never rewrites a job's yields.
function createChemistry(data){
  const {items,traits,properties}=data;
  const fits=(v,[lo,hi])=>Number.isFinite(v)&&v>=lo&&v<=hi;
  const failures=(point,ranges)=>Object.keys(ranges).filter(p=>!fits(point[p],ranges[p]))
    .map(p=>({property:+p,name:properties[p].name,value:point[p]??null,range:ranges[p]}));
  const checkSlot=(s,point)=>s.traits.flatMap(t=>failures(point,traits[t].bounds).map(x=>({...x,trait:t})));
  function sample(id,overrides={}){
    const i=items[id],point={...i.reference,...i.input};
    for(const [p,v] of Object.entries(overrides)){
      if(!Object.hasOwn(i.input,p))throw Error('Unsupported input property '+p+' for '+i.name+'. See item.input for editable values.');
      if(!fits(v,i.bounds[p]))throw Error('Outside declared range for '+i.name+' property '+p);
      point[p]=v;
    }
    return point;
  }
  function merge(lots){
    if(lots.length===1)return lots[0].props;
    const total=lots.reduce((s,l)=>s+l.quantity,0),mixed={};
    for(const p of Object.keys(lots[0].props)){
      const v=lots.map(l=>l.props[p]);
      if(v.every(n=>n===v[0]))mixed[p]=v[0];
      else switch(properties[p].aggregation){
        case 'min':mixed[p]=Math.min(...v);break;
        case 'max':mixed[p]=Math.max(...v);break;
        case 'weighted_average':mixed[p]=lots.reduce((s,l)=>s+l.quantity*l.props[p],0)/total;break;
        case 'volume_weighted':mixed[p]=total/lots.reduce((s,l)=>s+l.quantity/l.props[p],0);break;
        default:throw Error('No intake rule for property '+p);
      }
      if(!Number.isFinite(mixed[p]))throw Error('Incomplete mix for '+p);
    }
    return mixed;
  }
  function assess(job,selected){
    const inputs={},errors=[];
    for(const slot of job.inputs){
      const {id,props}=selected[slot.slot]||{};
      if(!slot.choices[id])throw Error('Invalid choice for recipe '+job.recipe+' slot '+slot.slot);
      const quantity=slot.quantity??slot.volume*props[4];
      const volume=slot.volume??(props[4]>0?quantity/props[4]:null);
      if(!Number.isFinite(quantity)||quantity<=0)throw Error('Missing density or quantity for '+id);
      const bad=checkSlot(slot,props);
      if(bad.length)errors.push({stage:'input',slot:slot.slot,id,failures:bad});
      inputs[slot.slot]={id,props,quantity,volume};
    }
    const outputs=job.outputs.map(o=>({id:o.type_id,rate:o.quantity,props:o.props,failures:[],estimated:!!o.yield_op}));
    return {inputs,outputs,errors};
  }
  function amount(id,rate,runs){
    const scale=items[id].kind==='continuous'?10000:1;
    return Math.floor(rate*runs*scale+1e-5)/scale;
  }
  return {assess,amount,merge,checkSlot,failures,sample};
}
if(typeof module!=='undefined')module.exports=createChemistry;
