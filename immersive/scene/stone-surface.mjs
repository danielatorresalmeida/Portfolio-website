// Subtle procedural stone albedo. Repeats at a fixed world-space scale.
export const STONE_SIZE = 256;
export const STONE_SPAN = 1.44;
const wrap = (n,m) => ((n%m)+m)%m;
const hash = (x,y,seed) => {
    let h = Math.imul(x+seed, 374761393) ^ Math.imul(y+seed, 668265263);
    h = Math.imul(h^(h>>>13), 1274126177);
    return ((h^(h>>>16))>>>0)/4294967295;
};
function noise(u,v,n,seed){
    const x=wrap(u,1)*n,y=wrap(v,1)*n;
    const ix=Math.floor(x),iy=Math.floor(y);
    const s=t=>t*t*(3-2*t),a=s(x-ix),b=s(y-iy);
    const at=(i,j)=>hash(wrap(i,n),wrap(j,n),seed);
    return (at(ix,iy)*(1-a)+at(ix+1,iy)*a)*(1-b)+(at(ix,iy+1)*(1-a)+at(ix+1,iy+1)*a)*b;
}
export function stoneSample(kind,u,v){
    if(!['foundation','pavers'].includes(kind)||![u,v].every(Number.isFinite))throw new RangeError('Invalid stone sample');
    u=wrap(u,1);v=wrap(v,1);
    const grain=(noise(u,v,8,41)-.5)*7+(noise(u,v,32,93)-.5)*5+(noise(u,v,128,117)-.5)*4;
    if(kind==='foundation')return Math.round(249+grain*.65);
    // Four staggered courses, two slabs per course; tile repeats on both axes.
    const row=Math.floor(v*4),t=v*4-row;
    const shifted=wrap(u+(row%2)*.25,1)*2;
    const col=Math.floor(shifted),s=shifted-col;
    const edge=Math.min(s,1-s,t*.5,(1-t)*.5);
    const joint=Math.max(0,1-edge/.018);
    const slab=hash(col,row,29)*8-4;
    return Math.max(0,Math.min(255,Math.round(247+slab+grain-joint*30)));
}
export function stonePixels(kind,size=STONE_SIZE){
    if(!Number.isInteger(size)||size<16||size>1024)throw new RangeError('Invalid stone texture size');
    const pixels=new Uint8ClampedArray(size*size*4);
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
        const shade=stoneSample(kind,(x+.5)/size,(y+.5)/size),i=(y*size+x)*4;
        pixels[i]=pixels[i+1]=pixels[i+2]=shade;pixels[i+3]=255;
    }
    return pixels;
}
// Planar UVs in local geometry coordinates. UVs are deliberately allowed to exceed 1.
export function stoneUV(x,z){return [x/STONE_SPAN,z/STONE_SPAN];}
