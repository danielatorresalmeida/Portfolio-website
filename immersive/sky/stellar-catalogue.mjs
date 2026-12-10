// Small J2000 catalogue: rounded coordinates and representative magnitudes.
// Sources: OpenStax Astronomy appendix J; WWU AstroPages bright stars;
// https://nrtechstudio.com/tools/star-chart-calculator/ (J2000 cross-check).
// Not a complete sky atlas. Proper motion, precession and refraction are omitted.
const RAD=Math.PI/180, DEG=180/Math.PI;
const norm=x=>((x%360)+360)%360;
export const brightStars=Object.freeze([
 ['Sirius',6.7522,-16.7161,-1.46,0xe3edff],['Canopus',6.3992,-52.6957,-.74,0xffefd7],
 ['Alpha Centauri',14.6599,-60.8354,-.27,0xffdfae],['Arcturus',14.261,19.1824,-.05,0xffc48d],
 ['Vega',18.6156,38.7837,.03,0xe1eaff],['Capella',5.2782,45.998,.08,0xffe6ac],
 ['Rigel',5.2423,-8.2016,.13,0xcadfff],['Procyon',7.655,5.225,.34,0xfff1d8],
 ['Betelgeuse',5.9194,7.407,.42,0xffae80],['Achernar',1.6286,-57.2368,.46,0xc9dfff],
 ['Altair',19.8464,8.8683,.76,0xe7eeff],['Aldebaran',4.5987,16.5093,.86,0xffb688],
 ['Antares',16.4901,-26.432,.96,0xffa77e],['Spica',13.4199,-11.1613,.97,0xc8dcff],
 ['Fomalhaut',22.9608,-29.6222,1.16,0xe7efff],['Deneb',20.6905,45.2803,1.25,0xe0eaff],
 ['Polaris',2.5303,89.2641,1.98,0xffedc9],
 ['Mintaka',5.5333,-.2992,2.23,0xcadfff],['Alnilam',5.6033,-1.2017,1.70,0xcadfff],['Alnitak',5.6792,-1.9428,2.05,0xcadfff]
].map(([id,ra,dec,mag,color])=>Object.freeze({id,ra,dec,mag,color,size:Math.max(2.1,3.8-.55*mag)})));
export const asterisms=Object.freeze([
 {id:'summer',en:'Summer Triangle',pt:'Triângulo de Verão',stars:['Vega','Deneb','Altair']},
 {id:'winter',en:'Winter Triangle',pt:'Triângulo de Inverno',stars:['Sirius','Procyon','Betelgeuse']},
 {id:'orion-belt',en:"Orion's Belt",pt:'Cinturão de Orion',stars:['Mintaka','Alnilam','Alnitak'],closed:false}
]);
export function horizontalStar(star,date,location){
 const time=date?.getTime(), lat=location?.latitude,lon=location?.longitude;
 if(!Number.isFinite(time)||!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)return null;
 const d=(time-Date.UTC(2000,0,1,12))/86400000,t=d/36525;
 const h=norm(280.46061837+360.98564736629*d+.000387933*t*t-t*t*t/38710000+lon-star.ra*15)*RAD;
 const p=lat*RAD,q=star.dec*RAD;
 const altitude=Math.asin(Math.max(-1,Math.min(1,Math.sin(p)*Math.sin(q)+Math.cos(p)*Math.cos(q)*Math.cos(h))));
 const azimuth=norm(Math.atan2(-Math.cos(q)*Math.sin(h),Math.sin(q)*Math.cos(p)-Math.cos(q)*Math.sin(p)*Math.cos(h))*DEG);
 return {...star,altitude:altitude*DEG,azimuth};
}
export function catalogueAt(date,location){return brightStars.map(s=>horizontalStar(s,date,location)).filter(Boolean);}
export function visibleAsterisms(stars){const ids=new Set(stars.filter(s=>s.altitude>0).map(s=>s.id));return asterisms.filter(a=>a.stars.every(id=>ids.has(id)));}
export function stellarVisibility(stars,sunAltitude,weather,mode,manual=false){
 const clarity={clear:1,partly:.65}[weather]??0;
 if(manual||mode==='day'||!clarity||!Number.isFinite(sunAltitude))return [];
 const darkness=Math.max(0,Math.min(1,(-sunAltitude-6)/12));
 return stars.filter(s=>s.altitude>0&&darkness>0).map(s=>({...s,opacity:clarity*darkness*Math.min(1,s.altitude/6),azimuth:s.azimuth*RAD,elevation:s.altitude*RAD}));
}

// Draw only complete, currently visible asterisms. Positions are shared with
// the existing artistic sky projection, not a precision celestial chart.
export function asterismPaths(visibleStars,project){
 const byId=new Map(visibleStars.filter(s=>s.opacity>0&&s.altitude>0).map(s=>[s.id,s]));
 return asterisms.flatMap(a=>{
  const bodies=a.stars.map(id=>byId.get(id));if(bodies.some(s=>!s))return [];
  const points=bodies.map(project);if(points.some(p=>!p||!Number.isFinite(p.x)||!Number.isFinite(p.y)))return [];
  return [{id:a.id,points:a.closed===false?points:[...points,points[0]],opacity:Math.min(...bodies.map(s=>s.opacity))*.34}];
 });
}
