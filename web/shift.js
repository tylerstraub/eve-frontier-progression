'use strict';
const SH=createShift(D,E,FL),shiftKey=fleetKey+'-shift';
const qstate={orders:null,key:null,list:[],result:null,ranks:null};
try{
 const saved=JSON.parse(localStorage.getItem(shiftKey));
 if(Array.isArray(saved))qstate.orders=saved.length?SH.validate(fleet,saved):[];
}catch{fleetSaved=false;}
function saveShift(orders){
 qstate.orders=orders===null?null:orders.length?SH.validate(fleet,orders):[];
 qstate.key=null;
 try{localStorage.setItem(shiftKey,JSON.stringify(qstate.orders));}
 catch{fleetSaved=false;}
}
function shiftAvailable(){
 return ['yard','mining','combat'].every(role=>fleet.sites.some(t=>t.role===role));
}
function repeatCurrent(n){
 return keys(fu.targets).length?SH.repeat(fleet,fu.targets,orderConfig(fu.config),n):[];
}
function shiftData(){
 const q=qstate,source=q.orders??(fleet.preset!=='custom'&&shiftAvailable()?SH.field(fleet):repeatCurrent(3));
 const key=JSON.stringify([fleet,source]);
 if(q.key!==key){
   const result=source.length?SH.plan(fleet,source):null;
   Object.assign(q,{key,list:source,result,ranks:null});
 }
 return q;
}
function shiftFile(rows=qstate.orders){
 const input={schema:D.schema,cycle:D.cycle,build:D.evidence.compared,...fleetInput()};
 if(!keys(input.targets).length)delete input.targets;
 return rows?.length?{...input,orders:rows}:input;
}
function shiftAction(action,index){
 if(action==='reset'){saveShift(null);render();return;}
 const q=shiftData(),orders=structuredClone(q.list),i=+index;
 switch(action){
   case 'save':return download('production-shift.json',shiftFile(orders));
   case 'report':return download('shift-results.json',{schema:D.schema,cycle:D.cycle,build:D.evidence.compared,result:q.result,priorities:q.ranks});
   case 'rank':q.ranks=SH.rank(fleet,orders);render();return;
   case 'apply':saveShift(q.ranks[i].priority.map(n=>orders[n-1]));render();return;
   case 'repeat':case 'field':case 'clear':{
     const next=action==='field'?SH.field(fleet):action==='clear'?[]:repeatCurrent(3);
     if(action==='repeat'&&!next.length)throw Error('Add a delivery order first.');
     if(q.orders?.length&&index!=='confirm')return modal('Replace saved shift?',`<p>Save an export first to keep your current order list. The roster stays intact.</p>
       <div class="actions">${act('shift:'+action+':confirm','Replace shift','primary')}${act('shift:save','Export first')}${act('close','Cancel','flat')}</div>`);
     saveShift(next);render();return;
   }
   case 'append':{
     const row=repeatCurrent(1)[0];
     if(!row)throw Error('Set a delivery order first.');
     row.label='Delivery '+(orders.length+1);
     orders.push(row);break;
   }
   case 'copy':orders.splice(i+1,0,structuredClone(orders[i]));break;
   case 'up':if(i>0)orders.splice(i-1,0,...orders.splice(i,1));break;
   case 'down':if(i+1<orders.length)orders.splice(i+1,0,...orders.splice(i,1));break;
   case 'remove':orders.splice(i,1);break;
   case 'edit':{
     const t=orders[i];
     return modal('Edit order '+(i+1),`<div class="cols">
      <label class="field">Order name<input id="orderLabel" maxlength="64" value="${esc(t.label)}"></label>
      <label class="field">Receiver<select id="orderDestination">${options(siteOptions(),t.destination)}</select></label>
      <label class="field">Earliest start · s<input id="orderRelease" type="number" min="0" max="31536000" value="${t.release}"></label>
      <label class="field">Due by · s (optional)<input id="orderDue" type="number" min="0" max="31536000" value="${t.due??''}"></label>
     </div><small>Whole seconds from shift start. A deadline flags a late result. Priorities decide reservations.</small>
      ${table(['Type','Quantity'],keys(t.targets).map(id=>[item(id),`<input aria-label="${nm(id)} quantity" id="jobQty${id}" type="number" min="0" step="${I[id].kind==='continuous'?'any':'1'}" value="${t.targets[id]}">`]))}
      <p>Keep the current material choices. To change the products or recipe policy, prepare another order in Delivery plan and append it here.</p>
      <div id="importError" class="bad" role="alert"></div><div class="actions">${act('shift:commit:'+i,'Update order','primary')}${act('shift:remove:'+i,'Remove from shift')}${act('close','Cancel','flat')}</div>`);
   }
   case 'commit':{
     const t=orders[i];
     try{
       t.label=$('#orderLabel').value;
       t.destination=$('#orderDestination').value;
       t.release=$('#orderRelease').valueAsNumber;
       t.due=$('#orderDue').value===''?null:$('#orderDue').valueAsNumber;
       for(const id of keys(t.targets))put(t.targets,id,$('#jobQty'+id).valueAsNumber);
       saveShift(orders);render();return;
     }catch(err){$('#importError').textContent=messageOf(err);return;}
   }
   default:throw Error('Unknown shift control');
 }
 saveShift(orders);render();
}
const shiftDot=i=>`<i class="order-dot c${(i-1)%6}"></i>`;
function shiftClock(p){
 if(!p.events.length)return '<p>No timed operations are booked.</p>';
 const label=e=>e.kind==='freight'?'Carrier · '+sitename(e.site):sitename(e.site)+' · '+nm(e.facility)+' '+e.lane;
 const what=e=>e.kind==='freight'?sitename(e.origin)+' → '+sitename(e.destination)+' · '+e.trips+' trips':nm(e.product)+' · '+e.runs+' runs';
 const end=Math.max(1,...p.orders.map(x=>x.end||0));
 const calendar=new Map();
 for(const e of p.events){
   if(!calendar.has(e.resource))calendar.set(e.resource,[]);
   calendar.get(e.resource).push(e);
 }
 const rows=p.resources.slice(0,36);
 const track=`<div class="scroll"><div class="shift-grid">
  <div class="caption">Machines & carriers</div><div class="shift-axis">${join([0,.25,.5,.75,1],k=>`<small>${time(Math.round(k*end))}</small>`)}</div><small class="right">Busy</small>
  ${join(rows,x=>`<div class="shift-name">${label(x)}</div><div class="shift-line">${join(calendar.get(x.resource),e=>
    `<span class="c${(e.order-1)%6}" style="left:${100*e.start/end}%;width:${100*(e.end-e.start)/end}%" title="#${e.order} · ${what(e)} · ${time(e.start)} – ${time(e.end)}"></span>`)}</div>
    <b class="num right">${pc(x.utilization)}</b>`)}
 </div></div>`;
 const log=p.events.slice(0,500);
 return `<div class="chips">${join(p.orders.filter(x=>x.end!==null),x=>`<span class="shift-key">${shiftDot(x.order)}#${x.order} ${esc(x.label)}</span>`)}</div>
  ${track}
  <small>Each line reserves one machine or one carrier. Hover for task details. ${rows.length<p.resources.length?'Showing the 36 busiest resources. ':''}Export the report for the complete event list.</small>
  ${details('Time log · '+log.length+' of '+p.events.length,table(['Order','Start','End','Resource','Work'],log.map(x=>[shiftDot(x.order)+'#'+x.order,time(x.start),time(x.end),label(x),what(x)])))}`;
}
function priorityTable(rows){
 if(!rows)return '';
 return panel('Priority comparison',`<div class="stack"><p>All ${rows.length} list orders under this scheduling policy. We rank complete schedules by missed deadlines, total lateness, then last delivery. Moving an order changes its stock priority too.</p>
  ${table(['Priority','Finish by original order number','Late orders','Last delivery',''],rows.map((r,i)=>[
   r.priority.join(' → '),r.finish.map((v,n)=>'#'+(n+1)+' · '+time(v)).join('<br>'),r.late,
   r.delivery==null?tag('Blocked','bad'):time(r.delivery),r.delivery==null?'':act('shift:apply:'+i,'Use order','mini')]))}</div>`);
}
function shiftOverview(){
 let q;
 try{q=shiftData();}
 catch(err){return tip(esc(err.message),'bad')+act('shift:reset','Reset shift list','mini gap');}
 const p=q.result,list=q.list,full=list.length>=SH.limit;
 const paths=`<div class="actions">${link('fleet/dispatch','Edit delivery plan →')}
   ${act('shift:append','Append current order','mini',full?'disabled':'')}
   ${act('shift:repeat','3 × current order','mini')}
   ${shiftAvailable()?act('shift:field','Yard + miner + patrol','mini'):''}
   ${list.length?act('shift:clear','Clear list','mini flat'):''}</div>`;
 const intro=`<section class="panel stack">
   <div class="spread"><div><div class="overline">Shared production</div><h2>Production shift</h2></div><div class="actions">
    ${tag(q.orders===null?'Example queue':'My queue',q.orders===null?'warn':'good')}
    ${p?act('shift:save',icon('save',15)+' Export shift','mini'):''}</div></div>
   <p>Send orders to different sites. Earlier rows reserve stock and equipment first. Later work can use idle time. Change priority to favor an urgent field delivery.</p>
   ${paths}
   <small>Append copies the current order and destination. Edit each row to change amounts, receiver and deadlines. Saved changes follow this roster until you replace it.</small>
 </section>`;
 if(!p)return '<div class="stack">'+intro+tip('Prepare an order in Delivery plan, then append it here.')+'</div>';
 const orders=table(['Priority','Order','Receiver','Alone','Finish','Due',''],list.map((x,i)=>{
   const row=p.orders[i];
   return [
    `<div class="actions">${act('shift:up:'+i,'↑','mini','aria-label="Earlier '+(i+1)+'" '+(!i?'disabled':''))}${act('shift:down:'+i,'↓','mini','aria-label="Later '+(i+1)+'" '+(i===list.length-1?'disabled':''))}</div>`,
    `<div>${shiftDot(i+1)}<b>#${i+1} ${esc(x.label)}</b></div>
     <small>${join(keys(x.targets),id=>quant(id,x.targets[id])+' '+nm(id),', ')} · ${x.config.mode==='ore'?'Raw':'Refined'}${x.release?' · Start after '+time(x.release):''}</small>`,
    chooseSite(x.destination),time(row?.isolated),row?.status==='blocked'?tag('Blocked','bad'):time(row?.end),
    row?.late?tag('+'+time(row.late),'bad'):x.due!=null?time(x.due):'—',
    `<div class="actions">${act('shift:edit:'+i,'Edit','mini')}${!full?act('shift:copy:'+i,'Copy','mini'):''}</div>`];
 }));
 const statuses=`<div class="stats">${stat('Last delivery',time(p.delivery),p.completed+' / '+p.requested+' scheduled',p.blockedAt?'bad':'good')+
  stat('One at a time',time(p.serial),'Same orders and stock')+stat('Time saved',time(p.saved),'By overlapping work')+
  stat('Dispatches',p.trips+' trips',p.jobs+' machine jobs')+stat('Late orders',p.late,'Where a deadline is set',p.late?'warn':'')}</div>`;
 const actions=`<div class="actions">${list.length>1&&list.length<=4?act('shift:rank','Compare priorities','primary mini'):''}
   ${act('shift:report','Export report','mini')}</div>`;
 const problems=p.blockedAt?tip('Order '+p.blockedAt+' blocks the shift. Totals below cover only earlier orders.','bad')+
   reportErrors(p.issues.filter(x=>x.stage))+join(p.issues.filter(x=>x.reason),x=>tip(esc(x.reason)+(x.from?' · '+sitename(x.from)+' → '+sitename(x.to):'')+(x.id?' · '+item(x.id):''),'bad')):'';
 return `<div class="stack">${intro}${problems}${statuses}
  <section class="panel stack">${sectionTitle('Delivery queue',actions)}${orders}
   <small>Alone uses the stock still available when each order is reserved. Compare all priority sequences for two to four orders. This tests one scheduling rule.</small>
  </section>
  ${priorityTable(q.ranks)}
  <section class="panel stack">${sectionTitle('Work timeline',tag(p.status,p.status==='blocked'?'bad':p.status==='supply needed'?'warn':'good'))}
   ${shiftClock(p)}
  </section>
  <section class="panel stack"><h2>Stage before release</h2>
   <div class="grid">${join(entries(p.external),([id,stock])=>`<div><h3>${sitename(id)}</h3>${stockRows(stock)}</div>`)||'<p>No external goods scheduled.</p>'}</div>
   ${join(p.orders.filter(r=>r.end!==null&&vals(r.provided).some(t=>keys(t).length)),r=>details('#'+r.order+' · Inventory draws',join(entries(r.provided).filter(([id,t])=>keys(t).length),([id,t])=>'<h3>'+sitename(id)+'</h3>'+stockRows(t))))}
   <p>${esc(p.assumption)}</p>
   ${p.warnings.length?details('Other checks · '+p.warnings.length,join(p.warnings,s=>tip(esc(s),'warn'))):''}
  </section>
 </div>`;
}
