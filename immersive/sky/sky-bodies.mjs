// Independent Sun/Moon display state. Angles from the ephemeris are degrees;
// fallback angles are radians. The sky projection is deliberately artistic.
const RAD=Math.PI/180;
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t);};
export function skyBodies({positions=null,eclipse={},moon={},actualDay,visualDay,azimuth,elevation,twilight=null}={}){
    const real=positions&&!eclipse.manual;
    const sunFade=twilight?.body??1;
    const daylight=twilight?.daylight??(visualDay?1:0);
    const moonLit=moon.illumination>.003||eclipse.family==='lunar';
    const sun=real?{azimuth:positions.sun.azimuth*RAD,elevation:positions.sun.altitude*RAD,visible:positions.sun.altitude>=-.833,opacity:1}:
        {azimuth,elevation,visible:Boolean(actualDay),opacity:sunFade};
    const lunar=real?{azimuth:positions.moon.azimuth*RAD,elevation:positions.moon.altitude*RAD,visible:positions.moon.altitude>=0&&moonLit&&eclipse.family!=='solar',opacity:(1-.42*daylight)*smooth(0,3,positions.moon.altitude)}:
        {azimuth,elevation,visible:!actualDay&&moonLit,opacity:sunFade};
    // During solar eclipses the Moon's silhouette is already drawn into the solar texture.
    // Manual mode deliberately shows just the simulated body and ignores real positions.
    return {sun,moon:lunar};
}
export function skyProjection(body,angle,halfWidth,halfHeight){
    const relative=body.azimuth-angle;
    // Map the whole horizontal sky to an artistic arc. Cosine term makes the
    // far side higher, avoiding identical projection for opposite azimuths.
    const altitude=clamp(body.elevation/(Math.PI/2));
    return {x:halfWidth*.72*Math.sin(relative),y:halfHeight*(.46+.28*altitude+.06*Math.cos(relative))};
}
