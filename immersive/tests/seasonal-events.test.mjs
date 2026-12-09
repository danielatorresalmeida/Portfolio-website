import assert from 'node:assert/strict';
import {seasonalEvents,upcomingSeasonalEvent,seasonalNames} from '../sky/seasonal-events.mjs';
let calls=0;
// Test fixture only; real engine values must be tested in the browser.
const engine={Seasons(year){calls++;return Object.fromEntries(Object.keys(seasonalNames).map((id,i)=>[id,{date:new Date(Date.UTC(year,2+3*i,20,12))}]));}};
for(const y of [1900,2000,2026,2099]){const events=seasonalEvents(engine,y);assert.equal(events.length,4);assert.equal(events[0].instant.getUTCFullYear(),y);assert.equal(upcomingSeasonalEvent(events,new Date(Date.UTC(y,2,20,12))).id,'mar_equinox');assert.equal(upcomingSeasonalEvent(events,new Date(Date.UTC(y,2,20,12,1))).id,'jun_solstice');assert.equal(upcomingSeasonalEvent(events,new Date(Date.UTC(y,11,31))),null);}
assert.equal(calls,4);assert.deepEqual(seasonalEvents(engine,2100),[]);assert.deepEqual(seasonalEvents(null,2026),[]);assert.deepEqual(seasonalEvents({Seasons:()=>({})},2026),[]);assert.deepEqual(seasonalEvents({Seasons(){throw Error('offline')}},2026),[]);
console.log('Seasonal event adapter: year boundaries, sorting, missing library and errors passed (mocked engine).');

import {resolveSeason,seasonBasisNames} from '../sky/seasonal-events.mjs';
const events=[...seasonalEvents(engine,2025),...seasonalEvents(engine,2026),...seasonalEvents(engine,2027)];
let checks=0;
function check(instant,expected,options={}){
 const date=new Date(instant.getUTCFullYear(),instant.getUTCMonth(),instant.getUTCDate(),12);
 const actual=resolveSeason({date,instant,latitude:38,events,...options});
 assert.deepEqual(actual,expected);checks++;
}
const north=['spring','summer','autumn','winter'],south=['autumn','winter','spring','summer'];
for(const y of [2026,2027])for(const [i,event] of seasonalEvents(engine,y).entries())for(const delta of [-1000,-1,0,1,1000]){
 const idx=(i+(delta<0?3:0))%4,instant=new Date(+event.instant+delta);
 check(instant,{season:north[idx],basis:'astronomical',south:false});
 check(instant,{season:south[idx],basis:'astronomical',south:true},{latitude:-33});
 check(instant,{season:south[idx],basis:'astronomical',south:true},{hemisphere:'south'});
 check(instant,{season:north[idx],basis:'astronomical',south:false},{hemisphere:'north',latitude:-33});
}
check(new Date('2026-01-01T00:00:00Z'),{season:'winter',basis:'astronomical',south:false});
check(new Date('2026-12-31T23:59:59Z'),{season:'summer',basis:'astronomical',south:true},{latitude:-33});
check(new Date('2026-03-01T12:00:00Z'),{season:'spring',basis:'meteorological',south:false},{mode:'meteorological'});
check(new Date('2026-03-01T12:00:00Z'),{season:'spring',basis:'fallback',south:false},{events:[]});
check(new Date('1900-01-01T00:00:00Z'),{season:'summer',basis:'fallback',south:true},{latitude:-33,events:seasonalEvents(engine,1900)});
check(new Date('2026-07-01T12:00:00Z'),{season:'summer',basis:'fallback',south:false},{events:seasonalEvents(engine,2025)});
for(const mode of north)check(new Date('2026-12-31T00:00:00Z'),{season:mode,basis:'manual',south:true},{latitude:-33,mode});
// Solar event uses the UTC instant, not the civil date (which may be tomorrow).
const instant=new Date('2026-03-20T11:59:59Z');
assert.equal(resolveSeason({instant,date:new Date(2026,2,21),events,latitude:38}).season,'winter');checks++;
assert.equal(resolveSeason({instant,date:new Date(2026,2,21),events,latitude:38,mode:'meteorological'}).season,'spring');checks++;
for(const labels of Object.values(seasonBasisNames)){assert.equal(labels.length,2);checks++;}
console.log(`Season selection: ${checks} checks passed (mocked event times, both hemispheres, manual and fallback modes).`);
assert.deepEqual(seasonalEvents({Seasons(){return Object.fromEntries(Object.keys(seasonalNames).map(id=>[id,{date:new Date('2026-03-20T12:00:00Z')}]))}},2026),[]);
assert.equal(resolveSeason({instant:new Date('2026-03-25T00:00:00Z'),date:new Date(2026,2,25),events:events.filter(e=>e.instant.getUTCFullYear()!==2026)}).basis,'fallback');
console.log('Malformed season dates and incomplete current-year event history rejected.');
