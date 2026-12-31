'use strict';
const S=createSupply(D,E);
const sourcing={ids:[...S.external],picked:1,goal:'',report:null,sample:null};
const rockSource=i=>I[i].family.endsWith('Regoliths');
function supplyOptions(key){
 const x=S.external;
 switch(key){
  case 'rocks':return x.filter(rockSource);
  case 'rift':return x.filter(i=>rockSource(i)||i===99388);
  case 'salvage':return x.filter(i=>I[i].family==='Salvage');
  case 'dry':return x.filter(i=>i!==99388);
  case 'none':return [];
  default:return [...x];
 }
}
function sourceAction(a,b){
 const x=sourcing,selected=x.ids;
 switch(a){
  case 'inputs':case 'back':{
    const box=$(a==='inputs'?'.supply-toggle':'.supply-focus');
    box.scrollIntoView({block:'start'});
    box.querySelector('select,button')?.focus({preventScroll:true});return;
  }
  case 'toggle':
    x.ids=selected.includes(+b)?selected.filter(i=>i!==+b):[...selected,+b];break;
  case 'preset':x.ids=supplyOptions(b);break;
  case 'add':x.ids=[...selected,...x.report.goal.additions[+b]];break;
  case 'save':return download('supply-routes.json',{schema:D.schema,cycle:D.cycle,build:D.evidence.compared,...x.report,example:x.sample});
  case 'config':{
    const {targets,config}=x.sample;
    return download('supply-plan.json',{schema:D.schema,cycle:D.cycle,build:D.evidence.compared,targets,...config});
  }
  case 'try':{
    const {targets,config}=x.sample;
    if(state.networkScope){
      fleetOrder(targets,config);fu.pass='repeat';return;
    }
    return planFor(targets,{...config,stock:{},bootstrap:false,install:false});
  }
 }
 x.picked=1;render();
}
function rawLoss(report){
 return table(['Online assembly','Direct loss','Downstream loss','Total','Single replacement options'],report.outage.map(o=>[
  chooseSite(o.site),o.direct.length,o.downstream.length,
  o.lost.length?details(o.lost.length+' products',productList(o.lost)):'0',
  join(o.recovery,x=>item(x.id)+' +'+x.restored.length,'<br>')||'—']));
}
function sourceChooser(report){
 const all=report.impact;
 const quick=[['all','All'],['rocks','Rocks'],['rift','Rocks + crude'],['salvage','Salvage'],['dry','No crude'],['none','None']];
 const groups=[
  ['Rift & Feral inputs',i=>[99388,83891,83892,83893,83894,83899,88564].includes(i)],
  ['Salvage & stacks',i=>I[i].family==='Salvage'||[89087,89088].includes(i)],
  ['Regoliths',rockSource],
  ['Exotronic frames',i=>I[i].family==='Exotronic Frames']
 ];
 return `<div class="panel stack tight supply-toggle">
  <div class="spread"><h2>Outside inputs</h2>${tag(report.sources.length+' / '+all.length,'blue')}</div>
  <p>Toggle access. The number shows how many products you lose or regain by changing that input alone.</p>
  <div class="chips">${join(quick,([key,label])=>{
    const ids=supplyOptions(key),on=ids.join()===report.sources.join();
    return act('source:preset:'+key,label,'chip '+(on?'on':''),'aria-pressed="'+on+'"');
  })}</div>
  ${join(groups,([label,fn])=>`<div class="rule"><div class="caption">${label}</div>
   ${join(all.filter(x=>fn(x.id)).sort((a,b)=>byName(a.id,b.id)),x=>`<div class="spread">
    <label class="check"><input type="checkbox" data-field="enableSource:${x.id}" ${x.enabled?'checked':''}> ${nm(x.id)}</label>
    ${link('item/'+x.id,x.affected.length?(x.enabled?'−':'+')+x.affected.length:'0','mono '+(x.affected.length?x.enabled?'warn':'good':'muted'))}</div>`)}</div>`)}
  ${act('source:back','Return to route ↑','mini sourcejump')}
  <small>Temporary study only. Saved site inventories stay unchanged.</small></div>`;
}
function supplyTrial(r,order){
 const g=r.goal,n=sourcing.picked;
 const out=`<div class="spread"><h2>Route check</h2>${tag(g.available.length+' of '+g.allSets+' sets',g.reachable?'good':'warn')}</div>`;
 if(g.producerGaps.length){
   return out+tip('No complete path through the enabled producers, even with every outside input. Review the missing machine or an earlier ingredient.','warn')+
    details('Affected targets · '+g.producerGaps.length,productList(g.producerGaps),g.producerGaps.length<=8)+
    `<div class="actions">${link('tree','Check machines','btn')+link('fleet/construction','Plan an expansion →')}</div>`;
 }
 const essential=`<div class="rule"><small>Always needed under these producers</small>${g.unavoidable.length?productList(g.unavoidable):'<p>No single external type is common to all alternatives.</p>'}</div>`;
 if(!g.reachable){
   return out+tip('Your selected sources leave a gap. Add any one row below to restore a potential path.','warn')+
    essential+`<h3>Smallest additions by inclusion</h3>
     ${join(g.additions.slice(0,5),(row,i)=>`<div class="spread"><div class="grow">${join(row,x=>item(x),' + ')}</div>${act('source:add:'+i,'Enable','mini')}</div>`)}
     ${g.additions.length>5?details('More alternatives · '+(g.additions.length-5),join(g.additions.slice(5),(row,i)=>`<div class="spread rule"><div class="grow">${join(row,x=>item(x),' + ')}</div>${act('source:add:'+(i+5),'Enable','mini')}</div>`)):''}`;
 }
 const conditional=g.requiredNow.filter(i=>!g.unavoidable.includes(i));
 const setSelect=select('Source set · fewest types first, then most regolith types','selectedSet',
   g.available.map((row,i)=>[i+1,(i+1)+' · '+row.map(E.name).join(' + ')]),n);
 const selecting=essential+(conditional.length?'<div><small>Also required with the current restrictions</small>'+productList(conditional)+'</div>':'')+
   `<div class="stack tight">${setSelect}${productList(g.available[n-1])}</div><small>Every input in this list matters for this combination. Another list with more types can be faster or cheaper.</small>`;
 if(order===null)return out+selecting+tip('This tests the product catalogue as a whole. Select an individual product or a saved order for sample quantities.');
 let p;
 try{p=S.example(r,n,order);}
 catch(err){return out+selecting+tip('The quantity trial stopped. '+esc(err.message),'warn');}
 sourcing.sample=p;
 const fc=state.networkScope;
 const properties=keys(p.properties).filter(id=>keys(p.properties[id]).length);
 return out+selecting+
   `<div class="rule spread"><h3>Sample quantities</h3>${tag(p.passed?'Material checks passed':'Check sample',p.passed?'good':'warn')}</div>
    <div>${join(keys(order),i=>item(i)+' · '+quant(i,order[i]),'  /  ')}</div>
    ${reportErrors(p.errors)}
    ${p.other.length?tip('This sample still needs outside intermediates.','warn'):''}
    ${table(['Acquire','Quantity'],p.arrivals.map(x=>[item(x.id),quant(x.id,x.quantity)]))}
    <p>${p.steps.length} production steps · ${time(p.serialSeconds)} machine work. This is one reference-grade trial with empty inventory. No acquisition, freight or order overrides are included.</p>
    ${details('Recipes and facilities',table(['Product','Job','Machine','Runs'],p.steps.map(x=>[item(x.product),recipe(x.recipe),item(x.facility),num(x.runs)])))}
    ${properties.length?details('Resulting properties',join(properties,id=>item(id)+table(['Property','Value'],keys(p.properties[id]).map(q=>[esc(D.properties[q].name),num(p.properties[id][q],6)])))):''}
    ${p.warnings.length?details('Checks before use',join(p.warnings,x=>'<p>'+esc(x)+'</p>')):''}
    <div class="actions">${act('source:try',fc?'Load into delivery plan →':'Load into factory planner →','primary')}
      ${act('source:config',icon('save',14)+' Plan JSON','mini')}</div>
    <small>Loading replaces the current ${fc?'order and tests repeat delivery on the selected fleet':'workshop trial'}. Check actual grades and permissions.</small>`;
}
function supplyView(){
 const x=sourcing,choice=param==='all'||param==='order'?param:production.includes(+param)?+param:97360;
 if(choice!==x.goal){x.picked=1;x.goal=choice;}
 const fc=state.networkScope;
 const order=choice==='all'?null:choice==='order'?fc?fu.targets:state.target:{[choice]:1};
 const targets=order===null?S.products:keys(order).filter(i=>order[i]>0);
 const valid=targets.length&&targets.every(i=>production.includes(i));
 const r=x.report=S.report({owned:researchSources(),providers:fc?fleetData().providers:null,sources:x.ids,targets:valid?targets:[]});
 x.sample=null;
 if(x.picked>(r.goal?.available.length||0))x.picked=1;
 const risky=r.impact.filter(x=>x.affected.length).sort((a,b)=>b.affected.length-a.affected.length);
 const gains=r.gains;
 const heading=title('Industry / Supply','Supply routes','Find alternatives when a resource is scarce or an entire shop goes dark.',act('source:save',icon('save',15)+' Export','mini'))+scopeControls();
 return heading+`<div class="stack">
 <div class="stats">${stat('Direct products',r.direct.length+' / 192','Final machines available')+stat('From raw inputs',r.possible.length+' / 192',r.jobs.length+' potential jobs','good')+
   stat('Supply gaps',r.supplyGaps.length,'Products lost to source limits',r.supplyGaps.length?'warn':'')+
   stat('Grade sensitive',r.gradeSensitive.length,'Require a grade check')}</div>
 <div class="withside"><div class="stack">
  <section class="panel stack supply-focus">
   ${act('source:inputs','Edit outside inputs · '+r.sources.length+' / '+S.external.length+' ↓','mini sourcejump')}
   ${select('Check an objective','supplyTarget',[['order','Current '+(fc?'delivery order':'workshop basket')],['all','Every linked product'],...itemOptions([...production])],choice)}
   <div class="chips">${join([97360,99419,98511,99033,'order','all'],i=>link('supply/'+i,i==='all'?'All 192':i==='order'?'Current order':nm(i),'chip '+(i===choice?'on':'')))}</div>
   ${valid?supplyTrial(r,order):tip('Choose an order containing only linked products. Individual outside supplies can be tested in the input list.','warn')}
  </section>
  ${panel('What else is exposed?',`<div class="stack">
    <p>We start with empty stores and installed machines. The count assumes unlimited quantities of the selected inputs, possible grades, positive yields and working transfers.</p>
    ${details('Products with an input path · '+r.possible.length,productList(r.possible))}
    ${details('Outside supply missing · '+r.supplyGaps.length,productList(r.supplyGaps))}
    ${details('Final machine present, earlier machine missing · '+r.upstreamGaps.length,productList(r.upstreamGaps))}
    ${details('Requires at least one grade overlap · '+r.gradeSensitive.length,productList(r.gradeSensitive))}
    ${risky.length?table(['Input','Change','Affected products'],risky.map(x=>[item(x.id),x.enabled?'Remove':'Restore',details(String(x.affected.length),productList(x.affected))])):'<p>No single input changes coverage in this setup.</p>'}
    ${gains.length?details('If you added one machine type',table(['Machine','Additional products'],gains.map(x=>[item(x.id),details(String(x.restored.length),productList(x.restored))]))):''}
    <small>Zero change can mean another source covers the loss or more than one resource is missing.</small>
    </div>`)}
 </div>${sourceChooser(r)}</div>
 ${fc?panel('If one production site went offline',`<div class="stack">
   <p>Direct loss includes products whose final machines disappear. Downstream products lose a required ingredient. Each replacement assumes a separate powered installation with the same sources.</p>
   ${rawLoss(r)}
   <small>Carriers and inventory are tested separately. ${link('fleet/roadmap','Simulate the actual order →')}</small>
   </div>`):''}
 ${tip('The published graph has 38 external candidates. This model ignores grades beyond type eligibility, prior holdings, direct purchases of intermediates, machine assignments and actual freight. '+link('evidence','Read the assumptions →'))}
 </div>`;
}
