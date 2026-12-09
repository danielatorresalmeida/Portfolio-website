// Civil clock and IANA timezone conversion, using the browser's timezone database.
// A skipped wall time advances by the offset gap; repeated time chooses the earlier instant.
const formatters=new Map(),validity=new Map();
const pad=n=>String(n).padStart(2,'0');
export const deviceZone=()=>Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';
export function validZone(zone){if(!zone)return false;if(!validity.has(zone)){try{new Intl.DateTimeFormat('en',{timeZone:zone});validity.set(zone,true);}catch{validity.set(zone,false);}}return validity.get(zone);}
function formatter(zone){if(!formatters.has(zone))formatters.set(zone,new Intl.DateTimeFormat('en-GB',{timeZone:zone,calendar:'gregory',numberingSystem:'latn',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}));return formatters.get(zone);}
export function civilParts(instant,zone){const p={};for(const {type,value} of formatter(zone).formatToParts(instant))if(type!=='literal')p[type]=Number(value);return p;}
const stamp=p=>Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute,p.second);
export function offsetMinutes(instant,zone){return (stamp(civilParts(instant,zone))-Math.floor(instant.getTime()/1000)*1000)/60000;}
export function clockStrings(instant,zone){const p=civilParts(instant,zone);return {date:`${p.year}-${pad(p.month)}-${pad(p.day)}`,time:`${pad(p.hour)}:${pad(p.minute)}:${pad(p.second)}`};}
export function resolveCivil(date,time,zone){
    const [year,month,day]=date.split('-').map(Number),[hour,minute,second=0]=time.split(':').map(Number);
    const wall=stamp({year,month,day,hour,minute,second});
    if(!Number.isFinite(wall)||!validZone(zone))throw new RangeError('Invalid civil date or zone');
    const offsets=new Set([-48,-24,-12,0,12,24,48].map(h=>offsetMinutes(new Date(wall+h*3600000),zone)));
    const candidates=[...offsets].map(o=>{const instant=new Date(wall-o*60000);return {instant,difference:stamp(civilParts(instant,zone))-wall};});
    const exact=candidates.filter(c=>c.difference===0).sort((a,b)=>a.instant-b.instant);
    if(exact.length)return {instant:exact[0].instant,status:exact.length>1?'repeated':'exact',...clockStrings(exact[0].instant,zone)};
    const next=candidates.filter(c=>c.difference>0).sort((a,b)=>a.difference-b.difference||a.instant-b.instant)[0];
    if(!next)throw new RangeError('Cannot resolve civil date');
    return {instant:next.instant,status:'skipped',...clockStrings(next.instant,zone)};
}
export function simulationClock({now=new Date(),zone=deviceZone(),date, time,autoDate=true,autoTime=true}){
    const current=clockStrings(now,zone);
    if(autoDate&&autoTime)return {instant:now,status:'exact',...current,zone};
    const result=resolveCivil(autoDate?current.date:date||current.date,autoTime?current.time:time||current.time,zone);
    return {...result,zone};
}
export function clockAngles(time){const [h,m,s=0]=time.split(':').map(Number);return {hour:30*(h%12)+m/2+s/120,minute:6*m+s/10,second:6*s};}
