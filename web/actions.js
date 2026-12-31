'use strict';
const messageOf=err=>err instanceof SyntaxError?'Invalid JSON. Review the selected file or pasted text.':err.message;
function put(map,k,n,remove=0){
 if(n===remove)delete map[k];else map[k]=n;
}
function profileChange(field,key,n){
 const proposal={...user[field]};put(proposal,key,n);
 A.importProfile({[field]:proposal});
 user[field]=proposal;if(field==='fitted'||field==='stock')user.bays=null;user.label='Custom assembly';save();
}
function editPlan(){
 state.scenario='';
}
function newProfile(source,label){
 const {profile,warnings}=A.importProfile(source);
 const done=Array.isArray(source.done)?[...new Set(source.done.filter(i=>Number.isInteger(i)&&D.milestones[i]))]:user.done;
 user={...user,...profile,done,label};
 save();render();
 if(warnings.length)modal('Check imported assumptions',join(warnings,w=>tip(esc(w),'warn'))+act('close','Review profile','primary'));
}
let kind;
function pickerOptions(term){
 const list=E.search(term,true).filter(i=>kind!=='fitted'||i.mount||i.part);
 if(!list.length)return '<p>No results</p>';
 const prefix=kind==='target'?state.target:kind==='supply'?atSite(fleet).stock:kind==='fleetGoal'?fu.targets:user[kind];
 return join(list.slice(0,80),i=>act('add:'+kind+':'+i.id,`<span>${nm(i.id)} <small>#${i.id} · ${esc(i.family)}${i.published?'':' · Unpublished'}</small></span>${prefix[i.id]?tag('Listed'):icon('plus',16)}`,'wide flat result-row'));
}
function picker(field){
 kind=field;
 modal({supply:'Add stock at this assembly',fleetGoal:'Add product to fleet order',stock:'Add to inventory',fitted:'Add fitted equipment',target:'Add to basket'}[field],
  `<input type="search" id="pick" placeholder="Search by name, family or ID" aria-label="Search all types">
   <div id="options" class="scroll">${pickerOptions('')}</div><small>Choose a type to add one unit or kg, then change the quantity. Includes externally sourced items.</small>`);
 $('#pick').focus();
}
function openImport(field){
 const plan=field==='plan';
 modal(plan?'Import plan settings':'Import starting state',`<p>${plan?'Load a JSON configuration with optional targets. Included machine and inventory counts apply only to this plan.':'Load a local profile, or a local fit or cargo value. Only the supplied count categories are replaced. Import fit and cargo one at a time.'}</p>
 <input type="file" accept=".json,application/json" id="incoming" aria-label="Select JSON file">
 <label class="field">Or paste JSON<textarea id="paste" spellcheck="false" autocomplete="off"></textarea></label>
 <small>Processed locally. Raw reports are discarded. Check counts and online status before planning.</small>
 <div id="importError" role="alert" class="bad"></div>
 ${act('read:'+field,'Load '+(plan?'settings':'profile'),'primary')}`);
}
const cfgKeys=['facilities','stock','choices','points','routes','producers','profile','overhead','mode','bootstrap','install'];
function reviewVersion(x){
 if(!x||typeof x!=='object'||Array.isArray(x))throw Error('Expected a JSON object.');
 if(x.cycle!=null&&x.cycle!==D.cycle||x.schema!=null&&x.schema!==D.schema||x.build!=null&&x.build!==D.evidence.compared)
   throw Error('Review this file against the installed cycle, schema and build.');
}
function readConfig(data){
 reviewVersion(data);
 const conf=Object.hasOwn(data,'config')?data.config:data;
 reviewVersion(conf);
 if(data.network)throw Error('Use Import in Fleet & deep safe for a fleet export.');
 const fields=[...cfgKeys,'targets','cycle','schema','build','hours','bays','fitted'];
 for(const k of Object.keys(conf))if(!fields.includes(k))throw Error('Unknown plan setting '+k);
 const cfg=Object.fromEntries(cfgKeys.filter(k=>Object.hasOwn(conf,k)).map(k=>[k,conf[k]]));
 const goals=data.targets??conf.targets??state.target;
 if(!keysByCount(cfg)&&!conf.targets&&!data.targets)throw Error('No settings or targets found');
 const hours=data.hours??conf.hours??state.hours;
 if(!Number.isFinite(hours)||hours<.01||hours>1e6)throw Error('Invalid delivery window');
 E.plan(goals,{facilities:user.facilities,stock:user.stock,...cfg});
 state.hours=hours;
 planFor(goals,cfg);
}
function planExport(){
 return {schema:D.schema,cycle:D.cycle,build:D.evidence.compared,targets:state.target,hours:state.hours,...getCfg()};
}
function choosePoint(container,id,k,value){
 const points=container.points??={};
 (points[id]??={})[k]=value;
}
function stockTrial(){
 const cfg=getCfg();
 const p=E.factory(state.target,cfg,state.hours)[state.view];
 if(p.errors.length)throw Error('Resolve the failed checks first.');
 if(!p.external.length)throw Error('The trial already covers this supply bill.');
 const stock=state.view==='steady'?{}:{...cfg.stock};
 for(const x of p.external)stock[x.id]=(stock[x.id]||0)+x.quantity;
 const facilities=state.view==='steady'?Object.fromEntries(p.stations.map(x=>[x.id,x.n])):cfg.facilities;
 const settings={...state.planSettings,stock,facilities};
 E.options(settings);
 planFor(state.target,settings);
 message('Trial counts only. Your saved profile is unchanged.');
}
function handleAction([action,a,b]){
 const id=Number(a),key=Number(b),cfg=state.planSettings;
 switch(action){
  case 'sections':return openSections();
  case 'print':return window.print();
  case 'copyPrompt':return copyInstructions();
  case 'close':return $('#dialog').close();
  case 'source':return sourceAction(a,b);
  case 'machine':state.machine=id;break;
  case 'machineGo':state.machine=id;return go('tree');
  case 'removeMachine':case 'addMachine':profileChange('facilities',id,action==='removeMachine'?0:1);break;
  case 'startProject':{
    cp.start='current';cp.goal='design';cp.role=state.role;cp.level=state.level;cp.refit='';
    return go('fleet/construction');
  }
  case 'saveProject':return download('build-order.json',{evidence:D.evidence.compared,...constructionData()});
  case 'saveAfter':return download('projected-roster.json',{network:constructionData().after});
  case 'saveAnnex':return download('starter-extension.json',D.annex);
  case 'useProjectStep':{
    const r=constructionData();
    if(cp.start!=='current'||!r.steps[0])throw Error('Choose your current roster first.');
    return fleetOrder(r.steps[0].targets,r.config);
  }
  case 'scope':state.networkScope=a==='fleet';sourcing.picked=1;state.machine=0;break;
  case 'siteStockFor':return modal('Add '+nm(id)+' to site stock',`<p>Choose a single assembly. One unit or kg will be added there. Adjust the amount on its inventory page.</p>${join(fleet.sites,s=>act('creditSite:'+s.id+':'+id,esc(s.name),'wide'))}`);
  case 'creditSite':fu.site=a;updateFleet(n=>changeStock(n,key,(atSite(n).stock[key]||0)+1));return go('fleet/sites');
  case 'projectShops':cp.start='current';cp.goal='shops';cp.refit='';return go('fleet/construction');
  case 'finishSet':{
    const isFleet=route==='fleet';
    const current=isFleet?keys(fleetData().providers):available();
    const missing=E.coverage(current).coverJobs[0].missing;
    if(!missing.length)return message('All four machine types are already listed.');
    if(isFleet)return fleetOrder(asMap(missing),{mode:'ore'});
    return planFor(asMap(missing));
  }
  case 'plan':if(state.networkScope&&['tree','catalogue','item','compare'].includes(route))
    return fleetOrder({[id]:1},orderConfig(fu.config));
   return planFor({[id]:1});
  case 'scenario':if(state.networkScope&&['tree','goals'].includes(route)){
    fleetScenario(a);return go('fleet/dispatch');
  }return setScenario(a);
  case 'unfold':case 'fold':{
    const tree=$('.tree-scroll');
    if(tree)tree.querySelectorAll('details.dep').forEach(el=>el.open=action==='unfold'||el.parentElement===tree);
    return;
  }
  case 'resetPath':state.pathAmount=1;state.pathMode='refined';state.ignoreStock=true;break;
  case 'exportPath':{
    const q=pathPlan();return download('dependencies-'+state.pathId+'.json',q.network?q.plan:T.selected(q.plan));
  }
  case 'dispatchPath':{
    const {targets,cfg}=pathPlan();
    fleetOrder(targets,cfg);fu.pass=state.ignoreStock?'repeat':'first';return;
  }
  case 'pathPlan':{
    const {targets,cfg}=pathPlan();return planFor(targets,state.ignoreStock?{mode:cfg.mode,stock:{}}:{mode:cfg.mode});
  }
  case 'page':state.page+=id;return render(true);
  case 'lab':state.labId=id;state.recoverAmount=1;return go('lab');
  case 'exportLab':return download('recovery.json',recovery.compare(state.labId,state.recoverAmount));
  case 'recoverPlan':return planFor({[state.labId]:state.recoverAmount},
    {routes:{[state.labId]:id},producers:{[id]:key}});
  case 'addStock':case 'addFit':{
    const field=action==='addFit'?'fitted':'stock';
    if(!id)return picker(field);
    profileChange(field,id,(user[field][id]||0)+1);
    message(E.name(id)+' added to '+(field==='fitted'?'fitted equipment.':'inventory.'));break;
  }
  case 'pickGoal':return picker('target');
  case 'add':
    if(a==='supply')updateFleet(n=>changeStock(n,key,(atSite(n).stock[key]||0)+1));
    else if(a==='fleetGoal'){fu.targets[key]=(fu.targets[key]||0)+1;fu.scenario='';}
    else if(a==='target'){state.target[key]=(state.target[key]||0)+1;editPlan();}
    else profileChange(a,key,(user[a][key]||0)+1);
    message(E.name(key)+' added.');break;
  case 'remove':profileChange(a,key,0);break;
  case 'clearBasket':return planFor({});
  case 'dropTarget':delete state.target[id];editPlan();break;
  case 'pass':state.view=a;break;
  case 'trace':{
    const route=I[id].linked.find(r=>r!==299);
    if(!route)throw Error('No independent manufacturing route.');
    (cfg.routes??={})[id]=route;editPlan();break;
  }
  case 'stockBill':return stockTrial();
  case 'resetSettings':return planFor(state.target);
  case 'resetTrial':delete cfg.facilities;delete cfg.stock;break;
  case 'exportConfig':return download('production-inputs.json',planExport());
  case 'exportPlan':return download('production-plan.json',{config:planExport(),...E.factory(state.target,getCfg(),state.hours)});
  case 'exportJob':return download('recipe-'+state.job+'.json',{config:state.jobCfg,...E.preview(state.job,state.jobCfg,state.runs)});
  case 'resetJob':state.jobCfg={};state.runs=1;break;
  case 'planOutput':{
    const o=E.preview(state.job,state.jobCfg,state.runs).outputs.find(o=>o.id===id);
    return planFor({[id]:o.quantity},{...state.jobCfg,routes:{[id]:state.job}});
  }
  case 'loadConfig':return openImport('plan');
  case 'importProfile':return openImport('profile');
  case 'read':{
    try {
      const raw=JSON.parse($('#paste').value);
      if(a==='plan')return readConfig(raw);
      const source=raw.result?.profile??((typeof raw.profile==='object'&&raw.profile)||raw);
      return newProfile(source,'Imported assembly');
    }catch(err){$('#importError').textContent=messageOf(err);return;}
  }
  case 'exportProfile':return download('assembly-profile.json',user);
  case 'resetProfile':return modal('Reset saved data',tip('This restores the emergency pair and clears your inventory, fitted counts and milestones.','warn')+
    `<div class="actions">${act('confirmReset','Reset saved profile','primary')}${act('close','Cancel')}</div>`);
  case 'confirmReset':user=emptyProfile();save();break;
  case 'useTemplate':{
    const id=state.template||100,{facilities,fitted}=A.template(id);
    return newProfile({facilities,fitted,bays:null},'Template '+id);
  }
  case 'milestone':{
    const ids=D.milestones[id][2].filter(i=>!seenInSetup(i));
    if(!ids.length)return message('All related types listed. Check the field test.');
    return state.networkScope?fleetOrder(asMap(ids),{mode:'ore'}):planFor(asMap(ids));
  }
  case 'sort':{
    const c=A.compare(state.group,state.sort,state.basis,state.order);
    state.order=c.sort===a?c.order==='min'?'max':'min':'';
    state.sort=a;break;
  }
  case 'inspect':{
    const list=$('.module-list');
    state.highlight=state.highlight===id?-1:id;
    const m=(route==='fleet'&&param==='wing'?D.annex:selectedDesign()).modules[state.highlight];
    if(m&&state.layer!=='all'&&!F.footprint(m).some(p=>p[1]===+state.layer))state.layer=m.anchor[1];
    const top=list?.scrollTop||0;
    render();
    const box=$('.module-list'),on=$('.module-button.on');
    if(box&&on)box.scrollTop=on.offsetTop-box.clientHeight/2+on.offsetHeight/2;
    else if(box)box.scrollTop=top;
    return;
  }
  case 'planDesign':return planFor(selectedDesign().targets);
  case 'planMissing':return planFor(A.missing(selectedDesign(),user.fitted).needed);
  case 'planUpgrade':return planFor(A.missing(selectedDesign(),A.design(state.role,state.level-1).targets).needed);
  case 'exportDesign':{
    const s=selectedDesign();
    return download(s.role+'-'+s.level+'.json',{build:D.evidence.compared,design:s,screen:A.evaluate(s),diff:A.missing(s,user.fitted)});
  }
  case 'tryFleet':{
    const s=selectedDesign(),facilities=Object.fromEntries(keys(s.targets).filter(i=>I[i].facilities.length).map(i=>[i,s.targets[i]]));
    return planFor(D.scenarios.basket[1],{facilities,stock:{},bootstrap:false});
  }
  default:return networkActions(action,a,b);
 }
 render();
}

function handleField(input){
 if(input.type==='number'&&(!input.value||!input.checkValidity())){
   input.reportValidity();message('Check the allowed range and quantity units.',true);return;
 }
 const [field,a,b]=input.dataset.field.split(':');
 const v=input.value,n=Number(v),cfg=state.planSettings;
 switch(field){
  case 'enableSource':return sourceAction('toggle',a);
  case 'supplyTarget':return go('supply/'+v);
  case 'selectedSet':sourcing.picked=n;break;
  case 'pathId':return go('path/'+n);
  case 'pathMode':state.pathMode=v;break;
  case 'ignoreStock':state.ignoreStock=input.checked;break;
  case 'pathAmount':{
    const prev=state.pathAmount;
    state.pathAmount=n;
    try{pathPlan();}catch(err){state.pathAmount=prev;input.value=prev||1;throw err;}
    break;
  }
  case 'project':{
    cp[a]=a==='level'?n:v;
    if(a==='role'||a==='start')cp.refit='';
    break;
  }
  case 'cat':state.cat=v;state.page=0;break;
  case 'target':put(state.target,a,n);editPlan();break;
  case 'scenario':if(v)return setScenario(v);editPlan();break;
  case 'mode':case 'preference':cfg[field==='preference'?'profile':'mode']=v;editPlan();break;
  case 'hours':state.hours=n;break;
  case 'overhead':cfg.overhead=n;editPlan();break;
  case 'install':case 'bootstrap':cfg[field]=input.checked;editPlan();break;
  case 'material':put(cfg.choices??={},a+':'+b,n);editPlan();break;
  case 'producer':put(cfg.producers??={},a,n);editPlan();break;
  case 'route':put(cfg.routes??={},a,v==='auto'?v:n,'auto');editPlan();break;
  case 'raw':choosePoint(cfg,a,b,n);editPlan();break;
  case 'runs':state.runs=n;break;
  case 'jobChoice':(state.jobCfg.choices??={})[state.job+':'+a]=n;break;
  case 'point':choosePoint(state.jobCfg,a,b,n);break;
  case 'heat':state.heat[a]=n;break;
  case 'facilities':case 'stock':case 'fitted':profileChange(field,a,n);break;
  case 'designRole':return go('builds/'+v+'/'+state.level);
  case 'template':state.template=n;break;
  case 'fitModule':state.addedModule=n;break;
  case 'section':state.section=n;state.layer='all';state.highlight=-1;break;
  case 'layer':state.layer=v;state.highlight=-1;break;
  case 'goal':user.done=user.done.filter(i=>i!==+a);if(input.checked)user.done.push(+a);save();break;
  case 'group':return go('compare/'+v);
  case 'order':case 'basis':state[field]=v;break;
  case 'labId':state.labId=n;state.recoverAmount=Math.ceil(state.recoverAmount);break;
  case 'recoverAmount':{
    try{recovery.compare(state.labId,n);}
    catch(err){input.value=state.recoverAmount;throw err;}
    state.recoverAmount=n;break;
  }
  default:return networkField(field,a,input);
 }
 render();
}
document.addEventListener('change',async ev=>{
 const el=ev.target;
 try{
   if(el.dataset.field)handleField(el);
   if(el.id==='incoming'&&el.files[0]){
     if(el.files[0].size>8e6)throw Error('Choose a JSON file under 8 MB');
     const text=await el.files[0].text();
     if($('#incoming')===el)$('#paste').value=text;
   }
 }catch(err){if($('#dialog').open&&$('#importError'))$('#importError').textContent=messageOf(err);else {if(!$('#dialog').open)render();message(messageOf(err),true);}}
});
document.addEventListener('input',ev=>{
 const {id,value}=ev.target;
 if(id==='catalogue-search'){state.term=value;state.page=0;$('#catalogue-list').innerHTML=catalogueRows();}
 if(id==='pick')$('#options').innerHTML=pickerOptions(value);
});
document.addEventListener('click',ev=>{
 if(ev.target.closest('.section-menu a'))$('#dialog').close();
 const btn=ev.target.closest('[data-action]');
 if(btn&&!btn.disabled){
  try{handleAction(btn.dataset.action.split(':'));}
  catch(err){message(messageOf(err),true);}
 }
});
render(true);
