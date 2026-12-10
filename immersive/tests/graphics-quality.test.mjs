import assert from 'node:assert/strict';
import {qualityMode,renderRatio,createQualityController} from '../scene/graphics-quality.mjs';
let count=0;function check(x){assert.ok(x);count++;}function equal(a,b){assert.equal(a,b);count++;}
for(const v of ['auto','low','balanced','high'])equal(qualityMode(v),v);
for(const v of [null,undefined,'bad','constructor',{},''])equal(qualityMode(v),'auto');
for(const w of [320,390,768,1440,1920,3840,7680])for(const h of [320,720,1080,2160])for(const dpr of [.75,1,1.5,2,3,4]){
    const high=renderRatio('high',w,h,dpr),balanced=renderRatio('balanced',w,h,dpr),low=renderRatio('low',w,h,dpr);
    check(high>=balanced&&balanced>=low&&low>0);
    for(const [ratio,cap,budget] of [[high,1.5,3e6],[balanced,1,1.5e6],[low,.75,9e5]]){
        check(ratio<=Math.min(dpr,cap));check(w*h*ratio*ratio<=budget+1e-6);check(w*ratio<=4096+1e-8&&h*ratio<=4096+1e-8);
    }
}
equal(renderRatio('high',0,1080,1),1);
let now=0;const ctl=createQualityController();
function frames(n,interval,cost=4,continuous=true){let changes=0;for(let i=0;i<n;i++){now+=interval;if(ctl.sample(now,interval,cost,continuous))changes++;}return changes;}
equal(ctl.tier,'high');equal(frames(100,100,2,false),0);equal(frames(23,33),0);equal(frames(1,33),1);equal(ctl.tier,'balanced');
equal(frames(100,33),0);now+=8000;equal(frames(24,33),1);equal(ctl.tier,'low');
now+=8000;equal(frames(71,16),0);equal(frames(1,16),1);equal(ctl.tier,'balanced');
now+=8000;equal(frames(24,16),0);ctl.reset();equal(frames(71,16),0);equal(frames(1,16),1);equal(ctl.tier,'high');
ctl.select('low',now);equal(frames(1000,16),0);equal(ctl.tier,'low');ctl.select('auto',now);equal(ctl.tier,'high');now+=8000;
equal(frames(23,33),0);equal(frames(1,400),0);equal(frames(23,33),0);equal(frames(1,33),1);equal(ctl.tier,'balanced');
now+=8000;equal(frames(24,16,30),1);equal(ctl.tier,'low');
console.log(`Graphics quality: ${count} checks passed (pixel budgets, manual modes, idle, cooldown and hysteresis).`);
