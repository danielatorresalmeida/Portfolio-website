// Standalone interactive exhibit, inspired by the original Task Manager.
export const storageKey='torresalmeida.immersive.tasks.v1';
export const pageSize=4;
const filters=['all','pending','done'];
export function initialTasks(pt=false){
 return {items:(pt?['Explorar o mundo','Consultar o portfólio','Experimentar uma demo']:['Explore the world','Review the portfolio','Try a demo']).map((title,i)=>({id:i+1,title,done:i===0})),nextId:4,filter:'all',page:0};
}
export function loadTasks(storage,pt=false){
 const fallback=initialTasks(pt);
 try{
  const raw=JSON.parse(storage.getItem(storageKey));
  if(!raw||!Array.isArray(raw.items)||raw.items.length>100)return fallback;
  const ids=new Set();
  for(const item of raw.items){
   if(!item||!Number.isSafeInteger(item.id)||item.id<1||ids.has(item.id)||typeof item.title!=='string'||!item.title.trim()||item.title.length>80||typeof item.done!=='boolean')return fallback;
   ids.add(item.id);
  }
  if(!Number.isSafeInteger(raw.nextId)||raw.nextId<=Math.max(0,...ids)||raw.nextId>=Number.MAX_SAFE_INTEGER)return fallback;
  return {...fallback,items:raw.items,nextId:raw.nextId};
 }catch{return fallback}
}
export function saveTasks(storage,state){
 try{storage.setItem(storageKey,JSON.stringify({items:state.items,nextId:state.nextId}));return true}catch{return false}
}
export function visibleTasks(state){
 return state.items.filter(t=>state.filter==='all'||(state.filter==='done'?t.done:!t.done));
}
export function taskCounts(state){
 const done=state.items.filter(t=>t.done).length;return {total:state.items.length,done,pending:state.items.length-done};
}
export function changeTasks(state,action,value){
 let next=state;
 if(action==='filter'&&filters.includes(value))next={...state,filter:value,page:0};
 else if(action==='page'&&Number.isInteger(value))next={...state,page:state.page+value};
 else if(action==='add'&&typeof value==='string'&&value.trim()&&state.items.length<100&&state.nextId<Number.MAX_SAFE_INTEGER){
  next={...state,items:[...state.items,{id:state.nextId,title:value.trim().slice(0,80),done:false}],nextId:state.nextId+1,filter:state.filter==='done'?'all':state.filter};
  next.page=Math.floor((visibleTasks(next).length-1)/pageSize);
 }else if(action==='toggle'&&state.items.some(t=>t.id===value))next={...state,items:state.items.map(t=>t.id===value?{...t,done:!t.done}:t)};
 else if(action==='delete'&&state.items.some(t=>t.id===value))next={...state,items:state.items.filter(t=>t.id!==value)};
 else if(action==='edit'&&typeof value?.title==='string'&&value.title.trim()&&state.items.some(t=>t.id===value.id))next={...state,items:state.items.map(t=>t.id===value.id?{...t,title:value.title.trim().slice(0,80)}:t)};
 if(next===state)return state;
 return {...next,page:Math.max(0,Math.min(next.page,Math.ceil(visibleTasks(next).length/pageSize)-1))};
}
export function drawTasks(canvas,state,tr){
 const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
 ctx.clearRect(0,0,w,h);ctx.fillStyle='#12271f';ctx.fillRect(0,0,w,h);
 const text=(s,x,y,size,color='#f1ede4',max=w-x-12)=>{ctx.fillStyle=color;ctx.font='600 '+size+'px system-ui';ctx.fillText(s,x,y,max)};
 const rect=(x,y,rw,rh,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,rw,rh)};
 const counts=taskCounts(state),list=visibleTasks(state);
 text('TASK MANAGER',24,42,30);text(counts.done+'/'+counts.total+' '+tr('complete','concluídas'),24,80,23,'#b9d7bf');
 rect(700,20,236,64,'#d7b980');text(tr('+ New task','+ Nova tarefa'),720,61,24,'#172c24',200);
 ['all','pending','done'].forEach((id,i)=>{const x=24+i*304,active=id===state.filter;rect(x,105,294,55,active?'#d7b980':'#294438');text([tr('All','Todas'),tr('Pending','Pendentes'),tr('Done','Concluídas')][i],x+16,141,25,active?'#172c24':'#f1ede4',260)});
 const page=list.slice(state.page*pageSize,(state.page+1)*pageSize);
 page.forEach((t,i)=>{const y=178+i*76;rect(24,y,912,66,'#294438');rect(38,y+12,42,42,t.done?'#d7b980':'#12271f');text(t.done?'✓':'○',45,y+45,28,t.done?'#172c24':'#b9d7bf');text(t.title,98,y+43,26,t.done?'#b9d7bf':'#f1ede4',805)});
 if(!page.length)text(tr('No tasks in this view','Sem tarefas nesta vista'),40,235,26,'#b9d7bf');
 const pages=Math.max(1,Math.ceil(list.length/pageSize));
 rect(24,498,190,58,state.page>0?'#d7b980':'#294438');text('‹ '+tr('Previous','Anterior'),36,535,23,state.page>0?'#172c24':'#b9d7bf',166);
 text((state.page+1)+' / '+pages,435,535,25);
 rect(746,498,190,58,state.page+1<pages?'#d7b980':'#294438');text(tr('Next','Seguinte')+' ›',758,535,23,state.page+1<pages?'#172c24':'#b9d7bf',166);
}
export function taskScreenAction(u,v,state){
 const x=u*960,y=v*580;
 if(x>=700&&x<=936&&y>=20&&y<=84)return ['addPanel'];
 if(y>=105&&y<=160&&x>=24&&x<936){const i=Math.floor((x-24)/304);if((x-24)%304<294)return ['filter',filters[i]]}
 if(x>=24&&x<=936&&y>=178&&y<482&&(y-178)%76<66){const t=visibleTasks(state)[state.page*pageSize+Math.floor((y-178)/76)];if(t)return [x<=90?'toggle':'editPanel',t.id]}
 if(y>=498&&y<=556){if(x>=24&&x<=214)return ['page',-1];if(x>=746&&x<=936)return ['page',1]}
 return null;
}
