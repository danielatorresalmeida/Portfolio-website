import assert from 'node:assert/strict';
import {skyBodies,skyProjection} from '../sky/sky-bodies.mjs';
let count=0;
const check=(v,m)=>{assert.ok(v,m);count++;};
const base={actualDay:true,visualDay:true,moon:{illumination:.5},eclipse:{family:'none'},azimuth:1,elevation:.5};
const state=(sunAlt,moonAlt,extra={})=>skyBodies({...base,actualDay:sunAlt>=-.833,positions:{sun:{altitude:sunAlt,azimuth:120},moon:{altitude:moonAlt,azimuth:240}},...extra});
let s=state(40,25);
check(s.sun.visible&&s.moon.visible,'both above horizon');check(s.sun.azimuth!==s.moon.azimuth);check(s.sun.elevation!==s.moon.elevation);check(s.moon.opacity<s.sun.opacity,'daylight moon subdued');
check(state(40,-1).sun.visible&&!state(40,-1).moon.visible);
check(!state(-20,25,{visualDay:false}).sun.visible&&state(-20,25,{visualDay:false}).moon.visible);
check(!state(-20,-10).sun.visible&&!state(-20,-10).moon.visible);
check(state(-.8,20).sun.visible);check(!state(-1,20).sun.visible);
check(!state(40,20,{moon:{illumination:0}}).moon.visible,'new moon hidden');
check(!state(40,20,{eclipse:{family:'solar'}}).moon.visible,'no duplicate eclipse silhouette');
check(state(1,10,{eclipse:{family:'lunar'},moon:{illumination:1}}).moon.visible);
check(state(1,10,{eclipse:{family:'lunar'},moon:{illumination:1}}).sun.visible,'daytime lunar eclipse does not force sun off');
check(skyBodies(base).sun.visible&&!skyBodies(base).moon.visible,'approximate day fallback');
check(!skyBodies({...base,actualDay:false}).sun.visible&&skyBodies({...base,actualDay:false}).moon.visible,'approximate night fallback');
check(state(-20,-20,{actualDay:true,eclipse:{family:'solar',manual:true}}).sun.visible,'manual solar independent of location');
check(state(40,-20,{actualDay:false,eclipse:{family:'lunar',manual:true},moon:{illumination:0}}).moon.visible,'manual lunar independent of location and phase');
check(!state(40,-20,{actualDay:false,eclipse:{family:'lunar',manual:true}}).sun.visible);
check(state(25,.5).moon.opacity<state(25,4).moon.opacity,'fade at lunar horizon');
for(const angle of [0,.5,1.3,Math.PI,4,5.9,Math.PI*2])for(const w of [2,8,24])for(const h of [2,7,12]){
  const a=skyProjection(s.sun,angle,w,h),b=skyProjection(s.moon,angle,w,h);
  for(const p of [a,b]){check(Math.abs(p.x)<=w);check(p.y>0&&p.y<h);check(Number.isFinite(p.x+p.y));}
  check(Math.hypot((a.x-b.x)/w,(a.y-b.y)/h)>1e-6,'distinct positions for example pair');
  const q=skyProjection(s.sun,angle+Math.PI*2,w,h);check(Math.abs(a.x-q.x)<1e-9&&Math.abs(a.y-q.y)<1e-9,'seamless full rotation');
}
console.log(`PASS ${count} independent sky body state and projection assertions (simulated positions)`);
