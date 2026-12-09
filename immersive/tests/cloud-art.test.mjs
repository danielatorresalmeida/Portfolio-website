import assert from 'node:assert/strict';
import {cloudField,cloudPixels} from '../scene/cloud-art.mjs';
let count=0; const ok=(x,m)=>{assert.ok(x,m);count++;};
for(const kind of ['clear','fog','partly','cloudy','rain','storm','snow']){
 const f=cloudField(kind,128,64),other=cloudField(kind,128,64);
 ok(f.alpha.length===8192);ok(f.alpha.every((v,i)=>v===other.alpha[i]));
 ok(f.alpha.every(v=>Number.isFinite(v)&&v>=0&&v<=1));
 const d=cloudPixels(kind,f,1),n=cloudPixels(kind,f,0),tw=cloudPixels(kind,f,.5,.9);
 ok(d.length===32768);ok(d.every((v,i)=>i%4!==3||v>=n[i]));
 if(kind==='clear'||kind==='fog'){ok(d.every(v=>v===0));continue;}
 ok(f.alpha.some(v=>v>.3));ok(f.alpha.some(v=>v===0));
 ok(n.some((v,i)=>i%4!==3&&v<d[i]));ok(tw.some((v,i)=>v!==d[i]));
 // The horizontal periodic seam must be no more abrupt than an ordinary adjacent column.
 let seam=0,steps=0;for(let y=0;y<f.height;y++){seam+=Math.abs(f.alpha[y*f.width]-f.alpha[y*f.width+f.width-1]);for(let x=1;x<f.width;x++)steps+=Math.abs(f.alpha[y*f.width+x]-f.alpha[y*f.width+x-1]);}
 ok(seam/f.height<.065,kind+' seam');ok(steps>0);
}
console.log(`Cloud art: ${count} checks passed`);
