// Adapter for Astronomy Engine Seasons(year), with explicit unavailable state.
import { seasonFor } from '../scene/calendar.mjs';
export const seasonalNames={mar_equinox:['March equinox','Equinócio de março'],jun_solstice:['June solstice','Solstício de junho'],sep_equinox:['September equinox','Equinócio de setembro'],dec_solstice:['December solstice','Solstício de dezembro']};
export function seasonalEvents(engine,year){
 if(!Number.isInteger(year)||year<1900||year>2099||typeof engine?.Seasons!=='function')return [];
 try{const values=engine.Seasons(year);const events=Object.keys(seasonalNames).map(id=>({id,instant:values[id]?.date}));return events.every((e,i)=>e.instant instanceof Date&&Number.isFinite(e.instant.getTime())&&e.instant.getUTCFullYear()===year&&e.instant.getUTCMonth()===2+3*i&&(i===0||e.instant>events[i-1].instant))?events:[];}catch{return [];}
}
export function upcomingSeasonalEvent(events,instant){return events.filter(e=>e.instant>=instant).sort((a,b)=>a.instant-b.instant)[0]??null;}

// Seasons change at the UTC instant of the corresponding solar event.
// A separate civil date is used for the meteorological fallback.
const northSeasons={mar_equinox:'spring',jun_solstice:'summer',sep_equinox:'autumn',dec_solstice:'winter'};
const opposite={spring:'autumn',summer:'winter',autumn:'spring',winter:'summer'};
export const seasonBasisNames={astronomical:['Astronomical season','Estação astronómica'],meteorological:['Meteorological season','Estação meteorológica'],fallback:['Meteorological fallback · astronomy unavailable','Alternativa meteorológica · astronomia indisponível'],manual:['Manual season','Estação manual']};
export function resolveSeason({instant,date,latitude,mode='auto',hemisphere='auto',events=[]}){
 const fallback=seasonFor(date,latitude,mode,hemisphere);
 const south=hemisphere==='south'||(hemisphere==='auto'&&Number.isFinite(latitude)&&latitude<0);
 if(Object.values(northSeasons).includes(mode))return {season:fallback,basis:'manual',south};
 if(mode==='meteorological')return {season:fallback,basis:'meteorological',south};
 const time=instant instanceof Date?instant.getTime():NaN;
 if(Number.isFinite(time)){
  // Require all four events of the current UTC year, and the previous
  // December event for dates before the March equinox.
  const valid=events.filter(e=>Object.hasOwn(northSeasons,e?.id)&&e.instant instanceof Date&&Number.isFinite(e.instant.getTime()));
  const year=instant.getUTCFullYear();
  const current=valid.filter(e=>e.instant.getUTCFullYear()===year);
  const complete=Object.keys(northSeasons).every(id=>current.some(e=>e.id===id));
  const latest=complete?valid.filter(e=>e.instant<=instant).reduce((a,b)=>!a||b.instant>a.instant?b:a,null):null;
  if(latest&&time-latest.instant.getTime()<110*86400000){const season=northSeasons[latest.id];return {season:south?opposite[season]:season,basis:'astronomical',south};}
 }
 return {season:fallback,basis:'fallback',south};
}
