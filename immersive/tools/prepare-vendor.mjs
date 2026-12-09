// Run from the repository root: node immersive/tools/prepare-vendor.mjs
// Installs pinned npm packages in a disposable directory; never modifies root package.json.
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { dependencies, VENDOR_DIR } from '../runtime-dependencies.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const target=join(root,VENDOR_DIR);
const registry='https://registry.npmjs.org/';
const packageVersions=Object.fromEntries(Object.values(dependencies).map(d=>[d.name,d.version]));
export const vendorFiles=Object.freeze(['three/three.module.js','three/three.core.js','three/LICENSE','astronomy/astronomy.js','package.json','npm-lock.json']);
const hash=path=>createHash('sha256').update(readFileSync(path)).digest('hex');
export function createManifest(dir){
    return {schema:1,packages:packageVersions,files:Object.fromEntries(vendorFiles.map(file=>[file,hash(join(dir,file))]))};
}
export function verifyManifest(dir){
    const manifest=JSON.parse(readFileSync(join(dir,'manifest.json'),'utf8'));
    if(manifest.schema!==1 || Object.keys(manifest.packages??{}).length!==Object.keys(packageVersions).length || Object.entries(packageVersions).some(([n,v])=>manifest.packages[n]!==v))throw Error('Unexpected package versions in vendor manifest');
    if(Object.keys(manifest.files??{}).length!==vendorFiles.length)throw Error('Unexpected vendor file list');
    for(const file of vendorFiles){if(!Object.hasOwn(manifest.files,file)||hash(join(dir,file))!==manifest.files[file])throw Error(`Vendor integrity mismatch: ${file}`);}
    return manifest;
}
function setMode(mode){
    const config=join(root,'dependency-mode.mjs'),temp=config+'.tmp';
    writeFileSync(temp,`// Managed by prepare-vendor.mjs.\nexport const dependencyMode = '${mode}';\n`);
    renameSync(temp,config);
}
async function smoke(dir){
    const T=await import(pathToFileURL(join(dir,'three/three.module.js')).href);
    if(T.REVISION!=='180'||typeof T.WebGLRenderer!=='function'||typeof T.Scene!=='function')throw Error('Unexpected Three.js module');
    const A=await import(pathToFileURL(join(dir,'astronomy/astronomy.js')).href);
    for(const f of ['Observer','Equator','Horizon','MoonPhase','SearchLocalSolarEclipse','SearchLunarEclipse','Seasons'])if(typeof A[f]!=='function')throw Error(`Missing Astronomy Engine export: ${f}`);
    const date=new Date('2026-12-04T12:00:00Z'),observer=new A.Observer(38.7,-9.1,0),eq=A.Equator('Sun',date,observer,true,true),hor=A.Horizon(date,observer,eq.ra,eq.dec,'normal');
    if(!Number.isFinite(hor.altitude)||!Number.isFinite(A.MoonPhase(date))||!A.Seasons(2026).dec_solstice?.date)throw Error('Astronomy smoke test failed');
}
function copyPinnedPackages(temp,stage){
    for(const [name,version] of Object.entries(packageVersions)){
        const p=JSON.parse(readFileSync(join(temp,'node_modules',name,'package.json'),'utf8'));
        if(p.name!==name||p.version!==version)throw Error(`Unexpected installed version: ${name}`);
    }
    const lock=JSON.parse(readFileSync(join(temp,'package-lock.json'),'utf8'));
    for(const [name,version] of Object.entries(packageVersions)){
        const p=lock.packages?.['node_modules/'+name];
        if(p?.version!==version||!p.integrity?.startsWith('sha512-')||p.resolved!==`${registry}${name}/-/${name}-${version}.tgz`)throw Error(`Unexpected npm package provenance: ${name}`);
    }
    mkdirSync(join(stage,'three'),{recursive:true});mkdirSync(join(stage,'astronomy'),{recursive:true});
    const paths={'three/three.module.js':'three/build/three.module.js','three/three.core.js':'three/build/three.core.js','three/LICENSE':'three/LICENSE','astronomy/astronomy.js':'astronomy-engine/esm/astronomy.js'};
    for(const [dest,src] of Object.entries(paths))copyFileSync(join(temp,'node_modules',src),join(stage,dest));
    // Astronomy Engine's published ESM contains its license notice; keep source intact.
    if(!/Permission is hereby granted/i.test(readFileSync(join(stage,'astronomy/astronomy.js'),'utf8')))throw Error('Astronomy Engine license notice missing; inspect upstream package before redistribution');
    writeFileSync(join(stage,'package.json'),JSON.stringify({private:true,type:'module'},null,2)+'\n');
    copyFileSync(join(temp,'package-lock.json'),join(stage,'npm-lock.json'));
    writeFileSync(join(stage,'manifest.json'),JSON.stringify(createManifest(stage),null,2)+'\n');
}
async function main(args){
    if(args.length>1||args.length===1&&!['--verify','--cdn'].includes(args[0]))throw Error('Usage: node immersive/tools/prepare-vendor.mjs [--verify|--cdn]');
    if(args[0]==='--cdn'){setMode('cdn');console.log('CDN mode selected; local files were not deleted.');return;}
    if(args[0]==='--verify'||existsSync(target)){
        verifyManifest(target);await smoke(target);
        if(args[0]!=='--verify')setMode('local');
        console.log('Pinned local dependencies verified (hashes and API smoke tests).');return;
    }
    const temp=mkdtempSync(join(tmpdir(),'portfolio-npm-'));
    mkdirSync(dirname(target),{recursive:true});
    const stage=mkdtempSync(join(dirname(target),'.stage-'));
    try{
        writeFileSync(join(temp,'package.json'),JSON.stringify({name:'portfolio-vendor-setup',version:'1.0.0',private:true,dependencies:packageVersions}));
        const command=process.platform==='win32'?'npm.cmd':'npm';
        const result=spawnSync(command,['install','--ignore-scripts','--no-audit','--no-fund','--package-lock','--registry='+registry,'--fetch-retries=0','--fetch-timeout=20000'],{cwd:temp,stdio:'inherit',shell:process.platform==='win32'});
        if(result.status!==0)throw Error('npm installation failed; dependency mode unchanged');
        copyPinnedPackages(temp,stage);verifyManifest(stage);await smoke(stage);
        renameSync(stage,target);setMode('local');
        console.log('Pinned dependencies installed and verified. Local mode selected.');
    }finally{rmSync(temp,{recursive:true,force:true});rmSync(stage,{recursive:true,force:true});}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))main(process.argv.slice(2)).catch(error=>{console.error(error.message);process.exitCode=1;});
