// Accessible CSS gallery with optional WebGL exhibition.
let selected = 0;
let cleanupRoom = null;
export function renderGallery({chapters,profile,lang,el,link,tr}){
  const host=document.querySelector('#spatial-gallery');
  if(!host)return;
  const wasOpen=host.open;
  cleanupRoom?.();
  host.replaceChildren();
  const summary=el('summary',tr('Enter the spatial gallery','Entrar na galeria espacial'));
  const intro=el('p',tr('Explore one installation at a time. Use the arrows or select any chapter. You can return to the full reading view at any moment.','Explora uma instalação de cada vez. Utiliza as setas ou seleciona um capítulo. Podes voltar à leitura completa a qualquer momento.'));
  const stage=el('div',null,'gallery-stage');
  const mode=el('div',null,'gallery-mode');
  const enter=el('button',tr('Enter the 3D exhibition','Entrar na exposição 3D'));
  enter.type='button';
  enter.setAttribute('aria-pressed','false');
  const overview=el('button',tr('View the corridor','Ver o corredor'));
  overview.type='button';overview.hidden=true;
  const roomStatus=el('p',null,'room-status');
  roomStatus.setAttribute('role','status');
  const roomMount=el('div',null,'room-mount');
  roomMount.hidden=true;
  const fullscreen=el('button',tr('Full screen','Ecrã inteiro'));
  fullscreen.type='button';fullscreen.hidden=true;
  const updateFullscreen=()=>{fullscreen.textContent=document.fullscreenElement===host?tr('Exit full screen','Sair do ecrã inteiro'):tr('Full screen','Ecrã inteiro')};
  fullscreen.addEventListener('click',async()=>{
    try{
      if(document.fullscreenElement===host)await document.exitFullscreen();
      else await host.requestFullscreen();
    }catch(error){roomStatus.textContent=tr('Full screen is unavailable in this browser.','O ecrã inteiro não está disponível neste navegador.')}
  });
  document.addEventListener('fullscreenchange',updateFullscreen);
  mode.append(enter,overview,fullscreen,roomStatus);
  let isOverview=false;
  let room=null,loading=false,generation=0;
  function stopRoom(){
    generation++;loading=false;room?.dispose();room=null;
    roomMount.hidden=true;stage.hidden=false;overview.hidden=true;fullscreen.hidden=true;isOverview=false;
    if(document.fullscreenElement===host)document.exitFullscreen().catch(()=>{});
    overview.textContent=tr('View the corridor','Ver o corredor');
    enter.disabled=false;enter.setAttribute('aria-pressed','false');
    enter.textContent=tr('Enter the 3D exhibition','Entrar na exposição 3D');
    roomStatus.textContent='';
  }
  async function startRoom(){
    if(room||loading){stopRoom();return}
    loading=true;
    const token=++generation;
    enter.textContent=tr('Cancel loading','Cancelar carregamento');
    roomStatus.textContent=tr('Loading the 3D exhibition…','A carregar a exposição 3D…');
    try{
      const {createRoom}=await import('./room.mjs');
      if(token!==generation)return;
      const instance=await createRoom({mount:roomMount,chapters,profile,tr,onSelect:choose,initialIndex:selected});
      if(token!==generation){instance.dispose();return}
      room=instance;loading=false;roomMount.hidden=false;stage.hidden=true;overview.hidden=false;
      fullscreen.hidden=!document.fullscreenEnabled||typeof host.requestFullscreen!=='function';
      updateFullscreen();
      enter.setAttribute('aria-pressed','true');
      enter.textContent=tr('Return to simple gallery','Voltar à galeria simples');
      roomStatus.textContent=tr('Select an installation or use the chapter controls to move.','Seleciona uma instalação ou usa os controlos dos capítulos para te moveres.');
      room.focus(selected,true);
    }catch(error){
      if(token!==generation)return;
      stopRoom();
      roomStatus.textContent=tr('3D could not load. The simple gallery is still available.','Não foi possível carregar o 3D. A galeria simples continua disponível.');
      console.warn('Optional 3D exhibition unavailable',error);
    }
  }
  enter.addEventListener('click',startRoom);
  overview.addEventListener('click',()=>{
    if(!room)return;
    isOverview=!isOverview;
    overview.textContent=isOverview?tr('Return to installation','Voltar à instalação'):tr('View the corridor','Ver o corredor');
    if(isOverview){
      room.overview();
      roomStatus.textContent=tr('Corridor overview · choose an installation to approach it.','Vista do corredor · escolhe uma instalação para te aproximares.');
    }else{
      room.focus(selected);
      roomStatus.textContent=tr('Select an installation or use the chapter controls to move.','Seleciona uma instalação ou usa os controlos dos capítulos para te moveres.');
    }
  });
  const onToggle=()=>{if(!host.open)stopRoom()};
  host.addEventListener('toggle',onToggle);
  cleanupRoom=()=>{host.removeEventListener('toggle',onToggle);document.removeEventListener('fullscreenchange',updateFullscreen);stopRoom()};
  const controls=el('div',null,'gallery-controls');
  const prev=el('button',tr('← Previous','← Anterior'));
  const next=el('button',tr('Next →','Seguinte →'));
  prev.type=next.type='button';
  const count=el('p',null,'gallery-count');
  count.setAttribute('role','status');
  controls.append(prev,count,next);
  const selector=el('div',null,'gallery-selector');
  selector.setAttribute('role','group');
  selector.setAttribute('aria-label',tr('Select a chapter','Selecionar um capítulo'));
  const caption=el('div',null,'gallery-caption');
  const symbols={music:'00 / MUSIC',logic:'01 / LOGIC',interfaces:'02 / INTERFACE',interaction:'03 / STATE',backend:'04 / API',opus:'05 / OPUS',next:'06 / NEXT'};
  const previews={logic:'penguin',interfaces:'portfolio',interaction:'todo',backend:'devflow',opus:'opus'};
  function paint(){
    stage.replaceChildren();
    for(let offset=-1;offset<=1;offset++){
      const index=selected+offset;
      if(index<0||index>=chapters.length)continue;
      const chapter=chapters[index];
      const panel=el('div',null,'gallery-panel gallery-panel-'+chapter.id);
      panel.dataset.position=offset===0?'center':offset<0?'left':'right';
      panel.setAttribute('aria-hidden','true');
      panel.append(el('span',symbols[chapter.id],'gallery-symbol'));
      const p=profile.projects[previews[chapter.id]];
      const src=chapter.id==='opus'?'../assets/opus-mark.svg':p?.image?'../'+p.image:null;
      if(src){
        const image=el('img');
        image.src=src;image.alt='';image.decoding='async';image.loading='lazy';
        panel.append(image);
      }else{
        panel.append(el('div',chapter.id==='music'?'♫':'+','gallery-plus'));
      }
      panel.append(el('strong',tr(...chapter.title)));
      stage.append(panel);
    }
    const chapter=chapters[selected];
    count.textContent=tr('Chapter '+(selected+1)+' of '+chapters.length,'Capítulo '+(selected+1)+' de '+chapters.length);
    prev.disabled=selected===0;next.disabled=selected===chapters.length-1;
    for(const b of selector.children)b.setAttribute('aria-pressed',String(Number(b.dataset.index)===selected));
    caption.replaceChildren(el('h3',tr(...chapter.title)),el('p',tr(...chapter.intro)));
    const actions=el('div',null,'gallery-controls');
    function destination(label,id){
      const a=link(label,'#'+id);
      a.className='primary';
      a.addEventListener('click',async(event)=>{
        event.preventDefault();
        if(document.fullscreenElement===host){try{await document.exitFullscreen()}catch{}}
        host.open=false;
        const section=document.getElementById(id);
        const heading=document.getElementById(id+'-title');
        if(section&&heading){
          history.replaceState(null,'','#'+id);
          heading.tabIndex=-1;
          requestAnimationFrame(()=>{heading.focus({preventScroll:true});section.scrollIntoView({block:'start'})});
        }
      });
      return a;
    }
    actions.append(destination(tr('Explore this chapter ↓','Explorar este capítulo ↓'),chapter.id));
    if(['logic','interaction','backend'].includes(chapter.id))actions.append(destination(tr('Try the interactive exhibit ↓','Experimentar a demonstração ↓'),chapter.id+'-exhibit'));
    caption.append(actions);
  }
  function choose(index){selected=Math.max(0,Math.min(chapters.length-1,index));paint();isOverview=false;overview.textContent=tr('View the corridor','Ver o corredor');if(room){room.focus(selected);roomStatus.textContent=tr('Select an installation or use the chapter controls to move.','Seleciona uma instalação ou usa os controlos dos capítulos para te moveres.')}}
  chapters.forEach((chapter,i)=>{
    const b=el('button',String(i).padStart(2,'0'));
    b.type='button';b.dataset.index=i;b.setAttribute('aria-label',tr(...chapter.title));
    b.addEventListener('click',()=>choose(i));selector.append(b);
  });
  prev.addEventListener('click',()=>choose(selected-1));next.addEventListener('click',()=>choose(selected+1));
  // Native buttons are the keyboard and touch controls; no intercepted page scrolling.
  host.append(summary,intro,mode,stage,roomMount,controls,selector,caption);
  host.open=wasOpen;
  paint();
}
