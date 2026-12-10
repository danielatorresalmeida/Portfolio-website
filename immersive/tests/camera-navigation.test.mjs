import assert from 'node:assert/strict';
import { moveView, screenOffset, clampZoom, CAMERA_HEIGHT, CAMERA_DISTANCE, PAN_LIMIT, pointerGesture, navigationMode, twistDelta } from '../core/camera-navigation.mjs';
let count = 0;
function near(a,b) { assert.ok(Math.abs(a-b)<1e-9, `${a} != ${b}`); count++; }
function project(x,z,view) {
    const dx=x-view.x, dz=z-view.z, c=Math.cos(view.angle), s=Math.sin(view.angle);
    return {x:(c*dx-s*dz)*view.zoom, y:(-s*dx-c*dz)*CAMERA_HEIGHT/Math.hypot(CAMERA_HEIGHT,CAMERA_DISTANCE)*view.zoom};
}
for(const angle of [0,.65,Math.PI/2,Math.PI,4,5.9]) for(const zoom of [1.25,2.4,5,9]) for(const factor of [.75,1,1.3,1.8]) for(const [w,h] of [[25.4,25.4],[45,25.4],[25.4,45]]) {
    const v={x:1,z:-2,angle,zoom}; const p=project(3,-1,v);
    if(Math.abs(p.x)>w/2||Math.abs(p.y)>h/2)continue;
    for (const shift of [{x:0,y:0},{x:1,y:-.5}]) {
        const after={x:p.x+shift.x,y:p.y+shift.y};
        const next={...v,...moveView(v,p,after,factor)};
        const q=project(3,-1,next); near(q.x,after.x); near(q.y,after.y);
    }
}
// Limit behaviour must not translate the camera when scrolling at the limit.
for(const zoom of [.45,10]) {
    const v={x:2,z:3,zoom,angle:1}; const point={x:8,y:5};
    const next=moveView(v,point,point,zoom===10?2:.1);
    near(next.x,v.x); near(next.z,v.z); near(next.zoom,zoom);
}
const bounded=moveView({x:17,z:0,zoom:1,angle:0},{x:1000,y:1000},{x:0,y:0});
assert.equal(bounded.x,PAN_LIMIT); assert.equal(bounded.z,-PAN_LIMIT); count+=2;
const r={left:100,top:200,width:800,height:400};
assert.deepEqual(screenOffset(500,400,r,40,20),{x:0,y:0});
assert.deepEqual(screenOffset(100,200,r,40,20),{x:-20,y:10});
assert.equal(screenOffset(0,0,{width:0,height:1},40,20),null); count+=3;
assert.equal(clampZoom(.1),.45); assert.equal(clampZoom(20),10); count+=2;
// Mouse and touch routing: middle/right clicks never activate projects.
for (const [type,button,shift,expected] of [
    ['mouse',0,false,{pan:true,pick:true}],
    ['mouse',1,false,{pan:true,pick:false}],
    ['mouse',2,false,{pan:false,pick:false}],
    ['mouse',0,true,{pan:false,pick:false}],
    ['mouse',1,true,{pan:true,pick:false}],
    ['mouse',2,true,{pan:false,pick:false}],
    ['mouse',3,false,null],
    ['mouse',4,false,null],
    ['touch',0,false,{pan:true,pick:true}],
    ['pen',0,false,{pan:true,pick:true}]
]) { assert.deepEqual(pointerGesture(type,button,shift),expected); count++; }
for (const [type,button,shift,expected] of [
    ['mouse',0,false,{pan:false,pick:true}],
    ['mouse',0,true,{pan:true,pick:false}],
    ['mouse',1,false,{pan:true,pick:false}],
    ['mouse',2,false,{pan:true,pick:false}],
    ['touch',0,false,{pan:false,pick:true}],
    ['pen',0,false,{pan:false,pick:true}],
    ['mouse',3,false,null]
]) { assert.deepEqual(pointerGesture(type,button,shift,'orbit'),expected); count++; }
assert.equal(navigationMode(null),'pan'); assert.equal(navigationMode('orbit'),'orbit'); assert.equal(navigationMode('bad'),'pan'); count+=3;
near(twistDelta(50,0,0,50),Math.PI/2); near(twistDelta(0,50,50,0),-Math.PI/2);
near(twistDelta(50,0,100,0),0); near(twistDelta(1,1,1,2),0);
near(twistDelta(-50,.001,-50,-.001),2*Math.atan(.001/50));
console.log(`PASS ${count} navigation assertions (orthographic geometry, pan, zoom limits and screen coordinates)`);
