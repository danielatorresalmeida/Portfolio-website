import assert from 'node:assert/strict';
import {NO_ECLIPSE,validLocation,overlap,manualEclipse,eclipseLighting,eclipseNames,eclipseKey,createAstronomy} from '../sky/astronomy.mjs';
import {celestialStyle,celestialPixels,TEXTURE_SIZE} from '../sky/celestial-art.mjs';
let count=0;const check=(condition,message)=>{assert.ok(condition,message);count++;};
for(const type of Object.keys(eclipseNames)){
    const begin=manualEclipse(type,0),peak=manualEclipse(type,50),end=manualEclipse(type,100);
    check(begin.coverage<1e-8,type+' begins clear');check(end.coverage<1e-8,type+' ends clear');
    check(peak.kind===type.slice(5).toLowerCase(),type+' label');
    check(peak.manual===true);check(eclipseKey(begin)!==eclipseKey(peak));
    let last=-1;
    for(let i=0;i<=50;i++){
        const e=manualEclipse(type,i),other=manualEclipse(type,100-i),l=eclipseLighting(e);
        check(e.coverage>=last-1e-8);check(Math.abs(e.coverage-other.coverage)<1e-8);check(Object.values(l).every(x=>Number.isFinite(x)&&x>=0&&x<=1));last=e.coverage;
    }
}
check(manualEclipse('solarTotal',50).coverage===1);
check(manualEclipse('solarAnnular',50).coverage<1);
check(manualEclipse('solarPartial',50).coverage<.8);
check(manualEclipse('lunarTotal',50).coverage===1);
check(manualEclipse('lunarPenumbral',50).penumbra>0);
check(manualEclipse('invalid',50)===NO_ECLIPSE);
check(eclipseLighting(NO_ECLIPSE).sky===1);
check(eclipseLighting(manualEclipse('solarTotal',50)).sky<.1);
check(eclipseLighting(manualEclipse('solarTotal',100)).sky===1);
check(validLocation(90,-180));check(!validLocation(91,0));check(!validLocation(0,181));check(!validLocation(NaN,0));
check(overlap(0,.5)===.25);check(overlap(2,1)===0);check(overlap(0,1.1)===1);
const at=(s)=>new Date('2027-08-02T'+s+'Z'), event=(s)=>({time:{date:at(s)}});
let solarSearches=0,lunarSearches=0,altitude=30,lunarMode=false;
const fake={Observer:class{constructor(latitude,longitude,height){Object.assign(this,{latitude,longitude,height});}},MoonPhase:()=>180,
 SearchLocalSolarEclipse:()=>{solarSearches++;return lunarMode?{partial_begin:{time:{date:new Date('2028-01-01')}},partial_end:{time:{date:new Date('2028-01-02')}}}:{kind:'total',partial_begin:event('10:00:00'),total_begin:event('11:00:00'),peak:event('11:02:00'),total_end:event('11:04:00'),partial_end:event('12:00:00')};},
 SearchLunarEclipse:()=>{lunarSearches++;return {kind:'total',peak:{date:at('21:00:00')},sd_penum:150,sd_partial:90,sd_total:30};},
 Equator:(body)=>({ra:body==='Sun'?0:1,dec:0,dist:body==='Sun'?1:.0024}),Horizon:()=>({altitude,azimuth:180})};
let engine=createAstronomy(fake);const loc={latitude:38.72,longitude:-9.14};
check(engine.moon(at('10:00:00')).illumination===1);check(engine.eclipse(at('11:02:00'),null)===NO_ECLIPSE);check(solarSearches===0);
check(engine.eclipse(at('09:00:00'),loc)===NO_ECLIPSE);
check(engine.eclipse(at('10:30:00'),loc).kind==='partial');check(engine.eclipse(at('11:02:00'),loc).kind==='total');check(solarSearches===1&&lunarSearches===1);
altitude=-5;check(engine.eclipse(at('11:02:00'),loc)===NO_ECLIPSE);altitude=30;
check(engine.eclipse(at('13:00:00'),loc)===NO_ECLIPSE);
check(engine.eclipse(at('11:02:00'),{latitude:36,longitude:-5}).kind==='total');check(solarSearches===2);
lunarMode=true;engine=createAstronomy(fake);
check(engine.eclipse(at('18:40:00'),loc).kind==='penumbral');check(engine.eclipse(at('20:00:00'),loc).kind==='partial');check(engine.eclipse(at('21:00:00'),loc).kind==='total');check(engine.eclipse(at('23:31:00'),loc)===NO_ECLIPSE);
altitude=-5;check(engine.eclipse(at('21:00:00'),loc)===NO_ECLIPSE);
const center=(p)=>[...p.slice((128*TEXTURE_SIZE+128)*4,(128*TEXTURE_SIZE+128)*4+4)];
const pixels=(type,progress)=>celestialPixels(celestialStyle({sun:type.startsWith('solar'),phase:.5,eclipse:manualEclipse(type,progress)}));
const total=center(pixels('solarTotal',50)),clear=center(pixels('solarTotal',0));check(total[0]<30&&clear[0]>230);
const blood=center(pixels('lunarTotal',50));check(blood[0]>blood[1]*1.8&&blood[1]>blood[2]);
const ring=pixels('solarAnnular',50),edge=(128*TEXTURE_SIZE+180)*4;check(center(ring)[0]<40&&ring[edge]>180);
for(const type of Object.keys(eclipseNames))for(const p of [0,25,50,75,100]){const data=pixels(type,p);check(data.length===TEXTURE_SIZE**2*4);}
console.log(`PASS ${count} eclipse geometry, lighting, texture and mocked ephemeris assertions (no live Astronomy Engine or WebGL)`);

const posEngine=createAstronomy({...fake,Horizon:(date,observer,ra)=>({altitude:observer.latitude+(ra? -60:0),azimuth:(observer.longitude+360+(ra?90:0))%360})});
const first=posEngine.positions(at('10:00:00'),loc),second=posEngine.positions(at('10:00:00'),{latitude:-33,longitude:151});
assert.equal(first.sun.altitude,38.72);assert.equal(first.moon.altitude,38.72-60);assert.notEqual(first.sun.azimuth,first.moon.azimuth);assert.notEqual(first.sun.azimuth,second.sun.azimuth);assert.equal(second.sun.altitude,-33);assert.equal(posEngine.positions(at('10:00:00'),null),null);
console.log('PASS 6 local horizontal position assertions with mocked engine');
const calls=[];
const planetEngine=createAstronomy({...fake,Equator:(body)=>{calls.push(body);return {ra:1,dec:0,dist:1};},Horizon:()=>({altitude:25,azimuth:90})});
assert.deepEqual(Object.keys(planetEngine.planets(at('10:00:00'),loc)),['Mercury','Venus','Mars','Jupiter','Saturn']);
assert.equal(calls.length,5);assert.equal(planetEngine.planets(at('10:00:00'),loc).Venus.altitude,25);assert.equal(planetEngine.planets(at('10:00:00'),null),null);
console.log('PASS 4 planet ephemeris adapter checks (mocked engine)');
