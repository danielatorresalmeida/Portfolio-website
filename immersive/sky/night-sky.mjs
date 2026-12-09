// Decorative star catalogue; not a claim of real stellar positions.
export function starField(count=240,seed=42){
    const next=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    const groups=[[],[],[]],colors=[0x8195b4,0xb1c4de,0xe2e9fa,0xe4c3a2,0xf2e5ce];
    for(let i=0;i<count;i++){
        const x=next()*2-1,y=next()*2-1,p=next(),group=p<.72?0:p<.96?1:2;
        groups[group].push({x,y,color:colors[Math.floor(next()*colors.length)]});
    }
    return groups;
}
export const planets=[
    {id:'Mercury',pt:'Mercúrio',color:0xe9d9c1,size:2.1},
    {id:'Venus',pt:'Vénus',color:0xfff0d7,size:3.7},
    {id:'Mars',pt:'Marte',color:0xffb18c,size:2.6},
    {id:'Jupiter',pt:'Júpiter',color:0xffe6be,size:3.3},
    {id:'Saturn',pt:'Saturno',color:0xe9d4a9,size:2.4}
];
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
// Geometric visibility plus an artistic twilight/sky-clarity threshold, not a limiting-magnitude prediction.
export function planetVisibility(positions,sunAltitude,weather,mode='auto'){
    const clarity={clear:1,partly:.65,cloudy:0,rain:0,storm:0,fog:0,snow:0}[weather]??0;
    if(!Number.isFinite(sunAltitude)||mode==='day'||!clarity)return [];
    return planets.flatMap(p=>{const b=positions?.[p.id];if(!b||!Number.isFinite(b.altitude)||!Number.isFinite(b.azimuth)||b.altitude<=0)return [];
        const daylight=smooth(p.id==='Venus'?-3:-6,p.id==='Venus'?-11:-15,sunAltitude);
        const opacity=clarity*daylight*smooth(0,8,b.altitude);
        return opacity>.02?[{...p,azimuth:b.azimuth*Math.PI/180,elevation:b.altitude*Math.PI/180,opacity}]:[];
    });
}
