// Read-only comparison before copying a cumulative package into a working tree.
import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, readdirSync, realpathSync } from 'node:fs';
import { dirname, join, resolve, relative, sep, isAbsolute } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { inspectPatches, patchNames, patchPaths } from './preflight.mjs';
const packageRoot=resolve(dirname(fileURLToPath(import.meta.url)),'..','..');
const slash=p=>p.split(sep).join('/');
const canonical=p=>p.normalize('NFC').toLowerCase();
const overlaps=(a,b)=>{a=canonical(a);b=canonical(b);return a===b||a.startsWith(b+'/')||b.startsWith(a+'/');};
function stat(p){try{return lstatSync(p)}catch(e){if(e.code==='ENOENT')return null;throw e;}}
function hash(p){return createHash('sha256').update(readFileSync(p)).digest('hex');}
function files(root,dir){
  const out=[];
  for(const name of readdirSync(dir).sort()){
    const p=join(dir,name),s=lstatSync(p);
    if(s.isSymbolicLink()||(!s.isDirectory()&&!s.isFile()))throw new Error(`Unsupported package entry: ${p}`);
    if(s.isDirectory())out.push(...files(root,p));else out.push(slash(relative(root,p)));
  }
  return out;
}
function safeTarget(root,rel){
  const parts=rel.split('/');let p=root;
  for(let i=0;i<parts.length;i++){
    const name=parts[i];
    // Check directory entries even on case-insensitive file systems.
    const matches=readdirSync(p).filter(n=>canonical(n)===canonical(name));
    if(matches.some(n=>n!==name))return {blocked:true,path:join(p,name),reason:'case-or-unicode-collision',matches};
    p=join(p,name);const s=stat(p);
    if(!s)return {path:join(root,...parts),exists:false};
    if(s.isSymbolicLink()||(i<parts.length-1?!s.isDirectory():!s.isFile()))return {blocked:true,path:p,reason:'unsupported-path-type'};
  }
  return {path:p,exists:true};
}
function git(root,args){
  const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!k.startsWith('GIT_')));
  // Avoid optional index refreshes during a read-only audit.
  const r=spawnSync('git',['--no-optional-locks',...args],{cwd:root,env,encoding:'utf8',maxBuffer:16*1024*1024,timeout:30000});
  if(r.status!==0)throw new Error((r.stderr||r.error?.message||'Git failed').trim());return r.stdout;
}
export function planIntegration(source,target){
  source=realpathSync(source);target=realpathSync(target);
  const nested=(a,b)=>{const r=relative(a,b);return !r||(!isAbsolute(r)&&r!=='..'&&!r.startsWith('..'+sep));};
  if(nested(source,target)||nested(target,source))throw new Error('Extract the package outside the target repository.');
  const gitRoot=realpathSync(git(target,['rev-parse','--show-toplevel']).trim());
  if(gitRoot!==target)throw new Error('Target must be the repository root.');
  const branch=git(target,['branch','--show-current']).trim()||'(detached HEAD)';
  const status=git(target,['status','--porcelain=v1','-z','--no-renames','--untracked-files=all','--ignored=matching']).split('\0').filter(Boolean).map(s=>({code:s.slice(0,2),path:s.slice(3).replace(/\/$/,'')}));
  const rows=[];
  for(const rel of files(source,join(source,'immersive'))){
    const current=safeTarget(target,rel),incoming=hash(join(source,rel));
    const dirty=status.filter(s=>overlaps(s.path,rel));
    const localStatus=dirty.map(s=>s.code).join(',');
    if(current.blocked){rows.push({path:rel,state:'blocked',incoming,localStatus,reason:current.reason,matches:current.matches});continue;}
    const existing=current.exists?hash(current.path):null;
    const state=existing===incoming?'identical':dirty.length?'local-review':existing?'replace-review':'new';
    rows.push({path:rel,state,incoming,existing,localStatus});
  }
  const patches=patchNames.map(n=>join(source,'patches',n));
  let patchSequence;
  try{
    const patchTargets=[...new Set(patches.flatMap(p=>patchPaths(readFileSync(p,'utf8'))))];
    const blocked=patchTargets.filter(p=>safeTarget(target,p).blocked);
    const localChanges=status.filter(s=>patchTargets.some(p=>overlaps(p,s.path)));
    patchSequence=blocked.length?{state:'blocked',paths:blocked}:inspectPatches(target,patches);
    // Applicability is not approval to overwrite local work.
    patchSequence.localChanges=localChanges;
    patchSequence.requiresLocalReview=localChanges.length>0;
  }catch(e){patchSequence={state:'error',detail:e.message};}
  const summary=Object.fromEntries(['identical','new','replace-review','local-review','blocked'].map(s=>[s,rows.filter(r=>r.state===s).length]));
  return {branch,expectedBranch:'feature/immersive-redesign-v2',branchMatches:branch==='feature/immersive-redesign-v2',summary,rows,patchSequence,automaticCopy:false,releaseReady:false};
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  const args=process.argv.slice(2);if(args.length!==2||args[0]!=='--target'){console.error('Usage: node integration-plan.mjs --target <repository-root>');process.exit(2);}
  try{const report=planIntegration(packageRoot,resolve(args[1]));console.log(JSON.stringify(report,null,2));if(!report.branchMatches||report.summary.blocked||report.summary['local-review']||report.patchSequence.requiresLocalReview||!['ready','applied'].includes(report.patchSequence.state))process.exitCode=1;}
  catch(e){console.error(e.message);process.exitCode=2;}
}
