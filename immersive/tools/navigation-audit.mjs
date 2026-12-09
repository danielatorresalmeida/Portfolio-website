// Static navigation contract for the portfolio's three entry routes.
// This deliberately inspects the project's controlled HTML and chapter declarations,
// not arbitrary HTML/JavaScript. External destinations are not contacted.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const origin='https://portfolio.invalid';
const base=origin+'/site/';
const read=(root,p)=>readFileSync(resolve(root,p),'utf8');
const companionPages=new Set(['home/index.html','journey/index.html','resume-site-only/index.html','projects/opus/index.html']);
const attributes=(html,name)=>[...html.replace(/<!--[\s\S]*?-->/g,'').matchAll(new RegExp(`(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`,'gi'))].map(m=>m[1]??m[2]);
// Both chapter arrays deliberately use a stable, one-line record format.
export function chapterRecords(source,kind){
  const field=kind==='immersive'?'keys':'projects';
  const block=/\bconst chapters\s*=\s*\[([\s\S]*?)\n\];/.exec(source);
  if(!block)throw Error(`Missing ${kind} chapter declarations`);
  const records=[...block[1].matchAll(new RegExp(`\\{\\s*id:\\s*'([a-z]+)'[^\\n]*?\\b${field}:\\s*\\[([^\\]]*)\\]`,'g'))].map(m=>({id:m[1],projects:[...m[2].matchAll(/'([a-z]+)'/g)].map(p=>p[1])}));
  if(!records.length||new Set(records.map(r=>r.id)).size!==records.length)throw Error(`Invalid ${kind} chapter declarations`);
  return records;
}
export function resolveLocalReference(source,href){
  if(!href||/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(href))return null;
  if(href.includes('\\'))throw Error(`Backslash in URL: ${href}`);
  const url=new URL(href,base+source);
  if(url.origin!==origin||!url.pathname.startsWith('/site/'))throw Error(`URL leaves repository site: ${href}`);
  const path=decodeURIComponent(url.pathname.slice(6));
  if(path.includes('\\')||path.split('/').some(s=>s==='..'||s==='.')||path.includes('\0'))throw Error(`Unsafe URL: ${href}`);
  return {path:path.endsWith('/')||!path?path+'index.html':path,fragment:decodeURIComponent(url.hash.slice(1))};
}
function exactFile(root,path){
  let dir=root;
  for(const name of path.split('/')){
    if(!name||!existsSync(dir)||!statSync(dir).isDirectory()||!readdirSync(dir).includes(name))return false;
    dir=resolve(dir,name);
  }
  return existsSync(dir)&&statSync(dir).isFile();
}
export async function auditNavigation(root,{strict=false}={}){
  const errors=[],pending=new Set(),checked=new Set();
  const html=read(root,'immersive/index.html'),world=read(root,'immersive/world.mjs');
  const records=chapterRecords(world,'immersive');
  const ids=records.map(r=>r.id);
  const fallback=attributes(html,'href').filter(h=>h.startsWith('../journey/#')).map(h=>h.split('#')[1]);
  if(JSON.stringify(fallback)!==JSON.stringify(ids))errors.push('Fallback chapter links do not match immersive chapter order.');
  const journeyPresent=exactFile(root,'journey/journey.mjs');
  let journeyIds=[];
  if(journeyPresent){
    const journey=read(root,'journey/journey.mjs');
    const jr=chapterRecords(journey,'journey');journeyIds=jr.map(r=>r.id);
    if(JSON.stringify(jr)!==JSON.stringify(records))errors.push('Reading and immersive chapter/project assignments differ. Apply or review the integration patches.');
  }else pending.add('journey/journey.mjs');
  function check(source,href){
    let target;
    try{target=resolveLocalReference(source,href);}catch(e){errors.push(`${source}: ${e.message}`);return;}
    if(!target)return;
    let {path,fragment}=target;
    if(!exactFile(root,path)&&exactFile(root,path+'/index.html'))path+='/index.html';
    const key=path+(fragment?'#'+fragment:'');
    if(checked.has(key))return;checked.add(key);
    if(!exactFile(root,path)){
      if(companionPages.has(path))pending.add(path);else errors.push(`Missing or case-mismatched target: ${source} → ${href}`);
      return;
    }
    if(fragment&&path.endsWith('.html')){
      const targetIds=attributes(read(root,path),'id');
      if(path==='journey/index.html')targetIds.push(...journeyIds);
      if(!targetIds.includes(fragment))errors.push(`Missing anchor: ${source} → ${href}`);
    }
  }
  for(const path of ['immersive/index.html','journey/index.html']){
    if(!exactFile(root,path)){pending.add(path);continue;}
    const markup=read(root,path);
    for(const attr of ['href','src'])for(const url of attributes(markup,attr))check(path,url);
  }
  // The runtime builds these links rather than declaring them in the HTML.
  for(const ref of ['../projects/opus/','../resume-site-only/','../home/#contact'])check('immersive/index.html',ref);
  if(exactFile(root,'resume/data/base.mjs')){
    const {profile}=await import(pathToFileURL(resolve(root,'resume/data/base.mjs')).href);
    for(const {projects} of records)for(const id of projects){
      const p=profile?.projects?.[id];
      if(!p){errors.push(`Missing profile project: ${id}`);continue;}
      if(!p.repo)errors.push(`Missing repository URL: ${id}`);
      if(p.image)check('immersive/index.html','../'+p.image);
    }
  }else pending.add('resume/data/base.mjs');
  if(strict&&pending.size)errors.push('Required navigation files are absent: '+[...pending].join(', '));
  return {ok:errors.length===0,checked:[...checked],chapters:ids,pending:[...pending],errors,externalChecked:false};
}
