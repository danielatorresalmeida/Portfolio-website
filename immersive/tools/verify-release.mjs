import { auditNavigation } from './navigation-audit.mjs';
import { dependencyMode } from '../dependency-mode.mjs';
import { DEVFLOW_SHOTS, screenshotURL } from '../project-gallery.mjs';
// Run from anywhere: node immersive/tools/verify-release.mjs --strict
// Static checks only; browser testing and remote deployment verification remain necessary.
import {readFileSync,existsSync,readdirSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const strict=process.argv.includes('--strict');
const requireVendor=process.argv.includes('--vendor');
const js=readFileSync(resolve(root,'world.mjs'),'utf8'),html=readFileSync(resolve(root,'index.html'),'utf8');
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
const errors=[],missing=[],notes=[];
const check=(condition,message)=>{if(!condition)errors.push(message);};
check(new Set(ids).size===ids.length,'Duplicate HTML IDs');
for(const [,id] of js.matchAll(/\$\(['"]([^'"]+)['"]\)/g))check(ids.includes(id),`Missing HTML id: ${id}`);
for(const [,value] of html.matchAll(/\b(?:for|aria-controls|aria-labelledby|aria-describedby)="([^"]+)"/g))for(const id of value.split(/\s+/))check(ids.includes(id),`Unresolved HTML reference: ${id}`);
const companions=new Set(['../resume/data/base.mjs','./exhibits/playables.mjs','./exhibits/interface-lab.mjs','./exhibits/task-lab.mjs','./exhibits/api-lab.mjs']);
for(const [,ref] of js.matchAll(/\bfrom\s+['"](\.[^'"]+)['"]/g))if(!existsSync(resolve(root,ref))){if(companions.has(ref))missing.push(ref);else errors.push(`Missing module: ${ref}`);}
for(const [id] of DEVFLOW_SHOTS){const file=fileURLToPath(screenshotURL(id));check(existsSync(file),`Missing screenshot: ${id}`);if(existsSync(file)){const b=readFileSync(file);check(b.subarray(0,4).toString()==='RIFF'&&b.subarray(8,12).toString()==='WEBP',`Invalid WebP signature: ${id}`);}}
check(existsSync(resolve(root,'world.css')),'Missing stylesheet');
check(existsSync(resolve(root,'project-gallery.css')),'Missing shared gallery stylesheet');
check(existsSync(resolve(root,'assets/web-client-mark.svg')),'Missing Web Client technology emblem');
for(const name of ['.','core','sky','scene','exhibits','tests','tools'].flatMap(dir=>readdirSync(resolve(root,dir)).filter(n=>n.endsWith('.mjs')).map(n=>dir+'/'+n))){const r=spawnSync(process.execPath,['--check',resolve(root,name)],{encoding:'utf8'});check(r.status===0,`Syntax error in ${name}: ${r.stderr||r.error||''}`);}
if(dependencyMode==='local'||requireVendor){
    check(dependencyMode==='local','Local dependency mode is not selected. Run prepare-vendor.mjs.');
    const vendor=spawnSync(process.execPath,[resolve(root,'tools','prepare-vendor.mjs'),'--verify'],{encoding:'utf8'});
    check(vendor.status===0,`Local dependency verification failed: ${vendor.stderr||vendor.error||''}`);
}
if(missing.length){console.log('Companion repository files not present: '+missing.join(', '));if(strict)errors.push('Install this package into the complete existing repository.');}
try {
    const navigation=await auditNavigation(resolve(root,'..'),{strict});
    errors.push(...navigation.errors);
    console.log(`Navigation: ${navigation.checked.length} local destinations inspected; ${navigation.chapters.length} chapters; ${navigation.pending.length} companion files pending. External links not contacted.`);
} catch(e) { errors.push(`Navigation audit: ${e.message}`); }
console.log(`HTML IDs checked: ${ids.length}; local module syntax and DevFlow assets checked.`);
if(errors.length){console.error(errors.join('\n'));process.exitCode=1;}else console.log(`Static release check passed${missing.length?' (package-only; companion files still required)':''}.`);
