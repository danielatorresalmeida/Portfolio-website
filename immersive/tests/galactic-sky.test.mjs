import assert from 'node:assert/strict';
import {galacticToEquatorial,galacticAt,galacticOpacity,GALACTIC_SAMPLES} from '../sky/galactic-sky.mjs';
import {skyProjection} from '../sky/sky-bodies.mjs';
const near=(a,b,tol=.001)=>assert.ok(Math.abs(a-b)<tol,`${a} vs ${b}`);
const center=galacticToEquatorial(0,0);near(center.ra*15,266.4051);near(center.dec,-28.9362);
const pole=galacticToEquatorial(0,90);near(pole.ra*15,192.85948);near(pole.dec,27.12825);
assert.equal(galacticToEquatorial(0,91),null);assert.equal(galacticToEquatorial(NaN,0),null);
let count=0;
for(const lat of [-90,-60,-38,0,38,60,90])for(const lon of [-180,-9,0,151,180])for(const hour of [0,6,12,18]){
 const date=new Date(Date.UTC(2026,11,4,hour)),loc={latitude:lat,longitude:lon};
 const band=galacticAt(date,loc);assert.ok(band.length>0&&band.length<GALACTIC_SAMPLES);
 assert.deepEqual(band,galacticAt(date,loc));
 for(const body of band){const p=skyProjection(body,hour,12,9);assert.ok(body.elevation>0&&body.elevation<=Math.PI/2&&body.intensity>=0&&body.intensity<=1);assert.ok(Number.isFinite(p.x)&&Number.isFinite(p.y));count++;}
}
assert.deepEqual(galacticAt(new Date(),null),[]);
const clear={sunAltitude:-20,moonAltitude:-5,moonIllumination:1,weather:'clear',mode:'auto'};
const base=galacticOpacity(clear);assert.ok(base>0);
for(const weather of ['rain','snow','storm','fog','overcast'])assert.equal(galacticOpacity({...clear,weather}),0);
assert.equal(galacticOpacity({...clear,sunAltitude:-10}),0);assert.equal(galacticOpacity({...clear,mode:'day'}),0);assert.equal(galacticOpacity({...clear,manual:true}),0);assert.equal(galacticOpacity({...clear,sunAltitude:undefined}),0);
assert.ok(galacticOpacity({...clear,moonAltitude:40})<base);assert.ok(galacticOpacity({...clear,weather:'partly'})<base);assert.equal(galacticOpacity({...clear,moonAltitude:40,moonIllumination:0}),base);
console.log(`Galactic sky: ${count} visible samples checked; reference directions, weather, daylight, moonlight and determinism passed.`);
