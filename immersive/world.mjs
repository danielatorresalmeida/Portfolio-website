import { profile, localize } from '../resume/data/base.mjs';
import { whiteNotes, blackSlots, noteName, createInstrument, newFishingGame, castAt, gridSize } from './playables.mjs';
import { devices, initialLab, changeLab, layoutFor, screenAction, drawLab } from './interface-lab.mjs';
import { initialTasks, loadTasks, saveTasks, visibleTasks, taskCounts, changeTasks, drawTasks, taskScreenAction } from './task-lab.mjs';
import { roles, locations, requestPlan, frameAt } from './api-lab.mjs';
let lab = initialLab();
const chapters = [
    { id: 'music', label: ['Before Code', 'Antes do código'], text: ['Before building software, I taught music. This space introduces the professional background that later meets software in OPUS.', 'Antes de desenvolver software, ensinei música. Este espaço apresenta o percurso profissional que mais tarde se cruza com o software no OPUS.'], keys: [], color: 0x9c7d53 },
    { id: 'logic', label: ['Thinking in Logic', 'Pensar em lógica'], text: ['Rules, choices and program state: the foundations of a working application.', 'Regras, escolhas e estado: os fundamentos de uma aplicação funcional.'], keys: ['penguin'], color: 0x789486 },
    { id: 'interfaces', label: ['Building for Users', 'Construir para os utilizadores'], text: ['Interfaces need to be usable, responsive and accessible.', 'As interfaces precisam de ser responsivas, acessíveis e fáceis de utilizar.'], keys: ['portfolio'], color: 0xa0ad91 },
    { id: 'interaction', label: ['Making Applications Interactive', 'Criar aplicações interativas'], text: ['Events, state and persistence connect an interface to user actions.', 'Eventos, estado e persistência ligam a interface às ações do utilizador.'], keys: ['tasks', 'todo'], color: 0x7899a4 },
    { id: 'backend', label: ['Behind the Interface', 'Para além da interface'], text: ['Explore the connection between clients, APIs, authorisation and data.', 'Explora a ligação entre clientes, APIs, autorização e dados.'], keys: ['devflow'], color: 0x918ba8 },
    { id: 'opus', label: ['Connecting Everything', 'Ligar todas as peças'], text: ['A classical music library connects music education with full-stack development.', 'Uma biblioteca de música erudita liga o ensino da música ao desenvolvimento full-stack.'], keys: ['opus'], color: 0xb79a61 },
    { id: 'next', label: ['The Next Chapter', 'O próximo capítulo'], text: ['The journey continues through training, curricular placement and new projects.', 'O percurso continua através da formação, do estágio curricular e de novos projetos.'], keys: [], color: 0x98ad91 }
];
const $ = id => document.getElementById(id);
let lang = 'en'; try { if (localStorage.getItem('portfolio-language') === 'pt-PT') lang = 'pt-PT' } catch { }
const tr = (en, pt) => lang === 'pt-PT' ? pt : en;
let selected = -1, world = null, loading = false, request = 0, detailOpen = false, readingOpen = false, lastDetailFocus = null, detailKind = 'chapter';
let apiRole = 'member', apiPlan = requestPlan(apiRole), apiIndex = -1, apiProgress = 0, apiRunning = false, apiRAF = 0;
const apiReduced = matchMedia('(prefers-reduced-motion: reduce)');
const apiRoleNames = { member: ['Project member', 'Membro do projeto'], viewer: ['Viewer · attempt to edit', 'Leitor · tentativa de alteração'], visitor: ['Non-member · attempt to read', 'Sem acesso · tentativa de leitura'], anonymous: ['Not signed in', 'Sem autenticação'] };
function stopAPI() { cancelAnimationFrame(apiRAF); apiRAF = 0; apiRunning = false }
function setAPIRole(role) { if (!roles.includes(role)) return; stopAPI(); apiRole = role; apiPlan = requestPlan(role); apiIndex = -1; apiProgress = 0; syncAPI() }
function apiStep() { stopAPI(); apiIndex = apiIndex >= apiPlan.steps.length - 1 ? 0 : apiIndex + 1; apiProgress = 0; syncAPI() }
function runAPI() {
    stopAPI(); apiIndex = 0; apiProgress = 0;
    if (apiReduced.matches) { apiIndex = apiPlan.steps.length - 1; syncAPI(); return }
    apiRunning = true; syncAPI(); let start = null;
    function tick(now) {
        if (!apiRunning) return; start ??= now;
        const frame = frameAt(apiPlan, now - start), changed = frame.index !== apiIndex;
        apiIndex = frame.index; apiProgress = frame.progress;
        if (frame.finished) { stopAPI(); syncAPI(); return }
        if (changed) syncAPI(); else if (selected === 4 && !readingOpen) world?.refreshAPI();
        apiRAF = requestAnimationFrame(tick);
    }
    apiRAF = requestAnimationFrame(tick);
}
function syncAPI() {
    const finished = apiIndex === apiPlan.steps.length - 1;
    for (const host of document.querySelectorAll('[data-api-lab]')) {
        for (const b of host.querySelectorAll('[data-api-role]')) b.setAttribute('aria-pressed', String(b.dataset.apiRole === apiRole));
        host.querySelector('[data-api-run]').disabled = apiRunning;
        host.querySelector('[data-api-step]').disabled = apiRunning;
        const list = host.querySelector('[data-api-steps]'); list.replaceChildren();
        apiPlan.steps.forEach((s, i) => { const li = node('li', tr(...s.label)); li.dataset.stage = i < apiIndex ? 'complete' : i === apiIndex ? 'active' : 'waiting'; if (i === apiIndex) li.setAttribute('aria-current', 'step'); list.append(li) });
        host.querySelector('[data-api-status]').textContent = apiIndex < 0 ? tr('Ready to send a request.', 'Pronto para enviar um pedido.') : tr(...apiPlan.steps[apiIndex].label);
        const output = host.querySelector('[data-api-result]'); output.hidden = !finished;
        if (finished) output.textContent = apiPlan.status + ' ' + ({ 200: 'OK', 401: 'Unauthorized', 403: 'Forbidden', 404: 'Not Found' }[apiPlan.status]) + '\n' + JSON.stringify(apiPlan.body, null, 2);
    }
    if (selected === 4) $('world-status').textContent = apiIndex < 0 ? tr('Click the client to send a request · choose a scenario in the panel', 'Clica no cliente para enviar um pedido · escolhe um cenário no painel') : tr(...apiPlan.steps[apiIndex].label);
    world?.refreshAPI();
}
function apiExhibit() {
    const section = node('section'); section.className = 'inline-exhibit api-lab'; section.dataset.apiLab = '';
    section.append(node('h3', tr('Follow an API request', 'Acompanhar um pedido à API')), node('p', tr('Choose a scenario and follow the request through the 3D architecture. This is a local educational simulation, not a live DevFlow Hub endpoint. Response scenarios reflect its documented rules; internal permission queries are abstracted.', 'Escolhe um cenário e acompanha o pedido pela arquitetura 3D. Esta é uma simulação educativa local, não um endpoint ativo do DevFlow Hub. Os cenários seguem as regras documentadas; as consultas internas de permissões são abstraídas.')));
    const controls = node('div'); controls.className = 'lab-controls'; controls.setAttribute('role', 'group'); controls.setAttribute('aria-label', tr('Request scenario', 'Cenário do pedido'));
    for (const role of roles) { const b = button(tr(...apiRoleNames[role]), () => setAPIRole(role)); b.dataset.apiRole = role; controls.append(b) }
    const actions = node('div'); actions.className = 'lab-controls';
    const run = button(tr('Send request', 'Enviar pedido'), runAPI); run.dataset.apiRun = '';
    const step = button(tr('Step by step', 'Passo a passo'), apiStep); step.dataset.apiStep = '';
    actions.append(run, step, button(tr('Reset', 'Repor'), () => setAPIRole(apiRole)));
    const status = node('p'); status.dataset.apiStatus = ''; status.setAttribute('role', 'status');
    const list = node('ol'); list.className = 'api-steps'; list.dataset.apiSteps = '';
    const output = node('pre'); output.dataset.apiResult = ''; output.hidden = true;
    section.append(controls, actions, status, list, output); return section;
}
let taskState; try { taskState = loadTasks(localStorage, lang === 'pt-PT') } catch { taskState = initialTasks(lang === 'pt-PT') }
let taskStorageOK = true;
let fishing = newFishingGame(), lastNote = null, noteError = false, noteToken = 0;
const instrument = createInstrument();
function syncNote() {
    for (const status of document.querySelectorAll('[data-piano-status]')) status.textContent = noteError ? tr('Audio unavailable in this browser.', 'Áudio indisponível neste navegador.') : lastNote === null ? tr('Select a key to play a note.', 'Seleciona uma tecla para tocar uma nota.') : tr('Last note: ', 'Última nota: ') + noteName(lastNote, lang === 'pt-PT');
}
function pianoFeedback() {
    if (selected === 0) $('world-status').textContent = noteError ? tr('Audio unavailable · use the piano panel', 'Áudio indisponível · utiliza o painel do piano') : tr('Click piano keys to play', 'Clica nas teclas para tocar') + (lastNote === null ? '' : ' · ' + noteName(lastNote, lang === 'pt-PT'));
}
function playNote(midi) { weatherAudio.duck();
    lastNote = midi; noteError = false; const token = ++noteToken; syncNote(); pianoFeedback(); world?.pressNote(midi);
    instrument.play(midi).catch(() => { if (token === noteToken) { noteError = true; syncNote(); pianoFeedback() } });
}
function fishingSummary() { return tr('Score: ', 'Pontuação: ') + fishing.score + ' · ' + tr('Turns: ', 'Jogadas: ') + fishing.turns }
function syncFishing() {
    for (const cell of document.querySelectorAll('[data-fishing-cell]')) {
        const index = Number(cell.dataset.fishingCell), result = fishing.cells[index];
        cell.dataset.result = result; cell.textContent = result === 'fish' ? '◆' : result === 'empty' ? '·' : '~';
        cell.setAttribute('aria-label', tr('Row ', 'Linha ') + (Math.floor(index / gridSize) + 1) + tr(', column ', ', coluna ') + (index % gridSize + 1) + ' · ' + (result === 'fish' ? tr('Fish caught', 'Peixe apanhado') : result === 'empty' ? tr('Empty', 'Sem peixe') : tr('Unexplored water', 'Água por explorar')));
        cell.disabled = fishing.turns === 0 || result !== 'water';
    }
    for (const status of document.querySelectorAll('[data-fishing-status]')) {
        const result = fishing.last?.result;
        status.textContent = fishingSummary() + (result ? ' · ' + (result === 'fish' ? tr('Fish caught!', 'Peixe apanhado!') : tr('No fish this time.', 'Desta vez não havia peixe.')) : '') + (fishing.turns === 0 ? ' · ' + tr('Game over', 'Fim do jogo') : '');
    }
    world?.refreshGame();
    if (selected === 1) $('world-status').textContent = tr('Click the terminal grid to fish · ', 'Clica na grelha do terminal para pescar · ') + fishingSummary();
}
function cast(index) {
    if (!castAt(fishing, index)) return;
    const wasFocused = document.activeElement?.matches('[data-fishing-cell]');
    const parent = wasFocused ? document.activeElement.closest('.fishing-exhibit') : null;
    syncFishing();
    if (parent) (parent.querySelector('[data-fishing-cell]:not(:disabled)') || parent.querySelector('[data-fishing-reset]'))?.focus({ preventScroll: true });
}
function resetFishing() { fishing = newFishingGame(); syncFishing() }
const node = (tag, text) => { const el = document.createElement(tag); if (text) el.textContent = text; return el };
function link(label, url) { const a = node('a', label); a.href = url; return a }
function button(label, fn) { const b = node('button', label); b.type = 'button'; b.addEventListener('click', () => fn()); return b }
function external(label, url) { const a = link(label + ' ↗', url); a.target = '_blank'; a.rel = 'noopener noreferrer'; return a }
function labChange(action, value) {
    lab = changeLab(lab, action, value); syncLab();
}
function syncLab() {
    for (const host of document.querySelectorAll('[data-interface-lab]')) {
        for (const b of host.querySelectorAll('[data-lab-device]')) b.setAttribute('aria-pressed', String(b.dataset.labDevice === lab.device));
        host.querySelector('[data-lab-theme]').setAttribute('aria-pressed', String(lab.theme === 'light'));
        host.querySelector('[data-lab-text]').setAttribute('aria-pressed', String(lab.large));
        for (const b of host.querySelectorAll('[data-lab-section]')) b.setAttribute('aria-pressed', String(b.dataset.labSection === lab.section));
        const preview = host.querySelector('.lab-preview'), layout = layoutFor(lab.device, lab.large);
        preview.dataset.theme = lab.theme; preview.dataset.device = lab.device; preview.dataset.large = String(lab.large);
        preview.style.setProperty('--lab-columns', layout.columns);
        preview.querySelector('[data-lab-projects]').hidden = lab.section !== 'projects';
        preview.querySelector('[data-lab-about]').hidden = lab.section !== 'about';
        for (const item of preview.querySelectorAll('[data-lab-section]')) item.setAttribute('aria-pressed', String(item.dataset.labSection === lab.section));
        host.querySelector('[data-lab-status]').textContent = devices[lab.device].width + ' px · ' + layout.columns + ' ' + tr(layout.columns === 1 ? 'column' : 'columns', layout.columns === 1 ? 'coluna' : 'colunas') + ' · ' + Math.round(layout.scale * 100) + '%';
    }
    world?.refreshLab();
    if (selected === 2) $('world-status').textContent = tr('Select a device · click Theme, Text or View on its screen', 'Seleciona um dispositivo · clica em Tema, Texto ou Vista no ecrã');
}
function interfaceExhibit() {
    const section = node('section'); section.className = 'inline-exhibit interface-lab'; section.dataset.interfaceLab = '';
    section.append(node('h3', tr('Responsive interface lab', 'Laboratório de interfaces responsivas')), node('p', tr('One illustrative interface, three screen sizes. Changes are shared with the 3D devices. The original portfolio is not modified.', 'Uma interface ilustrativa, três tamanhos de ecrã. As alterações são partilhadas com os dispositivos 3D. O portfólio original não é alterado.')));
    const controls = node('div'); controls.className = 'lab-controls'; controls.setAttribute('role', 'group'); controls.setAttribute('aria-label', tr('Device and preferences', 'Dispositivo e preferências'));
    for (const [id, d] of Object.entries(devices)) { const b = button(tr(...d.label), () => labChange('device', id)); b.dataset.labDevice = id; controls.append(b) }
    const theme = button(tr('Light theme', 'Tema claro'), () => labChange('theme')); theme.dataset.labTheme = '';
    const text = button(tr('Larger text', 'Texto maior'), () => labChange('text')); text.dataset.labText = '';
    controls.append(theme, text, button(tr('Reset', 'Repor'), () => labChange('reset')));
    const status = node('p'); status.dataset.labStatus = ''; status.setAttribute('role', 'status');
    const preview = node('div'); preview.className = 'lab-preview';
    const nav = node('div'); nav.className = 'lab-nav'; nav.setAttribute('role', 'group'); nav.setAttribute('aria-label', tr('Preview navigation', 'Navegação da demonstração'));
    for (const [id, labels] of [['projects', ['Projects', 'Projetos']], ['about', ['About', 'Sobre']]]) { const b = button(tr(...labels), () => labChange('section', id)); b.dataset.labSection = id; nav.append(b) }
    const projects = node('div'); projects.dataset.labProjects = ''; projects.append(node('h4', tr('Selected projects', 'Projetos selecionados')));
    const cards = node('div'); cards.className = 'lab-cards';
    for (const [name, desc] of [['OPUS', ['Music library', 'Biblioteca musical']], ['Task Manager', ['Task management', 'Gestão de tarefas']], ['Portfolio', ['Responsive website', 'Website responsivo']]]) { const card = node('article'); card.append(node('strong', name), node('p', tr(...desc))); cards.append(card) }
    projects.append(cards);
    const about = node('div'); about.dataset.labAbout = ''; about.append(node('h4', tr('About the developer', 'Sobre a programadora')), node('p', tr('From music education to software development.', 'Do ensino da música ao desenvolvimento de software.')));
    preview.append(node('strong', 'TORRES ALMEIDA.'), nav, projects, about);
    section.append(controls, status, preview); return section;
}
function taskChange(action, value) {
    const next = changeTasks(taskState, action, value); if (next === taskState) return false;
    taskState = next;
    if (['add', 'edit', 'toggle', 'delete'].includes(action)) { try { taskStorageOK = saveTasks(localStorage, taskState) } catch { taskStorageOK = false } }
    syncTasks(); return true;
}
function syncTasks() {
    const counts = taskCounts(taskState);
    for (const host of document.querySelectorAll('[data-task-lab]')) {
        for (const b of host.querySelectorAll('[data-task-filter]')) b.setAttribute('aria-pressed', String(b.dataset.taskFilter === taskState.filter));
        const status = host.querySelector('[data-task-status]');
        status.textContent = counts.done + '/' + counts.total + ' ' + tr('complete', 'concluídas') + ' · ' + counts.pending + ' ' + tr('pending', 'pendentes') + (!taskStorageOK ? ' · ' + tr('Storage unavailable; changes last for this visit.', 'Armazenamento indisponível; alterações apenas nesta visita.') : '');
        const progress = host.querySelector('progress'); progress.max = Math.max(1, counts.total); progress.value = counts.done;
        const list = host.querySelector('[data-task-list]'), focused = document.activeElement?.closest('[data-task-list]') === list ? document.activeElement.dataset.taskFocus : null;
        list.replaceChildren();
        for (const t of visibleTasks(taskState)) {
            const row = node('li'); row.className = 'task-row';
            const label = node('label'), check = node('input'); check.type = 'checkbox'; check.checked = t.done; check.dataset.taskFocus = 'toggle-' + t.id; check.addEventListener('change', () => taskChange('toggle', t.id));
            label.append(check, node('span', t.title)); if (t.done) label.className = 'task-done';
            const edit = button(tr('Edit', 'Editar'), () => editTaskForm(host, t.id)); edit.dataset.taskFocus = 'edit-' + t.id; edit.setAttribute('aria-label', tr('Edit ', 'Editar ') + t.title);
            const del = button(tr('Delete', 'Eliminar'), () => taskChange('delete', t.id)); del.dataset.taskFocus = 'delete-' + t.id; del.setAttribute('aria-label', tr('Delete ', 'Eliminar ') + t.title);
            row.append(label, edit, del); list.append(row);
        }
        if (!list.children.length) list.append(node('li', tr('No tasks in this view.', 'Sem tarefas nesta vista.')));
        if (focused) { const target = [...list.querySelectorAll('[data-task-focus]')].find(el => el.dataset.taskFocus === focused); (target || host.querySelector('[data-task-input]'))?.focus({ preventScroll: true }) }
    }
    world?.refreshTasks();
    if (selected === 3) $('world-status').textContent = tr('Click the monitor to manage tasks', 'Clica no monitor para gerir tarefas') + ' · ' + counts.done + '/' + counts.total + ' ' + tr('complete', 'concluídas');
}
function editTaskForm(host, id = null) {
    const form = host.querySelector('form'), input = host.querySelector('[data-task-input]'), task = taskState.items.find(t => t.id === id);
    form.dataset.editId = task ? String(task.id) : ''; input.value = task?.title || '';
    form.querySelector('[data-task-submit]').textContent = task ? tr('Save', 'Guardar') : tr('Add task', 'Adicionar tarefa');
    form.querySelector('[data-task-cancel]').hidden = !task;
    input.focus({ preventScroll: true }); input.scrollIntoView({ block: 'nearest' });
}
function taskExhibit() {
    const section = node('section'); section.className = 'inline-exhibit task-lab'; section.dataset.taskLab = '';
    section.append(node('h3', tr('Task Manager · interactive exhibit', 'Gestor de tarefas · demonstração interativa')), node('p', tr('Manage example tasks directly on the 3D monitor or here. This local exhibit is inspired by the original app; it does not connect to your account. Tasks are stored in this browser when available.', 'Gere tarefas de exemplo no monitor 3D ou aqui. Esta demonstração local inspira-se na aplicação original; não se liga à tua conta. As tarefas são guardadas neste navegador quando possível.')));
    const form = node('form'); form.className = 'task-form'; form.dataset.editId = '';
    const label = node('label', tr('Task name', 'Nome da tarefa')), input = node('input'); input.type = 'text'; input.required = true; input.maxLength = 80; input.dataset.taskInput = ''; label.append(input);
    const submit = node('button', tr('Add task', 'Adicionar tarefa')); submit.type = 'submit'; submit.dataset.taskSubmit = '';
    const cancel = button(tr('Cancel', 'Cancelar'), () => editTaskForm(section)); cancel.dataset.taskCancel = ''; cancel.hidden = true;
    form.append(label, submit, cancel); form.addEventListener('submit', e => { e.preventDefault(); const title = input.value.trim(); if (!title) { input.focus(); return } const id = Number(form.dataset.editId); if (taskChange(id ? 'edit' : 'add', id ? { id, title } : title)) editTaskForm(section); else { section.querySelector('[data-task-status]').textContent = tr('Task could not be saved (maximum 100 tasks).', 'Não foi possível guardar a tarefa (máximo de 100 tarefas).') } });
    const filters = node('div'); filters.className = 'lab-controls'; filters.setAttribute('role', 'group'); filters.setAttribute('aria-label', tr('Filter tasks', 'Filtrar tarefas'));
    for (const [id, en, pt] of [['all', 'All', 'Todas'], ['pending', 'Pending', 'Pendentes'], ['done', 'Done', 'Concluídas']]) { const b = button(tr(en, pt), () => taskChange('filter', id)); b.dataset.taskFilter = id; filters.append(b) }
    const progress = node('progress'); progress.setAttribute('aria-label', tr('Task completion', 'Tarefas concluídas'));
    const status = node('p'); status.dataset.taskStatus = ''; status.setAttribute('role', 'status');
    const list = node('ul'); list.className = 'task-list'; list.dataset.taskList = '';
    section.append(form, filters, progress, status, list); return section;
}
function openTaskForm(id = null) {
    openDetail();
    const host = $('detail-content').querySelector('[data-task-lab]'); if (host) editTaskForm(host, id);
}
function localExhibit(c) {
    const section = node('section'); section.className = 'inline-exhibit';
    const status = node('p'); status.setAttribute('role', 'status');
    const data = node('pre');
    if (c.id === 'music') {
        section.append(node('h3', tr('Play the piano', 'Tocar piano')), node('p', tr('Play individual notes on the 3D piano or use this keyboard. Sound is synthesised locally and starts only when you play.', 'Toca notas individuais no piano 3D ou neste teclado. O som é sintetizado localmente e só começa quando tocas.')));
        const keys = node('div'); keys.className = 'piano-keys'; keys.setAttribute('role', 'group'); keys.setAttribute('aria-label', tr('Piano keys', 'Teclas do piano'));
        whiteNotes.forEach((midi, i) => {
            const key = button(noteName(midi, lang === 'pt-PT'), () => playNote(midi)); key.className = 'piano-white'; key.style.setProperty('--key-index', i); keys.append(key);
            if (blackSlots.includes(i)) { const black = button(noteName(midi + 1, lang === 'pt-PT'), () => playNote(midi + 1)); black.className = 'piano-black'; black.style.setProperty('--key-index', i); keys.append(black) }
        });
        status.dataset.pianoStatus = ''; status.textContent = lastNote === null ? tr('Select a key to play a note.', 'Seleciona uma tecla para tocar uma nota.') : tr('Last note: ', 'Última nota: ') + noteName(lastNote, lang === 'pt-PT');
        section.append(keys, status);
    } else if (c.id === 'logic') {
        section.classList.add('fishing-exhibit');
        section.append(node('h3', tr('Fishing grid · rules and state', 'Grelha de pesca · regras e estado')), node('p', tr('Choose an unexplored square. Find hidden fish in five attempts. This is an original JavaScript mini-game inspired by the C project, not a port of the original.', 'Escolhe uma casa por explorar. Encontra peixes escondidos em cinco tentativas. Este é um minijogo original em JavaScript inspirado no projeto em C, não uma conversão do original.')));
        const grid = node('div'); grid.className = 'fishing-grid'; grid.setAttribute('role', 'group'); grid.setAttribute('aria-label', tr('Fishing grid', 'Grelha de pesca'));
        fishing.cells.forEach((result, index) => {
            const cell = button(result === 'fish' ? '◆' : result === 'empty' ? '·' : '~', () => cast(index)); cell.dataset.fishingCell = index; cell.dataset.result = result;
            cell.disabled = fishing.turns === 0 || result !== 'water'; cell.setAttribute('aria-label', tr('Row ', 'Linha ') + (Math.floor(index / gridSize) + 1) + tr(', column ', ', coluna ') + (index % gridSize + 1) + ' · ' + (result === 'fish' ? tr('Fish caught', 'Peixe apanhado') : result === 'empty' ? tr('Empty', 'Sem peixe') : tr('Unexplored water', 'Água por explorar'))); grid.append(cell)
        });
        status.dataset.fishingStatus = ''; status.textContent = fishingSummary();
        const reset = button(tr('Reset game', 'Reiniciar jogo'), resetFishing); reset.dataset.fishingReset = '';
        section.append(grid, status, reset);
    } else if (c.id === 'interfaces') {
        return interfaceExhibit();
    } else if (c.id === 'interaction') {
        return taskExhibit();
    } else if (c.id === 'backend') {
        return apiExhibit();
    } else return null;
    return section;
}
function chapterContent(c) {
    const body = node('div');
    body.append(node('p', tr(...c.text)));
    for (const key of c.keys) {
        const p = profile.projects[key]; if (!p) continue;
        const article = node('article'); article.className = 'project-evidence';
        article.append(node('h3', p.name), node('p', localize(p.status, lang)), node('p', localize(p.short, lang)), node('p', p.stack.join(' · ')));
        if (p.contribution) article.append(node('p', localize(p.contribution, lang)));
        if (p.features?.length) { const ul = node('ul'); for (const f of p.features) ul.append(node('li', localize(f, lang))); article.append(ul) }
        if (key === 'devflow') {
            const evidence = node('div'); evidence.className = 'devflow-evidence';
            evidence.append(node('h4', tr('Real application walkthrough', 'Aplicação real em funcionamento')), node('p', tr('Local PostgreSQL demo · Phase 2 · 20 September 2026. Captures are evidence, not a live deployment.', 'Demo local PostgreSQL · Fase 2 · 20 de setembro de 2026. Capturas reais, não uma instalação pública.')));
            const screenshots = [['dashboard', ['Dashboard', 'Dashboard']], ['project', ['Project management', 'Gestão de projetos']], ['task', ['Task management', 'Gestão de tarefas']], ['viewer-access', ['Viewer permissions', 'Permissões de leitura']]];
            const root = 'https://github.com/danielatorresalmeida/DevFlow_Hub/blob/0149c8dece62b7245ef59a320a5dc2cd1ca3cbb9/docs/screenshots/';
            const raw = 'https://raw.githubusercontent.com/danielatorresalmeida/DevFlow_Hub/0149c8dece62b7245ef59a320a5dc2cd1ca3cbb9/docs/screenshots/';
            const figure = node('figure'), img = node('img'), caption = node('figcaption'), fallback = external(tr('Open original evidence', 'Abrir evidência original'), root + 'dashboard.png');
            img.loading = 'lazy'; img.referrerPolicy = 'no-referrer'; figure.append(img, caption, fallback);
            const controls = node('div'); controls.className = 'lab-controls';
            function choose(n) { const [id, label] = screenshots[n]; img.hidden = false; img.alt = tr(...label); img.src = raw + id + '.png'; caption.textContent = tr(...label); fallback.href = root + id + '.png'; for (const [i, b] of [...controls.children].entries()) b.setAttribute('aria-pressed', String(i === n)) }
            img.addEventListener('error', () => { img.hidden = true }); screenshots.forEach(([, label], i) => controls.append(button(tr(...label), () => choose(i))));
            evidence.append(controls, figure); choose(0);
            evidence.append(node('p', tr('Phase 2 validation: 283 backend tests and 53 frontend tests; CI passed. Reviewer approval and integration are still pending.', 'Validação da Fase 2: 283 testes backend e 53 frontend; CI concluída com sucesso. Aprovação da revisão e integração ainda pendentes.')), external(tr('Local demo guide', 'Guia da demo local'), 'https://github.com/danielatorresalmeida/DevFlow_Hub/blob/0149c8dece62b7245ef59a320a5dc2cd1ca3cbb9/docs/DEMO.md'));
            article.append(evidence);
        } else if (p.image) { const img = node('img'); img.src = '../' + p.image; img.alt = p.alt; img.loading = 'lazy'; article.append(img) }
        const actions = node('div'); actions.className = 'scene-links'; actions.append(external(tr('Source code · new tab', 'Código-fonte · novo separador'), p.repo));
        if (p.review) actions.append(external('PR #53', p.review));
        if (p.demo && key !== 'portfolio') actions.append(external(p.demoLabel ? localize(p.demoLabel, lang) : tr('Original demo · new tab', 'Demo original · novo separador'), p.demo));
        if (key === 'opus') actions.append(external(tr('Full case study', 'Estudo de caso completo'), '../projects/opus/'));
        article.append(actions);
        if (key === 'tasks') {
            const launch = button(tr('Try original app here', 'Experimentar aplicação original aqui'), () => {
                if (article.querySelector('iframe')) return;
                const frame = node('iframe'); frame.title = p.name; frame.src = p.demo; frame.loading = 'lazy'; frame.referrerPolicy = 'no-referrer'; frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms'); article.append(frame);
                launch.disabled = true;
            });
            article.append(launch, node('p', tr('If the embedded app is blocked, use the original demo link above.', 'Se a aplicação incorporada for bloqueada, utiliza a ligação à demo original acima.')));
        }
        body.append(article);
    }
    const exhibit = localExhibit(c); if (exhibit) { if (['interfaces', 'interaction', 'backend'].includes(c.id)) body.insertBefore(exhibit, body.children[1] || null); else body.append(exhibit) }
    if (c.id === 'next') body.append(node('p', localize(profile.training.expected, lang)), node('p', tr('Curricular placement: 1 March – 20 May 2027.', 'Estágio curricular: 1 de março a 20 de maio de 2027.')), external('CV', '../resume-site-only/'), external(tr('Contact', 'Contacto'), '../home/#contact'));
    return body;
}
function renderDetail() {
    if (detailKind === 'cv') {
        $('detail-title').textContent = tr('Curriculum vitae', 'Curriculum vitae');
        const frame = node('iframe'); frame.title = 'CV'; frame.src = '../resume-site-only/'; frame.className = 'cv-frame';
        $('detail-content').replaceChildren(frame, external(tr('Open CV in new tab', 'Abrir CV em novo separador'), '../resume-site-only/')); return;
    }
    const c = detailKind === 'all' ? null : chapters[selected];
    $('detail-title').textContent = c ? tr(...c.label) : tr('All projects', 'Todos os projetos');
    $('detail-content').replaceChildren(...(c ? [chapterContent(c)] : chapters.filter(c => c.keys.length).map(chapterContent)));
}
function openDetail(kind = 'chapter') { lastDetailFocus = document.activeElement; detailKind = typeof kind === 'string' ? kind : 'chapter'; detailOpen = true; renderDetail(); syncFishing(); syncNote(); syncLab(); syncTasks(); syncAPI(); $('detail-panel').hidden = false; $('detail-title').focus() }
function closeDetail(restore = true) { detailOpen = false; $('detail-panel').hidden = true; if (restore && lastDetailFocus?.isConnected) lastDetailFocus.focus(); else if (restore) $('overview').focus() }
function renderReading() {
    $('reading-chapters').replaceChildren(...chapters.map(c => { const section = node('section'); section.id = 'reading-' + c.id; section.className = 'reading-chapter'; section.append(node('h2', tr(...c.label)), chapterContent(c)); return section }));
}
function showReading() {
    if (!world || readingOpen) return;
    readingOpen = true; renderReading(); syncFishing(); syncNote(); syncLab(); syncTasks(); syncAPI(); instrument.stop(); $('experience').hidden = true; $('reading').hidden = false; document.body.classList.remove('world-active');
    $('reading-toggle').textContent = tr('Return to 3D', 'Voltar ao 3D');
    const target = selected < 0 ? $('reading-title') : $('reading-' + chapters[selected].id);
    target.tabIndex = -1; requestAnimationFrame(() => { target.focus({ preventScroll: true }); target.scrollIntoView({ block: 'start' }) });
}
function returnWorld() {
    if (!readingOpen) return; readingOpen = false; $('reading').hidden = true; $('experience').hidden = false; document.body.classList.add('world-active'); window.scrollTo(0, 0); $('reading-toggle').textContent = tr('Reading view', 'Versão de leitura'); world?.refresh(); $('reading-toggle').focus();
}
function updateWorldStatus() { $('world-status').textContent = selected === 0 ? tr('Click piano keys to play · drag to rotate · scroll to zoom', 'Clica nas teclas para tocar · arrasta para rodar · roda do rato para zoom') : selected === 1 ? tr('Click the terminal grid to fish · drag to rotate · scroll to zoom', 'Clica na grelha do terminal para pescar · arrasta para rodar · roda do rato para zoom') : tr('Drag to rotate · scroll or pinch to zoom · select a landmark', 'Arrasta para rodar · roda do rato ou pinça para zoom · seleciona um espaço') }
function render() {
    updateWorldStatus();
    document.documentElement.lang = lang;
    document.title = tr('From Music to Software | Torres Almeida Digital', 'Da música ao software | Torres Almeida Digital');
    for (const el of document.querySelectorAll('[data-en][data-pt]')) el.textContent = tr(el.dataset.en, el.dataset.pt);
    $('language').textContent = tr('PT', 'EN'); $('language').setAttribute('aria-label', tr('Switch to Portuguese', 'Mudar para inglês'));
    $('left').setAttribute('aria-label', tr('Rotate left', 'Rodar para a esquerda')); $('right').setAttribute('aria-label', tr('Rotate right', 'Rodar para a direita'));
    $('zoom-in').setAttribute('aria-label', tr('Zoom in', 'Aproximar')); $('zoom-out').setAttribute('aria-label', tr('Zoom out', 'Afastar'));
    if (readingOpen) $('reading-toggle').textContent = tr('Return to 3D', 'Voltar ao 3D');
    $('landmarks').replaceChildren(...chapters.map((c, i) => {
        const b = node('button', String(i).padStart(2, '0') + ' · ' + tr(...c.label)); b.type = 'button'; b.setAttribute('aria-pressed', String(i === selected)); b.addEventListener('click', () => select(i)); return b;
    }));
    const c = chapters[selected], links = $('scene-links'); links.replaceChildren();
    $('scene-number').textContent = c ? tr('CHAPTER ', 'CAPÍTULO ') + String(selected).padStart(2, '0') : tr('THE WORLD · 7 SPACES', 'O MUNDO · 7 ESPAÇOS');
    $('scene-title').textContent = c ? tr(...c.label) : tr('Choose your own route.', 'Escolhe o teu percurso.');
    $('scene-description').textContent = c ? tr(...c.text) : tr('Select a landmark or a chapter below. Explore the world from different angles.', 'Seleciona um espaço ou capítulo. Explora o mundo de diferentes ângulos.');
    if (c) {
        links.append(button(tr('Explore chapter', 'Explorar capítulo'), openDetail));
        if (c.id === 'music') { links.append(button(tr('Play piano', 'Tocar piano'), openDetail), button(tr('Discover logic', 'Descobrir lógica'), () => select(1))); }
        if (c.id === 'logic') links.append(button(tr('Play fishing game', 'Jogar à pesca'), openDetail));
        if (c.id === 'interfaces') links.append(button(tr('Try interface lab', 'Experimentar laboratório'), openDetail));
        if (c.id === 'interaction') links.append(button(tr('Manage tasks', 'Gerir tarefas'), openDetail));
        if (c.id === 'backend') links.append(button(tr('Send API request', 'Enviar pedido à API'), () => { openDetail(); runAPI() }));
    } else links.append(button(tr('Explore all projects', 'Explorar todos os projetos'), openDetail));
    links.append(button(tr('Reading view', 'Versão de leitura'), showReading));
    if (detailOpen) renderDetail(); syncFishing(); syncNote(); pianoFeedback(); syncLab(); syncTasks(); syncAPI();
}
function select(i) { const restoreLandmark = !!document.activeElement?.closest('#landmarks'); selected = i; closeDetail(false); render(); world?.focus(i); const active = $('landmarks').children[i]; if (active && restoreLandmark) active.focus({ preventScroll: true }); else if (restoreLandmark) $('overview').focus({ preventScroll: true }) }
$('language').hidden = false; $('enter').hidden = false;
$('language').addEventListener('click', () => { lang = tr('pt-PT', 'en'); try { localStorage.setItem('portfolio-language', lang === 'en' ? 'en-US' : lang) } catch { } render(); if (readingOpen) { renderReading(); syncFishing(); syncNote(); syncLab(); syncTasks(); syncAPI(); (selected < 0 ? $('reading-title') : $('reading-' + chapters[selected].id))?.scrollIntoView({ block: 'start' }) } });
$('overview').addEventListener('click', () => select(-1));
$('left').addEventListener('click', () => world?.orbit(-1));
$('right').addEventListener('click', () => world?.orbit(1));
$('zoom-in').addEventListener('click', () => world?.zoomBy(1.2)); $('zoom-out').addEventListener('click', () => world?.zoomBy(1 / 1.2));
$('close-detail').addEventListener('click', () => closeDetail()); $('return-world').addEventListener('click', returnWorld);
$('reading-toggle').addEventListener('click', e => { if (!world) return; e.preventDefault(); if (readingOpen) returnWorld(); else showReading() });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && detailOpen && !readingOpen) closeDetail() });
document.querySelector('.hud a[href="../home/#projects"]').addEventListener('click', e => { if (!world || readingOpen) return; e.preventDefault(); openDetail('all') });
document.querySelector('.hud a[href="../resume-site-only/"]').addEventListener('click', e => { if (!world || readingOpen) return; e.preventDefault(); openDetail('cv') });
document.querySelector('.hud .brand').addEventListener('click', e => { if (!world || readingOpen) return; e.preventDefault(); select(-1) });

function exit() {
    request++; loading = false; stopAPI(); noteToken++; instrument.dispose(); closeDetail(false); readingOpen = false; $('reading').hidden = true; document.body.classList.remove('world-active'); world?.dispose(); world = null; $('viewport').replaceChildren();
    $('experience').hidden = true; $('entry').hidden = false; $('enter').disabled = false; $('enter').focus();
}
$('exit').addEventListener('click', exit);
$('enter').addEventListener('click', async () => {
    if (loading || world) return;
    loading = true; const token = ++request; $('enter').disabled = true;
    $('entry-status').textContent = tr('Opening the world…', 'A abrir o mundo…');
    try {
        const T = await import('https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js');
        if (token !== request) return;
        $('entry').hidden = true; $('experience').hidden = false; document.body.classList.add('world-active'); window.scrollTo(0, 0); selected = -1; render();
        world = createWorld(T); $('overview').focus();
        updateWorldStatus();
        $('entry-status').textContent = '';
    } catch (error) { console.warn('3D world unavailable', error); exit(); $('entry-status').textContent = tr('3D is unavailable. You can still browse all chapters below.', 'O 3D não está disponível. Podes consultar todos os capítulos abaixo.') }
    finally { loading = false; $('enter').disabled = false }
});
render();

// Local clock atmosphere

const environmentMode = $('light-mode');
const environmentTime = $('environment-time');
const localClock = $('local-clock');
const lightBrightness = $('light-brightness');

const environmentStorageKey =
    'portfolio-immersive-atmosphere-v2';

function localTimeString() {
    const now = new Date();

    return String(now.getHours()).padStart(2, '0')
        + ':'
        + String(now.getMinutes()).padStart(2, '0') + ':' + String(now.getSeconds()).padStart(2, '0');
}

try {
    const saved = JSON.parse(
        localStorage.getItem(environmentStorageKey) || '{}'
    );

    if (['auto', 'day', 'night'].includes(saved.mode)) {
        environmentMode.value = saved.mode;
    }

    if (['soft', 'normal', 'bright'].includes(saved.brightness)) {
        lightBrightness.value = saved.brightness;
    }

    localClock.checked = saved.automatic !== false;

    if (/^\d{2}:\d{2}(:\d{2})?$/.test(saved.time || '')) {
        environmentTime.value = saved.time;
    }
} catch {}

// Optional solar geolocation

let solarLocation = null;

const solarButton = $('solar-location');
const solarStatus = $('solar-status');

const normalizeMinute = n =>
    ((n % 1440) + 1440) % 1440;

function solarLabel(element, en, pt) {
    if (
        element.dataset.en === en &&
        element.dataset.pt === pt
    ) return;

    element.dataset.en = en;
    element.dataset.pt = pt;
    element.textContent = tr(en, pt);
}

function solarWindow(date, location) {
    if (!location) {
        return {
            rise: 360,
            duration: 720,
            key: 'estimated'
        };
    }

    const year = date.getFullYear();

    const day = (
        Date.UTC(year, date.getMonth(), date.getDate()) -
        Date.UTC(year, 0, 1)
    ) / 86400000 + 1;

    const daysInYear = (
        Date.UTC(year + 1, 0, 1) -
        Date.UTC(year, 0, 1)
    ) / 86400000;

    const gamma =
        2 * Math.PI / daysInYear * (day - 1);

    // Approximate solar equation of time
    const eqTime = 229.18 * (
        0.000075
        + 0.001868 * Math.cos(gamma)
        - 0.032077 * Math.sin(gamma)
        - 0.014615 * Math.cos(2 * gamma)
        - 0.040849 * Math.sin(2 * gamma)
    );

    // Approximate solar declination
    const decl =
        0.006918
        - 0.399912 * Math.cos(gamma)
        + 0.070257 * Math.sin(gamma)
        - 0.006758 * Math.cos(2 * gamma)
        + 0.000907 * Math.sin(2 * gamma)
        - 0.002697 * Math.cos(3 * gamma)
        + 0.00148 * Math.sin(3 * gamma);

    const rad = degrees =>
        degrees * Math.PI / 180;

    const lat = rad(location.latitude);

    const denominator =
        Math.cos(lat) * Math.cos(decl);

    const cosHourAngle = (
        Math.cos(rad(90.833)) -
        Math.sin(lat) * Math.sin(decl)
    ) / denominator;

    let rise = 0;
    let duration = 0;

    // Polar night and midnight sun
    if (cosHourAngle >= 1) {
        duration = 0;
    } else if (cosHourAngle <= -1) {
        duration = 1440;
    } else {
        const hourAngle =
            Math.acos(cosHourAngle) * 180 / Math.PI;

        const solarNoon =
            720 - 4 * location.longitude -
            eqTime - date.getTimezoneOffset();

        rise = normalizeMinute(
            solarNoon - 4 * hourAngle
        );

        duration = 8 * hourAngle;
    }

    return {
        rise,
        duration,
        key: [
            year,
            day,
            rise.toFixed(2),
            duration.toFixed(2)
        ].join(':')
    };
}

function solarPhase(minute, solar) {
    const elapsed = normalizeMinute(
        minute - solar.rise
    );

    if (solar.duration === 0) {
        return {
            actualDay: false,
            progress: minute / 1440
        };
    }

    if (solar.duration === 1440) {
        return {
            actualDay: true,
            progress: minute / 1440
        };
    }

    const actualDay = elapsed < solar.duration;

    const progress = actualDay
        ? elapsed / solar.duration
        : (elapsed - solar.duration) /
            (1440 - solar.duration);

    return { actualDay, progress };
}

function formatSolarMinute(minute) {
    const rounded = normalizeMinute(
        Math.round(minute)
    );

    return String(
        Math.floor(rounded / 60)
    ).padStart(2, '0')
        + ':'
        + String(
            rounded % 60
        ).padStart(2, '0');
}

function showSolarTimes(solar) {
    if (!solarLocation) return;

    if (solar.duration === 0) {
        solarLabel(
            solarStatus,
            'Polar night',
            'Noite polar'
        );

        return;
    }

    if (solar.duration === 1440) {
        solarLabel(
            solarStatus,
            'Midnight sun',
            'Sol da meia-noite'
        );

        return;
    }

    const rise = formatSolarMinute(solar.rise);

    const sunset = formatSolarMinute(
        solar.rise + solar.duration
    );

    solarLabel(
        solarStatus,
        'Sunrise ' + rise + ' / Sunset ' + sunset,
        'Nascer ' + rise + ' / Pôr do sol ' + sunset
    );
}

solarButton.addEventListener('click', () => {

    if (solarLocation) {
        solarLocation = null;

        solarButton.setAttribute(
            'aria-pressed', 'false'
        );

        solarLabel(
            solarButton,
            'Use location',
            'Usar localização'
        );

        solarLabel(
            solarStatus,
            'Estimated daylight',
            'Horário solar estimado'
        );

        updateAtmosphere();
        return;
    }

    if (!navigator.geolocation || !window.isSecureContext) {
        solarLabel(
            solarStatus,
            'Location unavailable',
            'Localização indisponível'
        );

        return;
    }

    solarButton.disabled = true;

    solarLabel(
        solarStatus,
        'Requesting location...',
        'A solicitar localização...'
    );

    navigator.geolocation.getCurrentPosition(
        result => {
            // Keep approximate coordinates in memory only
            solarLocation = {
                latitude: Math.round(
                    result.coords.latitude * 10
                ) / 10,

                longitude: Math.round(
                    result.coords.longitude * 10
                ) / 10
            };

            solarButton.disabled = false;

            solarButton.setAttribute(
                'aria-pressed', 'true'
            );

            solarLabel(
                solarButton,
                'Disable location',
                'Desativar localização'
            );

            updateAtmosphere();
        },
        () => {
            solarButton.disabled = false;

            solarLabel(
                solarStatus,
                'Location unavailable - estimated daylight',
                'Localização indisponível - horário estimado'
            );
        },
        {
            enableHighAccuracy: false,
            timeout: 10000,
            maximumAge: 600000
        }
    );
});

function readEnvironment() {
    if (localClock.checked || !environmentTime.value) {
        environmentTime.value = localTimeString();
    }

    const [hours, minutes] =
        environmentTime.value.split(':').map(Number);

    const solar = solarWindow(
        new Date(),
        solarLocation
    );

    showSolarTimes(solar);

    return [
        environmentMode.value,
        hours * 60 + minutes,
        lightBrightness.value,
        solar
    ];
}

function saveEnvironment() {
    try {
        localStorage.setItem(
            environmentStorageKey,
            JSON.stringify({
                mode: environmentMode.value,
                brightness: lightBrightness.value,
                automatic: localClock.checked,
                time: environmentTime.value
            })
        );
    } catch {}
}

function updateAtmosphere() {
    syncWeatherLocation();
    const settings = readEnvironment();

    world?.setAtmosphere(...settings);
}

function environmentChanged() {
    updateAtmosphere();
    saveEnvironment();
}

environmentMode.addEventListener(
    'change', environmentChanged
);

lightBrightness.addEventListener(
    'change', environmentChanged
);

localClock.addEventListener(
    'change', environmentChanged
);

environmentTime.addEventListener('change', () => {
    localClock.checked = false;
    environmentChanged();
});

setInterval(() => {
    if (localClock.checked && !document.hidden) {
        updateAtmosphere();
    }
}, 1000);

document.addEventListener('visibilitychange', () => {
    if (!document.hidden && localClock.checked) {
        updateAtmosphere();
    }
});

readEnvironment();
// Adaptive weather environment
const weatherMode = $('weather-mode');
const weatherStatus = $('weather-status');
const weatherCredit = $('weather-credit');
const weatherNames = {
    clear: ['Clear', 'Limpo'], partly: ['Partly cloudy', 'Parcialmente nublado'],
    cloudy: ['Overcast', 'Nublado'], rain: ['Rain', 'Chuva'],
    storm: ['Thunderstorm', 'Trovoada'], fog: ['Fog', 'Nevoeiro'], snow: ['Snow', 'Neve']
};
let currentWeather = 'clear';
// Wind readings exist only in memory and use the existing weather request.
let liveWind = null;
const simulatedWind = {
    clear: [5,270], partly: [9,270], cloudy: [13,270],
    rain: [18,300], storm: [38,300], fog: [2,270], snow: [7,300]
};
function getWeatherWind() {
    return weatherMode.value === 'real' && solarLocation && liveWind
        ? liveWind : simulatedWind[currentWeather] || simulatedWind.clear;
}
function setLiveWind(speed, direction) {
    const next = Number.isFinite(speed) && Number.isFinite(direction)
        ? [Math.max(0, Math.min(120,speed)), ((direction % 360)+360)%360] : null;
    if (JSON.stringify(next) === JSON.stringify(liveWind)) return;
    liveWind = next;
    world?.refreshWeather();
}
let weatherRequest = null;
let weatherRequestKey = '';
let weatherLastKey = '';
let weatherLastTime = 0;
function weatherFromCode(code) {
    if (!Number.isInteger(code)) return null;
    if ([95,96,99].includes(code)) return 'storm';
    if ([71,73,75,77,85,86].includes(code)) return 'snow';
    if ([45,48].includes(code)) return 'fog';
    if ([51,53,55,56,57,61,63,65,66,67,80,81,82].includes(code)) return 'rain';
    if (code === 3) return 'cloudy';
    if (code === 1 || code === 2) return 'partly';
    return code === 0 ? 'clear' : null;
}
function changeWeather(kind) {
    if (currentWeather === kind) return;
    currentWeather = kind;
    world?.refreshWeather();
}
function syncWeatherLocation() {
    if (weatherMode.value !== 'real' || !solarLocation) {
        weatherRequest?.abort();
        weatherRequest = null;
        weatherRequestKey = '';
        weatherLastKey = '';
        setLiveWind(null, null);
        weatherCredit.hidden = true;
        if (weatherMode.value === 'real') {
            solarLabel(weatherStatus, 'Enable location first', 'Ativa primeiro a localização');
            changeWeather('clear');
        } else {
            solarLabel(weatherStatus, 'Simulated weather', 'Meteorologia simulada');
            changeWeather(weatherMode.value);
        }
        return;
    }
    const key = `${solarLocation.latitude},${solarLocation.longitude}`;
    if (weatherRequest && weatherRequestKey === key) return;
    if (weatherLastKey === key && Date.now() - weatherLastTime < 900000) return;
    weatherRequest?.abort();
    const request = new AbortController();
    weatherRequest = request;
    weatherRequestKey = key;
    const newLocation = weatherLastKey !== key;
    weatherLastKey = key;
    weatherLastTime = Date.now();
    if (newLocation) { setLiveWind(null, null); changeWeather('clear'); }
    weatherCredit.hidden = true;
    solarLabel(weatherStatus, 'Loading weather...', 'A consultar meteorologia...');
    const query = new URLSearchParams({latitude: String(solarLocation.latitude), longitude: String(solarLocation.longitude), current: 'weather_code,wind_speed_10m,wind_direction_10m', wind_speed_unit: 'kmh'});
    const timeout = setTimeout(() => request.abort(), 10000);
    fetch('https://api.open-meteo.com/v1/forecast?' + query, {signal: request.signal, credentials: 'omit', referrerPolicy: 'no-referrer'})
        .then(response => { if (!response.ok) throw Error('Weather unavailable'); return response.json(); })
        .then(data => {
            if (weatherRequest !== request || weatherMode.value !== 'real') return;
            const kind = weatherFromCode(data.current?.weather_code);
            if (!kind) throw Error('Unknown weather code');
            changeWeather(kind); setLiveWind(data.current?.wind_speed_10m, data.current?.wind_direction_10m);
            weatherCredit.hidden = false;
            solarLabel(weatherStatus, 'Local weather: ' + weatherNames[kind][0], 'Tempo local: ' + weatherNames[kind][1]);
        })
        .catch(() => {
            if (weatherRequest !== request) return;
            solarLabel(weatherStatus, 'Weather unavailable - clear fallback', 'Meteorologia indisponível - céu limpo');
            setLiveWind(null, null); changeWeather('clear');
        })
        .finally(() => { clearTimeout(timeout); if (weatherRequest === request) { weatherRequest = null; weatherRequestKey = ''; } });
}
setInterval(() => { if (weatherMode.value === 'real' && !document.hidden) syncWeatherLocation(); }, 60000);
weatherMode.addEventListener('change', () => {
    // Choosing real weather is an explicit opt-in to the external request.
    weatherLastKey = '';
    syncWeatherLocation();
});
// Procedural weather audio: no remote recordings or autoplay.
const weatherAudio = (() => {
    const toggle = $('weather-audio-toggle');
    const volume = $('weather-audio-volume');
    const level = $('weather-audio-level');
    const status = $('weather-audio-status');
    const experience = $('experience');
    const viewport = $('viewport');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const Audio = window.AudioContext || window.webkitAudioContext;
    let context, master, wind, rain, thunderBuffer, timer = 0;
    let enabled = false, duckUntil = 0, lastThunder = 0, lastKind = '';
    let thunder = null, pendingThunder = 0, active = false;
    const profiles = {
        clear: [.055, 0], partly: [.09, 0], cloudy: [.14, 0],
        fog: [.035, 0], snow: [.07, 0], rain: [.13, .30], storm: [.35, .50]
    };
    try {
        const saved = localStorage.getItem('portfolio-ambient-volume');
        if (saved !== null && /^\d{1,3}$/.test(saved)) volume.value = Math.min(100, Number(saved));
    } catch {}
    level.value = volume.value + '%';
    function noise(seconds) {
        const buffer = context.createBuffer(1, Math.floor(context.sampleRate * seconds), context.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        return buffer;
    }
    function layer(buffer, filterType, frequency) {
        const source = context.createBufferSource();
        const filter = context.createBiquadFilter();
        const gain = context.createGain();
        source.buffer = buffer; source.loop = true;
        filter.type = filterType; filter.frequency.value = frequency;
        gain.gain.value = 0;
        source.connect(filter).connect(gain).connect(master);
        source.start();
        return gain;
    }
    function init() {
        context = new Audio();
        master = context.createGain(); master.gain.value = 0;
        master.connect(context.destination);
        const loop = noise(9);
        wind = layer(loop, 'lowpass', 470);
        rain = layer(noise(11), 'highpass', 1200);
        thunderBuffer = noise(5);
    }
    function target(param, value, speed = .25) {
        param.cancelScheduledValues(context.currentTime);
        param.setTargetAtTime(value, context.currentTime, speed);
    }
    function stopThunder() {
        clearTimeout(pendingThunder); pendingThunder = 0;
        if (thunder) {
            try { thunder.stop(); } catch {}
            thunder = null;
        }
    }
    function rumble() {
        if (!active || context.state !== 'running' || currentWeather !== 'storm') return;
        stopThunder();
        const source = context.createBufferSource();
        const filter = context.createBiquadFilter();
        const gain = context.createGain();
        const t = context.currentTime;
        source.buffer = thunderBuffer;
        filter.type = 'lowpass'; filter.frequency.value = 145;
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(.48, t + .45);
        gain.gain.exponentialRampToValueAtTime(.001, t + 4.8);
        source.connect(filter).connect(gain).connect(master);
        thunder = source;
        source.onended = () => { source.disconnect(); filter.disconnect(); gain.disconnect(); if (thunder === source) thunder = null; };
        source.start(t); source.stop(t + 4.95);
        lastThunder = Date.now();
    }
    function mix() {
        if (!active || !context || context.state !== 'running') return;
        const kind = currentWeather;
        const [w, r] = profiles[kind] || profiles.clear;
        if (kind !== lastKind) {
            stopThunder(); lastKind = kind; lastThunder = Date.now();
        }
        target(wind.gain, w); target(rain.gain, r);
        target(master.gain, Number(volume.value) / 100 * .65 * (Date.now() < duckUntil ? .25 : 1));
        // Fallback when animations are suppressed or started before audio was enabled.
        if (kind === 'storm' && !pendingThunder && Date.now() - lastThunder > 18000) rumble();
    }
    function sync() {
        const shouldPlay = enabled && !document.hidden && !experience.hidden;
        if (shouldPlay === active) return;
        active = shouldPlay;
        clearInterval(timer); timer = 0;
        if (!context) return;
        if (active) {
            context.resume().then(() => { if (active) mix(); }).catch(() => {});
            lastThunder = Date.now();
            timer = setInterval(mix, 250);
        } else {
            stopThunder();
            master.gain.cancelScheduledValues(context.currentTime);
            master.gain.setValueAtTime(0, context.currentTime);
            context.suspend().catch(() => {});
        }
    }
    function lightning(event) {
        if (!active || reduced.matches || event.animationName !== 'portfolio-lightning' || currentWeather !== 'storm') return;
        clearTimeout(pendingThunder);
        // CSS lightning peaks 2.1s after the cycle begins; thunder follows.
        pendingThunder = setTimeout(() => { pendingThunder = 0; rumble(); }, 2900);
    }
    viewport.addEventListener('animationstart', lightning);
    viewport.addEventListener('animationiteration', lightning);
    new MutationObserver(sync).observe(experience, { attributes: true, attributeFilter: ['hidden'] });
    document.addEventListener('visibilitychange', sync);
    volume.addEventListener('input', () => {
        level.value = volume.value + '%';
        try { localStorage.setItem('portfolio-ambient-volume', volume.value); } catch {}
        mix();
    });
    toggle.addEventListener('click', async () => {
        toggle.disabled = true;
        try {
            if (!Audio) throw Error('Audio unavailable');
            if (!enabled) {
                if (!context) init();
                await context.resume();
                enabled = true;
            } else enabled = false;
            toggle.setAttribute('aria-pressed', String(enabled));
            volume.disabled = !enabled;
            solarLabel(status, enabled ? 'Sound on' : 'Sound off', enabled ? 'Som ligado' : 'Som desligado');
            sync();
        } catch {
            enabled = false; sync(); toggle.setAttribute('aria-pressed', 'false'); volume.disabled = true;
            solarLabel(status, 'Audio unavailable', 'Audio indisponivel');
        } finally { toggle.disabled = false; }
    });
    return { duck() { if (active) { duckUntil = Date.now() + 1200; mix(); } } };
})();
function createWorld(T) {
    const mount = $('viewport'), renderer = new T.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5)); renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.2;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.domElement.setAttribute('aria-hidden', 'true'); mount.append(renderer.domElement);
    const scene = new T.Scene(); scene.background = new T.Color(0xe5e2d6);
    const camera = new T.OrthographicCamera(-12, 12, 9, -9, .1, 120);
    const resources = new Set(), hits = [], centers = [], markers = [], pianoKeys = new Map();
    let terminalTexture = null, terminalCanvas = null;
    const labScreens = [];
    let taskCanvas = null, taskTexture = null;
    let apiPacket = null, apiLabelLanguage = null; const apiNodes = new Map(), apiLabels = [];
    const keyHighlight = new T.MeshBasicMaterial({ color: 0xe2b86c, toneMapped: false }); resources.add(keyHighlight);
    const track = x => { resources.add(x); return x };
    const mat = (color, roughness = 0.8, metalness = 0) => track(new T.MeshStandardMaterial({ color, roughness, metalness }));
    const dark = mat(0x20382d, 0.65, 0.05), ivory = mat(0xf0e7d3, 0.85, 0), gold = mat(0xb79a61, 0.35, 0.65), wood = mat(0x795b43, 0.85, 0), screen = mat(0x183e43, 0.25, 0.1), mint = mat(0xb9d7bf, 0.75, 0);
    const mesh = (g, geometry, material, x, y, z, index) => {
        const m = new T.Mesh(track(geometry), material); m.castShadow = material.isMeshStandardMaterial;
        m.receiveShadow = material.isMeshStandardMaterial; m.position.set(x, y, z); g.add(m);
        if (index !== undefined) { m.userData.index = index; hits.push(m) } return m;
    };
    const box = (g, w, h, d, x, y, z, m, i) => mesh(g, new T.BoxGeometry(w, h, d), m, x, y, z, i);
    const cylinder = (g, r, h, x, y, z, m, i) => mesh(g, new T.CylinderGeometry(r, r, h, 64), m, x, y, z, i);
    const ball = (g, r, x, y, z, m, i) => mesh(g, new T.SphereGeometry(r, 12, 10), m, x, y, z, i);
    const line = (g, a, b, r, m, i) => {
        const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A);
        const obj = mesh(g, new T.CylinderGeometry(r, r, d.length(), 8), m, ...A.add(B).multiplyScalar(.5).toArray(), i);
        obj.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); return obj;
    };
    const base = mat(0xe0ddce, 0.85, 0);
    const baseEdge = mat(0x52665a, 0.7, 0);
    const baseTrim = mat(0xb79a61, 0.45, 0.25);

    // Architectural foundation
    cylinder(scene, 10.65, 0.18, 0, -0.62, 0, baseEdge);
    cylinder(scene, 10.70, 0.08, 0, -0.49, 0, baseTrim);
    cylinder(scene, 10.60, 0.42, 0, -0.23, 0, base);
    // Circular pedestrian walkway
    const ringStone = mat(0xcac5b2, 0.9, 0);

    const ringBorder = mesh(
        scene,
        new T.RingGeometry(6.65, 7.65, 128),
        baseTrim,
        0, 0.025, 0
    );

    ringBorder.rotation.x = -Math.PI / 2;
    ringBorder.castShadow = false;

    const ringWalkway = mesh(
        scene,
        new T.RingGeometry(6.73, 7.57, 128),
        ringStone,
        0, 0.035, 0
    );

    ringWalkway.rotation.x = -Math.PI / 2;
    ringWalkway.castShadow = false;

    // Central architectural medallion
    cylinder(scene, 2.10, 0.20, 0, 0.08, 0, dark);
    cylinder(scene, 2.12, 0.055, 0, 0.195, 0, baseTrim);
    cylinder(scene, 2.02, 0.05, 0, 0.225, 0, dark);

    // Torres Almeida Digital identity
    const brandCanvas = document.createElement('canvas');
    brandCanvas.width = 1024;
    brandCanvas.height = 1024;

    const brandCtx = brandCanvas.getContext('2d');

    brandCtx.strokeStyle = '#b79a61';
    brandCtx.lineWidth = 5;
    brandCtx.beginPath();
    brandCtx.arc(512, 512, 470, 0, Math.PI * 2);
    brandCtx.stroke();

    brandCtx.textAlign = 'center';
    brandCtx.fillStyle = '#f0e7d3';
    brandCtx.font = '340px Georgia';
    brandCtx.fillText('TA', 512, 540);

    brandCtx.fillStyle = '#b79a61';
    brandCtx.fillRect(300, 590, 424, 5);

    brandCtx.font = '52px system-ui';
    brandCtx.fillText('TORRES ALMEIDA', 512, 680);
    brandCtx.font = '38px system-ui';
    brandCtx.fillText('D I G I T A L', 512, 745);

    const brandTexture = track(
        new T.CanvasTexture(brandCanvas)
    );

    brandTexture.colorSpace = T.SRGBColorSpace;

    const brandMaterial = track(
        new T.MeshBasicMaterial({
            map: brandTexture,
            transparent: true,
            depthWrite: false,
            toneMapped: false
        })
    );

    const brandSign = mesh(
        scene,
        new T.PlaneGeometry(3.75, 3.75),
        brandMaterial,
        0, 0.253, 0
    );

    brandSign.rotation.x = -Math.PI / 2;
    // Ambient lighting
    const ambient = new T.HemisphereLight(0xfff8e8, 0x83978a, 1.8); scene.add(ambient);

    // Main directional lighting
    const sun = new T.DirectionalLight(0xffe9c8, 2.5);

    sun.position.set(-8, 14, 9);
    sun.castShadow = true;

    // Shadow quality and coverage
    sun.shadow.mapSize.set(1024, 1024);

    sun.shadow.camera.left = -14;
    sun.shadow.camera.right = 14;
    sun.shadow.camera.top = 14;
    sun.shadow.camera.bottom = -14;

    sun.shadow.camera.near = 0.5;
    sun.shadow.camera.far = 45;

    sun.shadow.bias = -0.0003;
    sun.shadow.normalBias = 0.025;

    scene.add(sun);

    // Celestial lighting system
    sun.shadow.camera.left = -16;
    sun.shadow.camera.right = 16;
    sun.shadow.camera.top = 16;
    sun.shadow.camera.bottom = -16;
    sun.shadow.camera.far = 60;
    sun.shadow.camera.updateProjectionMatrix();

    const celestialMaterial = track(
        new T.MeshBasicMaterial({
            color: 0xffd477,
            toneMapped: false
        })
    );

    const celestialBody = mesh(
        scene,
        new T.SphereGeometry(0.52, 32, 24),
        celestialMaterial,
        0, 0, 0
    );

    celestialBody.castShadow = false;
    celestialBody.receiveShadow = false;

    // Reactive celestial navigation

    let atmosphereMode = 'auto';
    let atmosphereMinute = -1;
    let atmosphereBrightness = 'normal'; let atmosphereSolar = solarWindow(new Date(), null);

    let celestialOffset = 0;
    let renderedOffset = 0;
    let lastCameraAngle = 0.65;
    let lastLightUpdate = 0;

    const celestialFollow = -0.90;
    const shadowUpdateInterval = 1000 / 24;

    // Artificial fill lighting without extra shadow maps
    const artificialLight = new T.DirectionalLight(
        0xffe6bc, 0
    );

    artificialLight.position.set(6, 12, 8);
    artificialLight.castShadow = false;

    scene.add(artificialLight);

    // Architectural night environment

    // Lightweight decorative star field
    const starPositions = [];

    let starSeed = 42;

    function starRandom() {
        starSeed = (starSeed * 1664525 + 1013904223) >>> 0;
        return starSeed / 4294967296;
    }

    for (let i = 0; i < 180; i++) {
        starPositions.push(
            starRandom() * 2 - 1,
            starRandom() * 2 - 1,
            0
        );
    }

    const starGeometry = track(
        new T.BufferGeometry()
    );

    starGeometry.setAttribute(
        'position',
        new T.Float32BufferAttribute(starPositions, 3)
    );

    const starMaterial = track(
        new T.PointsMaterial({
            color: 0xe0e9fa,
            size: 1.6,
            sizeAttenuation: false,
            transparent: true,
            opacity: 0.75,
            depthWrite: false,
            toneMapped: false
        })
    );

    const nightStars = new T.Points(
        starGeometry, starMaterial
    );

    nightStars.position.z = -90;
    nightStars.frustumCulled = false;
    nightStars.visible = false;

    scene.add(camera);
    camera.add(nightStars);

    // Atmospheric sky, independent of the scene geometry.
    const skyCanvas = document.createElement('canvas');
    skyCanvas.width = 1024;
    skyCanvas.height = 512;
    const skyCtx = skyCanvas.getContext('2d');
    const skyTexture = track(new T.CanvasTexture(skyCanvas));
    skyTexture.colorSpace = T.SRGBColorSpace;
    const skyMaterial = track(new T.MeshBasicMaterial({map: skyTexture, depthWrite: false, toneMapped: false}));
    const weatherSky = new T.Mesh(track(new T.PlaneGeometry(2, 2)), skyMaterial);
    weatherSky.position.z = -100;
    weatherSky.frustumCulled = false;
    weatherSky.renderOrder = -100;
        camera.add(weatherSky);
    // Wind-driven cloud layer: tiled texture, separate from the sky.
    const cloudCanvas = document.createElement('canvas');
    cloudCanvas.width = 1024;
    cloudCanvas.height = 512;
    const cloudCtx = cloudCanvas.getContext('2d');
    const cloudTexture = track(new T.CanvasTexture(cloudCanvas));
    cloudTexture.colorSpace = T.SRGBColorSpace;
    cloudTexture.wrapS = T.RepeatWrapping;
    const cloudMaterial = track(new T.MeshBasicMaterial({
        map: cloudTexture, transparent: true, depthWrite: false,
        toneMapped: false, fog: false
    }));
    const cloudLayer = new T.Mesh(track(new T.PlaneGeometry(2,2)), cloudMaterial);
    cloudLayer.position.z = -97;
    cloudLayer.frustumCulled = false;
    cloudLayer.renderOrder = -90;
    cloudLayer.visible = false;
    camera.add(cloudLayer);
    let cloudWind = 0;
    function updateWindVisuals(kind) {
        const [speed, direction] = getWeatherWind();
        const lateral = -Math.sin(direction * Math.PI / 180);
        cloudWind = lateral * Math.min(speed,70) * 0.00055;
        mount.style.setProperty('--weather-wind-skew', `${Math.max(-18,Math.min(18,lateral*speed*0.35))}deg`);
        const baseline = kind === 'storm' ? .34 : kind === 'snow' ? 5 : .85;
        const factor = Math.max(.65, Math.min(1.7, 0.85 + speed/65));
        mount.style.setProperty('--weather-wind-duration', `${(baseline/factor).toFixed(2)}s`);
    } skyMaterial.fog = false;
    let lastSky = '';
    const weatherProfiles = {
        clear: [1,1,1,0], partly: [.82,1.04,.84,4], cloudy: [.35,1.18,.18,16],
        rain: [.38,1.08,.32,10], storm: [.06,.92,.04,24], fog: [.12,1.12,.06,0], snow: [.52,1.15,.50,11]
    };
    // Volumetric atmosphere refinement
    const atmosphericFog = new T.Fog(
        0xd5dfe0, 20, 52
    );

    function updateWeatherVisuals(actualDay, visualDay) {
        const kind = currentWeather;

        if (kind === 'fog') {
            atmosphericFog.color.setHex(
                visualDay ? 0xd5dfe0 : 0x536575
            );

            scene.fog = atmosphericFog;
        } else {
            scene.fog = null;
        }
        const [direct, fill, visibility, clouds] = weatherProfiles[kind];
        sun.intensity *= direct;
        ambient.intensity *= fill;
        celestialMaterial.transparent = visibility < 1;
        celestialMaterial.opacity = visibility;
        celestialMaterial.depthWrite = visibility === 1;
        nightStars.visible = nightStars.visible && (kind === 'clear' || kind === 'partly');
        starMaterial.opacity = kind === 'partly' ? .35 : .75;
        mount.dataset.weather = kind;
        updateWindVisuals(kind); updateWetSurfaces(kind, actualDay, visualDay);
        const key = `${kind}:${actualDay}:${visualDay}`;
        if (key === lastSky) return;
        lastSky = key;
        const palette = visualDay
            ? (actualDay ? ['#a8c9dd','#f0eadc'] : ['#b2b9c9','#e3d6c1'])
            : (actualDay ? ['#34444f','#66717a'] : ['#0d192b','#253e55']);
        const severe = kind === 'storm' || kind === 'rain';
        const colors = kind === 'fog' ? (visualDay ? ['#d0dbde','#e0e7e7'] : ['#435463','#667581']) : kind === 'clear' || kind === 'partly' ? palette
            : visualDay ? (severe ? (kind === 'storm' ? ['#26354d','#657384'] : ['#8495a4','#c7d0d5']) : ['#a7b3bd','#e0e3de'])
            : (severe ? (kind === 'storm' ? ['#080e1a','#263044'] : ['#182638','#45576b']) : ['#243347','#53616d']);
        const gradient = skyCtx.createLinearGradient(0,0,0,512);
        gradient.addColorStop(0,colors[0]);
        gradient.addColorStop(1,colors[1]);
        skyCtx.fillStyle = gradient;
        skyCtx.fillRect(0,0,1024,512);
        cloudCtx.clearRect(0,0,1024,512);
        cloudLayer.visible = clouds > 0;
        for (let i=0;i<clouds;i++) {
            const x = (137 + i*239) % 1024;
            const y = 30 + (i*71)%195;
            for (const shift of [-1024,0,1024]) {
            cloudCtx.save();
            cloudCtx.translate(x+shift,y);
            cloudCtx.scale(1.9,.55);
            const cloud = cloudCtx.createRadialGradient(0,0,8,0,0,105);
            cloud.addColorStop(0, visualDay ? (severe ? (kind === 'storm' ? 'rgba(24,33,49,.85)' : 'rgba(105,119,132,.42)') : 'rgba(255,255,255,.84)') : 'rgba(117,137,160,.38)');
            cloud.addColorStop(1,'rgba(125,145,165,0)');
            cloudCtx.fillStyle = cloud;
            cloudCtx.fillRect(-105,-105,210,210);
            cloudCtx.restore();
            }
        }
        cloudTexture.needsUpdate = true;
        
        if (kind === 'fog') {
            const haze = skyCtx.createLinearGradient(0,180,0,512);
            haze.addColorStop(0,'rgba(200,211,216,0)');
            haze.addColorStop(1,'rgba(200,211,216,.55)');
            skyCtx.fillStyle=haze; skyCtx.fillRect(0,180,1024,332);
        }
        skyTexture.needsUpdate = true;
    }
    function refreshWeather() { applyAtmosphere(); schedule(); }

    function updateStarField() {
        cloudLayer.scale.set((camera.right-camera.left)/(2*camera.zoom), (camera.top-camera.bottom)/(2*camera.zoom), 1);
        if (scene.fog === atmosphericFog) {
            const proximity = T.MathUtils.clamp(
                (camera.zoom - 1.25) / 3, 0, 1
            );

            atmosphericFog.near = 20 + proximity * 9;
            atmosphericFog.far = 52 + proximity * 14;
        }
        weatherSky.scale.set((camera.right-camera.left)/(2*camera.zoom), (camera.top-camera.bottom)/(2*camera.zoom), 1);
        nightStars.scale.set(
            (camera.right - camera.left) / (2 * camera.zoom),
            (camera.top - camera.bottom) / (2 * camera.zoom),
            1
        );
    }

    // Shared architectural lamp materials
    const lampMetal = mat(0x35473d, 0.55, 0.15);
    const lampBrass = mat(0xb79a61, 0.45, 0.25);

    const lampGlass = track(
        new T.MeshStandardMaterial({
            color: 0xe0ddce,
            emissive: 0xffc66d,
            emissiveIntensity: 0,
            roughness: 0.55
        })
    );

    // Two lamps along each radial path
    const lampPositions = [];

    for (let i = 0; i < chapters.length; i++) {
        const a =
            i / chapters.length * Math.PI * 2
            - Math.PI / 2;

        const dx = Math.cos(a);
        const dz = Math.sin(a);

        for (const side of [-1, 1]) {
            lampPositions.push({
                x: dx * 3.85 - dz * 0.60 * side,
                z: dz * 3.85 + dx * 0.60 * side
            });
        }
    }

    function lampInstances(geometry, material, height) {
        const instances = new T.InstancedMesh(
            track(geometry),
            material,
            lampPositions.length
        );

        const matrix = new T.Matrix4();

        lampPositions.forEach((p, index) => {
            matrix.makeTranslation(
                p.x, height, p.z
            );

            instances.setMatrixAt(index, matrix);
        });

        instances.instanceMatrix.needsUpdate = true;

        instances.castShadow = false;
        instances.receiveShadow = true;

        scene.add(instances);

        return instances;
    }

    // Lamp foundations
    lampInstances(
        new T.CylinderGeometry(0.13, 0.16, 0.09, 16),
        lampBrass,
        0.045
    );

    // Lamp posts
    lampInstances(
        new T.CylinderGeometry(0.055, 0.075, 0.44, 16),
        lampMetal,
        0.30
    );

    // Light-emitting lanterns
    lampInstances(
        new T.CylinderGeometry(0.115, 0.115, 0.18, 16),
        lampGlass,
        0.59
    );

    // Decorative lamp caps
    lampInstances(
        new T.CylinderGeometry(0.13, 0.13, 0.065, 16),
        lampBrass,
        0.71
    );

    // Procedural warm pools of light
    const glowCanvas = document.createElement('canvas');

    glowCanvas.width = 128;
    glowCanvas.height = 128;

    const glowCtx = glowCanvas.getContext('2d');

    const glowGradient = glowCtx.createRadialGradient(
        64, 64, 0,
        64, 64, 64
    );

    glowGradient.addColorStop(
        0, 'rgba(255,215,145,0.70)'
    );

    glowGradient.addColorStop(
        0.35, 'rgba(255,205,120,0.35)'
    );

    glowGradient.addColorStop(
        1, 'rgba(255,190,90,0)'
    );

    glowCtx.fillStyle = glowGradient;
    glowCtx.fillRect(0, 0, 128, 128);

    const glowTexture = track(
        new T.CanvasTexture(glowCanvas)
    );

    glowTexture.colorSpace = T.SRGBColorSpace;

    const glowMaterial = track(
        new T.MeshBasicMaterial({
            map: glowTexture,
            transparent: true,
            depthWrite: false,
            toneMapped: false,
            opacity: 0
        })
    );

    const glowGeometry = new T.PlaneGeometry(
        1.50, 1.50
    );

    glowGeometry.rotateX(-Math.PI / 2);

    const pathGlows = lampInstances(
        glowGeometry,
        glowMaterial,
        0.105
    );

    pathGlows.receiveShadow = false;
    pathGlows.visible = false;

    // Weather-responsive ground materials

    const dryBaseColor = base.color.clone();
    const dryPathColor = ringStone.color.clone();

    const wetBaseColor = new T.Color(0x929d95);
    const wetPathColor = new T.Color(0x89958e);

    let lastSurfaceState = '';

    const puddleMaterial = track(
        new T.MeshStandardMaterial({
            color: 0x718994,
            roughness: 0.14,
            metalness: 0.15,
            transparent: true,
            opacity: 0.55,
            depthWrite: false
        })
    );

    const puddleGeometry = track(
        new T.CircleGeometry(1, 32)
    );

    puddleGeometry.rotateX(-Math.PI / 2);

    const puddles = new T.Group();
    scene.add(puddles);

    const puddleSizes = [];

    const reflectionMaterial = track(
        new T.MeshBasicMaterial({
            map: glowTexture,
            color: 0xffd69a,
            transparent: true,
            opacity: 0,
            depthWrite: false,
            toneMapped: false
        })
    );

    const reflectionGeometry = track(
        new T.PlaneGeometry(1, 1)
    );

    reflectionGeometry.rotateX(-Math.PI / 2);

    const wetReflections = new T.Group();
    scene.add(wetReflections);

    for (let i = 0; i < chapters.length; i++) {

        const a =
            i / chapters.length * Math.PI * 2
            - Math.PI / 2;

        const dx = Math.cos(a);
        const dz = Math.sin(a);

        // Irregular puddles inside each radial path
        for (let j = 0; j < 3; j++) {

            const distance = 2.65 + j * 0.70;

            const lateral =
                Math.sin(i * 2.4 + j) * 0.10;

            const puddle = new T.Mesh(
                puddleGeometry,
                puddleMaterial
            );

            puddle.position.set(
                dx * distance - dz * lateral,
                0.097,
                dz * distance + dx * lateral
            );

            puddle.rotation.y =
                Math.atan2(dx, dz);

            const width =
                0.13 + (i + j) % 3 * 0.025;

            const length =
                0.24 + (i * 3 + j) % 4 * 0.04;

            puddle.scale.set(width, 1, length);

            puddle.receiveShadow = true;
            puddle.castShadow = false;

            puddles.add(puddle);

            puddleSizes.push({
                mesh: puddle,
                width,
                length
            });
        }

        // Warm reflection near the pathway lamps
        for (const side of [-1, 1]) {

            const reflection = new T.Mesh(
                reflectionGeometry,
                reflectionMaterial
            );

            reflection.position.set(
                dx * 3.85 - dz * side * 0.15,
                0.101,
                dz * 3.85 + dx * side * 0.15
            );

            reflection.rotation.y =
                Math.atan2(dx, dz);

            reflection.scale.set(0.20, 1, 0.85);

            reflection.castShadow = false;
            reflection.receiveShadow = false;
            reflection.renderOrder = 2;

            wetReflections.add(reflection);
        }
    }

    puddles.visible = false;
    wetReflections.visible = false;

    function updateWetSurfaces(
        kind, actualDay, visualDay
    ) {
        const wetness =
            kind === 'storm' ? 1 :
            kind === 'rain' ? 0.72 :
            kind === 'fog' ? 0.18 : 0;

        const state = [
            kind, actualDay, visualDay,
            glowMaterial.opacity
        ].join(':');

        if (state === lastSurfaceState) return;

        lastSurfaceState = state;

        base.color.copy(dryBaseColor)
            .lerp(wetBaseColor, wetness);

        ringStone.color.copy(dryPathColor)
            .lerp(wetPathColor, wetness);

        base.roughness =
            0.85 - wetness * 0.40;

        ringStone.roughness =
            0.90 - wetness * 0.65;

        ringStone.metalness =
            wetness * 0.08;

        const rainy =
            kind === 'rain' || kind === 'storm';

        puddles.visible = rainy;

        puddleMaterial.opacity =
            kind === 'storm' ? 0.78 : 0.55;

        const puddleScale =
            kind === 'storm' ? 1.28 : 0.85;

        for (const p of puddleSizes) {
            p.mesh.scale.set(
                p.width * puddleScale,
                1,
                p.length * puddleScale
            );
        }

        // Stylised reflections only when lamps are lit
        const lampsOn = !actualDay || !visualDay;

        wetReflections.visible =
            rainy && lampsOn;

        reflectionMaterial.opacity =
            wetness * glowMaterial.opacity * 0.85;
    }


    function updateNightEnvironment(
        actualDay, visualDay, intensity
    ) {
        nightStars.visible = !actualDay && !visualDay;

        const lampsOn = !actualDay || !visualDay;

        lampGlass.color.setHex(
            lampsOn ? 0xffdeb0 : 0xe0ddce
        );

        const strength = !actualDay && visualDay
            ? 1.8
            : actualDay && !visualDay
                ? 0.65
                : 1.4;

        lampGlass.emissiveIntensity =
            lampsOn ? strength * intensity : 0;

        pathGlows.visible = lampsOn;

        glowMaterial.opacity = lampsOn
            ? Math.min(1, strength * 0.50 * intensity)
            : 0;
    }


    function setAtmosphere(mode, minute, brightness, solar = solarWindow(new Date(), null)) {
        if (!Number.isFinite(minute)) return;

        if (
            mode === atmosphereMode &&
            minute === atmosphereMinute &&
            brightness === atmosphereBrightness && solar.key === atmosphereSolar.key) return;

        atmosphereMode = mode;
        atmosphereMinute = minute;
        atmosphereBrightness = brightness; atmosphereSolar = solar;

        applyAtmosphere();

        renderedOffset = celestialOffset;
        lastLightUpdate = performance.now();

        schedule();
    }

    function syncAtmosphere(now) {
        const delta = wrapAngle(
            angle - lastCameraAngle
        );

        lastCameraAngle = angle;

        if (!reduced.matches) {
            celestialOffset = wrapAngle(
                celestialOffset + delta * celestialFollow
            );
        }

        const difference = Math.abs(
            wrapAngle(celestialOffset - renderedOffset)
        );

        if (difference < 0.000001) return;

        const finished = Math.abs(
            wrapAngle(goalAngle - angle)
        ) < 0.002;

        if (
            !finished &&
            now - lastLightUpdate < shadowUpdateInterval
        ) return;

        applyAtmosphere();

        renderedOffset = celestialOffset;
        lastLightUpdate = now;
    }

    function applyAtmosphere() {
        const minute = atmosphereMinute;

        const { actualDay, progress } =
            solarPhase(minute, atmosphereSolar);

        const visualDay =
            atmosphereMode === 'auto'
                ? actualDay
                : atmosphereMode === 'day';
const azimuth = T.MathUtils.degToRad(
            -130 + progress * 180 +
            (actualDay ? 0 : 180)
        ) + celestialOffset;

        const elevation = T.MathUtils.degToRad(
            T.MathUtils.clamp(
                20 + 30 * Math.sin(progress * Math.PI)
                + 6 * Math.sin(celestialOffset),
                12,
                65
            )
        );

        const direction = new T.Vector3(
            Math.cos(elevation) * Math.sin(azimuth),
            Math.sin(elevation),
            Math.cos(elevation) * Math.cos(azimuth)
        );

        const intensity =
            atmosphereBrightness === 'soft' ? 0.80 :
            atmosphereBrightness === 'bright' ? 1.20 : 1;

        sun.position.copy(direction).multiplyScalar(25);

        sun.color.setHex(
            actualDay ? 0xffe9c8 : 0xb9cfff
        );

        artificialLight.intensity = 0;

        if (actualDay && visualDay) {
            // Natural daylight
            scene.background.setHex(0xe5e2d6);

            sun.intensity = 2.5;
            ambient.intensity = 1.8;

            ambient.color.setHex(0xfff8e8);
            ambient.groundColor.setHex(0x83978a);

        } else if (actualDay && !visualDay) {
            // Filtered daylight, like closed curtains
            scene.background.setHex(0x414a50);

            sun.intensity = 0.48;
            ambient.intensity = 0.85;

            ambient.color.setHex(0xc0c9d1);
            ambient.groundColor.setHex(0x49584e);

            artificialLight.intensity = 0.10;

        } else if (!actualDay && visualDay) {
            // Warm artificial lighting at night
            scene.background.setHex(0xc7c5b7);

            sun.intensity = 0.65;
            ambient.intensity = 1.8;

            ambient.color.setHex(0xffebce);
            ambient.groundColor.setHex(0x83978a);

            artificialLight.intensity = 1.4;

        } else {
            // Natural moonlight
            scene.background.setHex(0x172638);

            sun.intensity = 0.95;
            ambient.intensity = 1.15;

            ambient.color.setHex(0x91abd8);
            ambient.groundColor.setHex(0x344653);

            artificialLight.intensity = 0.18;
        }

        sun.intensity *= intensity;
        ambient.intensity *= intensity;
        artificialLight.intensity *= intensity; updateNightEnvironment(actualDay, visualDay, intensity);

        // The celestial body reflects the simulated time
        celestialBody.position
            .copy(direction)
            .multiplyScalar(13);

        celestialBody.scale.setScalar(
            actualDay ? 1 : 0.82
        );

        celestialMaterial.color.setHex(
            actualDay
                ? (visualDay ? 0xffd477 : 0xc9a96e)
                : 0xe0e9fa
        );
        updateWeatherVisuals(actualDay, visualDay);

        renderer.shadowMap.needsUpdate = true;
    }

    function piano(g, i) {
        box(g, 2.55, .35, 1.25, 0, 1, .03, dark, i);
        box(g, 2.55, .2, .88, 0, .96, .98, wood, i);
        function key(w, h, d, x, y, z, material, midi) {
            const obj = box(g, w, h, d, x, y, z, material, i);
            if (i === 0) { obj.userData.note = midi; pianoKeys.set(midi, { obj, material, y, until: 0 }) }
        }
        whiteNotes.forEach((midi, k) => key(.17, .08, .72, (k - 6) * .18, 1.11, .99, ivory, midi));
        for (const k of blackSlots) key(.095, .1, .4, (k - 5.5) * .18, 1.18, .76, dark, whiteNotes[k] + 1);
        for (const x of [-1, 1]) for (const z of [-.4, .4]) box(g, .13, .8, .13, x, .4, z, wood, i);
        box(g, 1.2, .15, .58, 0, .55, 1.72, wood, i); box(g, .75, .4, .06, 0, 1.46, -.35, ivory, i);

        // Music room refinement
        if (i === 0) {
            const pianoWood = mat(0x594333, 0.65, 0);
            const brass = mat(0xc3a36b, 0.4, 0.3);

            // Upright cabinet
            box(g, 2.55, 0.68, 0.22,
                0, 1.51, -0.50, dark, i);

            box(g, 2.65, 0.09, 0.30,
                0, 1.89, -0.50, pianoWood, i);

            // Decorative cabinet trim
            box(g, 2.35, 0.025, 0.025,
                0, 1.79, -0.375, brass, i);

            // Keyboard side panels
            for (const side of [-1, 1]) {
                box(g, 0.10, 0.16, 0.85,
                    side * 1.23, 1.10, 0.98,
                    pianoWood, i);
            }

            // Bench legs
            for (const bx of [-0.45, 0.45]) {
                for (const bz of [1.55, 1.89]) {
                    box(g, 0.10, 0.26, 0.10,
                        bx, 0.35, bz, pianoWood, i);
                }
            }

            // Brass pedals
            for (const px of [-0.17, 0, 0.17]) {
                box(g, 0.10, 0.045, 0.26,
                    px, 0.26, 0.73, brass, i);
            }

            // Procedural sheet music
            const sheet = document.createElement('canvas');
            sheet.width = 512;
            sheet.height = 256;

            const ctx = sheet.getContext('2d');

            ctx.fillStyle = '#f5efdf';
            ctx.fillRect(0, 0, 512, 256);

            ctx.fillStyle = '#20382d';
            ctx.textAlign = 'center';
            ctx.font = '22px Georgia';
            ctx.fillText('Music & Logic', 256, 28);

            ctx.strokeStyle = '#35463a';
            ctx.lineWidth = 2;

            for (const row of [65, 150]) {
                for (let staff = 0; staff < 5; staff++) {
                    const y = row + staff * 10;

                    ctx.beginPath();
                    ctx.moveTo(30, y);
                    ctx.lineTo(482, y);
                    ctx.stroke();
                }

                for (let n = 0; n < 7; n++) {
                    const nx = 60 + n * 60;
                    const ny = row + (n % 5) * 5 + 15;

                    ctx.beginPath();
                    ctx.ellipse(nx, ny, 7, 5,
                        -0.35, 0, Math.PI * 2);
                    ctx.fill();

                    ctx.beginPath();
                    ctx.moveTo(nx + 6, ny);
                    ctx.lineTo(nx + 6, ny - 23);
                    ctx.stroke();
                }
            }

            const sheetTexture = track(
                new T.CanvasTexture(sheet)
            );

            sheetTexture.colorSpace = T.SRGBColorSpace;

            const sheetMaterial = track(
                new T.MeshBasicMaterial({
                    map: sheetTexture,
                    toneMapped: false
                })
            );

            mesh(g,
                new T.PlaneGeometry(0.68, 0.34),
                sheetMaterial,
                0, 1.46, -0.315
            );
        }
    }
    function paintTerminal() {
        if (!terminalCanvas) return;
        const ctx = terminalCanvas.getContext('2d'); ctx.fillStyle = '#0a221e'; ctx.fillRect(0, 0, 640, 420);
        ctx.fillStyle = '#cde6cf'; ctx.font = 'bold 25px monospace'; ctx.fillText('PENGUIN / MINI-GAME', 24, 38);
        for (let n = 0; n < fishing.cells.length; n++) {
            const x = 26 + (n % 5) * 64, y = 64 + Math.floor(n / 5) * 64, result = fishing.cells[n];
            ctx.fillStyle = result === 'fish' ? '#bd9a55' : result === 'empty' ? '#465e54' : '#1b4b45'; ctx.fillRect(x, y, 59, 59);
            ctx.fillStyle = '#f1ede4'; ctx.font = 'bold 30px monospace'; ctx.textAlign = 'center'; ctx.fillText(result === 'fish' ? '◆' : result === 'empty' ? '·' : '~', x + 29, y + 39); ctx.textAlign = 'left';
        }
        ctx.fillStyle = '#cde6cf'; ctx.font = 'bold 23px monospace'; ctx.fillText(tr('SCORE', 'PONTOS'), 380, 120); ctx.font = 'bold 40px monospace'; ctx.fillText(String(fishing.score), 380, 167);
        ctx.font = 'bold 23px monospace'; ctx.fillText(tr('TURNS', 'JOGADAS'), 380, 230); ctx.font = 'bold 40px monospace'; ctx.fillText(String(fishing.turns), 380, 277);
        ctx.font = '17px monospace'; ctx.fillText(fishing.turns ? tr('Click a square', 'Escolhe uma casa') : tr('Game over', 'Fim do jogo'), 380, 330);
        ctx.fillStyle = '#b79a61'; ctx.fillRect(375, 347, 230, 40); ctx.fillStyle = '#172c24'; ctx.font = 'bold 18px monospace'; ctx.fillText(tr('RESET', 'REINICIAR'), 390, 373);
        terminalTexture.needsUpdate = true;
    }
    function terminal(g, i, x, y, z, w, h) {
        box(g, w + .12, h + .12, .18, x, y, z, dark, i);
        terminalCanvas = document.createElement('canvas'); terminalCanvas.width = 640; terminalCanvas.height = 420;
        terminalTexture = track(new T.CanvasTexture(terminalCanvas)); terminalTexture.colorSpace = T.SRGBColorSpace; terminalTexture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
        const surface = mesh(g, new T.PlaneGeometry(w, h), track(new T.MeshBasicMaterial({ map: terminalTexture, toneMapped: false })), x, y, z + .115, i);
        surface.userData.terminal = true; paintTerminal();
    }
    function labDisplay(g, i, x, y, z, w, h, device) {
        box(g, w + .12, h + .12, .18, x, y, z, dark, i);
        const c = document.createElement('canvas'), d = devices[device]; c.width = d.textureWidth; c.height = d.textureHeight;
        const texture = track(new T.CanvasTexture(c)); texture.colorSpace = T.SRGBColorSpace; texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
        const surface = mesh(g, new T.PlaneGeometry(w, h), track(new T.MeshBasicMaterial({ map: texture, toneMapped: false })), x, y, z + .115, i);
        surface.userData.labDevice = device; labScreens.push({ c, texture, device }); drawLab(c, lab, device, tr);
    }
    function refreshLab() { for (const { c, texture, device } of labScreens) { drawLab(c, lab, device, tr); texture.needsUpdate = true } schedule() }
    function taskDisplay(g, i, x, y, z, w, h) {
        box(g, w + .12, h + .12, .18, x, y, z, dark, i);
        taskCanvas = document.createElement('canvas'); taskCanvas.width = 960; taskCanvas.height = 580;
        taskTexture = track(new T.CanvasTexture(taskCanvas)); taskTexture.colorSpace = T.SRGBColorSpace; taskTexture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
        const surface = mesh(g, new T.PlaneGeometry(w, h), track(new T.MeshBasicMaterial({ map: taskTexture, toneMapped: false })), x, y, z + .115, i); surface.userData.taskScreen = true;
        drawTasks(taskCanvas, taskState, tr);
    }
    function refreshTasks() { if (taskCanvas) { drawTasks(taskCanvas, taskState, tr); taskTexture.needsUpdate = true; schedule() } }
    function display(g, i, x, y, z, w, h) {
        box(g, w + .12, h + .12, .18, x, y, z, dark, i); box(g, w, h, .035, x, y, z + .11, screen, i);
        for (let k = 0; k < 3; k++)box(g, w * .7, .065, .025, x, y + h * .24 - k * h * .22, z + .135, mint, i);
    }
    function architecture(g, i) {
        const activeMaterial = track(new T.MeshBasicMaterial({ color: 0xe5c77e, toneMapped: false }));
        const deniedMaterial = track(new T.MeshBasicMaterial({ color: 0xd98676, toneMapped: false }));
        const packetMaterial = track(new T.MeshBasicMaterial({ color: 0xe5c77e, toneMapped: false }));
        const labelNames = { client: ['CLIENT', 'CLIENTE'], api: ['API', 'API'], service: ['SERVICE', 'SERVIÇO'], database: ['DATABASE', 'BASE DE DADOS'] };
        for (const [a, b] of [['client', 'api'], ['api', 'service'], ['service', 'database']]) line(g, locations[a], locations[b], .055, gold, i);
        for (const [id, p] of Object.entries(locations)) {
            const original = id === 'database' ? mint : dark;
            const obj = id === 'database' ? cylinder(g, .43, .65, ...p, original, i) : box(g, .8, .8, .8, ...p, original, i);
            obj.userData.apiNode = id; apiNodes.set(id, { obj, original, activeMaterial, deniedMaterial });

            // Backend infrastructure refinement
            const [px, py, pz] = p;

            const graphite = mat(0x35473d, 0.65, 0);
            const metal = mat(0x9ca99e, 0.45, 0.15);

            const led = track(
                new T.MeshBasicMaterial({
                    color: 0x9ad7a8,
                    toneMapped: false
                })
            );

            function detail(w, h, d, x, y, z, material) {
                const part = box(
                    g, w, h, d,
                    px + x, py + y, pz + z,
                    material, i
                );

                part.userData.apiNode = id;
                return part;
            }

            if (id === 'client') {
                // Client display and interface
                detail(0.68, 0.51, 0.035,
                    0, 0.08, 0.42, graphite);

                detail(0.58, 0.40, 0.025,
                    0, 0.08, 0.445, screen);

                for (let row = 0; row < 3; row++) {
                    detail(0.38, 0.025, 0.012,
                        -0.035,
                        0.18 - row * 0.10,
                        0.465, mint);
                }

                detail(0.09, 0.025, 0.015,
                    0.23, -0.24, 0.43, led);
            }

            if (id === 'api' || id === 'service') {
                // Server rack ventilation and activity lights
                for (let row = 0; row < 4; row++) {
                    detail(0.68, 0.10, 0.035,
                        0, 0.24 - row * 0.16,
                        0.42, graphite);

                    detail(0.05, 0.045, 0.018,
                        0.25, 0.24 - row * 0.16,
                        0.447, led);

                    detail(0.36, 0.018, 0.018,
                        -0.08, 0.24 - row * 0.16,
                        0.447, metal);
                }

                // Rear ventilation
                for (let row = 0; row < 5; row++) {
                    detail(0.50, 0.025, 0.018,
                        0, 0.22 - row * 0.105,
                        -0.409, graphite);
                }
            }

            if (id === 'api') {
                // Support the elevated API node
                detail(0.40, 0.735, 0.40,
                    0, -0.7675, 0, metal);

                detail(0.68, 0.065, 0.68,
                    0, -1.1025, 0, graphite);
            }

            if (id === 'database') {
                // Database cylinder bands
                for (const offset of [-0.12, 0.12]) {
                    const band = cylinder(
                        g, 0.445, 0.035,
                        px, py + offset, pz,
                        gold, i
                    );

                    band.userData.apiNode = id;
                }

                const lid = cylinder(
                    g, 0.39, 0.035,
                    px, py + 0.33, pz,
                    ivory, i
                );

                lid.userData.apiNode = id;
            }

            const c = document.createElement('canvas'); c.width = 512; c.height = 128;
            const texture = track(new T.CanvasTexture(c)); texture.colorSpace = T.SRGBColorSpace;
            const material = track(new T.SpriteMaterial({ map: texture, depthTest: false, transparent: true }));
            const sprite = new T.Sprite(material); sprite.position.set(p[0], p[1] + .65, p[2]); sprite.scale.set(1.45, .36, 1); g.add(sprite); sprite.renderOrder = 10;
            apiLabels.push({ c, texture, names: labelNames[id] });
        }
        apiPacket = ball(g, .13, 0, 0, 0, packetMaterial); apiPacket.visible = false;
    }
    function refreshAPI() {
        if (apiLabelLanguage !== lang) { apiLabelLanguage = lang; for (const { c, texture, names } of apiLabels) { const ctx = c.getContext('2d'); ctx.clearRect(0, 0, 512, 128); ctx.fillStyle = '#20382d'; ctx.fillRect(0, 12, 512, 104); ctx.fillStyle = '#f1ede4'; ctx.font = 'bold 54px system-ui'; ctx.textAlign = 'center'; ctx.fillText(tr(...names), 256, 82, 480); texture.needsUpdate = true } }
        updateAPIVisual(); schedule();
    }
    function updateAPIVisual() {
        if (!apiPacket) return;
        const current = apiPlan.steps[apiIndex], next = apiPlan.steps[Math.min(apiIndex + 1, apiPlan.steps.length - 1)];
        const rejected = apiPlan.status !== 200 && apiIndex >= apiPlan.steps.length - 2;
        for (const [id, n] of apiNodes) n.obj.material = current?.node === id ? (rejected ? n.deniedMaterial : n.activeMaterial) : n.original;
        apiPacket.visible = !!current && apiRunning;
        if (current && next) { const a = locations[current.node], b = locations[next.node]; const t = apiProgress * apiProgress * (3 - 2 * apiProgress); apiPacket.position.set(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + .42, a[2] + (b[2] - a[2]) * t); apiPacket.material.color.setHex(rejected ? 0xd98676 : 0xe5c77e) }
    }
    chapters.forEach((c, i) => {
        const angle = (i / chapters.length) * Math.PI * 2 - Math.PI / 2;
        const x = Math.cos(angle) * 7.15, z = Math.sin(angle) * 7.15;
        centers.push(new T.Vector3(x, .7, z));
        const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = Math.atan2(-x, -z); scene.add(g);
        const tile = mat(c.color);
        const platform = cylinder(g, 2.45, .35, 0, .04, 0, tile, i); platform.geometry.rotateY(Math.PI / 24);
        const pathLength = Math.hypot(x, z);
        const pathAngle = Math.atan2(x, z);

        const pathStone = ringStone;

        const pathBorder = box(
            scene, 0.84, 0.07, pathLength,
            x / 2, 0.025, z / 2, baseTrim, i
        );

        pathBorder.rotation.y = pathAngle;

        const walkway = box(
            scene, 0.70, 0.035, pathLength,
            x / 2, 0.075, z / 2, pathStone, i
        );

        walkway.rotation.y = pathAngle;
        // Integrated chapter selection indicator
        const selectionMaterial = track(
            new T.MeshBasicMaterial({
                color: 0xd7b980,
                toneMapped: false,
                side: T.DoubleSide
            })
        );

        const marker = mesh(
            g,
            new T.RingGeometry(2.30, 2.39, 64),
            selectionMaterial,
            0, 0.225, 0
        );

        marker.rotation.x = -Math.PI / 2;
        marker.castShadow = false;
        marker.receiveShadow = false;
        marker.visible = false;

        markers.push(marker);
        if (i === 0) { piano(g, i) }
        else if (i === 1) {
            // Retro programming workstation
            const deskWood = mat(0x8b6c4e, 0.75, 0);
            const computerCase = mat(0xd8d2bb, 0.85, 0);
            const keyboardCase = mat(0x35473d, 0.7, 0);
            const indicator = track(
                new T.MeshBasicMaterial({ color: 0x86c99b })
            );

            // Desk and four supporting legs
            box(g, 2.85, 0.18, 1.75,
                0, 0.90, 0.10, deskWood, i);

            for (const lx of [-1.22, 1.22]) {
                for (const lz of [-0.48, 0.68]) {
                    box(g, 0.14, 0.60, 0.14,
                        lx, 0.515, lz, dark, i);
                }
            }

            // Computer cabinet
            box(g, 1.92, 1.30, 0.78,
                0, 1.68, -0.34, computerCase, i);

            box(g, 1.35, 0.10, 0.70,
                0, 1.035, -0.34, keyboardCase, i);

            // Preserve the interactive game screen
            terminal(g, i, 0, 1.68, 0.12, 1.4, 0.93);

            // Power indicator
            box(g, 0.09, 0.035, 0.025,
                0.72, 1.10, 0.075, indicator, i);

            // Rear ventilation
            for (let v = 0; v < 6; v++) {
                box(g, 1.20, 0.025, 0.015,
                    0, 1.42 + v * 0.09,
                    -0.737, dark, i);
            }

            // Keyboard
            box(g, 1.65, 0.12, 0.57,
                0, 1.065, 0.65, keyboardCase, i);

            for (let row = 0; row < 3; row++) {
                for (let col = 0; col < 10; col++) {
                    box(g, 0.13, 0.045, 0.115,
                        (col - 4.5) * 0.15,
                        1.145,
                        0.45 + row * 0.13,
                        ivory, i);
                }
            }

            // Space bar
            box(g, 0.78, 0.045, 0.10,
                0, 1.145, 0.83, ivory, i);

            // Wooden stool
            box(g, 0.85, 0.13, 0.58,
                0, 0.55, 1.55, deskWood, i);

            for (const sx of [-0.30, 0.30]) {
                for (const sz of [1.35, 1.75]) {
                    box(g, 0.09, 0.28, 0.09,
                        sx, 0.35, sz, dark, i);
                }
            }
        }
else if (i === 2) {
            // Modern responsive interface laboratory
            const aluminium = mat(0x9ca99e, 0.4, 0.25);
            const graphite = mat(0x35473d, 0.55, 0.05);
            const deviceBase = mat(0x718276, 0.65, 0);

            // Desktop monitor and stand
            labDisplay(g, i, -0.45, 1.6, -0.25,
                2.4, 1.45, 'desktop');

            box(g, 0.18, 1.0, 0.2,
                -0.45, 0.7, -0.25, aluminium, i);

            box(g, 1.10, 0.09, 0.65,
                -0.45, 0.265, -0.18, graphite, i);

            // Desktop keyboard
            box(g, 1.55, 0.085, 0.48,
                -0.65, 0.27, 0.87, graphite, i);

            for (let row = 0; row < 3; row++) {
                for (let col = 0; col < 12; col++) {
                    box(g, 0.095, 0.025, 0.085,
                        -0.65 + (col - 5.5) * 0.115,
                        0.325,
                        0.72 + row * 0.11,
                        ivory, i);
                }
            }

            // Keyboard space bar
            box(g, 0.63, 0.025, 0.065,
                -0.65, 0.325, 1.04, ivory, i);

            // Mouse
            const mouse = ball(
                g, 0.16, 0.35, 0.30, 0.88,
                graphite, i
            );

            mouse.scale.set(0.65, 0.45, 1.0);

            // Tablet and supporting stand
            labDisplay(g, i, 1.05, 0.9, 0.35,
                0.78, 1.1, 'tablet');

            box(g, 0.48, 0.08, 0.45,
                1.05, 0.26, 0.23, deviceBase, i);

            box(g, 0.16, 0.40, 0.16,
                1.05, 0.53, 0.17, aluminium, i);

            // Mobile device and charging dock
            labDisplay(g, i, 1.55, 0.56, 0.85,
                0.4, 0.7, 'mobile');

            box(g, 0.48, 0.07, 0.33,
                1.55, 0.25, 0.82, graphite, i);
        }
else if (i === 3) {
            // Modern productivity workstation
            const deskWood = mat(0xa48663, 0.75, 0);
            const graphite = mat(0x35473d, 0.6, 0.05);
            const metal = mat(0x9ca99e, 0.45, 0.2);

            // Workstation desk
            box(g, 3.20, 0.14, 1.65,
                0, 0.63, 0.20, deskWood, i);

            // Desk legs
            for (const lx of [-1.40, 1.40]) {
                for (const lz of [-0.45, 0.85]) {
                    box(g, 0.12, 0.35, 0.12,
                        lx, 0.39, lz, graphite, i);
                }
            }

            // Preserve the interactive Task Manager
            taskDisplay(g, i, 0, 1.6, 0, 2.75, 1.65);

            // Monitor support
            box(g, 0.75, 0.06, 0.45,
                0, 0.73, 0, graphite, i);

            box(g, 0.18, 0.15, 0.16,
                0, 0.81, -0.10, metal, i);

            // Compact keyboard
            box(g, 1.32, 0.065, 0.40,
                -0.65, 0.735, 0.75, graphite, i);

            for (let row = 0; row < 3; row++) {
                for (let col = 0; col < 11; col++) {
                    box(g, 0.09, 0.025, 0.075,
                        -0.65 + (col - 5) * 0.11,
                        0.78,
                        0.62 + row * 0.10,
                        ivory, i);
                }
            }

            // Mouse
            const mouse = ball(
                g, 0.14, 0.18, 0.76, 0.76,
                graphite, i
            );

            mouse.scale.set(0.65, 0.4, 1.0);

            // Decorative task organisers
            const organiserMaterials = [ivory, gold, mint];

            for (let j = 0; j < 3; j++) {
                box(g, 0.29, 0.13, 0.28,
                    0.59 + j * 0.32,
                    0.765, 0.77,
                    organiserMaterials[j], i);

                box(g, 0.18, 0.035, 0.012,
                    0.59 + j * 0.32,
                    0.78, 0.917,
                    graphite, i);
            }
        }
else if (i === 4) { architecture(g, i) }
        else if (i === 5) {
            // OPUS classical music library
            const walnut = mat(0x795b43, 0.75, 0);
            const darkWood = mat(0x49392d, 0.8, 0);
            const brass = mat(0xb79a61, 0.45, 0.25);

            const bookMaterials = [
                ivory,
                dark,
                gold,
                mint,
                mat(0x85635b, 0.85, 0)
            ];

            // Two architectural bookshelves
            for (const sx of [-1.52, 1.52]) {
                box(g, 0.70, 1.85, 0.08,
                    sx, 1.14, -1.02, darkWood, i);

                for (const side of [-1, 1]) {
                    box(g, 0.075, 1.85, 0.70,
                        sx + side * 0.35,
                        1.14, -0.72, walnut, i);
                }

                // Shelf boards and music volumes
                for (let row = 0; row < 4; row++) {
                    const shelfY = 0.29 + row * 0.43;

                    box(g, 0.70, 0.06, 0.70,
                        sx, shelfY, -0.72, walnut, i);

                    for (let book = 0; book < 5; book++) {
                        const h = 0.24 + (book % 3) * 0.035;
                        const bx = sx + (book - 2) * 0.122;
                        const by = shelfY + 0.03 + h / 2;

                        box(g, 0.105, h, 0.43,
                            bx, by, -0.65,
                            bookMaterials[(book + row) % 5], i);

                        // Decorative spine lettering
                        box(g, 0.075, 0.018, 0.008,
                            bx, by - h * 0.25,
                            -0.431, brass, i);
                    }
                }

                // Upper cornice
                box(g, 0.82, 0.10, 0.78,
                    sx, 2.095, -0.72, walnut, i);

                box(g, 0.82, 0.025, 0.025,
                    sx, 2.05, -0.32, brass, i);
            }

            // Central catalogue desk
            box(g, 1.85, 0.13, 1.0,
                0, 0.78, 0.40, walnut, i);

            for (const lx of [-0.80, 0.80]) {
                for (const lz of [0.02, 0.78]) {
                    box(g, 0.10, 0.50, 0.10,
                        lx, 0.465, lz, darkWood, i);
                }
            }

            // Digital catalogue monitor
            box(g, 0.65, 0.06, 0.36,
                0, 0.875, 0.16, dark, i);

            box(g, 0.13, 0.27, 0.13,
                0, 1.025, 0.12, dark, i);

            box(g, 1.40, 0.77, 0.14,
                0, 1.52, 0.12, dark, i);

            // Procedural OPUS display
            const opusCanvas = document.createElement('canvas');
            opusCanvas.width = 768;
            opusCanvas.height = 384;

            const ctx = opusCanvas.getContext('2d');

            ctx.fillStyle = '#f1ede4';
            ctx.fillRect(0, 0, 768, 384);

            ctx.fillStyle = '#20382d';
            ctx.textAlign = 'center';
            ctx.font = '110px Georgia';
            ctx.fillText('OPUS', 384, 145);

            ctx.strokeStyle = '#b79a61';
            ctx.lineWidth = 3;

            for (let staff = 0; staff < 5; staff++) {
                const y = 205 + staff * 18;

                ctx.beginPath();
                ctx.moveTo(100, y);
                ctx.lineTo(668, y);
                ctx.stroke();
            }

            ctx.fillStyle = '#20382d';
            ctx.strokeStyle = '#20382d';
            ctx.lineWidth = 4;

            for (let n = 0; n < 7; n++) {
                const nx = 135 + n * 82;
                const ny = 250 + (n % 4) * 9;

                ctx.beginPath();
                ctx.ellipse(nx, ny, 11, 8,
                    -0.35, 0, Math.PI * 2);
                ctx.fill();

                ctx.beginPath();
                ctx.moveTo(nx + 9, ny);
                ctx.lineTo(nx + 9, ny - 48);
                ctx.stroke();
            }

            const opusTexture = track(
                new T.CanvasTexture(opusCanvas)
            );

            opusTexture.colorSpace = T.SRGBColorSpace;

            const opusMaterial = track(
                new T.MeshBasicMaterial({
                    map: opusTexture,
                    toneMapped: false
                })
            );

            mesh(g,
                new T.PlaneGeometry(1.30, 0.65),
                opusMaterial,
                0, 1.52, 0.195, i
            );

            // Open music score on the desk
            const leftPage = box(
                g, 0.36, 0.035, 0.38,
                -0.18, 0.87, 0.70, ivory, i
            );

            const rightPage = box(
                g, 0.36, 0.035, 0.38,
                0.18, 0.87, 0.70, ivory, i
            );

            leftPage.rotation.z = -0.08;
            rightPage.rotation.z = 0.08;

            for (const side of [-1, 1]) {
                for (let staff = 0; staff < 5; staff++) {
                    box(g, 0.25, 0.004, 0.007,
                        side * 0.18, 0.91,
                        0.60 + staff * 0.025, dark, i);
                }
            }

            // Small reading bench
            box(g, 0.95, 0.12, 0.48,
                0, 0.54, 1.57, walnut, i);

            for (const bx of [-0.36, 0.36]) {
                for (const bz of [1.40, 1.74]) {
                    box(g, 0.09, 0.265, 0.09,
                        bx, 0.3475, bz, darkWood, i);
                }
            }
        }
else {
            // The next chapter architectural gateway
            const stone = mat(0xe0ddce, 0.85, 0);
            const forest = mat(0x354d40, 0.65, 0);
            const brass = mat(0xb79a61, 0.45, 0.25);
            const foliage = mat(0x789486, 0.9, 0);

            // Walkway through the gateway
            box(g, 1.65, 0.045, 3.2,
                0, 0.2375, 0, stone, i);

            for (const side of [-1, 1]) {
                box(g, 0.035, 0.012, 3.2,
                    side * 0.80, 0.266, 0,
                    brass, i);
            }

            // Architectural gateway columns
            for (const side of [-1, 1]) {
                const px = side * 0.88;

                box(g, 0.38, 0.10, 0.52,
                    px, 0.265, -0.40, forest, i);

                box(g, 0.32, 0.06, 0.44,
                    px, 0.345, -0.40, brass, i);

                box(g, 0.24, 1.30, 0.32,
                    px, 1.025, -0.40, forest, i);

                box(g, 0.32, 0.08, 0.40,
                    px, 1.635, -0.40, brass, i);
            }

            // Rounded architectural arch
            mesh(g,
                new T.TorusGeometry(
                    0.88, 0.12, 12, 48, Math.PI
                ),
                forest,
                0, 1.675, -0.40, i
            );

            // Decorative brass arch trim
            mesh(g,
                new T.TorusGeometry(
                    0.88, 0.035, 8, 48, Math.PI
                ),
                brass,
                0, 1.675, -0.275, i
            );

            // Entrance steps
            for (let step = 0; step < 3; step++) {
                const h = 0.06 + step * 0.055;
                const z = 1.43 - step * 0.36;

                box(g,
                    1.65 - step * 0.12,
                    h, 0.35,
                    0, 0.26 + h / 2, z,
                    ivory, i
                );

                box(g,
                    1.65 - step * 0.12,
                    0.025, 0.025,
                    0, 0.26 + h - 0.0125,
                    z + 0.17, brass, i
                );
            }

            // Decorative planters
            for (const side of [-1, 1]) {
                const px = side * 1.65;

                cylinder(g, 0.23, 0.30,
                    px, 0.365, 0.65, wood, i);

                cylinder(g, 0.24, 0.045,
                    px, 0.515, 0.65, brass, i);

                ball(g, 0.24,
                    px, 0.76, 0.65, foliage, i);

                ball(g, 0.16,
                    px - 0.13, 0.65, 0.72, mint, i);

                ball(g, 0.17,
                    px + 0.13, 0.67, 0.61, foliage, i);
            }
        }
// Numbered signs are illustrative labels, not project screenshots.
        const c2 = document.createElement('canvas'); c2.width = 256; c2.height = 128; const ctx = c2.getContext('2d'); ctx.fillStyle = '#20382d'; ctx.fillRect(0, 0, 256, 128); ctx.fillStyle = '#f1ede4'; ctx.font = 'bold 72px system-ui'; ctx.textAlign = 'center'; ctx.fillText(String(i).padStart(2, '0'), 128, 91);
        const tex = track(new T.CanvasTexture(c2)); tex.colorSpace = T.SRGBColorSpace;
        const sign = mesh(g, new T.PlaneGeometry(.85, .43), track(new T.MeshBasicMaterial({ map: tex, toneMapped: false, side: T.DoubleSide })), 0, .36, 2.12, i); sign.rotation.x = -.35;
    });
    let angle = .65, goalAngle = .65, target = new T.Vector3(), goal = new T.Vector3(), zoom = 1, goalZoom = 1, raf = 0, disposed = false, lastTime = 0;
    const wrapAngle = a => Math.atan2(Math.sin(a), Math.cos(a));
    const clampZoom = z => T.MathUtils.clamp(z, .45, 10);
    function zoomBy(factor) { goalZoom = clampZoom(goalZoom * factor); schedule() }
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    function draw(now) {
        raf = 0; if (disposed) return;
        const dt = lastTime ? Math.min(50, now - lastTime) : 16.67; lastTime = now;
        const blend = reduced.matches ? 1 : 1 - Math.exp(-dt / 145);
        target.lerp(goal, blend); zoom += (goalZoom - zoom) * blend; angle += wrapAngle(goalAngle - angle) * (reduced.matches ? 1 : 1 - Math.exp(-dt / 85));
        const moving = target.distanceTo(goal) > .008 || Math.abs(zoom - goalZoom) > .002 || Math.abs(wrapAngle(goalAngle - angle)) > .002;
        if (!moving) { target.copy(goal); zoom = goalZoom; angle = goalAngle; lastTime = 0 }
        syncAtmosphere(now); camera.zoom = zoom; camera.updateProjectionMatrix();
        camera.position.set(target.x + Math.sin(angle) * 24, target.y + 23, target.z + Math.cos(angle) * 24); camera.lookAt(target); updateStarField(); updateAPIVisual(); renderer.render(scene, camera);
        let keysMoving = false; for (const key of pianoKeys.values()) { if (key.until) { if (now >= key.until) { key.obj.material = key.material; key.obj.position.y = key.y; key.until = 0; schedule() } else keysMoving = true } }
        if (moving || keysMoving) schedule();
    }
    function schedule() { if (!disposed && !raf) raf = requestAnimationFrame(draw) }
    function focus(i) {
        if (i < 0) { goal.set(0, .35, 0); goalZoom = 1.25; goalAngle = angle + wrapAngle(.65 - angle) } else { goal.copy(centers[i]); goalZoom = 2.4; goalAngle = angle + wrapAngle(Math.atan2(-centers[i].x, -centers[i].z) + .35 - angle) }
        markers.forEach((m, j) => { m.visible = j === i; }); schedule();
    }
    function resize() { const w = mount.clientWidth, h = mount.clientHeight; if (!w || !h) return; const aspect = w / h, half = Math.max(12.7, 12.7 / aspect); camera.left = -half * aspect; camera.right = half * aspect; camera.top = half; camera.bottom = -half; renderer.setSize(w, h, false); schedule() }
    const obs = new ResizeObserver(resize); obs.observe(mount);
    const ray = new T.Raycaster(), pointer = new T.Vector2();
    function pressNote(midi) {
        const key = pianoKeys.get(midi); if (!key) return;
        key.until = performance.now() + 180; key.obj.material = keyHighlight; if (!reduced.matches) key.obj.position.y = key.y - .045; schedule();
    }
    function pick(e) {
        const r = renderer.domElement.getBoundingClientRect(); if (!r.width || !r.height) return;
        pointer.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(pointer, camera);
        const hit = ray.intersectObjects(hits, false)[0]; if (!hit) return;
        const data = hit.object.userData;
        if (data.index !== selected) { select(data.index); return }
        if (data.note !== undefined) { playNote(data.note); return }
        if (data.apiNode) { if (data.apiNode === 'client') { openDetail(); runAPI() } else openDetail(); return }
        if (data.labDevice && hit.uv) {
            const action = screenAction(hit.uv.x, 1 - hit.uv.y);
            lab = changeLab(lab, 'device', data.labDevice);
            if (action) { labChange(action[0], action[0] === 'section' ? (lab.section === 'projects' ? 'about' : 'projects') : undefined) } else { syncLab(); openDetail() }
            return;
        }
        if (data.taskScreen && hit.uv) {
            const action = taskScreenAction(hit.uv.x, 1 - hit.uv.y, taskState);
            if (!action) openDetail(); else if (action[0] === 'addPanel') openTaskForm(); else if (action[0] === 'editPanel') openTaskForm(action[1]); else taskChange(action[0], action[1]); return;
        }
        if (data.terminal && hit.uv) {
            const x = hit.uv.x * 640, y = (1 - hit.uv.y) * 420;
            if (x >= 375 && x <= 605 && y >= 347 && y <= 387) { resetFishing(); return }
            const col = Math.floor((x - 26) / 64), row = Math.floor((y - 64) / 64);
            if (col >= 0 && col < 5 && row >= 0 && row < 5 && (x - 26) % 64 < 59 && (y - 64) % 64 < 59) { cast(row * 5 + col); return }
            openDetail(); return;
        }
        // A second click opens the exhibit without resetting the camera.
        openDetail();
    }
    function lost(e) { e.preventDefault(); exit(); $('entry-status').textContent = tr('3D rendering stopped. The reading view remains available.', 'A renderização 3D foi interrompida. A versão de leitura continua disponível.') }
    const canvas = renderer.domElement, points = new Map(); let dragged = false;
    // Left and middle mouse buttons share the same selection/orbit gesture.
    // Suppress browser autoscroll only on the interactive canvas.
    function suppressMiddle(e) { if (e.button === 1) e.preventDefault() }
    function down(e) {
        if (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 1) return;
        if (e.pointerType === 'mouse' && e.button === 1) e.preventDefault();
        if (!points.size) dragged = false;
        points.set(e.pointerId, { x: e.clientX, y: e.clientY, startX: e.clientX, startY: e.clientY });
        canvas.setPointerCapture(e.pointerId);
    }
    function move(e) {
        const old = points.get(e.pointerId); if (!old) return;
        const dx = e.clientX - old.x, dy = e.clientY - old.y;
        if (points.size === 2) {
            const other = [...points.entries()].find(([id]) => id !== e.pointerId)?.[1];
            if (other) { const before = Math.hypot(old.x - other.x, old.y - other.y), after = Math.hypot(e.clientX - other.x, e.clientY - other.y); if (before > 8) zoomBy(after / before) }
            dragged = true;
        } else if (points.size === 1) {
            if (Math.hypot(e.clientX - old.startX, e.clientY - old.startY) > 5) dragged = true;
            if (dragged) { goalAngle -= dx * .008; schedule() }
        }
        points.set(e.pointerId, { ...old, x: e.clientX, y: e.clientY });
    }
    function up(e) { if (!points.has(e.pointerId)) return; points.delete(e.pointerId); if (!points.size && !dragged && e.type === 'pointerup') pick(e); if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId) }
    function wheel(e) { if (e.ctrlKey || e.metaKey) return; e.preventDefault(); const factor = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? mount.clientHeight : 1; zoomBy(Math.exp(-T.MathUtils.clamp(e.deltaY * factor, -180, 180) * .0025)) }
    canvas.addEventListener('mousedown', suppressMiddle); canvas.addEventListener('auxclick', suppressMiddle);
    canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('lostpointercapture', up); canvas.addEventListener('wheel', wheel, { passive: false }); canvas.addEventListener('webglcontextlost', lost);
    renderer.shadowMap.autoUpdate = false; setAtmosphere(...readEnvironment());
    renderer.shadowMap.needsUpdate = true;
    resize(); focus(-1); refreshAPI();
    // At most ten extra frames per second, with no shadow-map refresh.
    let previousCloudTick = performance.now();
    const cloudTimer = setInterval(() => {
        const now = performance.now();
        const dt = Math.min(.2, (now - previousCloudTick)/1000);
        previousCloudTick = now;
        if (disposed || document.hidden || reduced.matches || !cloudLayer.visible || Math.abs(cloudWind) < .00001) return;
        cloudTexture.offset.x = ((cloudTexture.offset.x - cloudWind*dt)%1+1)%1;
        schedule();
    }, 100);
    return { focus, zoomBy, setAtmosphere, refreshWeather, refresh: resize, pressNote, refreshLab, refreshTasks, refreshAPI, refreshGame() { paintTerminal(); schedule() }, orbit(step) { goalAngle += step * Math.PI / 6; schedule() }, dispose() { disposed = true; clearInterval(cloudTimer); cancelAnimationFrame(raf); obs.disconnect(); canvas.removeEventListener('mousedown', suppressMiddle); canvas.removeEventListener('auxclick', suppressMiddle); canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', up); canvas.removeEventListener('lostpointercapture', up); canvas.removeEventListener('wheel', wheel); canvas.removeEventListener('webglcontextlost', lost); for (const r of resources) r.dispose(); renderer.dispose(); canvas.remove() } }
}
