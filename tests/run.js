'use strict';

const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.resolve(root,file),'utf8');
function run(args){
  const result=spawnSync(process.execPath,args,{cwd:root,encoding:'utf8',maxBuffer:12*1024*1024});
  if(result.error)throw result.error;
  if(result.status!==0)throw Error(args.join(' ')+'\n'+result.stderr);
  return result.stdout;
}
for(const suite of ['tools/public-data.js','tests/reference.js','tests/network.js','tests/commission.js','tests/shift.js','tests/supply.js'])
  process.stdout.write(run([suite]));
const d=require('../src/model')(),project=require('../src/project'),e=require('../src/engine')(d);
const groups=require('../src/analysis')(d,e).groups;
const md=['README.md','AGENTS.md','NOTICE.md','llms.txt',...fs.readdirSync(path.join(root,'docs')).filter(n=>n.endsWith('.md')).map(n=>'docs/'+n)];
let links=0,examples=0;
const screens=new Set(['fleet','manual','tree','path','supply','builds','planner','goals','catalogue','item','recipe','compare','lab','profile','evidence','agents']);
for(const file of md){
  const body=read(file);
  for(const [,href] of body.matchAll(/\]\(([^)]+)\)/g)){
    links++;
    if(href.startsWith(project.site+'#')){
      const [screen,key,level]=href.slice(project.site.length+1).split('/');
      assert(screens.has(screen),href);
      if(['item','path','supply'].includes(screen)&&key&&!['all','order'].includes(key))assert(d.items[key],href);
      if(screen==='recipe')assert(d.recipes[key],href);
      if(screen==='compare'&&key)assert(groups[key],href);
      if(screen==='builds'&&key)assert(d.designs.some(s=>s.role===key&&s.level===+level),href);
    }else if(href.startsWith('https://'))continue;
    else{
      const [target,anchor]=href.split('#');
      const to=path.resolve(root,path.dirname(file),target||path.basename(file));
      assert(to.startsWith(root+path.sep)&&fs.existsSync(to),file+' missing '+href);
      if(anchor&&to.endsWith('.md')){
        const headings=read(to).split('\n').filter(x=>x.startsWith('#')).map(x=>x.replace(/^#+ /,'').toLowerCase().replaceAll(' ','-'));
        assert(headings.includes(anchor),file+' missing '+href);
      }
    }
  }
  for(const cmd of body.split('\n').filter(x=>x.startsWith('node progression '))){
    const args=cmd.trim().split(/\s+/).slice(1);
    const text=run([...args,'--compact']);
    if(args[1]==='help')assert(text.includes('shift'));
    else{
      const reply=JSON.parse(text);
      assert.equal(reply.evidence.snapshot,d.evidence.snapshot);
      assert.equal(reply.cycle,8);
      assert(Object.hasOwn(reply,'result'));
    }
    examples++;
  }
}
for(const test of ['plan 97360 --quantity 0','recover 97360','plan missing','trace 97360 --network examples/starter.json',
  'plan --config examples/deep-safe.json','preview 299 --runs -1','status --secret','compare unknown','shift --count 25']){
  const proc=spawnSync(process.execPath,['progression',...test.split(' ')],{cwd:root,encoding:'utf8'});
  assert.equal(proc.status,1,test);
  assert(JSON.parse(proc.stderr).error);
}
console.log('Passed · '+links+' documentation references checked, '+examples+' CLI examples and invalid inputs');
