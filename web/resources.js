'use strict';

const bundled=document.documentElement.hasAttribute('data-bundled');
const onlinePage=['https:','http:'].includes(location.protocol);
const docLink=p=>onlinePage||bundled?
 (project.repo+(p.endsWith('/')?'/tree/v':'/blob/v')+project.version+'/'+p):p;
const assetLink=p=>bundled?project.site+p:p;
const resourceLink=(href,label,cls='')=>`<a class="${cls}" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a>`;

function agentsView(){
 const downloads=[
  ['agent/items.json','Items','239 records with production routes, equipment, measurements and links to jobs.'],
  ['agent/recipes.json','Recipes','196 jobs with input options, output quantities, run caps and times.'],
  ['agent/graph.json','Dependency graph','Directed links from materials and producers through jobs to outputs.'],
  ['agent/guide.json','Reference guide','Names, constraints, decision notes, goals, comparisons and synthetic orders.'],
  ['agent/layouts.json','Builds & rosters','60 example layouts, a temporary workshop and four fleet presets.'],
  ['agent/supply.json','Supply routes','Minimal outside input sets by product and for all products together.']
 ];
 return title('Cycle 08 / Resources','For agents','Give an agent the public reference, then supply just the inventory and access details needed for your question.',resourceLink(project.repo,'GitHub','btn'))+
 `<div class="stack">
 <section class="panel stack">
 ${sectionTitle('Start with one URL',act('copyPrompt','Copy instructions','primary'))}
 <p>${resourceLink(project.agent,project.agent)}</p>
 <div id="prompt" tabindex="0" aria-label="Agent instructions">${esc(project.prompt)}</div>
 <small>This text contains no saved profile data. Keep pilot IDs, locations, and private stock out of public posts.</small>
 <div class="actions">${resourceLink(docLink('docs/AGENT.md'),'Agent guide','btn')}${resourceLink(docLink('docs/METHOD.md'),'Method','btn')}
 ${resourceLink(project.download+project.pack,'Agent bundle · ZIP','btn')}${resourceLink(project.download+project.app,'Offline planner · HTML','btn')}</div>
 </section>
 <div class="withside">
 <section class="panel stack"><h2>Machine-readable reference</h2>
 <p>The manifest lists the schema, snapshot, URLs and checksums. Pick only the files needed for the question.</p>
 ${join(downloads,([file,label,help])=>`<div class="listrow"><div class="grow">${resourceLink(assetLink(file),label)}<small>${help}</small></div>${tag('JSON')}</div>`)}
 </section>
 <section class="panel stack"><h2>Try it locally</h2>
 <p>From an extracted bundle or source checkout, use Node.js 22 or later.</p>
 <pre>node progression verify
node progression gates 97360
node progression recover 96710 --quantity 1000
node progression compare lenses --sort p214</pre>
 <p>Check each plan’s status, errors and unresolved supply. Recheck grades and fit in game.</p>
 ${tip(esc(D.evidence.materials),'warn')}
 <div>${link('evidence','Sources & limits →')}</div>
 <small>Community edition ${esc(project.version)} · Unofficial guide to EVE Frontier.</small>
 </section>
 </div></div>`;
}
async function copyInstructions(){
 const field=$('#prompt');
 try{await navigator.clipboard.writeText(project.prompt);message('Agent instructions copied.');}
 catch{field.focus();
   const selection=window.getSelection(),range=document.createRange();
   range.selectNodeContents(field);selection.removeAllRanges();selection.addRange(range);
   message('Instructions selected. Use the copy command on your device.');}
}
