import {profile,localize} from '../resume/data/base.mjs';
const chapters=[
 {id:'music',label:['Before Code','Antes do código'],text:['Before building software, I taught music. This space introduces the professional background that later meets software in OPUS.','Antes de desenvolver software, ensinei música. Este espaço apresenta o percurso profissional que mais tarde se cruza com o software no OPUS.'],keys:[],color:0x9c7d53},
 {id:'logic',label:['Thinking in Logic','Pensar em lógica'],text:['Rules, choices and program state: the foundations of a working application.','Regras, escolhas e estado: os fundamentos de uma aplicação funcional.'],keys:['penguin'],color:0x789486},
 {id:'interfaces',label:['Building for Users','Construir para os utilizadores'],text:['Interfaces need to be usable, responsive and accessible.','As interfaces precisam de ser responsivas, acessíveis e fáceis de utilizar.'],keys:['portfolio'],color:0xa0ad91},
 {id:'interaction',label:['Making Applications Interactive','Criar aplicações interativas'],text:['Events, state and persistence connect an interface to user actions.','Eventos, estado e persistência ligam a interface às ações do utilizador.'],keys:['tasks','todo'],color:0x7899a4},
 {id:'backend',label:['Behind the Interface','Para além da interface'],text:['Explore the connection between clients, APIs, authorisation and data.','Explora a ligação entre clientes, APIs, autorização e dados.'],keys:['devflow'],color:0x918ba8},
 {id:'opus',label:['Connecting Everything','Ligar todas as peças'],text:['A classical music library connects music education with full-stack development.','Uma biblioteca de música erudita liga o ensino da música ao desenvolvimento full-stack.'],keys:['opus'],color:0xb79a61},
 {id:'next',label:['The Next Chapter','O próximo capítulo'],text:['The journey continues through training, curricular placement and new projects.','O percurso continua através da formação, do estágio curricular e de novos projetos.'],keys:[],color:0x98ad91}
];
const $=id=>document.getElementById(id);
let lang='en';try{if(localStorage.getItem('portfolio-language')==='pt-PT')lang='pt-PT'}catch{}
const tr=(en,pt)=>lang==='pt-PT'?pt:en;
let selected=-1,world=null,loading=false,request=0,detailOpen=false,readingOpen=false,lastDetailFocus=null,detailKind='chapter';
const demoState={score:0,turns:5,tasks:[true,false,false],role:'member'};
const node=(tag,text)=>{const el=document.createElement(tag);if(text)el.textContent=text;return el};
function link(label,url){const a=node('a',label);a.href=url;return a}
function button(label,fn){const b=node('button',label);b.type='button';b.addEventListener('click',()=>fn());return b}
function external(label,url){const a=link(label+' ↗',url);a.target='_blank';a.rel='noopener noreferrer';return a}
function localExhibit(c){
 const section=node('section');section.className='inline-exhibit';
 const status=node('p');status.setAttribute('role','status');
 const data=node('pre');
 if(c.id==='logic'){
  section.append(node('h3',tr('Rules and state','Regras e estado')),node('p',tr('Local JavaScript illustration, not the original C game.','Ilustração local em JavaScript, não o jogo original em C.')));
  const cast=button(tr('Cast the line','Lançar a linha'),()=>{if(demoState.turns>0){demoState.turns--;demoState.score+=10;update()}});
  const reset=button(tr('Reset','Reiniciar'),()=>{demoState.score=0;demoState.turns=5;update()});
  function update(){cast.disabled=!demoState.turns;status.textContent=tr('Score: ','Pontuação: ')+demoState.score+' · '+tr('Turns: ','Jogadas: ')+demoState.turns;data.textContent=JSON.stringify({score:demoState.score,turns:demoState.turns,gameOver:!demoState.turns},null,2)}
  section.append(cast,reset,status,data);update();
 }else if(c.id==='interaction'){
  section.append(node('h3',tr('State and events','Estado e eventos')),node('p',tr('Simplified local task example.','Exemplo local simplificado de tarefas.')));
  const progress=node('progress');progress.max=3;progress.setAttribute('aria-label',tr('Task completion','Tarefas concluídas'));
  function update(){const count=demoState.tasks.filter(Boolean).length;progress.value=count;status.textContent=tr(count+' of 3 complete',count+' de 3 concluídas')}
  section.append(progress,status);
  [['Explore the world','Explorar o mundo'],['Review a project','Consultar um projeto'],['Inspect the source','Consultar o código']].forEach((labels,i)=>{const label=node('label'),input=node('input');input.type='checkbox';input.checked=demoState.tasks[i];input.addEventListener('change',()=>{demoState.tasks[i]=input.checked;update()});label.append(input,document.createTextNode(tr(...labels)));section.append(label)});update();
 }else if(c.id==='backend'){
  section.append(node('h3',tr('Follow a request','Acompanhar um pedido')),node('p',tr('Illustrative local authorisation flow, not a live endpoint.','Fluxo local ilustrativo de autorização, não um endpoint ativo.')));
  const member=button(tr('Project member','Membro do projeto'),()=>{demoState.role='member';update()});
  const visitor=button(tr('Non-member','Sem acesso'),()=>{demoState.role='visitor';update()});
  function update(){const allowed=demoState.role==='member';member.setAttribute('aria-pressed',String(allowed));visitor.setAttribute('aria-pressed',String(!allowed));status.textContent=allowed?'200 OK':'403 Forbidden';data.textContent=JSON.stringify({request:'GET /projects/42',authorised:allowed,database:allowed?'read':'not queried',response:allowed?{id:42,name:'Example project'}:{error:'Forbidden'}},null,2)}
  section.append(member,visitor,status,data);update();
 }else return null;
 return section;
}
function chapterContent(c){
 const body=node('div');
 body.append(node('p',tr(...c.text)));
 for(const key of c.keys){
  const p=profile.projects[key];if(!p)continue;
  const article=node('article');article.className='project-evidence';
  article.append(node('h3',p.name),node('p',localize(p.status,lang)),node('p',localize(p.short,lang)),node('p',p.stack.join(' · ')));
  if(p.contribution)article.append(node('p',localize(p.contribution,lang)));
  if(p.features?.length){const ul=node('ul');for(const f of p.features)ul.append(node('li',localize(f,lang)));article.append(ul)}
  if(p.image){const img=node('img');img.src='../'+p.image;img.alt=p.alt;img.loading='lazy';article.append(img)}
  const actions=node('div');actions.className='scene-links';actions.append(external(tr('Source code · new tab','Código-fonte · novo separador'),p.repo));
  if(p.review)actions.append(external('PR #53',p.review));
  if(p.demo&&key!=='portfolio')actions.append(external(p.demoLabel?localize(p.demoLabel,lang):tr('Original demo · new tab','Demo original · novo separador'),p.demo));
  if(key==='opus')actions.append(external(tr('Full case study','Estudo de caso completo'),'../projects/opus/'));
  article.append(actions);
  if(key==='tasks'){
   const launch=button(tr('Try original app here','Experimentar aplicação original aqui'),()=>{
    if(article.querySelector('iframe'))return;
    const frame=node('iframe');frame.title=p.name;frame.src=p.demo;frame.loading='lazy';frame.referrerPolicy='no-referrer';frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-forms');article.append(frame);
    launch.disabled=true;
   });
   article.append(launch,node('p',tr('If the embedded app is blocked, use the original demo link above.','Se a aplicação incorporada for bloqueada, utiliza a ligação à demo original acima.')));
  }
  body.append(article);
 }
 const exhibit=localExhibit(c);if(exhibit)body.append(exhibit);
 if(c.id==='next')body.append(node('p',localize(profile.training.expected,lang)),node('p',tr('Curricular placement: 1 March – 20 May 2027.','Estágio curricular: 1 de março a 20 de maio de 2027.')),external('CV','../resume-site-only/'),external(tr('Contact','Contacto'),'../home/#contact'));
 return body;
}
function renderDetail(){
 if(detailKind==='cv'){
  $('detail-title').textContent=tr('Curriculum vitae','Curriculum vitae');
  const frame=node('iframe');frame.title='CV';frame.src='../resume-site-only/';frame.className='cv-frame';
  $('detail-content').replaceChildren(frame,external(tr('Open CV in new tab','Abrir CV em novo separador'),'../resume-site-only/'));return;
 }
 const c=detailKind==='all'?null:chapters[selected];
 $('detail-title').textContent=c?tr(...c.label):tr('All projects','Todos os projetos');
 $('detail-content').replaceChildren(...(c?[chapterContent(c)]:chapters.filter(c=>c.keys.length).map(chapterContent)));
}
function openDetail(kind='chapter'){lastDetailFocus=document.activeElement;detailKind=typeof kind==='string'?kind:'chapter';detailOpen=true;renderDetail();$('detail-panel').hidden=false;$('detail-title').focus()}
function closeDetail(restore=true){detailOpen=false;$('detail-panel').hidden=true;if(restore&&lastDetailFocus?.isConnected)lastDetailFocus.focus();else if(restore)$('overview').focus()}
function renderReading(){
 $('reading-chapters').replaceChildren(...chapters.map(c=>{const section=node('section');section.id='reading-'+c.id;section.className='reading-chapter';section.append(node('h2',tr(...c.label)),chapterContent(c));return section}));
}
function showReading(){
 if(!world||readingOpen)return;
 readingOpen=true;renderReading();$('experience').hidden=true;$('reading').hidden=false;document.body.classList.remove('world-active');
 $('reading-toggle').textContent=tr('Return to 3D','Voltar ao 3D');
 const target=selected<0?$('reading-title'):$('reading-'+chapters[selected].id);
 target.tabIndex=-1;requestAnimationFrame(()=>{target.focus({preventScroll:true});target.scrollIntoView({block:'start'})});
}
function returnWorld(){
 if(!readingOpen)return;readingOpen=false;$('reading').hidden=true;$('experience').hidden=false;document.body.classList.add('world-active');window.scrollTo(0,0);$('reading-toggle').textContent=tr('Reading view','Versão de leitura');world?.refresh();$('reading-toggle').focus();
}
function render(){
 document.documentElement.lang=lang;
 document.title=tr('From Music to Software | Torres Almeida Digital','Da música ao software | Torres Almeida Digital');
 for(const el of document.querySelectorAll('[data-en][data-pt]'))el.textContent=tr(el.dataset.en,el.dataset.pt);
 $('language').textContent=tr('PT','EN');$('language').setAttribute('aria-label',tr('Switch to Portuguese','Mudar para inglês'));
 $('left').setAttribute('aria-label',tr('Rotate left','Rodar para a esquerda'));$('right').setAttribute('aria-label',tr('Rotate right','Rodar para a direita'));
 $('zoom-in').setAttribute('aria-label',tr('Zoom in','Aproximar'));$('zoom-out').setAttribute('aria-label',tr('Zoom out','Afastar'));
 if(readingOpen)$('reading-toggle').textContent=tr('Return to 3D','Voltar ao 3D');
 $('landmarks').replaceChildren(...chapters.map((c,i)=>{
  const b=node('button',String(i).padStart(2,'0')+' · '+tr(...c.label));b.type='button';b.setAttribute('aria-pressed',String(i===selected));b.addEventListener('click',()=>select(i));return b;
 }));
 const c=chapters[selected],links=$('scene-links');links.replaceChildren();
 $('scene-number').textContent=c?tr('CHAPTER ','CAPÍTULO ')+String(selected).padStart(2,'0'):tr('THE WORLD · 7 SPACES','O MUNDO · 7 ESPAÇOS');
 $('scene-title').textContent=c?tr(...c.label):tr('Choose your own route.','Escolhe o teu percurso.');
 $('scene-description').textContent=c?tr(...c.text):tr('Select a landmark or a chapter below. Explore the world from different angles.','Seleciona um espaço ou capítulo. Explora o mundo de diferentes ângulos.');
 if(c){
  links.append(button(tr('Explore chapter','Explorar capítulo'),openDetail));
  if(c.id==='music')links.append(button(tr('Discover logic','Descobrir lógica'),()=>select(1)));
 }else links.append(button(tr('Explore all projects','Explorar todos os projetos'),openDetail));
 links.append(button(tr('Reading view','Versão de leitura'),showReading));
 if(detailOpen)renderDetail();
}
function select(i){const restoreLandmark=!!document.activeElement?.closest('#landmarks');selected=i;closeDetail(false);render();world?.focus(i);const active=$('landmarks').children[i];if(active&&restoreLandmark)active.focus({preventScroll:true});else if(restoreLandmark)$('overview').focus({preventScroll:true})}
$('language').hidden=false;$('enter').hidden=false;
$('language').addEventListener('click',()=>{lang=tr('pt-PT','en');try{localStorage.setItem('portfolio-language',lang==='en'?'en-US':lang)}catch{}render();if(readingOpen){renderReading();(selected<0?$('reading-title'):$('reading-'+chapters[selected].id))?.scrollIntoView({block:'start'})}});
$('overview').addEventListener('click',()=>select(-1));
$('left').addEventListener('click',()=>world?.orbit(-1));
$('right').addEventListener('click',()=>world?.orbit(1));
$('zoom-in').addEventListener('click',()=>world?.zoomBy(1.2));$('zoom-out').addEventListener('click',()=>world?.zoomBy(1/1.2));
$('close-detail').addEventListener('click',()=>closeDetail());$('return-world').addEventListener('click',returnWorld);
$('reading-toggle').addEventListener('click',e=>{if(!world)return;e.preventDefault();if(readingOpen)returnWorld();else showReading()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&detailOpen&&!readingOpen)closeDetail()});
document.querySelector('.hud a[href="../home/#projects"]').addEventListener('click',e=>{if(!world||readingOpen)return;e.preventDefault();openDetail('all')});
document.querySelector('.hud a[href="../resume-site-only/"]').addEventListener('click',e=>{if(!world||readingOpen)return;e.preventDefault();openDetail('cv')});
document.querySelector('.hud .brand').addEventListener('click',e=>{if(!world||readingOpen)return;e.preventDefault();select(-1)});

function exit(){
 request++;loading=false;closeDetail(false);readingOpen=false;$('reading').hidden=true;document.body.classList.remove('world-active');world?.dispose();world=null;$('viewport').replaceChildren();
 $('experience').hidden=true;$('entry').hidden=false;$('enter').disabled=false;$('enter').focus();
}
$('exit').addEventListener('click',exit);
$('enter').addEventListener('click',async()=>{
 if(loading||world)return;
 loading=true;const token=++request;$('enter').disabled=true;
 $('entry-status').textContent=tr('Opening the world…','A abrir o mundo…');
 try{
  const T=await import('https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js');
  if(token!==request)return;
  $('entry').hidden=true;$('experience').hidden=false;document.body.classList.add('world-active');window.scrollTo(0,0);selected=-1;render();
  world=createWorld(T);$('overview').focus();
  $('world-status').textContent=tr('Drag to rotate · scroll or pinch to zoom · select a landmark','Arrasta para rodar · roda do rato ou pinça para zoom · seleciona um espaço');
  $('entry-status').textContent='';
 }catch(error){console.warn('3D world unavailable',error);exit();$('entry-status').textContent=tr('3D is unavailable. You can still browse all chapters below.','O 3D não está disponível. Podes consultar todos os capítulos abaixo.')}
 finally{loading=false;$('enter').disabled=false}
});
render();

function createWorld(T){
 const mount=$('viewport'),renderer=new T.WebGLRenderer({antialias:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.2;
 renderer.domElement.setAttribute('aria-hidden','true');mount.append(renderer.domElement);
 const scene=new T.Scene();scene.background=new T.Color(0xe5e2d6);
 const camera=new T.OrthographicCamera(-12,12,9,-9,.1,120);
 const resources=new Set(),hits=[],centers=[],markers=[];
 const track=x=>{resources.add(x);return x};
 const mat=color=>track(new T.MeshStandardMaterial({color,roughness:.8}));
 const dark=mat(0x20382d),ivory=mat(0xf0e7d3),gold=mat(0xb79a61),wood=mat(0x795b43),screen=mat(0x183e43),mint=mat(0xb9d7bf);
 const mesh=(g,geometry,material,x,y,z,index)=>{
  const m=new T.Mesh(track(geometry),material);m.position.set(x,y,z);g.add(m);
  if(index!==undefined){m.userData.index=index;hits.push(m)}return m;
 };
 const box=(g,w,h,d,x,y,z,m,i)=>mesh(g,new T.BoxGeometry(w,h,d),m,x,y,z,i);
 const cylinder=(g,r,h,x,y,z,m,i)=>mesh(g,new T.CylinderGeometry(r,r,h,24),m,x,y,z,i);
 const ball=(g,r,x,y,z,m,i)=>mesh(g,new T.SphereGeometry(r,12,10),m,x,y,z,i);
 const line=(g,a,b,r,m,i)=>{
  const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A);
  const obj=mesh(g,new T.CylinderGeometry(r,r,d.length(),8),m,...A.add(B).multiplyScalar(.5).toArray(),i);
  obj.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return obj;
 };
 const base=mat(0xb8b69e);
 cylinder(scene,10.6,.42,0,-.23,0,base);
 cylinder(scene,2.1,.2,0,.08,0,dark);
 for(let i=0;i<5;i++)cylinder(scene,.09,.4,(i-2)*.4,.36,0,gold);
 scene.add(new T.HemisphereLight(0xfff8e8,0x83978a,2.7));
 const sun=new T.DirectionalLight(0xffe9c8,2.2);sun.position.set(-8,14,9);scene.add(sun);
 function piano(g,i){
  box(g,2.55,.35,1.25,0,1,.03,dark,i);
  box(g,2.55,.2,.88,0,.96,.98,wood,i);
  for(let k=0;k<13;k++)box(g,.17,.08,.72,(k-6)*.18,1.11,.99,ivory,i);
  for(const k of [0,1,3,4,5,7,8,10,11])box(g,.095,.1,.4,(k-5.5)*.18,1.18,.76,dark,i);
  for(const x of [-1,1])for(const z of [-.4,.4])box(g,.13,.8,.13,x,.4,z,wood,i);
  box(g,1.2,.15,.58,0,.55,1.72,wood,i);box(g,.75,.4,.06,0,1.46,-.35,ivory,i);
 }
 function display(g,i,x,y,z,w,h){
  box(g,w+.12,h+.12,.18,x,y,z,dark,i);box(g,w,h,.035,x,y,z+.11,screen,i);
  for(let k=0;k<3;k++)box(g,w*.7,.065,.025,x,y+h*.24-k*h*.22,z+.135,mint,i);
 }
 chapters.forEach((c,i)=>{
  const angle=(i/chapters.length)*Math.PI*2-Math.PI/2;
  const x=Math.cos(angle)*7.15,z=Math.sin(angle)*7.15;
  centers.push(new T.Vector3(x,.7,z));
  const g=new T.Group();g.position.set(x,0,z);g.rotation.y=Math.atan2(-x,-z);scene.add(g);
  const tile=mat(c.color);
  const platform=cylinder(g,2.45,.35,0,.04,0,tile,i);platform.geometry.rotateY(Math.PI/24);
  line(scene,[0,.05,0],[x,.05,z],.075,gold,i);
  const marker=cylinder(g,.19,.22,0,2.95,0,gold,i);markers.push(marker);
  if(i===0){piano(g,i)}
  else if(i===1){box(g,2.7,.18,1.35,0,.9,0,wood,i);for(const a of [-1,1])box(g,.15,.78,.15,a,.45,-.4,dark,i);box(g,1.7,1.28,.65,0,1.68,-.24,ivory,i);display(g,i,0,1.68,.12,1.4,.93);box(g,1.52,.14,.55,0,1.08,.66,dark,i);for(let k=0;k<8;k++)box(g,.13,.06,.16,(k-3.5)*.17,1.19,.66,ivory,i)}
  else if(i===2){display(g,i,-.45,1.6,-.25,2.4,1.45);box(g,.18,1,.2,-.45,.7,-.25,dark,i);display(g,i,1.05,.9,.35,.78,1.1);display(g,i,1.55,.56,.85,.4,.7)}
  else if(i===3){display(g,i,0,1.6,0,2.75,1.65);box(g,.58,.8,.55,0,.5,0,dark,i);for(let j=0;j<3;j++){box(g,.48,.35,.4,(j-1)*.8,.3,1.05,ivory,i);box(g,.25,.05,.03,(j-1)*.8,.35,1.27,mint,i)}}
  else if(i===4){const pts=[[-1.25,.75,0],[0,1.8,0],[1.25,.75,0],[0,.55,1]];for(const [a,b] of [[0,1],[1,2],[1,3]])line(g,pts[a],pts[b],.055,gold,i);for(let j=0;j<3;j++)box(g,.65,.65,.65,...pts[j],dark,i);for(let j=0;j<3;j++)cylinder(g,.4,.15,0,.35+j*.17,1,mint,i)}
  else if(i===5){piano(g,i);for(const a of [-1.65,1.65]){box(g,.55,2,.6,a,1.1,-.65,wood,i);for(let k=0;k<4;k++)for(let b=0;b<3;b++)box(g,.12,.28,.4,a+(b-1)*.15,.4+k*.42,-.62,b===1?gold:ivory,i)}}
  else{for(const a of [-1,1])box(g,.25,2.5,.4,a,1.3,0,dark,i);box(g,2.25,.28,.4,0,2.55,0,gold,i);box(g,1.7,.12,2,0,.28,.9,ivory,i);for(let k=0;k<3;k++)box(g,1.4-k*.3,.12,.33,0,.36+k*.12,1.5-k*.35,gold,i)}
  // Numbered signs are illustrative labels, not project screenshots.
  const c2=document.createElement('canvas');c2.width=256;c2.height=128;const ctx=c2.getContext('2d');ctx.fillStyle='#20382d';ctx.fillRect(0,0,256,128);ctx.fillStyle='#f1ede4';ctx.font='bold 72px system-ui';ctx.textAlign='center';ctx.fillText(String(i).padStart(2,'0'),128,91);
  const tex=track(new T.CanvasTexture(c2));tex.colorSpace=T.SRGBColorSpace;
  const sign=mesh(g,new T.PlaneGeometry(.85,.43),track(new T.MeshBasicMaterial({map:tex,toneMapped:false,side:T.DoubleSide})),0,.36,2.12,i);sign.rotation.x=-.35;
 });
 let angle=.65,goalAngle=.65,target=new T.Vector3(),goal=new T.Vector3(),zoom=1,goalZoom=1,raf=0,disposed=false,lastTime=0;
 const wrapAngle=a=>Math.atan2(Math.sin(a),Math.cos(a));
 const clampZoom=z=>T.MathUtils.clamp(z,.75,4.5);
 function zoomBy(factor){goalZoom=clampZoom(goalZoom*factor);schedule()}
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 function draw(now){
  raf=0;if(disposed)return;
  const dt=lastTime?Math.min(50,now-lastTime):16.67;lastTime=now;
  const blend=reduced.matches?1:1-Math.exp(-dt/145);
  target.lerp(goal,blend);zoom+=(goalZoom-zoom)*blend;angle+=wrapAngle(goalAngle-angle)*blend;
  const moving=target.distanceTo(goal)>.008||Math.abs(zoom-goalZoom)>.002||Math.abs(wrapAngle(goalAngle-angle))>.002;
  if(!moving){target.copy(goal);zoom=goalZoom;angle=goalAngle;lastTime=0}
  camera.zoom=zoom;camera.updateProjectionMatrix();
  camera.position.set(target.x+Math.sin(angle)*24,target.y+23,target.z+Math.cos(angle)*24);camera.lookAt(target);renderer.render(scene,camera);
  if(moving)schedule();
 }
 function schedule(){if(!disposed&&!raf)raf=requestAnimationFrame(draw)}
 function focus(i){
  if(i<0){goal.set(0,.35,0);goalZoom=1;goalAngle=angle+wrapAngle(.65-angle)}else{goal.copy(centers[i]);goalZoom=2.4;goalAngle=angle+wrapAngle(Math.atan2(-centers[i].x,-centers[i].z)+.35-angle)}
  markers.forEach((m,j)=>m.scale.setScalar(j===i?1.65:1));schedule();
 }
 function resize(){const w=mount.clientWidth,h=mount.clientHeight;if(!w||!h)return;const aspect=w/h,half=Math.max(12.7,12.7/aspect);camera.left=-half*aspect;camera.right=half*aspect;camera.top=half;camera.bottom=-half;renderer.setSize(w,h,false);schedule()}
 const obs=new ResizeObserver(resize);obs.observe(mount);
 const ray=new T.Raycaster(),pointer=new T.Vector2();
 function pick(e){const r=renderer.domElement.getBoundingClientRect();if(!r.width||!r.height)return;pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(pointer,camera);const hit=ray.intersectObjects(hits,false)[0];if(hit)select(hit.object.userData.index)}
 function lost(e){e.preventDefault();exit();$('entry-status').textContent=tr('3D rendering stopped. The reading view remains available.','A renderização 3D foi interrompida. A versão de leitura continua disponível.')}
 const canvas=renderer.domElement,points=new Map();let dragged=false;
 function down(e){if(e.button!==0&&e.pointerType==='mouse')return;if(!points.size)dragged=false;points.set(e.pointerId,{x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY});canvas.setPointerCapture(e.pointerId)}
 function move(e){
  const old=points.get(e.pointerId);if(!old)return;
  const dx=e.clientX-old.x,dy=e.clientY-old.y;
  if(points.size===2){
   const other=[...points.entries()].find(([id])=>id!==e.pointerId)?.[1];
   if(other){const before=Math.hypot(old.x-other.x,old.y-other.y),after=Math.hypot(e.clientX-other.x,e.clientY-other.y);if(before>8)zoomBy(after/before)}
   dragged=true;
  }else if(points.size===1){
   if(Math.hypot(e.clientX-old.startX,e.clientY-old.startY)>5)dragged=true;
   if(dragged){goalAngle-=dx*.008;schedule()}
  }
  points.set(e.pointerId,{...old,x:e.clientX,y:e.clientY});
 }
 function up(e){if(!points.has(e.pointerId))return;points.delete(e.pointerId);if(!points.size&&!dragged&&e.type==='pointerup')pick(e);if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId)}
 function wheel(e){if(e.ctrlKey||e.metaKey)return;e.preventDefault();const factor=e.deltaMode===1?16:e.deltaMode===2?mount.clientHeight:1;zoomBy(Math.exp(-T.MathUtils.clamp(e.deltaY*factor,-180,180)*.0025))}
 canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('lostpointercapture',up);canvas.addEventListener('wheel',wheel,{passive:false});canvas.addEventListener('webglcontextlost',lost);
 resize();focus(-1);
 return{focus,zoomBy,refresh:resize,orbit(step){goalAngle+=step*Math.PI/6;schedule()},dispose(){disposed=true;cancelAnimationFrame(raf);obs.disconnect();canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointercancel',up);canvas.removeEventListener('lostpointercapture',up);canvas.removeEventListener('wheel',wheel);canvas.removeEventListener('webglcontextlost',lost);for(const r of resources)r.dispose();renderer.dispose();canvas.remove()}}
}
