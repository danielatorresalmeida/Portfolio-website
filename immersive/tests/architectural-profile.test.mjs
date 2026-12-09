import assert from 'node:assert/strict';
import {plinthProfile} from '../scene/architectural-profile.mjs';
let samples=0;
for(const radius of [.01,2.45,10.6])for(const height of [.001,.08,.35,.42])for(const bevel of [.001,.015,.075,10]){
 const p=plinthProfile(radius,height,bevel);assert.deepEqual(p[0],[0,-height/2]);assert.deepEqual(p.at(-1),[0,height/2]);assert.ok(p.every(([r,y])=>r>=0&&r<=radius+1e-12&&Math.abs(y)<=height/2+1e-12));assert.ok(p.every((v,i)=>!i||v[1]>=p[i-1][1]-1e-12));assert.ok(Math.abs(Math.max(...p.map(v=>v[0]))-radius)<1e-12);samples++;
}
for(const args of [[0,1,.1],[1,0,.1],[1,1,0],[1,1,NaN],[1,1,.1,1]])assert.throws(()=>plinthProfile(...args),RangeError);
console.log(`Rounded plinth: ${samples} profiles and invalid input checks passed.`);
