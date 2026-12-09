// Procedural, horizontally seamless cloud texture. Artistic weather, not meteorological data.
export const CLOUD_WIDTH=512, CLOUD_HEIGHT=256;
const profiles={
    partly:{count:5,coverage:.57,opacity:.83,stretch:1,base:[246,249,250],shadow:[152,173,191]},
    cloudy:{count:9,coverage:.35,opacity:.78,stretch:1.55,base:[225,232,237],shadow:[127,148,167]},
    rain:{count:8,coverage:.38,opacity:.78,stretch:1.35,base:[171,188,201],shadow:[80,99,120]},
    storm:{count:10,coverage:.25,opacity:.95,stretch:1.45,base:[112,131,150],shadow:[31,42,61]},
    snow:{count:8,coverage:.40,opacity:.75,stretch:1.4,base:[234,239,244],shadow:[141,161,182]}
};
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
const mix=(a,b,t)=>a+(b-a)*t;
const wrap=(x,n)=>((x%n)+n)%n;
function random(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
function noiseGrid(nx,ny,rng){
    const values=Float32Array.from({length:nx*(ny+1)},rng);
    return (u,v)=>{const x=wrap(u,1)*nx,y=clamp(v)*ny,ix=Math.floor(x),iy=Math.min(ny-1,Math.floor(y));const tx=smooth(0,1,x-ix),ty=smooth(0,1,y-iy);const at=(i,j)=>values[j*nx+wrap(i,nx)];return mix(mix(at(ix,iy),at(ix+1,iy),tx),mix(at(ix,iy+1),at(ix+1,iy+1),tx),ty);};
}
export function cloudField(kind,width=CLOUD_WIDTH,height=CLOUD_HEIGHT){
    const p=profiles[kind];const alpha=new Float32Array(width*height),shade=new Float32Array(width*height);
    if(!p)return {width,height,alpha,shade};
    const rng=random(0x51983+['partly','cloudy','rain','storm','snow'].indexOf(kind)*7919);
    const noise=[noiseGrid(11,8,rng),noiseGrid(25,18,rng),noiseGrid(57,41,rng)];
    const forms=Array.from({length:p.count},(_,i)=>({x:wrap((i+.3+rng()*.7)/p.count,1),y:.09+rng()*.38,rx:(.105+rng()*.07)*p.stretch,ry:.055+rng()*.085}));
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
        const u=x/width,v=y/height;let envelope=0;
        for(const f of forms){const dx=Math.min(Math.abs(u-f.x),1-Math.abs(u-f.x))/f.rx,dy=(v-f.y)/f.ry;envelope=Math.max(envelope,Math.exp(-1.9*(dx*dx+dy*dy)));}
        const n=.55*noise[0](u,v)+.30*noise[1](u,v)+.15*noise[2](u,v);
        const density=envelope*(.65+.70*n);
        const i=y*width+x;
        alpha[i]=smooth(p.coverage,p.coverage+.27,density)*p.opacity;
        shade[i]=clamp(.82-.65*v+(n-.5)*.8);
    }
    return {width,height,alpha,shade};
}
export function cloudPixels(kind,field,daylight,warmth=0){
    const data=new Uint8ClampedArray(field.width*field.height*4),p=profiles[kind];if(!p)return data;
    const d=clamp(daylight),w=clamp(warmth)*d;
    const lit=p.base.map((c,i)=>mix([100,121,147][i],c,d));
    const dark=p.shadow.map((c,i)=>mix([29,43,65][i],c,d));
    const warm=[255,196,154];
    for(let i=0;i<field.alpha.length;i++){
        for(let c=0;c<3;c++)data[4*i+c]=mix(mix(dark[c],lit[c],field.shade[i]),warm[c],w*.25*field.shade[i]);
        data[4*i+3]=255*field.alpha[i]*mix(.63,1,d);
    }
    return data;
}
