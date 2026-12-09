import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createWorldLifetime} from '../core/world-lifetime.mjs';
let count=0;
function eq(a,b){assert.deepEqual(a,b);count++;}
const order=[], errors=[], scope=createWorldLifetime(e=>errors.push(e.message));
const resource={dispose(){order.push('resource')}};
const target=new EventTarget();let events=0;
const listener=()=>events++;
scope.defer(()=>order.push('renderer'));
eq(scope.track(resource),resource);scope.track(resource);
scope.defer(()=>{order.push('broken');throw Error('cleanup test')});
scope.listen(target,'ping',listener,{capture:false});
target.dispatchEvent(new Event('ping'));eq(events,1);
scope.dispose();eq(scope.closed,true);eq(order,['broken','resource','renderer']);eq(errors,['cleanup test']);
target.dispatchEvent(new Event('ping'));eq(events,1);
scope.dispose();eq(order.length,3);
scope.defer(()=>order.push('late'));eq(order.at(-1),'late');
assert.throws(()=>scope.track(resource),/disposed/);count++;
assert.throws(()=>scope.listen(target,'ping',listener),/disposed/);count++;
const other=createWorldLifetime(()=>{throw Error('report failed')});let completed=false;
other.defer(()=>{completed=true});other.defer(()=>{throw Error('failed')});other.dispose();eq(completed,true);
// Repeated independent lifetimes and partial construction failures.
for(let i=0;i<100;i++){
    const life=createWorldLifetime();let active=0,free=0;
    try{
        active++;life.defer(()=>active--);
        const shared={dispose(){free++}};life.track(shared);life.track(shared);
        if(i%2===0)throw Error('simulated construction failure');
        life.listen(target,'ping',listener);
    }catch{life.dispose();}
    life.dispose();life.dispose();eq(active,0);eq(free,1);
}
const world=readFileSync(new URL('../world.mjs',import.meta.url),'utf8');
for(const snippet of ['try { return buildWorld(T, lifetime); }','catch (error) { lifetime.dispose(); throw error; }','lifetime.defer(() => renderer.forceContextLoss())','track(sun.shadow)','lifetime.defer(stopSnowTimer)','lifetime.defer(stopRainRipples)','lifetime.defer(() => clearInterval(cloudTimer))','lifetime.defer(() => obs.disconnect())','dispose: lifetime.dispose','if (token !== request) return; console.warn','if (token === request) { loading = false;']){assert.ok(world.includes(snippet),snippet);count++;}
console.log(`PASS ${count} lifecycle assertions (mock resources and static wiring; no GPU measurement).`);

// A runtime fault must dispose before recovery and invalidate queued callbacks.
let recoveryChecks=0;
const check=(actual,expected)=>{assert.deepEqual(actual,expected);recoveryChecks++;};
for(const source of ['draw','weather','resize','context lost']) {
    const life=createWorldLifetime(); const events=[];
    life.defer(()=>events.push('cleanup'));
    const onFailure=error=>{check(life.closed,true);events.push(error.message);life.dispose();};
    const good=life.guard((a,b)=>a+b,onFailure);
    const bad=life.guard(()=>{throw Error(source);},onFailure);
    check(good(2,3),5);
    if(source==='context lost')life.fail(Error(source),onFailure);else bad();
    check(events,['cleanup',source]);
    check(good(2,3),undefined);bad();life.fail(Error('late'),onFailure);
    check(events,['cleanup',source]);
}
for(const snippet of ['lifetime.guard(draw, handleWorldFailure)','requestAnimationFrame(guardedDraw)','lifetime.guard(advanceSnow, handleWorldFailure)','lifetime.guard(animateRainRipples, handleWorldFailure)','new ResizeObserver(lifetime.guard(resize, handleWorldFailure))','lifetime.fail(new Error(\'WebGL context lost\'), handleWorldFailure)','setInterval(lifetime.guard(() => {']) {assert.ok(world.includes(snippet),snippet);recoveryChecks++;}
console.log(`PASS ${recoveryChecks} runtime recovery assertions (simulated faults and static wiring).`);
