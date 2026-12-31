'use strict';

function catalogueView(){
 const kinds=['All published','Producible','External inputs','All recipes'];
 const cats=[...new Set(vals(I).filter(x=>x.published).map(x=>x.category))].sort();
 return title('Index / '+D.counts.items+' items','Catalogue','Look up an input, inspect a finished item or trace every use of a material.')+scopeControls()+
 panel('',`<div class="spread"><div class="grow"><input type="search" id="catalogue-search" placeholder="Search name, family or ID" aria-label="Filter catalogue" style="width:100%" value="${esc(state.term)}"></div>
 <select aria-label="Catalogue section" data-field="cat">${options([...kinds,...cats].map(x=>[x,x]),state.cat)}</select></div><div id="catalogue-list" class="gap">${catalogueRows()}</div>`);
}
function catalogueRows(){
 const c=state.cat,q=state.term.trim().toLowerCase(),jobs=c.endsWith('recipes'),size=30;
 const result=jobs?vals(R).filter(r=>(c==='All recipes'||!keys(r.facilities).length)&&
  [r.recipe,r.label,r.activity,...r.outputs.map(o=>E.name(o.type_id))].join(' ').toLowerCase().includes(q)):
  E.search(q,true).filter(i=>{
   switch(c){
    case 'All published':return i.published;
    case 'Producible':return i.linked.length;
    case 'External inputs':return !i.linked.length&&i.uses.some(([r])=>keys(R[r].facilities).length);
    default:return i.published&&i.category===c;
   }
  });
 const pages=Math.max(1,Math.ceil(result.length/size));
 state.page=Math.max(0,Math.min(pages-1,state.page));
 const rows=result.slice(state.page*size,(state.page+1)*size);
 const controls=`<div class="spread"><span class="muted">${result.length} results</span><div class="row">${act('page:-1',icon('left'),'mini','aria-label="Previous page" '+(!state.page?'disabled':''))}${state.page+1} / ${pages}${act('page:1',icon('arrow'),'mini','aria-label="Next page" '+(state.page===pages-1?'disabled':''))}</div></div>`;
 return controls+(jobs?table(['Recipe','Activity','Runs on','Seconds'],rows.map(r=>[recipe(r.recipe,esc(r.label)+' · '+r.recipe),esc(r.activity),join(keys(r.facilities),x=>item(x),', ')||tag('Unlinked'),num(r.seconds)])):
 table(['Type','Category','Acquisition',''],rows.map(i=>[item(i.id,true),esc(i.category),statusTag(i.id),i.linked.length?act('plan:'+i.id,'Plan','mini'):link('item/'+i.id,'Details')])) )+(rows.length>10?controls:'');
}
function recipeRow(rid,id) {
 const r=R[rid],linked=keys(r.facilities).length, output=r.outputs.find(x=>x.type_id===id);
 return `<div class="listrow"><div class="grow"><b>${recipe(rid,esc(r.label)+' · '+rid)}</b>
 <small>${time(r.seconds)} per run · ${output.yield_op?'Reference yield':quant(id,output.quantity)+' per run'}</small>
 ${linked?join(keys(r.facilities),f=>item(f),', '):tag('No listed facility','warn')}</div>${link('recipe/'+rid,'Inspect','btn mini')}</div>`;
}
function leads(id){
 const i=I[id],plans=D.designs.filter(x=>x.targets[id]);
 return [
   i.sources.length?`<h3>Rock families</h3>${table(['Family','Presence'],i.sources.map(x=>[esc(x.rock),esc(x.abundance)]))}`:'',
   plans.length?details('Used in '+plans.length+' example builds',join(plans,x=>`<div class="listrow">${link('builds/'+x.role+'/'+x.level,esc(x.title)+' · '+esc(x.tier))} ×${x.targets[id]}</div>`)):'',
   recovery.types.includes(id)?act('lab:'+id,'Compare recovery routes','mini'):'',
   !i.linked.length?'<p>Confirm salvage, collection or trade and check the available stock at your site.</p>':''
 ].filter(Boolean).join('')||'<p>Check the production routes and actual available supply at your site.</p>';
}
function keysByCount(x){return Object.keys(x).length;}
function itemView(){
 const id=Number(param),i=I[id];
 if(!i)return panel('Unknown type',link('catalogue','Return to catalogue'));
 const m=i.mount,props=A.sample(id),cfg=referenceCfg();
 const gates=A.deficits(id,cfg);
 const path=i.linked.length?A.gates(id,cfg):null;
 const hidden=path?.steps.filter(step=>!gates.some(g=>g.path?.path.includes(step.id)))||[];
 const attr=keys(i.attrs).map(k=>[esc(D.attributes[k].name),num(i.attrs[k],6),esc(D.attributes[k].unit_name||'—'),k]);
 const use=[...new Set(i.uses.map(x=>x[0]))].sort((x,y)=>keys(R[y].facilities).length-keys(R[x].facilities).length||x-y);
 const choices=`<div class="actions">${i.linked.length?act('plan:'+id,'Plan production '+icon('arrow'),'primary')+link('path/'+id,'Trace dependencies','btn')+link('supply/'+id,'Supply routes','btn'):''}
 ${state.networkScope?act('siteStockFor:'+id,'Add to site stock','mini'):act('addStock:'+id,'Add to inventory','mini')+(m||i.part?act('addFit:'+id,'Add to fit','mini'):'')}</div>`;
 const mount=m?panel('Fit & power',`<div class="stats">${stat('Position',esc(m.placement),esc(m.mount))}${stat('L × H × W',[m.length,m.height,m.width].join(' × '),A.cells(i)+' cells')}
 ${stat('Online',num(i.attrs[30])+' MW')}${m.activation_attribute?stat('Action',num(i.attrs[m.activation_attribute]),esc(D.attributes[m.activation_attribute]?.unit_name||m.term)):''}</div>
 ${i.ports.length?table(['Link kind','Direction','Limit','Required'],i.ports.map(x=>[x.kind,x.direction,x.max_links,x.required?'Yes':'Optional'])):''}
 ${i.reach?`<p class="gap">Base reach preview ${num(i.reach[0].preview_m)} m. Actual range depends on the fitted variant and conditions.</p>`:''}
 ${i.charges?.length?details('Charge family matches',productList(i.charges.filter(x=>x.published).map(c=>c.charge)),true):''}
 ${link('compare/system-'+m.system,'Compare '+esc(m.system)+' modules →')}`):'';
 const variants=keys(i.bounds);
 const allProducts=i.facilities.length?E.unlocks(id):null;
 return `<div class="breadcrumb">${link('catalogue','Catalogue')} / ${esc(i.category)} / #${id}</div>`+
 title(esc(i.family),nm(id),i.linked.length?'Inspect the required producers, input choices and reference values.':'This type needs an outside source.',statusTag(id))+scopeControls()+
 `<div class="actions">${choices}${printButton}</div><div class="withside gap"><div class="stack">
 ${D.notes[id]?tip(esc(D.notes[id])):''}
 ${i.makes.length?panel('Production routes',join(i.makes,r=>recipeRow(r,id))+
 (gates.length?`<div class="rule gap"><b>Final producer access</b><p>${join(gates,g=>g.path?g.path.path.length?join(g.path.path,x=>item(x),' → '):'Available through '+item(g.path.id)+(state.networkScope?' at '+join(fleetData().providers[g.path.id],s=>chooseSite(s),', '):''):'No starting producer. Verify one externally.',' · ')}</p>
 ${hidden.length?tip('Also needed for ingredients in this setup · '+join(hidden,x=>item(x.id)+' for '+join(x.jobs.slice(0,3),j=>item(j.product),', '),' · '),'warn'):''}</div>`:'')) :tip('No output recipe is listed. Inspect acquisition leads or verify outside supply.','warn')}
 ${mount}
 ${allProducts?panel('Facility output',`<div class="stats">${stat('Recipes',allProducts.recipes.length)}${stat('Products',allProducts.products.length)}${stat('Only here',allProducts.exclusive.length)}</div>
 <div class="gap">${details('Exclusive products',productList(allProducts.exclusive),true)}
 ${details('All '+allProducts.recipes.length+' jobs',table(['Recipe','Seconds','Run cap'],i.facilities.map(r=>[recipe(r,esc(R[r].label)+' · '+r),R[r].seconds,R[r].facilities[id]])))}</div>`):''}
 ${variants.length?panel('Manufactured properties',`<div class="stack"><p>Reference output values stay fixed as you change inputs. Separate limits may be mutually incompatible.</p>
 ${table(['Property','Blend','Declared interval','Attribute'],variants.map(p=>[esc(D.properties[p].name)+' <small>#'+p+'</small>',num(props[p],6),i.bounds[p].map(v=>num(v,5)).join(' – '),D.properties[p].attribute||'—']))}
 ${i.linked.length?link('path/'+id,'Inspect the input chain →'):''}</div>`):''}
 ${use.length?panel('Used in '+use.length+' recipes',details('Fixed and eligible inputs',table(['Recipe','Slots','Links'],use.map(r=>[recipe(r,esc(R[r].label)+' · '+r),i.uses.filter(v=>v[0]===r).map(v=>v[1]).join(', '),keys(R[r].facilities).length||tag('Unlinked')])),use.length<12)):''}
 </div><div class="stack">
 ${panel('Catalogue values',`<div class="stack tight"><div>${tag(i.kind==='continuous'?'Continuous · kg':'Discrete · units')} ${tag(i.published?'Published':'Unpublished')}</div>
 ${join([['Type mass',num(i.mass)+' kg'],['Packed volume',num(i.volume,6)+' m³'],['Capacity',num(i.capacity)+' m³']],([label,value])=>`<div class="spread"><span class="muted">${label}</span><b>${value}</b></div>`)}
 ${i.part?`<p>${esc(i.part)} · ${A.cells(i)} interior cells · ${i.surfaces||0} plating cells · ${i.connectors?.length||0} connectors</p>`:''}</div>`)}
 ${panel('Supply & uses',`<div class="stack"><small>Confirm all sources and equipment access in game.</small>${leads(id)}</div>`)}
 ${i.launchers?panel('Matching equipment',productList(i.launchers.filter(x=>I[x].published))):''}
 ${panel('Evidence',`<p>Cycle 8 · build ${D.evidence.baseline} · type #${id}. Check the recipe, type and slot keys before choosing a variant.</p>${link('evidence','Read evidence limits →')}`)}
 </div></div>
 <div class="gap">${panel('Technical detail',
 details('Comparison attributes · '+attr.length,table(['Attribute','Value','Units','ID'],attr)))}</div>`;
}

function reportErrors(errors){
 return join(errors,x=>{
   const prefix=x.recipe?recipe(x.recipe)+' · ':'';
   if(x.stage==='facility')return tip(prefix+'Missing producer. Secure '+join(x.alternatives,id=>item(id),' or ')+'.','bad');
   if(x.stage==='cycle')return tip('Supply loop for '+item(x.id)+'. Start from a working producer or source a missing component elsewhere.','bad');
   if(x.stage==='yield')return tip(prefix+'Insufficient recovery of '+item(x.id)+'. Try a different source or grade.','bad');
   if(x.stage==='density')return tip(prefix+'Density changes across lots of '+item(x.id)+'. Split and verify the volume draw.','bad');
   return tip(prefix+item(x.id)+' · '+esc(x.stage)+(x.slot!=null?' slot '+x.slot:'')+'<br>'+join(x.failures||[],f=>esc(f.name)+' '+num(f.value,7)+' outside '+f.range.map(v=>num(v,7)).join(' – '),'<br>'),'bad');
 });
}
function traitCheck(s,props){
 return join(s.traits,t=>details(esc(D.traits[t].name)+' · '+t,table(['Property','Required','Sample'],keys(D.traits[t].bounds).map(p=>{
  const [lo,hi]=D.traits[t].bounds[p],v=props[p];
  return [esc(D.properties[p].name)+' #'+p,num(lo,7)+' – '+num(hi,7),`<span class="${v>=lo&&v<=hi?'good':'bad'}">${num(v,7)}</span>`];
 }))));
}
function recipeView(){
 const rid=Number(param),r=R[rid];
 if(!r)return panel('Unknown recipe',link('catalogue','Browse catalogue'));
 if(state.job!==rid){state.job=rid;state.runs=1;state.jobCfg={};}
 const preview=E.preview(rid,state.jobCfg,state.runs);
 const linked=keys(r.facilities);
 const slotCards=join(r.inputs,s=>{
   const {id,quantity,props}=preview.inputs[s.slot];
   const editable=keys(I[id].input).filter(p=>I[id].bounds[p][0]!==I[id].bounds[p][1]);
   return `<div class="rule stack tight"><div class="spread"><div class="caption">Slot ${s.slot} · ${s.type_id?'fixed type':'trait choice'}</div>${tag(s.choices[id],s.choices[id]==='overlap'?'warn':'good')}</div>
   <div class="spread">${item(id)}<b class="num">${quant(id,quantity*state.runs)}</b></div>
   ${s.volume!=null?`<small>${num(s.volume,7)} m³ per run × ${num(props[4])} kg/m³</small>`:''}
   ${keys(s.choices).length>1?select('Select material','jobChoice:'+s.slot,keys(s.choices).sort(byName).map(t=>[t,E.name(t)+' · '+s.choices[t]+(I[t].published?'':' · unpublished')]),id):''}
   ${editable.length?details('Edit sample properties · '+editable.length,`<div class="cols">${join(editable,p=>number(esc(D.properties[p].name)+' #'+p,'point:'+id+':'+p,props[p],I[id].bounds[p][0],'any',I[id].bounds[p][1]))}</div>`,id===99388):''}
   ${traitCheck(s,props)}</div>`;
 });
 return title('Recipe '+rid+' / '+esc(r.activity),esc(r.label),'Input grades affect acceptance and density. Yields and output properties stay at reference values.',tag(linked.length?'Listed':'Unlinked',linked.length?'good':'warn'))+
 `<div class="cols"><div class="panel stack">${sectionTitle('Inputs',act('resetJob','Reset','mini'))}
 <div class="row">${number('Runs','runs',state.runs,1,1,1000000000)}<div class="grow">${stat('Nominal busy time',time(preview.seconds),time(r.seconds)+' per run')}</div></div>
 ${slotCards}</div><div class="stack">
 ${panel('Output preview',`<div class="stack">${reportErrors(preview.errors)}
 ${join(preview.outputs,o=>`<div><div class="spread"><b>${item(o.id)}</b><span class="num">${quant(o.id,o.quantity)}</span></div>
 ${details('Reference properties · '+keys(o.props).length,table(['Property','Value'],keys(o.props).map(p=>[esc(D.properties[p].name)+' #'+p,num(o.props[p],7)])),preview.outputs.length===1)}
 ${linked.length&&rid!==299&&o.quantity>0?act('planOutput:'+o.id,'Trace inputs for this quantity','mini'):''}</div>`)}
 </div>`)}
 ${linked.length?panel('Facility limits',table(['Machine','Runs per job','Jobs needed'],preview.producers.map(x=>[item(x.id),x.cap,x.jobs]))):tip('The recipe exists without a facility link. This calculation does not make it producible.','warn')}
 ${rid===298?tip('Inspect parity and non-locality on the Brine. For a shield they must be 1 and at least 0.44 respectively. The Ancient Shell has a separate C-Salt gate of 0.85.'):''}
 ${rid===299?tip('This consumes existing C-Fuel. Use 298 for initial production.','warn'):''}
 ${tip('The preview floors the total lot once. Separate capped jobs can recover less. The planner models those job splits. A sample passing these gates still needs a real inventory and a working machine.')}
 ${act('exportJob',icon('save')+' Export sample','mini')}
 </div></div>`;
}
