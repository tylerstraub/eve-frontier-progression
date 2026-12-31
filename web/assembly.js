'use strict';
const F=createFitting(D);
const colors={industry:'#f6a25b',turrets:'#e98c7e',defense:'#d68da8',storage:'#5ccdb3',energy:'#86b6f8',
  maintenance:'#ca9cda',command:'#f2d587',propulsion:'#70a6d1',sensors:'#a598e0',communication:'#66c7d2',navigation:'#ccbf75',
  utility:'#6cbe99',cosmetic:'#c9ced9',docking:'#caab72'};
const systemColor=id=>colors[I[id].mount.system]||'#b9c3cd';
const vector=v=>`<span class="num">(${v.join(', ')})</span>`;
const tagMod=(m,i,short=false)=>`<span class="swatch" style="background:${systemColor(m.id)}"></span><span class="mono">${String(i).padStart(2,'0')}</span> ${short?'':item(m.id)}`;
function selectedDesign(){
 return A.design(state.role,state.level);
}
function focusDesign(role,level){
 state.section=1;state.layer='all';state.highlight=-1;
 state.role=role;state.level=+level;
}
// Represent each actual interior cell in a static axonometric view or a single deck.
function cellView(s,h){
 const layer=state.layer??'all',all=layer==='all',highlight=state.highlight??-1;
 const cells=h.cells.filter(p=>all||p[1]===+layer);
 const project=([x,y,z])=>all?[(x-z)*12,(x+z)*6-13*y]:[x*27,z*27];
 const xs=cells.map(x=>project(x)[0]),ys=cells.map(x=>project(x)[1]);
 const viewBox=[Math.min(...xs)-24,Math.min(...ys)-25,Math.max(...xs)-Math.min(...xs)+48,Math.max(...ys)-Math.min(...ys)+50].join(' ');
 cells.sort(([x,y,z],[a,b,c])=>(x+z+y)-(a+c+b)||y-b||z-c);
 const draw=join(cells,pos=>{
   const index=h.occupied.get(pos.join(',')),[x,y]=project(pos),m=s.modules[index];
   const label=(m?'#'+index+' '+E.name(m.id):'Open')+' · '+pos.join(', ');
   const selected=index===highlight;
   const attrs=m?`data-action="inspect:${index}" class="occupied"`:'';
   const fill=selected?'#fff8dd':m?systemColor(m.id):'#23323e',faint=highlight>=0&&!selected;
   const body=all?`<path d="M0 0l-12 -6 12 -6 12 6Z" fill="${fill}"/><path d="M0 0v13l-12 -6v-13Z" fill="${fill}"/><path d="M0 0v13l12 -6v-13Z" fill="${fill}"/><path d="M0 0v13l-12 -6v-13Z" fill="#070c1954"/><path d="M0 0v13l12 -6v-13Z" fill="#070c1982"/>`:
   `<rect x="-13" y="-13" width="26" height="26" rx="2" fill="${fill}"/>${m?`<text text-anchor="middle" y="4" fill="#0c1520" stroke="none" font-family="monospace" font-weight="bold" font-size="12">${index}</text>`:''}`;
   return `<g transform="translate(${x} ${y})" ${attrs} opacity="${faint?0.14:m?1:all?0.09:0.55}" stroke="${m?'#0d1720':'#516878'}" stroke-width=".7"><title>${esc(label)}</title>${body}</g>`;
 });
 return `<svg class="voxel" viewBox="${viewBox}" role="img" aria-label="Section ${h.index}, ${all?'all layers':'layer '+layer}, ${h.occupied.size} of ${h.cells.length} cells occupied">${draw}</svg>`;
}
function packing(s,b){
 const hull=F.sections(s),h=hull[state.section]||hull[0],l=b.loads[h.index];
 const modules=s.modules.map((m,i)=>({...m,i})).filter(m=>m.section===h.index&&I[m.id].mount.placement==='interior');
 const sections=hull.map((g,i)=>[i,'S'+i+' · '+E.name(g.part).replace('Exclave General ','').replace('Exclave Utility ','Utility ')]);
 const levels=[...new Set(h.cells.map(p=>p[1]))].sort((a,b)=>a-b);
 const active=s.modules[state.highlight];
 return `<section class="panel flush">
 <div class="spread pad"><h2>Interior layout</h2><div class="actions">
 ${select('Section','section',sections,h.index)}
 ${select('Layer','layer',[['all','All layers'],...levels.map(y=>[y,'Y = '+y])],state.layer??'all')}</div></div>
 <div class="layout-view">
 <div class="voxel-wrap">${cellView(s,h)}
 <div class="spread pad-sm">${tag(l.used+' / '+l.total+' cells')}<span class="mono muted">${state.layer==='all'||state.layer==null?'X ↘   Z ↙   Y ↑':'X →   Z ↓'}</span></div>
 </div>
 <div class="module-list scroll" aria-label="Interior module list">
 ${join(modules,m=>act('inspect:'+m.i,tagMod(m,m.i,true)+esc(E.name(m.id)),(m.i===state.highlight?'on ':'')+'module-button','aria-pressed="'+(m.i===state.highlight)+'"'))}
 </div></div>
 <div class="pad-sm">${active?`<div class="spread"><span>${tagMod(active,state.highlight)} · S${active.section} · Anchor ${vector(active.anchor)} · Rotation ${vector(active.angles)}°</span>${act('inspect:-1','Clear highlight','mini')}</div>`:
 '<small>Choose a cell or module to isolate it. A single layer shows module numbers. The placement manifest below includes exterior modules.</small>'}</div></section>`;
}
function manifest(s){
 const label=i=>`<span class="mono">${i}</span> · ${item(s.modules[i].id)}`;
 return `<div class="stack">
 ${details('Sections & joints · '+s.parts.length,table(['Section','Part','Joint to parent'],s.parts.map((id,i)=>{
    const j=s.joints.find(r=>r[2]===i);
    return ['S'+i,item(id),j?'S'+j[0]+' port '+j[1]+' → S'+j[2]+' port '+j[3]+' · '+j[4]+'°':'Root'];
 })))}
 ${details('Module placement · '+s.modules.length,
  '<p>Zero-based module IDs, local cell anchors and XYZ degrees. Apply interior rotations in X, Z, Y order. A clamp follows its connector.</p>'+
  table(['#','Module','Section','Mount','Anchor','Rotation'],s.modules.map((m,i)=>[i,item(m.id),'S'+m.section,
    m.connector!=null?'Port '+m.connector:esc(m.face||'Interior'),vector(m.anchor),vector(m.angles)])))}
 ${details('Connection list · '+s.links.length,
   table(['Output','Input','Link kind'],s.links.map(l=>[label(l.source),label(l.target),l.kind])))}
 ${details('Ammunition & charges',chargePlan(s),true)}
 </div>`;
}
function chargePlan(s){
 const ids=keys(s.targets).filter(id=>I[id].charges?.some(c=>c.published));
 return (ids.length?table(['Launcher','Compatible published types'],ids.map(id=>[item(id),
   join(I[id].charges.filter(c=>c.published),c=>item(c.charge),', ')])):'')+
   '<p>Equipment orders exclude charges, fuel and consumables. Verify the right feed, inventory, refueling route and charge access before a trip.</p>';
}
function thermalView(b){
 const cfg={mass:b.loads[0].mass,...state.heat};
 const live=A.heat({...cfg,quench:b.quench}),zero=A.heat(cfg);
 return `<div class="stack">
 <p>Test a hypothetical heat input using this assembly’s empty mass. Enter a heat rate in model units independent of MW. The defaults illustrate a scenario and carry no operational recommendation.</p>
 <div class="grid">${join(entries({start:'Start · K',ambient:'Ambient · K',heat:'Heat rate',seconds:'Seconds',threshold:'Watch point · K'}),([k,v])=>number(v,'heat:'+k,cfg[k]))}</div>
 ${table(['Cooling','After '+num(cfg.seconds)+' s','Equilibrium','Time constant','Crosses '+num(cfg.threshold)+' K'],[[zero,'No Quench'],[live,'As fitted']].map(([r,label])=>[label,num(r.end,1)+' K',num(r.equilibrium,1)+' K',num(r.tau,1)+' s',r.crossing==null?'Never':num(r.crossing,2)+' s']))}
 <small>Constant-load model with reference coefficients. ${link('evidence','Review evidence limits →')}</small></div>`;
}
function budgetView(b){
 const reserve=b.rated-b.online-b.upkeep;
 return `<section class="panel stack">
 ${sectionTitle('Mass & load',tag('Reference materials'))}
 ${table(['Section','Cells','Mass carried','Limit','Utilization','Stress case'],b.loads.map(l=>['S'+l.section+' · '+item(l.id),l.used+' / '+l.total,num(l.mass/1000,1)+' t',num(l.capacity/1000,1)+' t',
    pc(l.ratio)+meter(l.ratio,l.ratio>1?'bad':l.ratio>.85?'warn':''),`<span class="${l.stress>1?'warn':''}">${pc(l.stress)}</span>`]))}
 <small>The root carries every branch. Each direct child is capped at 80% of the root rating. The stress case combines maximum mass with minimum load ratings as a sensitivity check. Those endpoints may never occur together.</small>
 <div class="rule"><h3>Power & storage</h3></div>
 <div class="stats">${stat('Rated generation',num(b.rated)+' MW','Fuelled ceiling')+stat('Online draw',num(b.online)+' MW',num(b.upkeep)+' MW extra upkeep')+
  stat('Known margin',num(b.margin)+' MW','After '+num(b.activation)+' MW actions and '+num(b.anchor)+' MW Anchor estimate',b.margin<0?'bad':'good')+
  stat('Reserve capacity',num(b.energy,1)+' MJ','Known burst sum '+num(b.burst,1)+' MJ')}</div>
 <p>Available before actions and anchoring is ${num(reserve)} MW. Strongest unfuelled declaration is ${num(b.starved)} MW. ${esc(b.assumption)}</p>
 ${table(['General','Ore','Crude','Exchange'],[[b.cargo,b.ore,b.crude,b.exchange].map(x=>num(x,2)+' m³')])}
 ${details('Thermal scenario',thermalView(b))}
 ${join(b.warnings,w=>tip(esc(w),'warn'))}</section>`;
}
function progressDiff(s,diff){
 const rows=ids=>keys(ids).sort(byName).map(id=>[item(id),ids[id],user.stock[id]||'—']);
 const ids=keys(s.targets).sort(byName);
 const prev=s.level?A.missing(s,A.design(s.role,s.level-1).targets):null;
 return `<section class="panel stack">
 <div class="spread"><h2>Build from what you own</h2>${link('profile','Update my assembly →')}</div>
 <div class="spread"><span class="muted">${esc(user.label)} · Matched by type</span><b class="mono">${diff.matched} / ${diff.total}</b></div>
 ${meter(diff.matched/diff.total)}
 <p>${esc(diff.assumption)} The factory planner draws loose inventory separately.</p>
 <div class="actions">${act('planMissing','Plan missing equipment '+icon('arrow',16),'primary',keys(diff.needed).length?'':'disabled')}
 ${act('planDesign','Plan entire build')}</div>
 ${details('Equipment list · '+ids.length+' types',table(['Part or module','Build','In fit','Missing','Loose'],ids.map(id=>[item(id),s.targets[id],user.fitted[id]||'—',diff.needed[id]||'—',user.stock[id]||'—'])))}
 ${keys(diff.spare).length?details('Outside this design · '+keys(diff.spare).length,table(['Equipment','Fitted','Loose'],rows(diff.spare))):''}
 ${prev?details('Changes from previous stage',`<p>The stages are alternative builds. This assumes the previous fit can be reused. Review the part and port layout first.</p>
 ${table(['Add','Count','Loose'],rows(prev.needed))}${keys(prev.spare).length?table(['No longer used','Count','Loose'],rows(prev.spare)):''}
 ${act('planUpgrade','Plan stage upgrade','mini')}`):''}</section>`;
}
function buildsView(){
 if(param&&D.designs.some(s=>s.role===param&&s.level===+(subparam??3))&&(param!==state.role||state.level!==+(subparam??3)))
   focusDesign(param,subparam??3);
 const s=selectedDesign(),b=A.evaluate(s),diff=A.missing(s,user.fitted);
 const roles=D.designs.filter(x=>x.level===0);
 const tiers=D.designs.filter(x=>x.role===s.role);
 const fleet=Object.fromEntries(keys(s.targets).filter(i=>I[i].facilities.length).map(i=>[i,s.targets[i]]));
 const maxRatio=Math.max(...b.loads.map(x=>x.ratio));
 return title('Assembly / Design library','Assembly builds','Choose a dedicated site or a field vessel. Each role has four independent build examples.',printButton)+
 `<div class="stack">
 <div class="role-compact">${select('Choose an assembly','designRole',roles.map(r=>[r.role,(r.stationary?'Site · ':'Vessel · ')+r.title]),s.role)}</div>
 <div class="stack tight role-grid">${join([true,false],fixed=>`<div class="role-group"><div class="caption">${fixed?'Anchored sites':'Field vessels'}</div>
 <div class="role-row">${join(roles.filter(r=>r.stationary===fixed),r=>link('builds/'+r.role+'/'+s.level,esc(r.title),'chip '+(r.role===s.role?'on':'')))}</div></div>`)}</div>
 <div class="stages">${join(tiers,t=>link('builds/'+s.role+'/'+t.level,`<span class="caption">0${t.level+1} / ${t.tier}</span><span>${esc(t.test)}</span>`,'stage '+(t.level===s.level?'selected':'')))}</div>
 <div class="spread"><div><h2>${esc(s.title)} <span class="muted"> / ${s.tier}</span></h2><p>${esc(s.description)}</p></div>
 <div class="actions">${act('startProject','Price in fleet','mini')}${act('addDesign',icon('plus',15)+' Add to fleet','mini')}${act('exportDesign',icon('save',15)+' Layout','mini')}${act('planDesign','Plan entire build '+icon('arrow',16),'primary')}</div></div>
 <div class="withside">
 ${packing(s,b)}
 <div class="stack">
 <div class="panel stack tight"><div class="caption good">Finish line</div><h3>${esc(s.finish)}</h3><p>${esc(s.advice)}</p></div>
 <div class="stats">${stat('Modules',s.modules.length+' / 200',b.exterior+' / 15 exterior')+stat('Load peak',pc(maxRatio),num(b.loads[0].mass/1000,1)+' t total',maxRatio>.85?'warn':'good')+
  stat('General hold',num(b.cargo,1)+' m³','Before cargo')+stat('Generation',num(b.rated,2)+' MW','Rated output')}</div>
 ${keys(fleet).length?act('tryFleet','Test this assembly alone '+icon('arrow',16),'wide'):''}
 ${link('fleet','Plan with separate sites and ships →')}
 <small>Original examples with checked cells, plating, joints and link counts. Always confirm orientation and usability in the fit preview. Stages describe goals, independent of any official game tiers.</small>
 </div></div>
 ${progressDiff(s,diff)}
 ${panel('Placement & connections',manifest(s))}
 ${budgetView(b)}
 ${panel('Test an additional module',fitTool(s,'design'))}
 </div>`;
}
function fitTool(s,kind){
 const chosen=state.addedModule||99034;
 const candidates=vals(I).filter(i=>i.published&&i.mount?.placement==='interior').map(i=>i.id);
 let result='';
 try{
  const r=F.fit(s,chosen);
  const steps=r.refit?[...r.refit.moves.map(m=>['Move '+m.module,m.id,m]),['Install',chosen,r.refit.add]]:r.examples.map(m=>['Option',chosen,m]);
  result=`<div class="stats">${stat('Empty cells',r.free,'Across sections')+stat('Module size',r.required,'Contiguous cells')+
     stat('Immediate fits',r.count,r.refit?'Repack available':'Distinct positions',r.count?'good':'warn')}</div>
   ${steps.length?details(r.refit?'Proposed final arrangement':'Example positions · '+steps.length,table(['Step','Module','Section','Anchor','XYZ °'],steps.map(([action,id,m])=>[action,item(id),'S'+m.section,vector(m.anchor),vector(m.angles)])),true):tip('No immediate fit or tested two-blocker relocation. Try another section layout or a smaller module.','warn')}
   ${r.limited?tip('Reached the relocation search limit.','warn'):''}
   ${join(r.issues,x=>tip('Existing module '+x.module+' has a connector disagreement. Verify the actual clamp port.','warn'))}
   <small>${esc(r.assumption)}</small>`;
 }catch(err){result=tip(esc(err.message)+'. Interior fit cannot be confirmed for this template.','warn');}
 return `<div class="stack">${select('Add to this '+kind,'fitModule',itemOptions(candidates),chosen)}${result}</div>`;
}
