// Read-only release preflight. Does not publish, install, regenerate or apply patches to the repository.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, mkdtempSync, mkdirSync, copyFileSync, rmSync, lstatSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { pathToFileURL } from 'node:url';

const here=resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const patchNames=['01-percurso-musical.patch','02-projetos-e-galeria.patch','03-fichas-tecnicas-leitura.patch'];
const gitEnv=()=>Object.fromEntries(Object.entries(process.env).filter(([key])=>!key.startsWith('GIT_')));
function command(exe,args,cwd,timeout=120000){
  const r=spawnSync(exe,args,{cwd,encoding:'utf8',timeout,maxBuffer:8*1024*1024,env:gitEnv()});
  return {ok:r.status===0,output:[r.stdout,r.stderr,r.error?.message].filter(Boolean).join('\n').trim()};
}
export function patchPaths(source){
  const paths=[];
  for(const line of source.split(/\r?\n/)){
    if(!line.startsWith('diff --git '))continue;
    const m=/^diff --git a\/([A-Za-z0-9._/-]+) b\/([A-Za-z0-9._/-]+)$/.exec(line);
    if(!m||m[1]!==m[2]||m[1].split('/').some(s=>!s||s==='.'||s==='..')||m[1].startsWith('/'))throw new Error('Unsupported or unsafe patch path');
    paths.push(m[1]);
  }
  if(!paths.length)throw new Error('No supported file changes in patch');
  return [...new Set(paths)];
}
// Try complete sequences in a disposable copy, not the live working tree.
// A valid prefix means that any initial prefix of the patch sequence are already present.
export function inspectPatches(root,patchFiles){
  const paths=[...new Set(patchFiles.flatMap(p=>patchPaths(readFileSync(p,'utf8'))))];
  const missing=paths.filter(p=>!existsSync(resolve(root,p)));
  if(missing.length)return {state:'missing',missing};
  const trials=[];
  for(let prefix=patchFiles.length;prefix>=0;prefix--){
    const scratch=mkdtempSync(join(tmpdir(),'portfolio-patch-check-'));
    try{
      for(const path of paths){
        const source=resolve(root,path),target=resolve(scratch,path);
        if(!lstatSync(source).isFile())throw new Error(`Not a regular file: ${path}`);
        mkdirSync(dirname(target),{recursive:true});copyFileSync(source,target);
      }
      const init=command('git',['init','-q'],scratch);
      if(!init.ok)return {state:'error',detail:init.output};
      const attempt=(p,reverse=false)=>command('git',['-c','core.autocrlf=false','apply',...(reverse?['--reverse']:[]),p],scratch);
      let failed=null;
      for(let i=prefix-1;i>=0;i--){const result=attempt(patchFiles[i],true);if(!result.ok){failed=result.output;break;}}
      if(!failed)for(const p of patchFiles){const result=attempt(p);if(!result.ok){failed=result.output;break;}}
      if(!failed)return {state:prefix===patchFiles.length?'applied':'ready',applied:prefix,pending:patchFiles.length-prefix,paths};
      trials.push({prefix,detail:failed});
    }finally{rmSync(scratch,{recursive:true,force:true});}
  }
  return {state:'conflict',trials};
}
export function runPreflight({root=resolve(here,'..'),strict=false,vendor=false,patchDir=resolve(root,'patches')}={}){
  const dir=resolve(root,'immersive');
  const results=[];
  const add=(name,state,detail='')=>{results.push({name,state,detail});};
  const staticResult=command(process.execPath,[join(dir,'tools','verify-release.mjs'),...(strict?['--strict']:[]),...(vendor?['--vendor']:[])],root);
  add('Static release check',staticResult.ok?'pass':'fail',staticResult.output);
  const tests=readdirSync(join(dir,'tests')).filter(n=>n.endsWith('.test.mjs')).sort();
  for(const name of tests){const r=command(process.execPath,[join(dir,'tests',name)],root);add(name,r.ok?'pass':'fail',r.output);}
  if(!tests.length)add('Test discovery','fail','No test files found');
  const patches=patchNames.map(n=>resolve(patchDir,n));
  if(patches.every(p=>existsSync(p))){
    const formats=patches.map(p=>command('git',['apply','--stat',p],root));
    add('Patch syntax',formats.every(r=>r.ok)?'pass':'fail',formats.map(r=>r.output).join('\n'));
    if(formats.every(r=>r.ok)){
      try{const r=inspectPatches(root,patches);add('Patch sequence',r.state==='applied'?'pass':r.state==='ready'?(strict?'fail':'pending'):r.state==='missing'&&!strict?'pending':'fail',JSON.stringify(r));}catch(e){add('Patch sequence','fail',e.message);}
    }
  }else add('Patch sequence',strict?'fail':'pending','Patch files not found; supply --patch-dir with the extracted package patches folder.');
  if(strict){
    // Check generated files, without rewriting them. npm is intentionally not invoked automatically.
    for(const args of [['scripts/build/sync-home-route.mjs','--check'],['scripts/build/build-resumes.mjs','--check']]){
      if(!existsSync(resolve(root,args[0]))){add(args[0],'fail','Missing repository generator');continue;}
      const r=command(process.execPath,args,root);add(args[0],r.ok?'pass':'fail',r.output);
    }
    const r=command('git',['diff','--check'],root);add('Git whitespace check (working tree)',r.ok?'pass':'fail',r.output);
    const staged=command('git',['diff','--cached','--check'],root);add('Git whitespace check (staged)',staged.ok?'pass':'fail',staged.output);
  }else add('Complete repository / generated pages','pending','Run --strict in the integrated repository.');
  return {mode:strict?'strict':'package',results,ok:!results.some(r=>r.state==='fail'),releaseReady:false,manual:['Real WebGL and Astronomy Engine','Desktop/mobile keyboard, touch and performance','Network, permissions and privacy','Full repository npm test, accessibility, links and browser checks','Review and publish only after integration']};
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  const args=process.argv.slice(2);let patchDir;
  for(let i=0;i<args.length;i++){if(args[i]==='--patch-dir'){if(!args[i+1]||args[i+1].startsWith('--')){console.error('Missing --patch-dir path');process.exit(2);}patchDir=resolve(args[++i]);}else if(!['--strict','--vendor','--json'].includes(args[i])){console.error(`Unknown option ${args[i]}`);process.exit(2);}}
  const report=runPreflight({strict:args.includes('--strict'),vendor:args.includes('--vendor'),patchDir});
  if(args.includes('--json'))console.log(JSON.stringify(report,null,2));
  else{for(const r of report.results){console.log(`${r.state.toUpperCase()} ${r.name}`);if(r.state!=='pass'&&r.detail)console.log(r.detail);}
    console.log(`\n${report.results.filter(r=>r.state==='pass').length} passed, ${report.results.filter(r=>r.state==='fail').length} failed, ${report.results.filter(r=>r.state==='pending').length} pending. Manual acceptance still required.`);}
  process.exitCode=report.ok?0:1;
}
