import assert from 'node:assert/strict';
import {COMPASS_INNER,COMPASS_OUTER,COMPASS_SIZE,directionFromAzimuth,compassPoint,compassLabels,paintCompass} from '../scene/compass.mjs';
let tests=0;
function check(condition,message){assert.ok(condition,message);tests++;}
function near(a,b){return Math.abs(a-b)<1e-9;}
const axes=[[0,0,1],[1,0,0],[0,0,-1],[-1,0,0]];
for(let i=0;i<4;i++){
    const a=i*Math.PI/2, d=directionFromAzimuth(a);
    check(d.every((v,k)=>near(v,axes[i][k])),`cardinal ${i}`);
    const p=compassPoint(a,100);
    check(near(p[0],COMPASS_SIZE/2+100*d[0])&&near(p[1],COMPASS_SIZE/2+100*d[2]),'texture / world alignment');
}
for(let a=0;a<360;a+=5)for(let h=-90;h<=90;h+=15){
    const r=a*Math.PI/180,t=h*Math.PI/180,d=directionFromAzimuth(r,t);
    check(near(Math.hypot(...d),1),'unit direction');
    check(near(d[1],Math.sin(t)),'altitude');
    if(Math.abs(h)<90)check(near(Math.sin(Math.atan2(d[0],d[2])),Math.sin(r))&&near(Math.cos(Math.atan2(d[0],d[2])),Math.cos(r)),'azimuth');
}
check(COMPASS_INNER>2.12,'clears logo medallion');
check(COMPASS_OUTER+.018<3.6,'clears path lamps');
check(compassLabels('pt-PT').join('')==='NESO','Portuguese labels');
check(compassLabels('en').join('')==='NESW','English labels');
// Canvas API contract, no real rasteriser required for this unit test.
for(const lang of ['en','pt-PT']){
    const labels=[]; const methods=['save','restore','clearRect','beginPath','arc','stroke','fillRect','moveTo','lineTo','closePath','fill'];
    const ctx=Object.fromEntries(methods.map(m=>[m,()=>{}]));
    ctx.createRadialGradient=()=>({addColorStop(){}});
    ctx.fillText=(label,x,y)=>{labels.push(label);check(Number.isFinite(x)&&Number.isFinite(y),'finite label position');};
    paintCompass(ctx,lang);
    check(labels.join('')===compassLabels(lang).join(''),'painted language');
}
console.log(`Compass: ${tests} checks passed`);
