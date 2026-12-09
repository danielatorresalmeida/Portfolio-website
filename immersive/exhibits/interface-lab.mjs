// Shared state and layout rules for the illustrative responsive interface lab.
export const devices={
 desktop:{label:['Desktop','Computador'],width:1200,height:720,textureWidth:960,textureHeight:580},
 tablet:{label:['Tablet','Tablet'],width:768,height:1024,textureWidth:600,textureHeight:840},
 mobile:{label:['Mobile','Telemóvel'],width:390,height:844,textureWidth:480,textureHeight:840}
};
export const initialLab=()=>({device:'desktop',theme:'dark',large:false,section:'projects'});
export function changeLab(state,action,value){
 if(action==='device'&&Object.hasOwn(devices,value))return {...state,device:value};
 if(action==='theme')return {...state,theme:state.theme==='dark'?'light':'dark'};
 if(action==='text')return {...state,large:!state.large};
 if(action==='section'&&['projects','about'].includes(value))return {...state,section:value};
 if(action==='reset')return initialLab();
 return state;
}
export function layoutFor(device,large=false){
 const width=devices[device].width;
 return {columns:width>=1000&&!large?3:width>=600?2:1,compact:width<600,scale:large?1.25:1};
}
export function screenAction(u,v){
 if(v<.19){
  if(u<.34)return ['theme'];
  if(u<.67)return ['text'];
  return ['section'];
 }
 return null;
}
export function drawLab(canvas,state,device,tr){
 const {width:w,height:h}=canvas,ctx=canvas.getContext('2d');
 const {columns,scale}=layoutFor(device,state.large);
 const dark=state.theme==='dark';
 const bg=dark?'#12271f':'#f7f5ee',fg=dark?'#f1ede4':'#20382d',muted=dark?'#b9d7bf':'#52665a',card=dark?'#294438':'#e0e9dd',accent=dark?'#d7b980':'#355447',onAccent=dark?'#172c24':'#ffffff';
 const labels=[tr('Theme','Tema'),tr('Text','Texto'),tr('View','Vista')];
 ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
 const size=Math.round(Math.min(w/14,h/17)*scale);
 const text=(s,x,y,px,color=fg,max=w-x-12)=>{ctx.fillStyle=color;ctx.font='600 '+Math.round(px)+'px system-ui';ctx.fillText(s,x,y,max)};
 for(let i=0;i<3;i++){ctx.fillStyle=accent;ctx.fillRect(i*w/3+5,7,w/3-10,h*.19-14);text(labels[i],i*w/3+12,h*.12,size*.70,onAccent,w/3-24)}
 text('TORRES ALMEIDA.',w*.05,h*.26,size*.68,muted);
 text(state.section==='projects'?tr('Selected projects','Projetos selecionados'):tr('About the developer','Sobre a programadora'),w*.05,h*.36,size*1.1);
 if(state.section==='about'){
  const lines=[tr('Music education','Ensino da música'),tr('Software development','Desenvolvimento de software'),tr('Learning by building','Aprender a construir')];
  lines.forEach((s,i)=>{ctx.fillStyle=card;ctx.fillRect(w*.05,h*(.42+i*.15),w*.9,h*.12);text(s,w*.08,h*(.49+i*.15),size*.75)});
 }else{
  const labels=['OPUS','Task Manager','Portfolio'];
  const gap=w*.025,cw=(w*.9-gap*(columns-1))/columns,ch=(h*.51-gap*(Math.ceil(3/columns)-1))/Math.ceil(3/columns);
  labels.forEach((label,i)=>{const x=w*.05+(i%columns)*(cw+gap),y=h*.41+Math.floor(i/columns)*(ch+gap);ctx.fillStyle=card;ctx.fillRect(x,y,cw,ch);text(label,x+cw*.08,y+ch*.35,size*.75,fg,cw*.84);ctx.fillStyle=muted;ctx.fillRect(x+cw*.08,y+ch*.55,cw*.72,Math.max(3,ch*.04));ctx.fillRect(x+cw*.08,y+ch*.7,cw*.49,Math.max(3,ch*.04))});
 }
}
