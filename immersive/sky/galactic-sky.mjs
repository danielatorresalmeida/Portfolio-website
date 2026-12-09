// Decorative samples near the Galactic plane, not a measured brightness map.
// ICRS -> Galactic rotation: ESA Gaia DR3 documentation, section 4.1.7.
// https://gea.esac.esa.int/archive/documentation/GDR3/Data_processing/chap_cu3ast/sec_cu3ast_intro/ssec_cu3ast_intro_tansforms.html
import {horizontalStar} from './stellar-catalogue.mjs';
const RAD=Math.PI/180, DEG=180/Math.PI;
const clamp=x=>Math.max(0,Math.min(1,x));
const R=[[-.0548755604,-.8734370902,-.4838350155],[.4941094279,-.4448296300,.7469822445],[-.8676661490,-.1980763734,.4559837762]];
export function galacticToEquatorial(l,b){
 if(!Number.isFinite(l)||!Number.isFinite(b)||Math.abs(b)>90)return null;
 const v=[Math.cos(b*RAD)*Math.cos(l*RAD),Math.cos(b*RAD)*Math.sin(l*RAD),Math.sin(b*RAD)];
 const [x,y,z]=[0,1,2].map(j=>v.reduce((sum,n,i)=>sum+n*R[i][j],0));
 return {ra:((Math.atan2(y,x)*DEG+360)%360)/15,dec:Math.asin(Math.max(-1,Math.min(1,z)))*DEG};
}
export const GALACTIC_SAMPLES=960;
function makeSamples(){
 let seed=72931;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 return Object.freeze(Array.from({length:GALACTIC_SAMPLES},(_,i)=>{
  const l=(i+random())*360/GALACTIC_SAMPLES;
  const b=(random()+random()+random()-1.5)*16;
  const core=.42+.58*Math.pow(.5+.5*Math.cos(l*RAD),4);
  const intensity=(.25+.75*random())*Math.exp(-b*b/150)*core;
  return Object.freeze({...galacticToEquatorial(l,b),intensity});
 }));
}
const samples=makeSamples();
export function galacticAt(date,location){
 return samples.map(s=>horizontalStar(s,date,location)).filter(s=>s&&s.altitude>0).map(s=>({azimuth:s.azimuth*RAD,elevation:s.altitude*RAD,intensity:s.intensity*clamp(s.altitude/8)}));
}
export function galacticOpacity({sunAltitude,moonAltitude,moonIllumination,weather,mode,manual=false}={}){
 if(manual||mode==='day'||!Number.isFinite(sunAltitude))return 0;
 const clarity={clear:1,partly:.42}[weather]??0;
 const darkness=clamp((-sunAltitude-12)/6);
 const moonlight=Number.isFinite(moonAltitude)&&Number.isFinite(moonIllumination)?clamp(moonIllumination)*clamp(moonAltitude/35):0;
 return clarity*darkness*(1-.88*moonlight)*.36;
}
