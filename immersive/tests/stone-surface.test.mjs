import assert from 'node:assert/strict';
import {STONE_SIZE,STONE_SPAN,stonePixels,stoneSample,stoneUV} from '../scene/stone-surface.mjs';
let samples=0;
for(const kind of ['foundation','pavers']){
 const pixels=stonePixels(kind);assert.equal(pixels.length,STONE_SIZE**2*4);assert.deepEqual(pixels,stonePixels(kind));
 let lo=255,hi=0;
 for(let i=0;i<pixels.length;i+=4){assert.equal(pixels[i],pixels[i+1]);assert.equal(pixels[i],pixels[i+2]);assert.equal(pixels[i+3],255);lo=Math.min(lo,pixels[i]);hi=Math.max(hi,pixels[i]);}
 assert.ok(lo>=200&&hi<=255&&hi>lo);
 for(let i=0;i<1000;i++){
  const u=(i*17%1024)/1024,v=(i*31%1024)/1024,a=stoneSample(kind,u,v);
  assert.equal(stoneSample(kind,u+1,v),a);assert.equal(stoneSample(kind,u,v-1),a);samples++;
 }
 console.log(`${kind}: luminance range ${lo}–${hi}`);
}
assert.ok(stoneSample('pavers',.25,0)<stoneSample('pavers',.25,.125));
assert.deepEqual(stoneUV(STONE_SPAN,0),[1,0]);assert.deepEqual(stoneUV(0,-STONE_SPAN),[0,-1]);
for(const size of [0,15,1025,NaN])assert.throws(()=>stonePixels('pavers',size),RangeError);
assert.throws(()=>stoneSample('bad',0,0),RangeError);
console.log(`Stone surfaces: ${samples} periodic samples; texture channels, joint, dimensions, and determinism checked.`);
