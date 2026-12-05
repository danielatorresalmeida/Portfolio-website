import { dependencyMode } from './dependency-mode.mjs';
export const VENDOR_DIR = 'vendor/pinned-180-2119';
export const dependencies = Object.freeze({
    three: Object.freeze({ name:'three', version:'0.180.0', local:'three/three.module.js', cdn:'https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js' }),
    astronomy: Object.freeze({ name:'astronomy-engine', version:'2.1.19', local:'astronomy/astronomy.js', cdn:'https://cdn.jsdelivr.net/npm/astronomy-engine@2.1.19/esm/astronomy.js' })
});
export function dependencyURL(id, mode=dependencyMode){
    if(!Object.hasOwn(dependencies,id))throw new Error(`Unknown runtime dependency: ${id}`);
    if(mode==='cdn')return dependencies[id].cdn;
    if(mode==='local')return new URL(`./${VENDOR_DIR}/${dependencies[id].local}`,import.meta.url).href;
    throw new Error(`Invalid dependency mode: ${mode}`);
}
// Do not silently contact a CDN if a local installation fails.
export function loadDependency(id, {mode=dependencyMode, importer=url=>import(url)}={}){
    return importer(dependencyURL(id,mode));
}
