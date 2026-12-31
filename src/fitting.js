'use strict';

// All inputs are local cell coordinates. Rotation order follows the client cell model.
function createFitting(data) {
  const I=data.items;
  const range=n=>Array.from({length:n},(_,j)=>j);
  const key=point=>point.join(',');
  function rotate([x,y,z],[rx,ry,rz]){
    if([rx,ry,rz].some(v=>!Number.isInteger(v)||v%90))throw Error('Expected right angles');
    for(let n=(rx/90%4+4)%4;n;n--)[y,z]=[z,-y];
    for(let n=(rz/90%4+4)%4;n;n--)[x,y]=[y,-x];
    for(let n=(ry/90%4+4)%4;n;n--)[x,z]=[-z,x];
    return [x,y,z];
  }
  const offset=(p,b)=>p.map((v,i)=>v+b[i]);
  function footprint({id,anchor,angles}){
    const m=I[id]?.mount;
    if(!m||m.placement!=='interior')throw Error('Choose an interior module');
    const box=[];
    for(const x of range(m.length))for(const y of range(m.height))for(const z of range(m.width))
      box.push(offset(rotate([x,y,z],angles),anchor));
    return box;
  }
  function template(id){
    const t=data.templates[id];
    if(!Object.hasOwn(data.templates,id))throw Error('Unknown starting template');
    return {title:t.name,parts:t.sections.map(s=>s.part),
      modules:t.modules.map(m=>({id:m.type_id,number:m.module,section:t.sections.findIndex(s=>s.section===m.section),
        anchor:[m.x,m.y,m.z],angles:[m.rx,m.ry,m.rz],issue:m.anchor_check==='port disagreement'?m.anchor_check:null}))};
  }
  function sections(s) {
    const hull=s.parts.map((part,index)=>({index,part,cells:I[part].cells||[],free:new Set(I[part].cells?.map(key)),occupied:new Map()}));
    for(const [i,m] of s.modules.entries()) {
      if(I[m.id].mount?.placement!=='interior') continue;
      const h=hull[m.section];
      for(const xyz of footprint(m)){
        const id=key(xyz);
        if(!h||!h.free.delete(id)) throw Error('Inconsistent interior at module '+(m.number??i)+' of '+s.title);
        h.occupied.set(id,m.number??i);
      }
    }
    return hull;
  }
  const orientations=new Map();
  function shapes(id){
    if(orientations.has(id))return orientations.get(id);
    const shapes=new Map();
    for(const rx of [0,90,180,270])for(const ry of [0,90,180,270])for(const rz of [0,90,180,270]){
      const angles=[rx,ry,rz];
      const points=footprint({id,anchor:[0,0,0],angles});
      const min=[0,1,2].map(j=>Math.min(...points.map(pt=>pt[j])));
      const shift=min.map(v=>-v);
      const shape=points.map(pt=>offset(pt,shift));
      const signature=shape.map(key).sort().join('/');
      if(!shapes.has(signature))shapes.set(signature,{shape,shift,angles});
    }
    orientations.set(id,[...shapes.values()]);
    return orientations.get(id);
  }
  function placements(h,id){
    const out=[],allowed=new Set(h.cells.map(key));
    for(const {shape,shift,angles} of shapes(id))for(const start of h.cells){
      const points=[];
      for(const off of shape){
        const p=key(offset(start,off));
        if(!allowed.has(p))break;
        points.push(p);
      }
      if(points.length===shape.length)out.push({section:h.index,anchor:offset(start,shift),angles,points});
    }
    return out;
  }
  // Solve one addition at a time. Count distinct cell sets and, if needed,
  // try to re-seat up to two directly displaced modules on their own section.
  function fit(s,id){
    const hs=sections(s), idx=Object.fromEntries(s.modules.map((m,i)=>[m.number??i,m]));
    const slots=[], blocked=[], cache=new Map();
    let free=0,tries=0;
    for(const h of hs){
      free+=h.free.size;
      const opts=placements(h,id);
      for(const {points,...pos} of opts) {
        const hits=[...new Set(points.filter(p=>h.occupied.has(p)).map(p=>h.occupied.get(p)))];
        if(!hits.length)slots.push(pos);
        else if(hits.length<=2&&h.free.size>=points.length)blocked.push({pos,points,hits,h});
      }
    }
    let refit=null;
    if(!slots.length){
      const relocate=({h,hits,pos,points})=>{
        const taken=new Set([...points,...[...h.occupied].filter(([,k])=>!hits.includes(k)).map(([p])=>p)]);
        const order=hits.toSorted((x,y)=>footprint(idx[y]).length-footprint(idx[x]).length);
        function solve(j){
          if(j>=order.length)return [];
          const module=order[j], mid=idx[module].id, k=h.part+'/'+mid;
          if(!cache.has(k))cache.set(k,placements(h,mid));
          for(const m of cache.get(k)){
            if(++tries>80000)return null;
            if(m.points.some(p=>taken.has(p)))continue;
            for(const p of m.points)taken.add(p);
            const next=solve(j+1);
            if(next)return [{module,id:mid,section:h.index,anchor:m.anchor,angles:m.angles},...next];
            for(const p of m.points)taken.delete(p);
          }
          return null;
        }
        const moves=solve(0);
        return moves?{add:pos,moves}:null;
      };
      for(const candidate of blocked.sort((a,b)=>a.hits.length-b.hits.length)){
        refit=relocate(candidate);
        if(refit||tries>80000)break;
      }
    }
    return {id,free,required:footprint({id,anchor:[0,0,0],angles:[0,0,0]}).length,
      count:slots.length,examples:slots.slice(0,8),refit,limited:tries>80000,
      issues:s.modules.filter(m=>m.issue).map(m=>({module:m.number,issue:m.issue})),
      assumption:'Interior cells only. Relocation tests up to two direct blockers on the same section. Confirm ports, services, access, move order, power, load and live validity separately.'};
  }
  return {rotate,footprint,template,sections,placements,fit};
}
if(typeof module!=='undefined') module.exports=createFitting;
