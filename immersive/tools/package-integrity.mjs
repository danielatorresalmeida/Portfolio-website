// Validate the exact extracted distribution before integrating it. No network or Git writes.
import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const MANIFEST='PACKAGE-MANIFEST.json';
const rootDefault=resolve(dirname(fileURLToPath(import.meta.url)),'..','..');
const hash=b=>createHash('sha256').update(b).digest('hex');
function validPath(path){
  return typeof path==='string' && path.length>0 && path!==MANIFEST && path.split('/').every(p=>p && p!=='.' && p!=='..' && !/[\\:\x00-\x1f<>"|?*]|[. ]$/.test(p) && !/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(p));
}
function inventory(root){
  const files=[],seen=new Set();
  if(!lstatSync(root).isDirectory())throw Error('Package root must be a regular directory');
  function walk(dir,prefix=''){
    for(const name of readdirSync(dir).sort()){
      const path=prefix+name,full=join(dir,name),s=lstatSync(full);
      if(s.isSymbolicLink()||(!s.isDirectory()&&!s.isFile()))throw Error(`Unsupported package entry: ${path}`);
      if(path===MANIFEST){if(!s.isFile())throw Error('Manifest must be a regular file');continue;}
      if(!validPath(path))throw Error(`Unsafe package path: ${path}`);
      const key=path.normalize('NFC').toLowerCase();
      if(seen.has(key))throw Error(`Case/Unicode collision: ${path}`);seen.add(key);
      if(s.isDirectory())walk(full,path+'/');else{const b=readFileSync(full);files.push({path,bytes:b.length,sha256:hash(b)});}
    }
  }
  walk(root);return files.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
}
export function createManifest(root){return {format:1,algorithm:'SHA-256',files:inventory(root)};}
export function verifyPackage(root){
  const full=join(root,MANIFEST);
  if(!lstatSync(full).isFile())throw Error('Manifest must be a regular file');
  const manifest=JSON.parse(readFileSync(full,'utf8'));
  if(manifest.format!==1||manifest.algorithm!=='SHA-256'||!Array.isArray(manifest.files)||!manifest.files.length)throw Error('Invalid manifest format');
  const expected=new Map(),names=new Set();
  for(const entry of manifest.files){
    if(!entry||!validPath(entry.path)||!Number.isSafeInteger(entry.bytes)||entry.bytes<0||typeof entry.sha256!=='string'||!/^[a-f0-9]{64}$/.test(entry.sha256))throw Error('Invalid manifest entry');
    const key=entry.path.normalize('NFC').toLowerCase();if(names.has(key))throw Error('Duplicate/colliding manifest path');names.add(key);expected.set(entry.path,entry);
  }
  const actual=new Map(inventory(root).map(e=>[e.path,e]));
  const missing=[],changed=[],unexpected=[];
  for(const [path,e] of expected){const a=actual.get(path);if(!a)missing.push(path);else if(a.bytes!==e.bytes||a.sha256!==e.sha256)changed.push(path);}
  for(const path of actual.keys())if(!expected.has(path))unexpected.push(path);
  return {ok:!missing.length&&!changed.length&&!unexpected.length,expected:expected.size,actual:actual.size,missing,changed,unexpected};
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  try{
    const args=process.argv.slice(2);
    if(args.length)throw Error('Usage: node immersive/tools/package-integrity.mjs (run from an untouched extracted package)');
    const r=verifyPackage(rootDefault);console.log(JSON.stringify(r,null,2));process.exitCode=r.ok?0:1;
  }catch(e){console.error(e.message);process.exitCode=2;}
}
