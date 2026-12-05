// Shared, local DevFlow Hub evidence for both portfolio routes. No external image requests.
export const DEVFLOW_QA = Object.freeze({date:'2026-11-30',revision:'c004318',run:'https://github.com/danielatorresalmeida/DevFlow_Hub/actions/runs/46490028564'});
export const DEVFLOW_SHOTS = Object.freeze([
  [
    "02-dashboard-en-light-desktop",
    "Dashboard",
    "Painel principal"
  ],
  [
    "03-projects-en-light-desktop",
    "Project list",
    "Lista de projetos"
  ],
  [
    "04-project-detail-en-light-desktop",
    "Project details",
    "Detalhes do projeto"
  ],
  [
    "05-kanban-en-light-desktop",
    "Kanban board",
    "Quadro Kanban"
  ],
  [
    "05b-task-drawer-en-light-desktop",
    "Task creation",
    "Criação de tarefa"
  ],
  [
    "06-task-en-light-desktop",
    "Task and documents",
    "Tarefa e documentos"
  ],
  [
    "07-calendar-en-light-desktop",
    "Task calendar",
    "Calendário de tarefas"
  ],
  [
    "viewer-task-readonly",
    "Read-only permissions",
    "Permissões de leitura"
  ],
  [
    "pt-dark-desktop-dashboard",
    "Portuguese · dark mode",
    "Português · modo escuro"
  ],
  [
    "pt-dark-tablet-kanban",
    "Tablet · Kanban",
    "Tablet · Kanban"
  ],
  [
    "pt-dark-mobile-dashboard",
    "Mobile dashboard",
    "Painel em telemóvel"
  ],
  [
    "01-login-en-light-desktop",
    "Sign-in",
    "Autenticação"
  ]
].map(Object.freeze));
export const screenshotURL = id => new URL('./assets/devflow-qa-2026-11-30/'+id+'.webp',import.meta.url);
export const wrapIndex = (index,length=DEVFLOW_SHOTS.length) => ((index%length)+length)%length;
export function renderDevflowGallery(tr){
    const el=(tag,text)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;return n;};
    const link=(text,url)=>{const a=el('a',text);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;};
    const btn=(text,action)=>{const b=el('button',text);b.type='button';b.addEventListener('click',action);return b;};
    const host=el('section');host.className='devflow-evidence shared-project-gallery';host.setAttribute('aria-label',tr('DevFlow Hub screenshots','Capturas do DevFlow Hub'));
    host.append(el('h4',tr('Application walkthrough','Aplicação em funcionamento')),el('p',tr('Real browser QA · 30 November 2026 · development candidate c004318. Not a public deployment.','Capturas reais de QA · 30 de novembro de 2026 · versão de desenvolvimento c004318. Não representam uma instalação pública.')));
    const figure=el('figure'),img=el('img'),caption=el('figcaption'),fallback=link(tr('Open full-size capture','Abrir captura em tamanho original'),screenshotURL(DEVFLOW_SHOTS[0][0]));
    img.loading='lazy';img.decoding='async';figure.append(img,caption,fallback);
    const controls=el('div');controls.className='gallery-controls shared-gallery-controls';
    const count=el('span');count.setAttribute('role','status');count.setAttribute('aria-live','polite');
    const select=el('select');select.setAttribute('aria-label',tr('Choose screenshot','Escolher captura'));
    DEVFLOW_SHOTS.forEach(([id,en,pt],i)=>{const option=el('option',tr(en,pt));option.value=String(i);select.append(option);});
    let index=0;
    function choose(n){index=wrapIndex(n);const [id,en,pt]=DEVFLOW_SHOTS[index];img.hidden=false;img.alt=tr(en,pt);img.src=screenshotURL(id).href;caption.textContent=tr(en,pt);count.textContent=`${index+1} / ${DEVFLOW_SHOTS.length}`;select.value=String(index);fallback.href=img.src;}
    const prev=btn(tr('← Previous','← Anterior'),()=>choose(index-1)),next=btn(tr('Next →','Seguinte →'),()=>choose(index+1));
    select.addEventListener('change',()=>choose(Number(select.value)));img.addEventListener('error',()=>{img.hidden=true;caption.textContent=tr('Capture unavailable','Captura indisponível');});
    controls.addEventListener('keydown',e=>{if(e.target===select||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();e.stopPropagation();choose(index+(e.key==='ArrowRight'?1:-1));}});
    controls.append(prev,count,next,select);host.append(figure,controls);choose(0);
    host.append(el('p',tr('Recorded QA baseline: 297 backend tests, 86 frontend tests and 22 browser screens, with no findings or page errors in that run. Later changes require separate validation.','Validação registada: 297 testes backend, 86 frontend e 22 ecrãs de navegador, sem ocorrências nem erros de página nessa execução. Alterações posteriores requerem validação própria.')),link(tr('QA run and artifacts','Execução QA e artefactos'),DEVFLOW_QA.run),link(tr('Development revision','Revisão de desenvolvimento'),'https://github.com/danielatorresalmeida/DevFlow_Hub/tree/'+DEVFLOW_QA.revision));
    return host;
}
