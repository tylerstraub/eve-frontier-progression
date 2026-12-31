'use strict';
// Exercise the real offline file in an isolated browser process. No debugging socket.
const {spawn}=require('node:child_process'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'progression-browser-'));
const published=process.argv.includes('--pages');
const single=process.argv.includes('--standalone');
const app=published?require('../src/project').site:
 pathToFileURL(path.join(__dirname,single?'../dist/frontier-progression.html':'../index.html')).href;
const dest=process.env.PROGRESSION_SCREENSHOTS;
const binary=process.env.PROGRESSION_CHROME||'/usr/bin/google-chrome';
const browser=spawn(binary,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check',
 '--disable-background-networking','--disable-extensions','--disable-sync','--no-proxy-server',
 '--disable-component-update','--remote-debugging-pipe','--user-data-dir='+profile,'about:blank'],
 {stdio:['ignore','ignore','ignore','pipe','pipe']});
const pending=new Map(),errors=[],requests=[];
let seq=0,buf='',sessionId;
const timeout=setTimeout(()=>{console.error('Browser test timeout');browser.kill();process.exitCode=1;},180000);
const exit=new Promise(resolve=>browser.once('exit',resolve));
browser.on('error',err=>{throw err;});
browser.stdio[4].setEncoding('utf8');
browser.stdio[4].on('data',chunk=>{
 buf+=chunk;let n;
 while((n=buf.indexOf('\0'))!==-1){
  const m=JSON.parse(buf.slice(0,n));buf=buf.slice(n+1);
  if(m.id&&pending.has(m.id)){
   const {resolve,reject}=pending.get(m.id);pending.delete(m.id);
   if(m.error)reject(Error(m.error.message));else resolve(m.result);
  }else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);
  else if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errors.push(m.params.args.map(a=>a.description||a.value).join(' '));
  else if(m.method==='Log.entryAdded'&&m.params.entry.level==='error')errors.push(m.params.entry.text);
  else if(m.method==='Network.requestWillBeSent'&&/^https?:/.test(m.params.request.url))requests.push(m.params.request.url);
 }
});
function send(method,params={},session=sessionId){
 const id=++seq;
 return new Promise((resolve,reject)=>{
  pending.set(id,{resolve,reject});
  browser.stdio[3].write(JSON.stringify({id,method,params,sessionId:session??undefined})+'\0');
 });
}
const delay=n=>new Promise(r=>setTimeout(r,n));
async function run(expression){
 const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,userGesture:true});
 if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);
 return r.result?.value;
}
async function wait(expr){
 for(let i=0;i<200;i++){
  if(errors.length)throw Error(errors.join('\n'));
  if(await run(expr))return;
  await delay(40);
 }
 throw Error('Condition timed out '+expr);
}
async function size(width,height){
 await send('Emulation.setDeviceMetricsOverride',{width,height,mobile:false,deviceScaleFactor:1});
 await delay(50);
}
async function go(hash){
 await run(`location.hash=${JSON.stringify(hash)}`);
 await wait(`typeof route!=='undefined' && [route,param,subparam].filter(x=>x!=null).join('/')===${JSON.stringify(hash)}`);
 await run('window.scrollTo(0,0)');
 await delay(30);
 await check(hash);
}
async function check(name){
 if(errors.length)throw Error(errors.join('\n'));
 const dims=await run(`[document.querySelector('main h1')?.textContent,document.documentElement.scrollWidth,innerWidth]`);
 assert(dims[0],name+' has no title');
 assert(dims[1]<=dims[2]+1, name+' horizontal overflow '+dims);
}
async function shot(name){
 if(!dest)return;
 fs.mkdirSync(dest,{recursive:true,mode:0o700});
 const snap=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
 fs.writeFileSync(path.join(dest,name+'.png'),Buffer.from(snap.data,'base64'),{mode:0o600});
}
async function click(selector){
 await run(`(()=>{const node=document.querySelector(${JSON.stringify(selector)}); if(!node)throw Error("Missing control "+${JSON.stringify(selector)});if(node.click)node.click();else node.dispatchEvent(new MouseEvent("click",{bubbles:true}));})()`);
 await delay(30);
}
async function act(action){
 if(action.startsWith('add:'))await run(`(()=>{const el=document.querySelector('#pick');el.value=${JSON.stringify(action.split(':')[2])};el.dispatchEvent(new Event('input',{bubbles:true}));})()`);
 return click(`[data-action="${action}"]`);
}
async function change(key,value){
 await run(`(()=>{let el=document.querySelector(${JSON.stringify('[data-field="'+key+'"]')});el[el.type==='checkbox'?'checked':'value']=${JSON.stringify(value)};el.dispatchEvent(new Event('change',{bubbles:true}));})()`);
 await delay(30);
}
async function main(){
 const {targetId}=await send('Target.createTarget',{url:'about:blank'});
 sessionId=(await send('Target.attachToTarget',{targetId,flatten:true})).sessionId;
 for(const type of ['Page','Runtime','Log','Network'])await send(type+'.enable');
 await size(1440,950);
 await send('Page.navigate',{url:app});
 await wait("document.readyState==='complete'&&!!document.querySelector('main h1')");
 assert.equal(await run('location.href.split("#")[0]'),app);
 assert.equal(await run("route"),'fleet');
 console.log('Entry passed',published?'Pages':single?'standalone':'local files');
 const pages=['fleet','fleet/sites','fleet/dispatch','fleet/shift','fleet/roadmap','fleet/construction','fleet/wing','manual','manual/2','manual/6','tree','supply/97360','supply/all','supply/order','path/97360','builds','builds/factory/3','planner','profile','compare','lab','goals','catalogue','item/97360','recipe/298','evidence','agents'];
 for(const [width,height] of [[1440,950],[1280,830],[1024,768],[820,900],[390,844],[360,780]]){
   await size(width,height);
   for(const p of pages){
     await go(p);
     if(dest&&(width===1440||width===390||p==='tree'))await shot(width+'-'+p.replaceAll('/','-'));
   }
   if(width<=1210){
     assert(await run('document.querySelector("#quick-nav").scrollWidth<=document.querySelector("#quick-nav").clientWidth'));
     await act('sections');
     await wait('document.querySelector("#dialog").open');
     if(dest&&width===390)await shot('390-menu');
     await click('.section-menu a[href="#builds"]');
     await wait('route==="builds"&&!document.querySelector("#dialog").open');
     if(width<=660){
       await change('designRole','mining');
       await wait('route==="builds"&&state.role==="mining"');
     }
   }
   console.log('Browser layout passed',width);
 }
 await size(1440,950);
 await go('fleet');
 await interactions();
 assert.deepEqual(errors,[]);
 if(published){
   assert(requests.length>0);
   assert(requests.every(url=>url.startsWith(app)), 'Unexpected network request');
   console.log('Pages passed. All application requests stayed under the project URL.');
 }else{
   assert.deepEqual(requests,[]);
   console.log('Offline browser passed. No HTTP requests.');
 }
}
async function interactions(){
 const t=async expression=>assert(await run(expression),'Browser condition failed · '+expression);
 const paste=async value=>run('document.querySelector("#paste").value='+JSON.stringify(JSON.stringify(value)));
 await go('fleet');
 await t('fleetData().p.delivery===5048 && fleetData().p.comparison.trips===23');
 await go('supply/97360');
 await t("sourcing.report.goal.available.length===65 && sourcing.sample.passed && document.querySelectorAll('.supply-toggle input').length===38");
 await change('selectedSet',2);await t('sourcing.sample.arrivals[1].id===97944');
 await change('enableSource:83899',false);
 await t('!sourcing.report.goal.reachable && sourcing.report.goal.additions.length===1');
 await act('source:add:0');await t('sourcing.report.goal.reachable');
 await act('source:preset:rocks');await t('sourcing.report.possible.length===155');
 await act('source:preset:none');await t('!sourcing.report.possible.length');
 await act('source:preset:all');await change('supplyTarget','all');
 await t('sourcing.report.goal.minimumSize===18&&sourcing.report.goal.available.length===368');
 await go('supply/order');await t('sourcing.report.goal.available.length===214');
 await go('supply/97360');await act('scope:workshop');
 await t('sourcing.report.goal.producerGaps.includes(97360)');
 await act('scope:fleet');await act('source:try');
 await t("param==='dispatch'&&fu.pass==='repeat'&&fleetData().p.delivery===4572");
 await change('fleetScenario','basket');await act('fleetPass:first');
 await go('fleet/roadmap');await act('outage:mill');
 await t('document.querySelector("#dialog").innerText.includes("184")');
 await act('close');await go('fleet');
 await go('fleet/shift');
 await t('qstate.result.delivery===5641&&qstate.result.trips===21');
 if(dest){
   await run('document.querySelector(".shift-grid").scrollIntoView({block:"center"})');
   await delay(80);await shot('1440-shift-timeline');
 }
 await act('shift:rank');await t('qstate.ranks.length===6&&qstate.ranks[0].delivery===5461');
 await act('shift:apply:0');await t('qstate.result.delivery===5461');
 await act('shift:edit:1');
 await run('document.querySelector("#orderDue").value="2400";document.querySelector("#orderLabel").value="Patrol <b>test</b>"');
 await act('shift:commit:1');await t('qstate.result.late===1&&document.querySelector("main").innerText.includes("<b>test</b>")');
 await act('shift:rank');await t('qstate.ranks[0].late===0');
 await act('shift:apply:0');
 await t('qstate.list[0].destination==="patrol"&&qstate.result.orders[0].end===2002');
 const queued=await run('shiftFile()');
 await act('fleetImport');await paste({...queued,build:3873431});await act('readFleet');
 await t('document.querySelector("#importError").textContent.includes("build")');await act('close');
 await act('shift:copy:2');
 await act('shift:append');await t('qstate.list.length===5');
 await act('shift:repeat');await act('shift:repeat:confirm');await t('qstate.result.delivery===11893');
 await act('fleetImport');await paste(queued);await act('readFleet');
 await t('qstate.result.orders[0].end===2002&&JSON.parse(localStorage.getItem(shiftKey))[0].due===2400');
 await act('shift:down:0');await t('qstate.list[1].destination==="patrol"');
 await act('shift:edit:1');await act('shift:remove:1');await t('qstate.list.length===2');
 await act('shift:clear');await act('shift:clear:confirm');await t('qstate.list.length===0');
 await act('shift:field');await t('qstate.result.delivery===5641');
 await go('fleet');
 await act('focusSite:mill');
 await t("fu.site==='mill'&&document.querySelector('.site-panel h2').innerText==='Refinery'");
 await act('site:mill');
 await t("param==='sites'");
 await change('siteName','Refinery A <img src=x>');
 await t('!document.querySelector("main img")&&document.querySelector("main").innerText.includes("<img")');
 await change('siteName','Refinery A');
 await act('siteAdd');
 await run('document.querySelector("#pick").value="83899";document.querySelector("#pick").dispatchEvent(new Event("input",{bubbles:true}))');
 await act('add:supply:83899');
 await change('siteStock:83899',160);
 await change('siteReserve:83899',100);
 await t('fleetData().byId.mill.available[83899]===60');
 await change('siteCheck:send',false);
 await t('!fleetData().byId.mill.available[83899]');
 await change('siteCheck:send',true);
 await change('siteCheck:online',false);
 await t('!fleetData().byId.mill.online');
 await change('siteCheck:online',true);
 await act('duplicateSite');
 await t('fleet.sites.length===12&&Object.keys(atSite(fleet).stock).length===0');
 await act('removeSite');await act('confirmRemoval');
 await t('fleet.sites.length===11');
 await act('newSite');await act('saveNewSite');
 await t('fleet.sites.length===12');
 await change('siteMachine:95302',2);await change('siteBays','40, 100');
 await t('fleetData().byId[fu.site].cargo===140');
 await act('restoreSite');
 await t('!fleetData().byId[fu.site].custom');
 const copy=await run('fleetInput()');
 await go('fleet/roadmap');await act('outage:haul');
 await t('document.querySelector("#dialog").open&&document.querySelector("#dialog").innerText.includes("Blocked")');
 await act('close');
 await act('loadNetwork:field');await act('confirmNetwork:field');
 await t('fleet.sites.length===2&&fleetData().p.delivery>0&&qstate.orders===null');
 await act('fleetImport');await paste(copy);await act('readFleet');
 await t('fleet.sites.length===12&&fleetData().byId.mill.stock[83899]===160');
 await go('fleet/dispatch');
 await act('fleetPass:repeat');await change('routeShip:mill:print','miner');
 await t('fleetData().p.carriers.length===2&&fleetData().p.haulPeak===1470');
 await change('routeTime:mill:print',10);
 await t("fleet.tripSeconds['mill>print']===10");
 await act('resetRoute:mill:print');await t('fleetData().p.carriers.length===1');
 await change('fleetScenario','rift');
 await change('fleet:destination','patrol');
 await t('fleetData().p.steps.find(j=>j.recipe===298).site==="fuel"');
 await act('switchStaging');await t('!fleet.staged');
 await change('fleet:staged',true);
 await change('fleet:remoteSeconds',332);
 await act('fleetPass:repeat');
 await t('fu.pass==="repeat"&&fleetData().p.delivery>0');
 await change('assign:298','fuel');
 await t('fleet.assign[298]==="fuel"');
 await act('blockRoute:rift:fuel');
 await t('fleetData().p.status==="blocked"');
 await act('blockRoute:rift:fuel');await t('fleetData().p.delivery>0');
 await act('fleetClear');await act('fleetAdd');await act('add:fleetGoal:97360');
 await change('fleetTarget:97360',2);
 await t('fu.targets[97360]===2');
 await act('toPlanner');await t('route==="planner"&&state.target[97360]===2');
 await act('toFleet');await t('route==="fleet"&&param==="dispatch"&&fu.targets[97360]===2');
 await go('fleet/roadmap');await change('siteFocus','mill');await act('siteUpgrade');await act('queueUpgrade:yard');
 await t('param==="dispatch"&&fleet.destination==="yard"&&Object.keys(fu.targets).length>0');
 await go('fleet');await act('fleetPresets');await act('loadNetwork:deep');await act('confirmNetwork:deep');
 await t('fleetData().p.delivery===5048');
 await go('manual');
 await click('article a[href="#fleet/construction"]');
 await wait("route==='fleet'&&param==='construction'");
 await go('fleet/construction');
 await t("constructionData().productsAfter===192&&constructionData().steps.length===7");
 await change('project:goal','annex');
 await t("constructionData().productsAfter===156&&constructionData().steps[1].kind==='wing'");
 await change('project:start','current');
 await t("constructionData().steps.length===0");
 await go('fleet/wing');
 await change('section',2);await click('.module-button');
 await t("state.highlight===23");
 await go('builds/hauler/3');await act('startProject');
 await t("cp.start==='current'&&param==='construction'&&cp.goal==='design'&&constructionData().steps[0].role==='hauler'");
 await change('project:refit','haul');
 await t("constructionData().steps[0].matched>0");
 await act('useProjectStep');await t("param==='dispatch'&&fu.targets[97360]===1");
 await go('tree');
 await t("researchSources().includes(98511)");
 await go('path/97360');
 await t("pathPlan().plan.nodes.some(n=>n.kind==='job'&&n.id===97360&&n.site==='yard')");
 await change('ignoreStock',true);await act('dispatchPath');await t("route==='fleet'&&fu.pass==='repeat'&&fu.targets[97360]===1");
 await go('tree');await act('scope:workshop');await act('machine:98511');await act('plan:98511');
 await t('route==="planner"&&state.target[98511]===1');
 await change('scenario','starter');await t('E.plan(state.target,getCfg()).external.length===2');
 await act('stockBill');await t('Object.keys(user.stock).length===0&&E.plan(state.target,getCfg()).external.length===0');
 await act('resetTrial');await t('state.planSettings.stock===undefined');
 await change('scenario','basket');await act('pass:steady');await t('state.view==="steady"');
 await change('mode','ore');await change('overhead',25);await change('hours',2.5);
 await t('getCfg().mode==="ore"&&getCfg().overhead===25&&state.hours===2.5');
 await act('pickGoal');await act('add:target:99034');await change('target:99034',2);
 await t('state.target[99034]===2');await act('dropTarget:99034');
 await act('loadConfig');await paste({targets:{99034:1},points:{99483:{230:-1}}});await act('read:plan');
 await t('!!document.querySelector("main .tip.bad")');
 await change('raw:99483:230',1);
 await t('!document.querySelector("main .tip.bad")');
 await act('loadConfig');await paste({targets:{99034:1},routes:{99034:999999}});await act('read:plan');
 await t('!!document.querySelector("#importError").textContent');await act('close');
 await go('path/97360');await act('unfold');
 await t('document.querySelectorAll(".dep:not([open])").length===0');
 await act('fold');await change('pathMode','ore');await change('pathAmount',2);
 await act('pathPlan');await t('state.target[97360]===2 && getCfg().mode==="ore"');
 await go('builds/factory/3');await change('section',0);
 await change('layer',await run('document.querySelector("[data-field=layer]").options[1].value'));
 await click('.module-button');await t('state.highlight>=0');
 await change('section',1);await t('state.highlight===-1');
 await change('heat:seconds',90);await t('state.heat.seconds===90');
 await act('tryFleet');await t('getCfg().facilities[97517]===3&&user.facilities[97517]===undefined');
 await go('builds/rift/3');await act('addDesign');await t('fleet.sites.length===12&&param==="sites"');
 await go('builds/refinery/3');await act('planDesign');await t('state.target[97518]===4&&!state.target[95326]');
 await go('profile');await change('template',101);await change('fitModule',99034);
 await t('F.fit(F.template(state.template),state.addedModule).count===5');
 await act('useTemplate');await t('user.facilities[99663]===1');
 await change('facilities:97518',2);await act('addStock');await act('add:stock:99014');
 await change('stock:99014',190);await t('user.stock[99014]===190');
 await act('importProfile');await paste({value:{cargo:[{type:"Debris",quantity:30}],secret:"untrusted"}});await act('read:profile');
 await t('user.stock[99014]===30&&!localStorage.getItem(profileKey).includes("untrusted")');
 await act('close');
 await go('goals');await change('goal:3',true);await t('user.done.includes(3)');
 await send('Page.reload');await wait('document.readyState==="complete"&&typeof state!=="undefined"&&typeof route!=="undefined"&&route==="goals"');
 await t('user.done.includes(3)&&user.stock[99014]===30&&user.facilities[97518]===2&&fleet.sites.length===12');
 await go('builds/factory/2');await act('planMissing');await t('!state.target[95323]');
 await go('profile');await act('resetProfile');await act('confirmReset');
 await t('!user.done.length&&!Object.keys(user.fitted).length&&user.facilities[95302]===1');
 await go('catalogue');await change('cat','All recipes');await act('page:1');await t('state.page===1');
 await run('document.querySelector("#catalogue-search").value="298";document.querySelector("#catalogue-search").dispatchEvent(new Event("input",{bubbles:true}))');
 await click('#catalogue-list a[href="#recipe/298"]');
 await t('state.job===298');await change('runs',3);
 await t('state.runs===3&&!document.querySelector("[data-field^=point]")');
 await act('planOutput:99483');await t('state.planSettings.routes[99483]===298');
 await go('item/97360');await act('scope:workshop');await t('document.querySelector("main").innerText.includes("Also needed for ingredients")');
 await go('compare/lenses');await act('sort:p214');await t('state.sort==="p214"');
 await change('order','max');await change('basis','base');await change('group','power');
 await t('state.group==="power"&&!state.sort');await change('basis','blend');
 await go('recipe/342');await change('point:99483:230',-1);
 await t('E.preview(342,state.jobCfg).errors.length===1');
 await change('point:99483:230',1);
 await t('E.preview(342,state.jobCfg).errors.length===0');
 await go('lab');await change('labId',96710);await change('recoverAmount',1000);
 await t('recovery.compare(96710,1000).rows.length>1');
 await act('recoverPlan:17:95486');
 await t('state.target[96710]===1000&&state.planSettings.routes[96710]===17&&state.planSettings.producers[17]===95486');
 await run('const findInput=document.querySelector("#find");findInput.focus();findInput.value="Displacement Shield";findInput.dispatchEvent(new Event("input"))');
 await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
 await wait('route==="item"&&param==="99034"');
 await send('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:profile},null);
 await go('fleet');await act('fleetExport');
 await wait('document.readyState==="complete"');await delay(250);
 const exportPath=path.join(profile,'fleet.json');assert(fs.existsSync(exportPath));
 assert.equal(JSON.parse(fs.readFileSync(exportPath)).network.sites.length,12);
 console.log('Browser interactions and local export passed');
 await sweeps();
}
async function sweeps(){
 // Render every individual fact sheet and edit form with fresh state.
 const report=await run(`(()=>{
  const issues=[];let tested=0;
  function examine(id,fn){
   try{
    const page=fn();
    if(!page||page.includes('undefined</')||page.includes('NaN')||page.includes('"undefined"'))issues.push(id+' missing value');
    tested++;
   }catch(err){issues.push(id+' '+err.message);}
  }
  for(const key of keys(R)){param=String(key);examine('recipe '+key,recipeView);}
  for(const networkScope of [false,true]){
    state.networkScope=networkScope;
    for(const key of keys(I)){param=String(key);examine('item '+key,itemView);}
    for(const key of production){param=String(key);examine('supply '+key,supplyView);}
    for(const key of production){param=String(key);examine('route '+key,pathView);}
  }
  for(const id of recovery.types){state.labId=id;examine('recovery '+id,labView);}
  for(const g of Object.keys(A.groups)){param=g;examine('compare '+g,compareView);}
  for(const s of D.designs){param=s.role;subparam=String(s.level);examine('build '+s.role+'/'+s.level,buildsView);}
  for(const id of keys(D.templates)){state.template=id;examine('template '+id,profileView);}
  for(const n of FL.phases){
    fleet=FL.preset(n.key);
    for(const key of Object.keys(D.scenarios)){
      fleetScenario(key);
      for(const tab of ['','dispatch']){param=tab;examine(n.key+' '+key+' '+tab,fleetView);}
    }
  }
  return {tested,issues:issues.slice(0,20)};
 })()`);
 assert.deepEqual(report.issues,[]);
 console.log('All '+report.tested+' view render checks passed');
}

main().catch(err=>{console.error(err);process.exitCode=1;}).finally(async()=>{
 await send('Browser.close',{},null).catch(()=>browser.kill());
 await exit;
 clearTimeout(timeout);
 fs.rmSync(profile,{recursive:true,force:true,maxRetries:3});
});
