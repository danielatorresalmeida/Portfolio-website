import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { profile as publicProfile, localize as publicLocalize } from '../../resume/data/public-projects.mjs';
import { injectAssetVersion } from './inject-asset-version.mjs';
import { validateLinksAndAssets } from '../validation/validate-links-assets.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const sha = p => createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const manifest = JSON.parse(fs.readFileSync(path.join(root,'scripts/deployment/public-files.json'),'utf8'));
const legacy = JSON.parse(fs.readFileSync(path.join(root,'scripts/deployment/legacy-images.json'),'utf8'));
function contained(base,p){const rel=path.relative(base,p);return rel===''||(!path.isAbsolute(rel)&&rel!=='..'&&!rel.startsWith('..'+path.sep));}
function safe(base,relative){
  if(typeof relative!=='string'||relative.split('/').some(s=>!s||s==='.'||s==='..'||/[\\:\0]/.test(s)))throw Error('Unsafe path: '+relative);
  const target=path.resolve(base,relative);if(!contained(base,target)||target===base)throw Error('Unsafe path: '+relative);
  let cur=base;for(const part of relative.split('/')){cur=path.join(cur,part);if(fs.lstatSync(cur,{throwIfNoEntry:false})?.isSymbolicLink())throw Error('Symlink forbidden: '+cur);}
  return target;
}
function deny(relative){return /(?:^|\/)resume\/data\/(?!public-projects\.mjs$)/i.test(relative)||/(^|\/)(?:\.git|\.github|\.vscode|node_modules|tests|tools|docs|scripts)(?:\/|$)/i.test(relative)||/\.(?:docx?|env|pem|key)$/i.test(relative)||/(^|\/)~\$/.test(relative)||relative==='assets/Colorido automático2736.pdf';}
function build(output,version){
  if(manifest.schema!==1||legacy.schema!==1)throw Error('Unsupported manifest schema');
  if(fs.existsSync(output)||contained(root,output))throw Error('Output must be a new directory outside the repository.');
  const parent=fs.realpathSync(path.dirname(output));if(contained(root,parent))throw Error('Output parent is inside the repository.');
  // Preflight every manifest path before creating the release.
  const entries=Object.entries(manifest.files);
  const keys=new Set();for(const [url,source] of entries){if(deny(url)||deny(source))throw Error('Private or development path in release: '+url);if(keys.has(url.toLowerCase()))throw Error('Case collision: '+url);keys.add(url.toLowerCase());const p=safe(root,source);if(!fs.statSync(p).isFile())throw Error('Missing public source: '+source);}
  // All current HTML routes must be intentionally represented in the allowlist.
  const walk=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()&&!['.git','node_modules','tests','tools','docs','scripts','.github','.vscode','vendor'].includes(e.name)?walk(path.join(dir,e.name)):e.isFile()&&e.name.endsWith('.html')?[path.relative(root,path.join(dir,e.name)).split(path.sep).join('/')]:[]);
  const pages=walk(root);for(const page of pages)if(manifest.files[page]!==page)throw Error('Unlisted HTML route: '+page);
  for(const g of legacy.groups){const p=safe(root,g.canonical);if(sha(p)!==g.sha256)throw Error('Legacy image changed: '+g.canonical);for(const url of g.originals)if(manifest.files[url]!==g.canonical)throw Error('Missing legacy alias: '+url);}
  fs.mkdirSync(output);
  try{
    for(const [url,source] of entries){const p=safe(output,url);fs.mkdirSync(path.dirname(p),{recursive:true});if(url==='resume/data/public-projects.mjs' && source===url){fs.writeFileSync(p,`// Generated public project data.\nexport const profile = ${JSON.stringify(publicProfile)};\nexport ${publicLocalize.toString()}\n`);}else{if(source==='resume/data/public-projects.mjs')throw Error('Public project module cannot be aliased');fs.copyFileSync(safe(root,source),p);}}
    // Optional pinned runtime is copied only from its explicitly verified installation.
    const mode=fs.readFileSync(path.join(root,'immersive/dependency-mode.mjs'),'utf8');
    if(/dependencyMode\s*=\s*['"]local['"]/.test(mode))throw Error('Local vendor mode needs a separately reviewed public manifest; no incomplete release will be produced.');
    if(version)injectAssetVersion(output,version);
    const result=validateLinksAndAssets(output);if(result.errors.length)throw Error(result.errors.join('\n'));
    if(result.checkedFiles!==pages.length)throw Error('HTML route count mismatch');
    for(const g of legacy.groups)for(const url of g.originals)if(sha(safe(output,url))!==g.sha256)throw Error('Alias byte mismatch: '+url);
    console.log(`Public release OK: ${entries.length} files, ${result.checkedFiles} HTML pages, ${legacy.groups.length} legacy image groups. Output: ${output}`);
  }catch(e){fs.rmSync(output,{recursive:true,force:true});throw e;}
}
const args=process.argv.slice(2);let out=null,version=null,check=false;
for(let i=0;i<args.length;i++){if(args[i]==='--check')check=true;else if(args[i]==='--output'&&args[i+1])out=path.resolve(args[++i]);else if(args[i]==='--version'&&args[i+1])version=args[++i];else throw Error('Invalid argument: '+args[i]);}
if(check&&out)throw Error('Choose --check or --output.');
if(check){const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'portfolio-public-check-'));try{build(path.join(tmp,'site'),version||'test-build');}finally{fs.rmSync(tmp,{recursive:true,force:true});}}
else{if(!out)throw Error('Use --check or --output PATH (outside repository).');build(out,version);}
