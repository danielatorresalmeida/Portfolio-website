import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { dependencyURL, dependencies, loadDependency, VENDOR_DIR } from '../runtime-dependencies.mjs';
import { createManifest, verifyManifest, vendorFiles } from '../tools/prepare-vendor.mjs';
let count=0;
const check=(fn)=>{fn();count++;};
for(const id of Object.keys(dependencies)){
    const cdn=dependencyURL(id,'cdn'),local=dependencyURL(id,'local');
    check(()=>assert.equal(cdn,dependencies[id].cdn));
    check(()=>assert.ok(local.endsWith(VENDOR_DIR+'/'+dependencies[id].local)));
    check(()=>assert.equal(new URL(local).protocol,'file:'));
    for(const mode of ['local','cdn']){
        const calls=[];
        const result=await loadDependency(id,{mode,importer:async url=>{calls.push(url);return {ok:true};}});
        check(()=>assert.deepEqual(calls,[dependencyURL(id,mode)]));
        check(()=>assert.deepEqual(result,{ok:true}));
        let attempts=0;
        await assert.rejects(loadDependency(id,{mode,importer:async()=>{attempts++;throw Error('load failed');}}),/load failed/);count++;
        check(()=>assert.equal(attempts,1));
    }
}
check(()=>assert.throws(()=>dependencyURL('unknown','cdn'),/Unknown/));
check(()=>assert.throws(()=>dependencyURL('three','invalid'),/Invalid/));
const dir=mkdtempSync(join(tmpdir(),'vendor-manifest-test-'));
try{
    for(const file of vendorFiles){mkdirSync(dirname(join(dir,file)),{recursive:true});writeFileSync(join(dir,file),`fixture: ${file}`);}
    const manifest=createManifest(dir),path=join(dir,'manifest.json');
    const save=m=>writeFileSync(path,JSON.stringify(m));save(manifest);
    check(()=>assert.deepEqual(verifyManifest(dir),manifest));
    for(const file of vendorFiles){
        const p=join(dir,file),original=readFileSync(p);writeFileSync(p,'tampered');
        check(()=>assert.throws(()=>verifyManifest(dir),/integrity mismatch/));
        rmSync(p);check(()=>assert.throws(()=>verifyManifest(dir),/ENOENT/));writeFileSync(p,original);
    }
    for(const edit of [m=>m.schema=2,m=>m.packages.three='0.181.0',m=>delete m.files['three/LICENSE'],m=>m.files.extra='fake',m=>m.packages.extra='0']){
        const copy=structuredClone(manifest);edit(copy);save(copy);check(()=>assert.throws(()=>verifyManifest(dir)));
    }
    save(manifest);check(()=>assert.deepEqual(verifyManifest(dir),manifest));
}finally{rmSync(dir,{recursive:true,force:true});}
console.log(`Runtime dependencies: ${count} checks passed (mock imports and temporary file fixtures; actual npm packages not included).`);
