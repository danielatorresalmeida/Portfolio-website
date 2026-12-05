// Render-resolution policy. CSS sizing, camera, textures, and shadows stay unchanged.
export const QUALITY_NAMES = Object.freeze({high:['High','Alta'],balanced:['Balanced','Equilibrada'],low:['Low','Baixa']});
const tiers = ['low','balanced','high'];
const settings = {low:{ratio:.75,pixels:900_000},balanced:{ratio:1,pixels:1_500_000},high:{ratio:1.5,pixels:3_000_000}};
export function qualityMode(value) { return value==='auto'||tiers.includes(value) ? value : 'auto'; }
export function renderRatio(tier,width,height,dpr=1,maxDimension=4096) {
    const s=settings[tiers.includes(tier)?tier:'high'];
    if (![width,height,dpr,maxDimension].every(n=>Number.isFinite(n)&&n>0)) return 1;
    return Math.min(dpr,s.ratio,Math.sqrt(s.pixels/width/height),maxDimension/width,maxDimension/height);
}
// Only sample consecutive frames requested for continuous animation. Ignore idle
// gaps and suspend/resume. A window of slow samples lowers quality; three fast
// windows raise it, with a cooldown in either direction to avoid oscillation.
export function createQualityController(initial='auto') {
    let mode=qualityMode(initial),tier=mode==='auto'?'high':mode;
    let samples=[],fastWindows=0,lastChange=-Infinity;
    function reset(){samples=[];fastWindows=0;}
    return {
        get mode(){return mode;}, get tier(){return tier;}, reset,
        select(value,now=0){mode=qualityMode(value);tier=mode==='auto'?'high':mode;lastChange=now;reset();return tier;},
        sample(now,interval,cost,continuous){
            if(mode!=='auto')return false;
            if(!continuous||!Number.isFinite(now)||!Number.isFinite(interval)||!Number.isFinite(cost)||interval<=0||interval>250||cost<0){reset();return false;}
            if(now-lastChange<8000){reset();return false;}
            samples.push(Math.max(interval,cost));if(samples.length<24)return false;
            samples.sort((a,b)=>a-b);const p75=samples[17];samples=[];
            const index=tiers.indexOf(tier);let next=index;
            if(p75>25){fastWindows=0;next=Math.max(0,index-1);}
            else if(p75<18){fastWindows++;if(fastWindows>=3)next=Math.min(2,index+1);}
            else fastWindows=0;
            if(next===index)return false;
            tier=tiers[next];lastChange=now;reset();return true;
        }
    };
}
