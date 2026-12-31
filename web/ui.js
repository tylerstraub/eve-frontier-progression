'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const D=createModel(), E=createEngine(D), A=createAnalysis(D,E), I=D.items,R=D.recipes;
const vals=Object.values, keys=x=>Object.keys(x).map(Number), entries=Object.entries;
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const num=(n,d=3)=>n==null?'—':n!==0&&Math.abs(n)<10**-d?Number(n.toPrecision(4)).toString():n.toLocaleString('en-US',{maximumFractionDigits:d});
const time=n=>n==null?'—':[Math.floor(n/3600)+'h',Math.floor(n%3600/60)+'m',Math.round(n%60)+'s'].filter(x=>!x.startsWith('0')).join(' ')||'0s';
const pc=n=>num(n*100,1)+'%';
const nm=i=>esc(E.name(i)),idname=i=>nm(i)+' · '+i;
const quant=(id,n)=>num(n,4)+(I[id].kind==='continuous'?' kg':' ×');
const join=(arr,fn,sep='')=>arr.map(fn).join(sep);
const svg=(path,size=18)=>`<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
const icons={
 menu:'M4 6h16M4 12h16M4 18h16',
 agents:'M8 5 2 12l6 7M16 5l6 7-6 7M14 3l-4 18',
 supply:'M4 3h6v5H4zM14 3h6v5h-6zM9 16h6v5H9zM7 8v4h10V8m-5 4v4',
 fleet:'M12 2l4 9-4-2-4 2 4-9zM5 12l4 9-4-2-4 2 4-9zm14 0 4 9-4-2-4 2 4-9z',
 path:'M6 8a3 3 0 1 1 0-6 3 3 0 1 1 0 6 M18 22a3 3 0 1 1 0-6 3 3 0 1 1 0 6 M9 5h7a3.5 3.5 0 1 1 0 7H8a3.5 3.5 0 1 0 0 7h7',
 manual:'M3 4q4-2 9 1 5-3 9-1v16q-4-2-9 1-5-3-9-1zM12 5v16M6 8l3 1m-3 3 3 1m6-4 3-1m-3 5 3-1',
 tree:'M3 10h5v5H3z M16 3h5v5h-5z M16 16h5v5h-5z M8 12h4V5.5h4M12 12v6.5h4',
 planner:'M3 3h18v18H3z M3 9h18 M9 9v12 M13 13h4m-4 4h3',
 compare:'M4 4v16h16 M8 16v-4m5 4V4m5 12V8',
 builds:'M3 13 12 2l9 11v8l-9-4-9 4zM12 2v15M3 13l9-4 9 4',
 catalogue:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 lab:'M8 3h8m-6 0v6L3 20q-.5 1 1 1h16q1.5 0 1-1L14 9V3M7 14h10',
 profile:'M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5M12 12v10',
 goals:'M4 11l3 3 5-6m-8 9 3 3 5-6M14 10h6m-6 7h6M4 4h16',
 evidence:'M5 3h10l4 4v14H5zM9 11h6m-6 4h5M15 3v5h4',
 arrow:'M4 12h16m-6-6 6 6-6 6',search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM15 15l6 6',
 plus:'M12 5v14M5 12h14',close:'M5 5l14 14M5 19 19 5',save:'M4 14v6h16v-6M12 3v12M7 10l5 5 5-5',
 check:'M4 12l5 5L20 6', print:'M6 8V3h12v5M6 17H3V8h18v9h-3M6 13h12v8H6z',
 left:'M20 12H4m6 6-6-6 6-6',right:'M9 5l7 7-7 7',info:'M12 10v7m0-10v.1M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0'
};
const icon=(id,s)=>svg(icons[id],s);
const act=(action,text,cls='',attrs='')=>`<button type="button" data-action="${esc(action)}" class="${cls}" ${attrs}>${text}</button>`;
const link=(route,text,cls='')=>`<a href="#${esc(route)}" class="${cls}">${text}</a>`;
const item=(id,detail=false)=>link('item/'+id,nm(id))+(detail?`<small>#${id} · ${esc(I[id].family)}</small>`:'');
const recipe=(id,label='')=>link('recipe/'+id,label||'Job '+id);
const tag=(s,c='')=>`<span class="tag ${c}">${s}</span>`;
const stat=(label,value,hint='',cls='')=>`<div class="stat"><div class="caption">${label}</div><strong class="${cls}">${value}</strong>${hint?`<small>${hint}</small>`:''}</div>`;
const tip=(s,c='')=>`<div class="tip ${c}">${s}</div>`;
const panel=(title,body)=>`<section class="panel">${title?`<h2>${title}</h2>`:''}${body}</section>`;
const sectionTitle=(name,sub='')=>`<div class="spread head"><h2>${name}</h2>${sub}</div>`;
const title=(k,t,sub='',aside='')=>`<div class="title"><div><div class="overline">${k}</div><h1>${t}</h1>${sub?`<p>${sub}</p>`:''}</div>${aside}</div>`;
const table=(heads,rows,cls='')=>`<div class="scroll"><table class="${cls}"><thead><tr>${join(heads,h=>`<th scope="col">${h}</th>`)}</tr></thead><tbody>${join(rows,r=>`<tr>${join(r,x=>`<td>${x}</td>`)}</tr>`)}</tbody></table></div>`;
const details=(label,body,open=false)=>`<details ${open?'open':''}><summary>${label}</summary>${body}</details>`;
const meter=(n,cls='')=>`<div class="meter ${cls}"><i style="width:${Math.min(100,Math.max(0,n*100))}%"></i></div>`;
const options=(arr,value)=>join(arr,([v,label])=>`<option value="${esc(v)}" ${String(v)===String(value)?'selected':''}>${esc(label)}</option>`);
const select=(label,action,arr,value)=>`<label class="field">${label}<select data-field="${action}">${options(arr,value)}</select></label>`;
const number=(label,action,value,min=0,step='any',max=1e12)=>`<label class="field">${label}<input type="number" value="${value}" min="${min}" max="${max}" step="${step}" data-field="${action}"></label>`;
const printButton=act('print',icon('print',16)+' Print','mini');
const unitBox=(id,action,value)=>`<input type="number" min="0" max="1000000000" step="${I[id].kind==='continuous'?'0.0001':1}" aria-label="${nm(id)} quantity" data-field="${action}:${id}" value="${value}">`;
const byName=(a,b)=>E.name(a).localeCompare(E.name(b));
const itemOptions=ids=>ids.sort(byName).map(i=>[i,E.name(i)+' · '+i]);
const asMap=arr=>Object.fromEntries(arr.map(x=>[x,1]));
const production=vals(I).filter(i=>i.linked.length).map(i=>i.id);
const profileKey='frontier-community-c8-profile-1';
const emptyProfile=()=>({label:'Emergency pair',facilities:{...E.base},stock:{},fitted:{},bays:null,done:[]});
let user=emptyProfile(),persistent=true;
try {
  const saved=JSON.parse(localStorage.getItem(profileKey));
  if(saved) {
    const {profile}=A.importProfile(saved);
    user={...user,...profile,label:String(saved.label??'Custom'),done:Array.isArray(saved.done)?[...new Set(saved.done.filter(x=>Number.isInteger(x)&&D.milestones[x]))]:[]};
  }
} catch {persistent=false;}
let state={networkScope:true,pathId:97360,pathMode:'ore',ignoreStock:false,machine:0,cat:'All published',term:'',page:0,group:'power',sort:'',basis:'blend',order:'',role:'industry',level:3,section:1,layer:'all',highlight:-1,
 target:{97360:1},scenario:'engine',planSettings:{},hours:1,refit:false,job:0,runs:1,jobCfg:{},
 labId:96710,recoverAmount:1000,heat:{start:700,ambient:295,heat:60000,seconds:60,threshold:500},view:'startup'};
const getCfg=()=>({facilities:user.facilities,stock:user.stock,...state.planSettings});
const available=()=>keys(user.facilities).filter(f=>user.facilities[f]>0);
const view=$('#content');
let route='',param='',subparam='',timer;
function message(text,bad=false){
 const n=$('#notice');n.textContent=text;n.hidden=false;n.className=bad?'error':'';
 clearTimeout(timer);timer=setTimeout(()=>n.hidden=true,4600);
}
function save(){
 try {localStorage.setItem(profileKey,JSON.stringify(user));persistent=true;}
 catch {persistent=false;message('Browser storage unavailable. Export your profile to keep it.',true);}
}
function download(name,data){
 const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
 const url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function go(dest) {
 if(location.hash==='#'+dest) render(true);
 else location.hash=dest;
}
function setScenario(key){
 const entry=D.scenarios[key];
 state.scenario=key;state.target={...entry[1]};state.planSettings=structuredClone(entry[2]);
 state.view='startup';go('planner');
}
function planFor(targets,cfg={}){
 state.target={...targets};state.scenario='';state.planSettings=structuredClone(cfg);state.view='startup';go('planner');
}
function modal(heading,body){
 $('#dialog-body').innerHTML=`<div class="stack"><div class="spread"><h2>${heading}</h2>${act('close',icon('close'),'flat','aria-label="Close"')}</div>${body}</div>`;
 $('#dialog').showModal();
}
const nav=[['Plan'],['fleet','Fleet & deep safe'],['manual','Playbook'],['tree','Tech tree'],['path','Product paths'],['supply','Supply routes'],['builds','Assembly builds'],['planner','Factory planner'],['goals','Milestones'],['Research'],['catalogue','Catalogue'],['compare','Compare gear'],['lab','Compare recovery'],['Personal'],['profile','My assembly'],['evidence','Sources & limits'],['agents','For agents']];
function openSections(){
 const body=join(nav,([key,label])=>label?
    `<a href="#${key}"${key===activeSection()?' aria-current="page"':''}>${icon(key)}${esc(label)}</a>`:
    `<div class="caption">${esc(key)}</div>`);
 modal('All sections',`<div class="section-menu">${body}</div>`);
}
function activeSection(){
 return route==='item'||route==='recipe'?'catalogue':route;
}
function chrome(){
 const active=activeSection();
 const quick=[['fleet','Fleet'],['tree','Tech tree'],['builds','Builds'],['supply','Supply'],['planner','Factory'],['compare','Gear'],['agents','Agents']];
 $('#quick-nav').innerHTML=join(quick,([k,label])=>
   `<a href="#${k}" ${active===k?'aria-current="page"':''}>${icon(k,16)}${label}</a>`)+
   act('sections',icon('menu',18)+' Menu','mini','aria-haspopup="dialog" aria-label="Open all sections"');
 $('#navigation').innerHTML=join(nav,([key,label])=>!label?`<div class="caption">${key}</div>`:`<a href="#${key}" ${key===active?'aria-current="page"':''}>${icon(key)}${label}</a>`);
 $('#profile').innerHTML=icon('profile',20)+(['fleet','agents','evidence','lab'].includes(route)||state.networkScope&&['tree','catalogue','item','path','supply','compare','goals','manual','recipe'].includes(route)?'My assembly':esc(user.label));
 $('#sideinfo').innerHTML=`<a href="#goals"><div class="spread"><b>Cycle milestones</b><span class="mono">${user.done.length}/${D.milestones.length}</span></div><div style="margin:9px 0">${meter(user.done.length/D.milestones.length)}</div></a>
 <div class="divider"></div><a href="#evidence">Reference · ${D.evidence.compared}<br><small>Unofficial · v${project.version}</small></a>`;
}
function render(top=false){
 try {
  [route,param,subparam]=(location.hash.slice(1)||'fleet').split('/');
  const fn=({fleet:fleetView,manual:manualView,tree:treeView,path:pathView,supply:supplyView,builds:buildsView,planner:plannerView,catalogue:catalogueView,item:itemView,recipe:recipeView,
    profile:profileView,goals:goalsView,lab:labView,compare:compareView,evidence:evidenceView,agents:agentsView})[route];
  if(typeof fn!=='function'||!nav.some(([key])=>key===route)&&!['item','recipe'].includes(route)){go('tree');return;}
  const prev=window.scrollY;
  const opened=top?[]:$$('main details').map(el=>el.open);
  const offsets=top?[]:$$('main .scroll').map(el=>[el.scrollLeft,el.scrollTop]);
  const focus=document.activeElement?.dataset.field;
  if($('#dialog').open)$('#dialog').close();
  chrome();view.innerHTML=fn();
  document.title=(view.querySelector('h1')?.textContent||'Cycle 8')+' · Frontier Progression';
  if(top){window.scrollTo(0,0);view.focus({preventScroll:true});}
  else {
    $$('main details').forEach((el,i)=>{if(opened[i]!==undefined)el.open=opened[i];});
    $$('main .scroll').forEach((el,i)=>{if(offsets[i])el.scrollTo(...offsets[i]);});
    if(focus)$$('[data-field]').find(el=>el.dataset.field===focus)?.focus({preventScroll:true});
    window.scrollTo(0,prev);
  }
 }catch(err){
  view.innerHTML=panel('Could not display this view',tip(esc(err.message),'bad')+link('tree','Return to tree','btn gap'));
  console.error(err);
 }
}
function matches(){
 const q=$('#find').value.trim(),box=$('#matches');
 const ids=E.search(q,true).slice(0,8);
 const rs=vals(R).filter(r=>q.toLowerCase()===String(r.recipe)||r.label.toLowerCase().includes(q.toLowerCase())).slice(0,4);
 box.innerHTML=join(ids,i=>link('item/'+i.id,nm(i.id)+`<small>${i.published?'':'Unpublished · '}#${i.id}</small>`))+
  join(rs,r=>link('recipe/'+r.recipe,'Job '+r.recipe+' · '+esc(r.label)+`<small>${keys(r.facilities).length?'Listed':'Unlinked'}</small>`))||
  '<p class="pad-sm">No item or recipe found.</p>';
 box.hidden=!q;$('#find').setAttribute('aria-expanded',String(!!q));
}
function closeLookup(){
 $('#matches').hidden=true;$('#find').setAttribute('aria-expanded','false');
}
$('#findlabel').innerHTML=icon('search');
$('#find').addEventListener('input',matches);
$('#find').addEventListener('focus',matches);
document.addEventListener('keydown',ev=>{
 if(ev.key==='/'&&!ev.ctrlKey&&!ev.metaKey&&!ev.altKey&&!/INPUT|SELECT|TEXTAREA/.test(ev.target.tagName)&&!$('#dialog').open){ev.preventDefault();$('#find').focus();$('#find').select();}
 if(ev.key==='Escape')closeLookup();
 if(ev.target===$('#find')&&!$('#matches').hidden) {
   const list=$$('#matches a'),current=list.findIndex(x=>x.classList.contains('focus'));
   if(!list.length)return;
   if(['ArrowDown','ArrowUp'].includes(ev.key)) {
     ev.preventDefault();const idx=ev.key==='ArrowDown'?(current+1)%list.length:current<=0?list.length-1:current-1;
     list.forEach((a,i)=>a.classList.toggle('focus',i===idx));list[idx].scrollIntoView({block:'nearest'});
   }
   if(ev.key==='Enter'){ev.preventDefault();list[Math.max(0,current)].click();$('#find').blur();}
 }
});
document.addEventListener('click',ev=>{
 if(ev.target.closest('#matches a')) {$('#find').value='';closeLookup();}
 if(!ev.target.closest('.lookup'))closeLookup();
 if(ev.target===$('#dialog'))$('#dialog').close();
});
window.addEventListener('hashchange',()=>render(true));
$('.skip').addEventListener('click',ev=>{ev.preventDefault();view.focus();});
