import assert from 'node:assert/strict';
import {brightStars,asterismPaths,stellarVisibility} from '../sky/stellar-catalogue.mjs';
import {skyProjection} from '../sky/sky-bodies.mjs';
const stars=brightStars.map((s,i)=>({...s,altitude:25,azimuth:i*19}));
const visible=stellarVisibility(stars,-20,'clear','auto');let count=0;
for(let angle=0;angle<2*Math.PI;angle+=.17){const paths=asterismPaths(visible,s=>skyProjection(s,angle,12,9));assert.equal(paths.length,3);for(const path of paths){assert.equal(path.points.length,path.id==='orion-belt'?3:4);if(path.id!=='orion-belt')assert.deepEqual(path.points[0],path.points[3]);else assert.notDeepEqual(path.points[0],path.points[2]);assert.ok(path.opacity>0&&path.opacity<=.34);assert.ok(path.points.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)));count++;}}
assert.equal(asterismPaths(visible.filter(s=>s.id!=='Vega'),s=>skyProjection(s,0,12,9)).length,2);
assert.equal(asterismPaths(stellarVisibility(stars,10,'clear','auto'),()=>({x:1,y:1})).length,0);
assert.equal(asterismPaths(stellarVisibility(stars,-20,'rain','auto'),()=>({x:1,y:1})).length,0);
assert.equal(asterismPaths(visible,()=>({x:NaN,y:1})).length,0);
console.log(`Asterism paths: ${count} projected patterns and visibility checks passed.`);
