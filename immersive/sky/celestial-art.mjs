// Procedural celestial artwork. No remote assets, timers or per-frame allocations.
export const TEXTURE_SIZE = 256;
export const DISC_RADIUS = 56;
export const TEXTURE_SCALE = TEXTURE_SIZE / (2 * DISC_RADIUS);
const clamp = (x, a=0, b=1) => Math.min(b, Math.max(a, x));
const smooth = (a,b,x) => {const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
const mix = (a,b,t) => a+(b-a)*t;
const craters = [[-.31,-.34,.23],[.25,-.42,.19],[.38,.05,.22],[-.38,.26,.18],[.08,.35,.27],[-.12,-.05,.11],[.57,-.29,.09],[-.53,-.01,.08],[.16,-.11,.07],[-.18,.63,.11]];
const scattering = {clear:0,partly:.25,cloudy:.7,rain:.6,storm:.9,fog:1,snow:.65};
export function celestialStyle({sun=true, warmth=0, phase=.5, south=false, weather='clear', filtered=false, eclipse=null}={}) {
    return {sun:Boolean(sun),warmth:Math.round(clamp(warmth)*10)/10,phase:Math.round(((phase%1+1)%1)*1000)/1000%1,south:Boolean(south),haze:scattering[weather]??0,filtered:Boolean(filtered),...(eclipse&&eclipse.family!=='none'?{eclipse:{family:eclipse.family,kind:eclipse.kind,coverage:Math.round(eclipse.coverage*1000)/1000,dx:Math.round(eclipse.dx*100)/100,dy:Math.round(eclipse.dy*100)/100,radius:Math.round(eclipse.radius*1000)/1000,penumbra:Math.round(eclipse.penumbra*100)/100}}:{})};
}
export function celestialPixels(style, size=TEXTURE_SIZE) {
    const {sun,warmth,phase,south,haze,filtered,eclipse}=style;
    const data=new Uint8ClampedArray(size*size*4), radius=size*DISC_RADIUS/TEXTURE_SIZE;
    const a=phase*2*Math.PI, lightX=(south?-1:1)*Math.sin(a), lightZ=-Math.cos(a), illuminated=(1-Math.cos(a))/2;
    if (!sun && illuminated <= .003) return data;
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
        const u=(x+.5-size/2)/radius, v=(y+.5-size/2)/radius, r=Math.hypot(u,v);
        if(r>=2.24)continue;
        let red,green,blue,alpha;
        const haloStrength=sun?mix(.24,.38,haze):mix(.15,.23,haze)*Math.sqrt(illuminated);
        const halo=haloStrength*Math.exp(-2.8*Math.max(0,r-.9)/(1+haze*.55))*(1-smooth(1.7,2.24,r));
        if(sun){
            // Ivory luminous centre, amber limb, warm scattering at low sun.
            const limb=smooth(.15,1,r), rim=smooth(.8,1,r);
            const disc=1-smooth(.97-haze*.10,1.015+haze*.16,r);
            const core=[255,mix(250,229,warmth),mix(223,166,warmth)];
            const edge=[255,mix(207,155,warmth),mix(123,77,warmth)];
            const gold=[255,mix(214,169,warmth),mix(139,91,warmth)];
            alpha=disc+(1-disc)*halo;
            const t=alpha?disc/alpha:0;
            [red,green,blue]=gold.map((c,i)=>mix(c,mix(core[i],edge[i],limb*.66+rim*.34),t));
            if(filtered){red*=.92;green*=.88;blue*=.82;}
        }else{
            const disc=1-smooth(.98,1.012,r);
            const z=Math.sqrt(Math.max(0,1-r*r));
            const light=u*lightX+z*lightZ;
            const lit=smooth(-.012,.025,light)*disc;
            // A stable, deliberately stylised surface, not a photographic moon map.
            let maria=0;
            if (disc > 0) for(const [cx,cy,cr] of craters){const d=Math.hypot(u-cx,v-cy)/cr;maria+=.095*(1-smooth(.25,1.1,d))-.026*Math.exp(-((d-.93)**2)/.022);}
            const grain=.012*Math.sin(u*87+v*53)*Math.sin(v*77-u*29);
            const shade=clamp(.83+.17*z-maria+grain,.65,1);
            const earthshine=disc*.095*(1-illuminated)*(1-lit)*smooth(.005,.045,illuminated);
            alpha=lit+(1-lit)*(earthshine+(1-earthshine)*halo);
            const bright=alpha?lit/alpha:0;
            const dark=[133,158,188], silver=[241*shade,245*shade,255*shade];
            [red,green,blue]=dark.map((c,i)=>mix(c,silver[i],bright));
        }
        if(eclipse?.family==='solar'&&sun){
            // Anti-aliased lunar silhouette, visible only against the solar disc/inner halo.
            const shadow=1-smooth(eclipse.radius-.013,eclipse.radius+.013,Math.hypot(u-eclipse.dx,v-eclipse.dy));
            const disc=1-smooth(.97,1.015,r);
            if(eclipse.coverage>0){
                const total=eclipse.kind==='total'&&eclipse.coverage>=.999;
                const corona=total?(.64*Math.exp(-3.3*Math.max(0,r-1))*(1-smooth(1.7,2.24,r))*(.85+.15*Math.sin(Math.atan2(v,u)*11)**2)):0;
                const mask=shadow*Math.max(disc,total?1-smooth(1.04,1.07,r):0);
                if(total){alpha=Math.max(alpha,corona);if(r>1.04){red=255;green=238;blue=199;}}
                // Darken the actual overlapping disc; preserve the surrounding corona.
                red=mix(red,15,mask);green=mix(green,20,mask);blue=mix(blue,29,mask);
                alpha=Math.max(alpha,mask);
            }
        }else if(eclipse?.family==='lunar'&&!sun&&r<1.02){
            const shadow=eclipse.kind==='penumbral'?0:1-smooth(eclipse.radius-.07,eclipse.radius+.07,Math.hypot(u-eclipse.dx,v-eclipse.dy));
            const dim=1-.30*eclipse.penumbra;
            const shade=clamp(red/241,.55,1);
            red=mix(red*dim,177*shade,shadow);green=mix(green*dim,74*shade,shadow);blue=mix(blue*dim,44*shade,shadow);
        }
        const i=(y*size+x)*4;data[i]=red;data[i+1]=green;data[i+2]=blue;data[i+3]=255*clamp(alpha);
    }
    return data;
}
