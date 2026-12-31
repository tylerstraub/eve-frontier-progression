'use strict';
function updateFleet(edit,keep=false){
 const next=structuredClone(fleet);
 edit(next);
 if(!keep)next.preset='custom';
 fleet=FL.validate(next);
 try{localStorage.setItem(fleetKey,JSON.stringify(fleet));fleetSaved=true;}
 catch{fleetSaved=false;}
}
function atSite(net,id=fu.site){
 const s=net.sites.find(t=>t.id===id);
 if(!s)throw Error('Choose an existing assembly.');
 return s;
}
function changeStock(net,id,n,reserve=false){
 const s=atSite(net);
 put(reserve?s.reserve:s.stock,id,n);
 if(!reserve&&n<(s.reserve[id]||0))throw Error('Lower the reserve before reducing this stock.');
}
function addAssembly(role,level,label,zone,overrides={}){
 let i=1;
 while(fleet.sites.some(t=>t.id==='site'+i))i++;
 const id='site'+i;
 updateFleet(n=>n.sites.push({...FL.makeSite(id,label,role,+level,zone),...overrides}));
 fu.site=id;go('fleet/sites');
}
function fleetOrder(targets,cfg={},destination){
 if(destination)updateFleet(n=>{n.destination=destination;},true);
 fu.targets={...targets};fu.config=structuredClone(cfg);fu.pass='first';fu.scenario='';go('fleet/dispatch');
}
function importFleet(raw){
 reviewVersion(raw);
 raw=raw.result??raw;
 reviewVersion(raw);
 const value=raw.network??raw;
 const proposed=FL.validate(value);
 const orders=raw.orders===undefined?null:SH.validate(proposed,raw.orders);
 const policy=FL.policy(raw.config);
 if(raw.targets!==undefined)E.options({stock:raw.targets});
 let cfg=null;
 if(raw.targets&&keys(raw.targets).length){
    cfg=policy;
    FL.plan(proposed,raw.targets,cfg);
 }
 updateFleet(n=>Object.assign(n,proposed),true);
 saveShift(orders);
 fu.hours=Number.isFinite(raw.hours)&&raw.hours>=.01&&raw.hours<=1e5?raw.hours:1;
 fu.site=fleet.destination;
 if(cfg){fu.config=cfg;fu.targets={...raw.targets};fu.scenario='';}
 else fleetScenario(FL.phases.find(p=>p.key===proposed.preset)?.scenario||'basket');
 go(orders?'fleet/shift':'fleet');
}
function futureFit(s){
 return s.role==='custom'?A.design(fu.upgradeRole||'mining',fu.upgradeLevel??2):A.design(s.role,s.level+1);
}
function neededUpgrade(s){
 const next=futureFit(s);
 return FL.upgrade(s,next.role,next.level);
}
function networkActions(action,a,b){
 const s=atSite(fleet);
 switch(action){
  case 'shift':return shiftAction(a,b);
  case 'fleetPresets':return modal('Choose a fleet example',`<p>Each example includes installed layouts, supply origins and an editable order. Your single-assembly profile is independent.</p>${join(FL.phases,p=>act('loadNetwork:'+p.key,`<b>${esc(p.title)}</b><span>${esc(p.test)}</span>`,'scenario-card wide'))}`);
  case 'loadNetwork':return modal('Load '+esc(FL.phases.find(p=>p.key===a).label),tip('Replace the fleet roster, current delivery plan and shift with the selected example. Export a copy first to keep your changes.','warn')+
    `<div class="actions">${act('confirmNetwork:'+a,'Load example','primary')}${act('fleetExport','Export current setup')}${act('close','Cancel','flat')}</div>`);
  case 'confirmNetwork':return importFleet(FL.preset(a));
  case 'fleetPass':fu.pass=a;break;
  case 'fleetExport':return download('fleet.json',shiftFile());
  case 'fleetImport':return modal('Import fleet',`<p>Load a previously exported network and optional delivery order or shift. This replaces the current roster and shift. For a single fit use ${link('profile','My assembly')} first.</p>
    <input type="file" id="incoming" accept=".json,application/json" aria-label="Select JSON file">
    <label class="field">Or paste JSON<textarea id="paste" autocomplete="off" spellcheck="false"></textarea></label>
    <div id="importError" class="bad" role="alert"></div>${act('readFleet','Replace network','primary')}`);
  case 'readFleet':try{return importFleet(JSON.parse($('#paste').value));}catch(err){$('#importError').textContent=messageOf(err);return;}
  case 'exportDispatch':return download('fleet-dispatch.json',{...fleetInput(),evidence:D.evidence.compared,...fleetData().plan});
  case 'site':fu.site=a;return go('fleet/sites');
  case 'focusSite':fu.site=a;break;
  case 'newSite':return modal('Add an assembly',`<label class="field">Name<input id="siteAlias" placeholder="New assembly" maxlength="64"></label>
    <label class="field">Design<select id="siteRole">${options(FL.roles.map(r=>[r,A.design(r,0).title]).concat([['custom','Custom capabilities']]),'storage')}</select></label>
    <label class="field">Stage<select id="siteStage">${options(D.designs.slice(0,4).map(s=>[s.level,s.tier]),1)}</select></label>
    <label class="field">Location<select id="sitePlace">${options(entries(zones),'safe')}</select></label>
    <p>New sites start with empty stock. Custom sites start with no equipment or bays. Enter the machines and free capacity you can use.</p>${act('saveNewSite','Add to roster','primary')}`);
  case 'saveNewSite':{
    const role=$('#siteRole').value,level=+$('#siteStage').value;
    return addAssembly(role,level,$('#siteAlias').value.trim()||(role==='custom'?'Custom assembly':A.design(role,level).title),$('#sitePlace').value,role==='custom'?{facilities:{},bays:[]}:{});
  }
  case 'ownNetwork':return modal('Build your own roster',tip('Replace this example or saved fleet with one copy of My assembly, then add each ship and facility you actually use. Check the current profile before continuing.','warn')+
    `<div class="actions">${act('ownConfirm','Start roster','primary')}${act('fleetExport','Export first')}${link('profile','Review profile →')}</div>`);
  case 'ownConfirm':{
    const bays=user.bays??keys(user.fitted).filter(i=>[98308,95315,99029].includes(i)).flatMap(i=>Array(Math.min(user.fitted[i],200)).fill(I[i].capacity));
    const s={...FL.makeSite('current',user.label,'custom',0),facilities:user.facilities,stock:user.stock,fitted:user.fitted,bays};
    importFleet({network:{sites:[s],carrier:'current',source:'current',ore:'current',crude:'current',destination:'current',localSeconds:45,remoteSeconds:600},
      targets:D.scenarios.salvage[1],config:D.scenarios.salvage[2]});
    return go('fleet/sites');
  }
  case 'profileSite':{
    const bays=user.bays??keys(user.fitted).filter(i=>[98308,95315,99029].includes(i)).flatMap(i=>Array(Math.min(user.fitted[i],200)).fill(I[i].capacity));
    return modal('Add My assembly as a location',`<p>Copy ${keys(user.facilities).length} producer types, ${keys(user.stock).length} stock types and ${bays.length} general bays into a new roster entry. ${user.bays?'Free volumes are from the supplied container report.':'Bay volumes use nominal installed capacity. Enter actual free space before hauling.'} Its original profile stays separate. Confirm unique equipment and inventory to avoid counting them twice.</p>
    <div class="actions">${act('confirmProfileSite','Copy into roster','primary')}${act('close','Cancel')}</div>`);
  }
  case 'confirmProfileSite':{
    const bays=user.bays??keys(user.fitted).filter(i=>[98308,95315,99029].includes(i)).flatMap(i=>Array(Math.min(user.fitted[i],200)).fill(I[i].capacity));
    return addAssembly('custom',0,user.label,'safe',{facilities:{...user.facilities},stock:{...user.stock},fitted:{...user.fitted},bays});
  }
  case 'addDesign':{
    const d=selectedDesign();
    return addAssembly(d.role,d.level,d.title,d.stationary?'safe':'range');
  }
  case 'duplicateSite':{
    const {id,role,name,level,zone,stock,reserve,...rest}=s;
    return addAssembly(role,level,name.slice(0,55)+' copy',zone,structuredClone(rest));
  }
  case 'removeSite':return modal('Remove '+esc(s.name),tip('Removing this assembly discards its local stock, reserve entries and shift orders addressed to it. Reassign any affected routes before using the new plan.','warn')+
    `<div class="actions">${act('confirmRemoval','Remove from roster','primary')}${act('close','Cancel')}</div>`);
  case 'confirmRemoval':{
    const used=[];
    updateFleet(n=>{
      n.sites=n.sites.filter(t=>t.id!==s.id);
      if(!n.sites.length)throw Error('Keep at least one assembly.');
      n.blocked=n.blocked.filter(pair=>!pair.includes(s.id));
      for(const [r,t] of entries(n.assign))if(t===s.id)delete n.assign[r];
      for(const k of ['haulers','tripSeconds'])for(const [r,value] of entries(n[k]))
        if(r.split('>').includes(s.id)||value===s.id)delete n[k][r];
      for(const k of ['source','ore','crude','destination','carrier'])if(n[k]===s.id){
        n[k]=n.sites[0].id;used.push(k);
      }
    });
    if(qstate.orders)saveShift(qstate.orders.filter(x=>x.destination!==s.id));
    fu.site=fleet.sites[0].id;if(used.length)message('Review new default for '+used.join(', ')+'.',true);
    break;
  }
  case 'siteUpgrade':{
    const diff=neededUpgrade(s),next=futureFit(s);
    const yard=fleet.sites.find(t=>t.role==='yard'&&t.online)?.id??fleet.destination;
    return modal('Prepare '+esc(s.name)+' · '+esc(next.tier),`<p>${esc(next.test)}</p>${tip(esc(diff.assumption))}
     <div class="scroll" style="max-height:290px">${stockRows(diff.needed)}</div>
     <p>Deliver the additions to ${sitename(yard)}. Verify fitting and collection locally before changing the installed stage.</p>
     <div class="actions">${act('queueUpgrade:'+yard,'Use network','primary')}${act('planUpgradeSingle','Use a single factory')}</div>`);
  }
  case 'queueUpgrade':return fleetOrder(neededUpgrade(s).needed,{mode:'ore'},a);
  case 'planUpgradeSingle':return planFor(neededUpgrade(s).needed);
  case 'restoreSite':updateFleet(n=>{const t=atSite(n);delete t.facilities;delete t.bays;});break;
  case 'siteAdd':return picker('supply');
  case 'dropSupply':updateFleet(n=>changeStock(n,+a,0));break;
  case 'addZone':{
    const value=$('#zoneName').value.trim();
    if(value==='+'||!value)return;
    updateFleet(n=>{atSite(n).zone=value;});break;
  }
  case 'outage':{
    const doc=structuredClone(fleet);atSite(doc,a).online=false;
    const before=fleetData().p,lost=FL.inspect(fleet).exposure.find(t=>t.site===a).lost;
    const after=before?FL.dispatch(doc,fu.targets,fu.config)[fu.pass]:null;
    const loss=S.report({providers:FL.inspect(fleet).providers}).outage.find(x=>x.site===a);
    return modal('Simulate losing '+sitename(a),`<div class="stats">${stat('Products lost',lost.length,'Direct capability')+stat('From raw inputs',loss?.lost.length||0,'Including dependencies')+stat('Before',time(before?.delivery),'Selected order')+stat('After',after?.status==='blocked'?'Blocked':time(after?.delivery),'Same assumptions')}</div>
     ${after?fleetIssue({p:after}):''}
     ${lost.length?details('Direct losses',productList(lost)):''}
     ${loss?.downstream.length?details('Additional downstream losses · '+loss.downstream.length,productList(loss.downstream)):''}
     ${loss?.recovery.length?tip('With empty stores and all external types, one separate machine can recover these counts. '+join(loss.recovery,x=>item(x.id)+' +'+x.restored.length,' · '),'good'):''}
     <p>Temporary calculation only. A disconnected site takes its own loose inventory offline. Any replacement external supply still requires a real source.</p>
     ${act('close','Return to roadmap','primary')}`);
  }
  case 'toPlanner':return planFor(fu.targets,fu.config);
  case 'toFleet':{
    const {stock,facilities,install,bootstrap,...cfg}=state.planSettings;
    return fleetOrder(state.target,cfg);
  }
  case 'fleetClear':fu.targets={};fu.scenario='';fu.config={mode:'ore'};break;
  case 'fleetAdd':return picker('fleetGoal');
  case 'fleetDrop':delete fu.targets[a];fu.scenario='';break;
  case 'switchStaging':updateFleet(n=>{n.staged=!n.staged;},true);break;
  case 'resetRoute':updateFleet(n=>{delete n.haulers[a+'>'+b];delete n.tripSeconds[a+'>'+b];});break;
  case 'blockRoute':updateFleet(n=>{
    const match=([x,y])=>x===a&&y===b;
    if(n.blocked.some(match))n.blocked=n.blocked.filter(r=>!match(r));else n.blocked.push([a,b]);
  });break;
  default:throw Error('Unknown action '+action);
 }
 render();
}

function networkField(field,a,input){
 const b=input.dataset.field.split(':')[2];
 const value=input.value,n=Number(value);
 switch(field){
  case 'routeShip':case 'routeTime':updateFleet(net=>{
    const pair=a+'>'+b;
    if(field==='routeTime')net.tripSeconds[pair]=n;
    else if(value)net.haulers[pair]=value;else delete net.haulers[pair];
  });break;
  case 'siteName':updateFleet(net=>{atSite(net).name=value;});break;
  case 'siteZone':
    if(value==='+'){
      input.value=atSite(fleet).zone;
      return modal('Create a location',`<label class="field">Label<input id="zoneName" maxlength="64"></label>
        <small>Use the same label on nearby assemblies to apply the local transfer time. Keep coordinates out of shared plans.</small>${act('addZone','Use location','primary')}`);
    }
    updateFleet(net=>{atSite(net).zone=value;});break;
  case 'siteLevel':updateFleet(net=>{atSite(net).level=n;});break;
  case 'siteMachine':updateFleet(net=>{
    const t=atSite(net);
    t.facilities??={...FL.record(t.role,t.level).facilities};
    put(t.facilities,a,n);
  });break;
  case 'siteBays':updateFleet(net=>{atSite(net).bays=value.trim()?value.split(',').map(Number):[];});break;
  case 'siteStock':case 'siteReserve':updateFleet(net=>changeStock(net,+a,n,field==='siteReserve'));break;
  case 'siteCheck':updateFleet(net=>{atSite(net)[a]=input.checked;});break;
  case 'fleet':updateFleet(net=>{net[a]=input.type==='checkbox'?input.checked:input.type==='number'?n:value;},true);break;
  case 'newRole':fu.upgradeRole=value;break;
  case 'newLevel':fu.upgradeLevel=n;break;
  case 'siteFocus':fu.site=value;break;
  case 'fleetScenario':if(value)fleetScenario(value);else fu.scenario='';break;
  case 'fleetMode':fu.config.mode=value;break;
  case 'fleetTarget':put(fu.targets,a,n);fu.scenario='';break;
  case 'fleetHours':fu.hours=n;break;
  case 'fleetOverhead':fu.config.overhead=n;break;
  case 'assign':updateFleet(net=>put(net.assign,a,value,''));break;
  default:throw Error('Unknown input '+field);
 }
 render();
}
document.addEventListener('keydown',ev=>{
 if(['Enter',' '].includes(ev.key)&&ev.target.matches('.site-node')){
   ev.preventDefault();networkActions('focusSite',ev.target.dataset.action.split(':')[1]);
 }
});
