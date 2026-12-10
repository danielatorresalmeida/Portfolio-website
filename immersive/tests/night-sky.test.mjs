import assert from 'node:assert/strict';
import {starField,planetVisibility,planets} from '../sky/night-sky.mjs';
let n=0;const eq=(a,b)=>{assert.deepEqual(a,b);n++;};
const stars=starField();eq(stars,starField());eq(stars.flat().length,240);eq(stars.every(g=>g.length>0),true);eq(stars.flat().every(s=>Math.abs(s.x)<=1&&Math.abs(s.y)<=1),true);
const positions=Object.fromEntries(planets.map(p=>[p.id,{altitude:30,azimuth:180}]));
eq(planetVisibility(positions,-20,'clear').length,5);eq(planetVisibility(positions,10,'clear'),[]);eq(planetVisibility(positions,-20,'fog'),[]);eq(planetVisibility(positions,-20,'clear','day'),[]);eq(planetVisibility({},-20,'clear'),[]);eq(planetVisibility(positions,-20,'partly').every(p=>p.opacity===.65),true);eq(planetVisibility({...positions,Mars:{altitude:-2,azimuth:100}},-20,'clear').length,4);
console.log(`Night sky: ${n} checks passed`);
