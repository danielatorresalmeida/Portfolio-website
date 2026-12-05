// Evidence-aware case-study notes, shared by the 3D detail panel and its reading view.
// These describe repository documentation, not a new verification of live services.
const entry = (source, focus, limits) => Object.freeze({source,focus:Object.freeze(focus.map(Object.freeze)),limits:Object.freeze(limits.map(Object.freeze))});
export const PROJECT_NOTES = Object.freeze({
    opus: entry('https://github.com/danielatorresalmeida/opus-laravel/blob/main/README.md',[
        ['Relational catalogue: Eloquent relationships, migrations and pivot tables for personal favourites.','Catálogo relacional: relações Eloquent, migrations e tabelas intermédias para favoritos pessoais.'],
        ['Selective Open Opus imports: server-side identifier checks, duplicate prevention and a database transaction per request.','Importação seletiva da Open Opus: verificação de identificadores no servidor, prevenção de duplicados e uma transação por pedido.']
    ],[
        ['The local catalogue remains usable when the external API is unavailable. Images and PDF scores are uploaded separately, not supplied by that API.','O catálogo local continua utilizável quando a API externa está indisponível. Imagens e partituras PDF são carregadas separadamente, não fornecidas pela API.'],
        ['Source code and case study are available; no public interactive Laravel deployment is claimed.','O código-fonte e o estudo de caso estão disponíveis; não é anunciada uma instalação Laravel interativa pública.']
    ]),
    tasks: entry('https://github.com/danielatorresalmeida/gestor-tarefas-inteligente/blob/main/README.md',[
        ['Task creation, editing, state filters, duplicate-name validation and optional deadlines.','Criação e edição de tarefas, filtros por estado, validação de nomes repetidos e prazos opcionais.'],
        ['Browser storage, theme switching and an Open-Meteo weather request for Lisbon.','Armazenamento no navegador, alternância de tema e consulta meteorológica Open-Meteo para Lisboa.']
    ],[
        ['Sign-in is simulated; the application does not implement a user database or real authentication.','O login é simulado; a aplicação não implementa uma base de dados de utilizadores nem autenticação real.'],
        ['The portfolio exercise is a local illustration; the original app is linked separately.','O exercício do portefólio é uma ilustração local; a aplicação original tem uma ligação própria.']
    ]),
    todo: entry('https://github.com/danielatorresalmeida/To-Do-List-App/blob/main/README.md',[
        ['React/TypeScript application with Firebase Authentication, task organisation and calendar screens.','Aplicação React/TypeScript com Firebase Authentication, organização de tarefas e ecrãs de calendário.'],
        ['Google Calendar integration using Firebase Cloud Functions; Vitest and GitHub Actions are documented in the repository.','Integração Google Calendar através de Firebase Cloud Functions; Vitest e GitHub Actions estão documentados no repositório.']
    ],[
        ['Authentication and calendar synchronisation depend on configured external services. Their availability was not verified in this portfolio update.','A autenticação e a sincronização do calendário dependem de serviços externos configurados. A sua disponibilidade não foi verificada nesta atualização do portefólio.']
    ]),
    webclient: entry('https://github.com/danielatorresalmeida/cesae-lisboa-grupo2/blob/main/README.md',[
        ['Responsive academic group website using HTML, CSS and Bootstrap, with shared branches and pull requests.','Website académico responsivo de grupo em HTML, CSS e Bootstrap, com branches partilhadas e pull requests.']
    ],[
        ['Course filters and sorting are visual only; the reserved area has no real authentication. The contact form uses mailto.','Os filtros e a ordenação dos cursos são apenas visuais; a área reservada não tem autenticação real. O formulário de contacto utiliza mailto.'],
        ['This is a group project, not the official CESAE website. The technology emblem is an illustration, not a screenshot.','É um projeto de grupo, não o website oficial do CESAE. O símbolo das tecnologias é uma ilustração, não uma captura de ecrã.']
    ]),
    devflow: entry('https://github.com/danielatorresalmeida/DevFlow_Hub/blob/feature/public-demo-resource-guards/README.md',[
        ['React/TypeScript client, Java/Spring Boot REST API and PostgreSQL persistence, with role-based workflows and automated validation.','Cliente React/TypeScript, API REST Java/Spring Boot e persistência PostgreSQL, com fluxos sujeitos a permissões e validação automatizada.']
    ],[
        ['The twelve gallery screenshots document browser QA on 30 November 2026 (c004318), not a public release or a validation of later revisions.','As doze capturas da galeria documentam o QA no navegador de 30 de novembro de 2026 (c004318), não uma versão pública nem uma validação das revisões posteriores.'],
        ['The API exhibit is a local educational simulation, not a live DevFlow endpoint.','A demonstração da API é uma simulação educativa local, não um endpoint ativo do DevFlow.']
    ])
});
export function renderProjectNotes(id,tr,doc=globalThis.document){
    if(!Object.hasOwn(PROJECT_NOTES,id))return null;
    const notes=PROJECT_NOTES[id];
    const el=(tag,text)=>{const n=doc.createElement(tag);if(text!=null)n.textContent=text;return n;};
    const panel=el('details');panel.className='project-technical-notes';
    panel.append(el('summary',tr('Technical focus and evidence','Aspetos técnicos e evidências')));
    for(const [label,items] of [[tr('Technical focus','Aspetos técnicos'),notes.focus],[tr('Scope and limitations','Âmbito e limitações'),notes.limits]]){
        const heading=el('h4',label),list=el('ul');
        for(const pair of items)list.append(el('li',tr(...pair)));
        panel.append(heading,list);
    }
    const source=el('a',tr('Repository documentation · new tab','Documentação do repositório · novo separador'));
    source.href=notes.source;source.target='_blank';source.rel='noopener noreferrer';panel.append(source);
    return panel;
}
