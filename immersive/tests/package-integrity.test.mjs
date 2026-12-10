import assert from 'node:assert/strict';
import { mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync,symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createManifest,verifyPackage } from '../tools/package-integrity.mjs';
const root=mkdtempSync(join(tmpdir(),'portfolio-integrity-'));
const file=p=>join(root,p),write=(p,data)=>writeFileSync(file(p),data);
const manifest=m=>write('PACKAGE-MANIFEST.json',JSON.stringify(m));
let count=0;const eq=(a,b)=>{assert.deepEqual(a,b);count++;},throws=(fn)=>{assert.throws(fn);count++;};
try{
  mkdirSync(file('immersive'));mkdirSync(file('patches'));
  write('immersive/world.mjs','export const x=1;\n');write('patches/01.patch','patch');write('README.md','guide');
  const m=createManifest(root);manifest(m);
  eq(m.files.length,3);eq(createManifest(root),m);eq(verifyPackage(root),{ok:true,expected:3,actual:3,missing:[],changed:[],unexpected:[]});
  write('immersive/world.mjs','export const x=2;\n');eq(verifyPackage(root).changed,['immersive/world.mjs']);eq(verifyPackage(root).ok,false);
  write('immersive/world.mjs','export const x=1;\n');rmSync(file('patches/01.patch'));eq(verifyPackage(root).missing,['patches/01.patch']);eq(verifyPackage(root).ok,false);
  write('patches/01.patch','patch');write('extra.txt','extra');eq(verifyPackage(root).unexpected,['extra.txt']);eq(verifyPackage(root).ok,false);rmSync(file('extra.txt'));
  const entry=m.files[0];for(const path of ['../x','a/../../x','/root','a\\b','C:/x','a//b','a/.','aux.txt','a.','a ','PACKAGE-MANIFEST.json']){manifest({...m,files:[{...entry,path}]});throws(()=>verifyPackage(root));}
  for(const e of [{...entry,bytes:-1},{...entry,bytes:0.5},{...entry,sha256:'bad'},null]){manifest({...m,files:[e]});throws(()=>verifyPackage(root));}
  manifest({...m,files:[entry,entry]});throws(()=>verifyPackage(root));
  manifest({...m,files:[entry,{...entry,path:entry.path.toUpperCase()}]});throws(()=>verifyPackage(root));
  manifest({...m,format:2});throws(()=>verifyPackage(root));manifest(m);
  if(process.platform!=='win32'){
    write('readme.md','collision');throws(()=>verifyPackage(root));rmSync(file('readme.md'));
    symlinkSync(file('README.md'),file('link'));throws(()=>verifyPackage(root));rmSync(file('link'));
    rmSync(file('PACKAGE-MANIFEST.json'));symlinkSync(file('README.md'),file('PACKAGE-MANIFEST.json'));throws(()=>verifyPackage(root));rmSync(file('PACKAGE-MANIFEST.json'));manifest(m);
  }
  eq(verifyPackage(root).ok,true);eq(readFileSync(file('README.md'),'utf8'),'guide');
  console.log(`Package integrity: ${count} checks passed.`);
}finally{rmSync(root,{recursive:true,force:true});}
