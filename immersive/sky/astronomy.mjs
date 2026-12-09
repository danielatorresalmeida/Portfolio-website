// Astronomy Engine adapter. Exact ephemerides are supplied by the pinned runtime module.
// Local calculations only; no coordinates are sent to the CDN.
import { dependencyURL } from '../runtime-dependencies.mjs';
export const ENGINE_URL=dependencyURL('astronomy');
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const DAY=86400000, MIN=60000, RAD=Math.PI/180, AU=149597870.7;
export const NO_ECLIPSE=Object.freeze({family:'none',kind:'none',coverage:0,dx:0,dy:0,radius:1,penumbra:0});
export const eclipseNames={solarPartial:['Partial solar eclipse','Eclipse solar parcial'],solarAnnular:['Annular solar eclipse','Eclipse solar anular'],solarTotal:['Total solar eclipse','Eclipse solar total'],lunarPenumbral:['Penumbral lunar eclipse','Eclipse lunar penumbral'],lunarPartial:['Partial lunar eclipse','Eclipse lunar parcial'],lunarTotal:['Total lunar eclipse','Eclipse lunar total']};
export function validLocation(latitude,longitude){return Number.isFinite(latitude)&&Number.isFinite(longitude)&&Math.abs(latitude)<=90&&Math.abs(longitude)<=180;}
export function overlap(d,r=1){
    if(d>=1+r)return 0;
    if(d<=Math.abs(1-r))return Math.min(1,r*r);
    const a=Math.acos(clamp((d*d+1-r*r)/(2*d),-1,1)),b=Math.acos(clamp((d*d+r*r-1)/(2*d*r),-1,1));
    return clamp((a+r*r*b-.5*Math.sqrt(Math.max(0,(-d+1+r)*(d+1-r)*(d-1+r)*(d+1+r))))/Math.PI);
}
// Manual progress: 0 first contact, 50 maximum, 100 last contact.
export function manualEclipse(type,percent){
    if(!Object.hasOwn(eclipseNames,type))return NO_ECLIPSE;
    const p=clamp(Number(percent)||0,0,100)/100, fromPeak=Math.abs(2*p-1), sign=p<=.5?1:-1;
    const family=type.startsWith('solar')?'solar':'lunar';
    const kind=type.slice(5).toLowerCase();
    if(family==='solar'){
        const radius=kind==='annular'?.88:kind==='total'?1.035:1;
        const dy=kind==='partial'?.85:0;
        const contact=Math.sqrt((1+radius)**2-dy*dy);
        const dx=sign*contact*fromPeak;
        return {family,kind,coverage:overlap(Math.hypot(dx,dy),radius),dx,dy,radius,penumbra:0,manual:true};
    }
    const radius=2.65, dy=kind==='partial'?2.15:0;
    if(kind==='penumbral')return {family,kind,coverage:0,dx:sign*fromPeak*3,dy:0,radius,penumbra:.78*(1-fromPeak),manual:true};
    const dx=sign*Math.sqrt((1+radius)**2-dy*dy)*fromPeak;
    return {family,kind,coverage:overlap(Math.hypot(dx,dy),radius),dx,dy,radius,penumbra:0,manual:true};
}
export function eclipseKey(e){return [e.family,e.kind,e.manual?1:0,e.coverage,e.dx,e.dy,e.radius,e.penumbra].map(v=>typeof v==='number'?v.toFixed(3):v).join(':');}
function horizontal(engine,body,date,observer){
    const eq=engine.Equator(body,date,observer,true,true);
    const h=engine.Horizon(date,observer,eq.ra,eq.dec,'normal');
    return {altitude:h.altitude,azimuth:h.azimuth,dist:eq.dist};
}
function solarGeometry(s,m){
    const sr=Math.asin(695700/(s.dist*AU))/RAD,mr=Math.asin(1737.4/(m.dist*AU))/RAD;
    const az=((m.azimuth-s.azimuth+540)%360)-180;
    const dx=az*Math.cos(s.altitude*RAD)/sr,dy=(s.altitude-m.altitude)/sr,radius=mr/sr;
    return {dx,dy,radius,coverage:overlap(Math.hypot(dx,dy),radius)};
}
function eventMs(e){return e?.time?.date?.getTime();}
export function createAstronomy(engine){
    let cachedKey='', solar=null,lunar=null;
    return {
        positions(date,location){
            if(!location||!validLocation(location.latitude,location.longitude))return null;
            const observer=new engine.Observer(location.latitude,location.longitude,0);
            const sun=horizontal(engine,'Sun',date,observer),moon=horizontal(engine,'Moon',date,observer);
            if(![sun.altitude,sun.azimuth,moon.altitude,moon.azimuth].every(Number.isFinite))return null;
            return {sun,moon};
        },
        planets(date,location){
            if(!location||!validLocation(location.latitude,location.longitude))return null;
            const observer=new engine.Observer(location.latitude,location.longitude,0);
            return Object.fromEntries(['Mercury','Venus','Mars','Jupiter','Saturn'].map(body=>[body,horizontal(engine,body,date,observer)]));
        },
        moon(date){const fraction=((engine.MoonPhase(date)/360)%1+1)%1;return {fraction,illumination:(1-Math.cos(2*Math.PI*fraction))/2};},
        eclipse(date,location){
            if(!location||!validLocation(location.latitude,location.longitude))return NO_ECLIPSE;
            const now=date.getTime(),day=Math.floor(now/DAY),key=`${day}:${location.latitude}:${location.longitude}`;
            const observer=new engine.Observer(location.latitude,location.longitude,0);
            if(key!==cachedKey){
                // Begin a day before UTC midnight to include events crossing midnight.
                const start=new Date((day-1)*DAY);
                solar=engine.SearchLocalSolarEclipse(start,observer);
                lunar=engine.SearchLunarEclipse(start);
                cachedKey=key;
            }
            if(now>=eventMs(solar?.partial_begin)&&now<=eventMs(solar?.partial_end)){
                const s=horizontal(engine,'Sun',date,observer);
                if(s.altitude>=0){
                    const m=horizontal(engine,'Moon',date,observer),g=solarGeometry(s,m);
                    // The computed disc geometry is local; classifications come from event contacts.
                    const central=now>=eventMs(solar.total_begin)&&now<=eventMs(solar.total_end);
                    const kind=central?solar.kind:'partial';
                    if(central&&['total','annular'].includes(kind)){
                        // Keep the silhouette within the central-contact geometry despite projection rounding.
                        g.radius=kind==='total'?Math.max(1,g.radius):Math.min(.999,g.radius);
                        const limit=Math.abs(1-g.radius),distance=Math.hypot(g.dx,g.dy);
                        if(distance>limit){g.dx*=limit/distance;g.dy*=limit/distance;}
                        g.coverage=kind==='total'?1:g.radius*g.radius;
                    }
                    return {family:'solar',kind,...g,penumbra:0,altitude:s.altitude,azimuth:s.azimuth};
                }
            }
            const peak=lunar?.peak?.date?.getTime(),delta=Math.abs(now-peak)/MIN;
            if(Number.isFinite(delta)&&delta<=lunar.sd_penum){
                const m=horizontal(engine,'Moon',date,observer);
                if(m.altitude>=0){
                    const sign=now<=peak?1:-1,penumbra=clamp(1-delta/lunar.sd_penum)*.7;
                    if(!lunar.sd_partial||delta>lunar.sd_partial)return {family:'lunar',kind:'penumbral',coverage:0,dx:0,dy:0,radius:2.65,penumbra,altitude:m.altitude,azimuth:m.azimuth};
                    // Approximate silhouette from published contact durations, not an exact umbra map.
                    const radius=2.65,dy=lunar.kind==='partial'?2.15:0;
                    const total=lunar.sd_total>0&&delta<=lunar.sd_total;
                    const q=total?0:clamp((delta-lunar.sd_total)/Math.max(.001,lunar.sd_partial-lunar.sd_total));
                    const outer=Math.sqrt((1+radius)**2-dy*dy), inner=lunar.sd_total>0?radius-1:0;
                    const dx=sign*(inner+(outer-inner)*q);
                    const coverage=total?1:overlap(Math.hypot(dx,dy),radius);
                    return {family:'lunar',kind:total?'total':'partial',coverage,dx,dy,radius,penumbra,altitude:m.altitude,azimuth:m.azimuth};
                }
            }
            return NO_ECLIPSE;
        }
    };
}
export function eclipseLighting(e){
    const c=clamp(e.coverage),solar=e.family==='solar',lunar=e.family==='lunar';
    // Artistic exposure curve: even a deep partial eclipse is brighter than totality.
    const dark=solar?Math.pow(c,3):0;
    return {direct:solar?Math.max(.015,1-c):lunar?Math.max(.08,1-c*.92-e.penumbra*.13):1,ambient:solar?1-.86*dark:1,sky:solar?1-.965*dark:1,dark,stars:solar?clamp((c-.985)/.015)*.6:0};
}
