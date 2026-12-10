import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {approximateLocation,locationKey,createRequestSlot,rememberZone} from '../core/location-privacy.mjs';
assert.deepEqual(approximateLocation(38.725,-9.141),{latitude:38.7,longitude:-9.1});
assert.deepEqual(approximateLocation(-.001,-.002),{latitude:0,longitude:0});
for(const [lat,lon] of [[91,0],[-91,0],[0,181],[0,-181],[NaN,0],[0,Infinity],['1',0]])assert.equal(approximateLocation(lat,lon),null);
let samples=0;
for(let lat=-90;lat<=90;lat+=1.13)for(let lon=-180;lon<=180;lon+=11.7){
    const c=approximateLocation(lat,lon);assert.ok(Math.abs(lat-c.latitude)<=.05000001);assert.ok(Math.abs(lon-c.longitude)<=.05000001);assert.equal(locationKey({latitude:lat,longitude:lon}),locationKey(c));samples++;
}
assert.equal(locationKey(null),'');assert.equal(locationKey({latitude:91,longitude:0}),'');
const slot=createRequestSlot();assert.equal(slot.busy,false);
for(let i=0;i<100;i++){
    const first=slot.begin();assert.ok(slot.active(first));
    const second=slot.begin();assert.ok(first.signal.aborted);assert.ok(!slot.active(first));
    slot.finish(first);assert.ok(slot.active(second));
    slot.cancel();assert.ok(second.signal.aborted);assert.ok(!slot.active(second));assert.equal(slot.busy,false);
}
const last=slot.begin();last.abort();assert.equal(slot.active(last),false);assert.equal(slot.owns(last),true);slot.finish(last);assert.equal(slot.busy,false);
// Simulate a network API that ignores abort and resolves after a replacement request.
let release;const stale=slot.begin();let stored=null;
const callback=new Promise(resolve=>{release=resolve;}).then(value=>{if(slot.active(stale))stored=value;});
slot.cancel();const fresh=slot.begin();release('stale');await callback;assert.equal(stored,null);assert.ok(slot.active(fresh));slot.finish(fresh);
const cache=new Map();for(let i=0;i<50;i++)rememberZone(cache,String(i),'UTC');assert.equal(cache.size,16);assert.ok(!cache.has('0'));rememberZone(cache,'34','Europe/Lisbon');rememberZone(cache,'50','UTC');assert.ok(cache.has('34'));assert.ok(!cache.has('35'));cache.clear();assert.equal(cache.size,0);
const world=readFileSync(new URL('../world.mjs',import.meta.url),'utf8'),html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
assert.ok(world.includes('zoneRequests.active(controller)'));assert.ok(world.includes('locationRequests.active(token)'));assert.ok(world.includes('zoneRequests.cancel(); zoneCache.clear()'));assert.ok(world.includes("eclipseLat.value=''; eclipseLon.value='';"));assert.ok(world.includes("document.hidden||$('experience').hidden"));assert.ok(html.includes('name="referrer" content="no-referrer"'));assert.ok(html.includes('id="eclipse-lat" autocomplete="off"'));
console.log(`Privacy: ${samples} coordinate samples, 100 cancellation/replacement cycles, late response rejection and bounded zone cache passed; source integration guards checked.`);
