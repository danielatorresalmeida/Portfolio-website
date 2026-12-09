import assert from 'node:assert/strict';
import {brightStars,horizontalStar,catalogueAt,visibleAsterisms,stellarVisibility} from '../sky/stellar-catalogue.mjs';
const near=(a,b,tol=1e-7)=>assert.ok(Math.abs(a-b)<tol,`${a} != ${b}`);
const date=new Date('2000-01-01T12:00:00Z');
// At J2000 noon Greenwich GMST = 280.46061837 degrees.
const meridian={ra:280.46061837/15,dec:0};
near(horizontalStar(meridian,date,{latitude:0,longitude:0}).altitude,90);
near(horizontalStar(meridian,date,{latitude:40,longitude:0}).altitude,50);
near(horizontalStar(meridian,date,{latitude:40,longitude:0}).azimuth,180);
near(horizontalStar(meridian,date,{latitude:-40,longitude:0}).azimuth,0);
const east={ra:((280.46061837+90)%360)/15,dec:0};
near(horizontalStar(east,date,{latitude:0,longitude:0}).azimuth,90);
const west={ra:(280.46061837-90)/15,dec:0};
near(horizontalStar(west,date,{latitude:0,longitude:0}).azimuth,270);
assert.equal(catalogueAt(date,null).length,0);
assert.equal(catalogueAt(new Date(NaN),{latitude:0,longitude:0}).length,0);
assert.equal(catalogueAt(date,{latitude:91,longitude:0}).length,0);
assert.equal(new Set(brightStars.map(s=>s.id)).size,20);
let samples=0;
for(const lat of [-90,-60,-38,0,38,60,90])for(const lon of [-180,-9,0,151,180])for(const hour of [0,6,12,18]){
 const t=new Date(Date.UTC(2026,11,4,hour));const stars=catalogueAt(t,{latitude:lat,longitude:lon});assert.equal(stars.length,20);
 for(const s of stars){assert.ok(s.altitude>=-90&&s.altitude<=90&&s.azimuth>=0&&s.azimuth<360);samples++;}
 const visible=stellarVisibility(stars,-20,'clear','auto');assert.ok(visible.every(s=>s.altitude>0&&s.opacity>0&&s.opacity<=1));
 assert.equal(stellarVisibility(stars,5,'clear','auto').length,0);assert.equal(stellarVisibility(stars,-20,'rain','auto').length,0);assert.equal(stellarVisibility(stars,-20,'clear','day').length,0);assert.equal(stellarVisibility(stars,-20,'clear','auto',true).length,0);
}
const polaris=brightStars.find(s=>s.id==='Polaris');assert.ok(horizontalStar(polaris,date,{latitude:38,longitude:-9}).altitude>37);assert.ok(horizontalStar(polaris,date,{latitude:-38,longitude:151}).altitude<0);
assert.equal(visibleAsterisms(brightStars.map(s=>({...s,altitude:20}))).length,3);
assert.equal(visibleAsterisms(brightStars.map(s=>({...s,altitude:s.id==='Vega'?-2:20}))).length,2);
console.log(`Stellar catalogue: ${samples} coordinate samples plus geometry, horizon and visibility tests passed.`);
