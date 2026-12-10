import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import { profile, localize } from '../../resume/data/base.mjs';
import { escape } from '../../resume/render.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const htmlPath = path.join(root, 'index.html'), scriptPath = path.join(root, 'script.js');
const dom = new JSDOM(fs.readFileSync(htmlPath, 'utf8')), doc = dom.window.document;
let script = fs.readFileSync(scriptPath, 'utf8');
const start = script.indexOf('const TRANSLATIONS ='), end = script.indexOf('let currentLanguage', start);
const old = Function('LANG_EN', 'LANG_PT', `${script.slice(start, end)}; return TRANSLATIONS;`)('en-US', 'pt-PT');
const maps = { 'en-US': { ...old['en-US'] }, 'pt-PT': { ...old['pt-PT'] } };
const put = (key, en, pt) => { maps['en-US'][key] = en; maps['pt-PT'][key] = pt; return `data-i18n="${key}"`; };
const node = (tag, key, en, pt, extra = '') => `<${tag} ${extra} ${put(key, en, pt)}>${escape(en)}</${tag}>`;

put('hero.kicker', profile.title.en, profile.title['pt-PT']);
put('hero.title', profile.name, profile.name);
put('hero.lead', 'I build web applications and APIs with PHP/Laravel, JavaScript, React/TypeScript and Java/Spring Boot. My projects include a musical catalogue, task management and interactive 3D web interfaces, with automated testing and CI.', 'Desenvolvo aplicações web e APIs com PHP/Laravel, JavaScript, React/TypeScript e Java/Spring Boot. Os meus projetos incluem um catálogo musical, gestão de tarefas e interfaces web 3D interativas, com testes automatizados e CI.');
put('hero.highlights.0.title', 'Recent project · OPUS', 'Projeto recente · OPUS');
put('hero.highlights.0.text', 'Completed Laravel/MySQL classical music library with Open Opus API integration.', 'Biblioteca de música erudita concluída em Laravel/MySQL com integração da API Open Opus.');
put('hero.highlights.1.title', 'Current training', 'Formação atual');
put('hero.highlights.1.text', 'CESAE Digital · Software Developer · 22 September 2026 - 20 May 2027.', 'CESAE Digital · Software Developer · 22 de setembro de 2026 - 20 de maio de 2027.');
put('hero.highlights.2.title', 'Next step · 2027', 'Próxima etapa · 2027');
put('hero.highlights.2.text', '400-hour FPCT internship: 1 March–20 May. Available for full-time Junior Developer roles from 21 May 2027.', 'FPCT de 400 horas: 1 de março a 20 de maio. Disponível para funções júnior a tempo inteiro a partir de 21 de maio de 2027.');
doc.querySelector('.hero .cta').innerHTML = `<a class="btn btn-light" href="#projects" data-i18n="hero.cta.work">View Projects</a><a class="btn btn-ghost" href="./resume-site-only/" ${put('hero.cta.cv', 'View Resume / CV', 'Ver CV')}>View Resume / CV</a>`;

put('portfolio.journey.nav', 'Explore the portfolio', 'Explorar o portefólio');
const journeyLinks = `<nav class="portfolio-journey-links" aria-label="Explore the portfolio" ${'data-i18n-aria="portfolio.journey.nav"'}><a class="btn btn-ghost" href="./journey/" ${put('portfolio.journey.read','Read the development journey','Ler o percurso de desenvolvimento')}>Read the development journey</a><a class="btn btn-ghost" href="./immersive/" ${put('portfolio.journey.world','Explore the 3D world','Explorar o mundo 3D')}>Explore the 3D world</a></nav>`;
doc.querySelector('.portfolio-journey-links')?.remove();
doc.querySelector('.hero .cta').insertAdjacentHTML('afterend', journeyLinks);

doc.querySelector('#main-nav').innerHTML = `<a href="#projects" ${put('nav.projects', 'Projects', 'Projetos')}>Projects</a><a href="#skills" ${put('nav.skills', 'Skills', 'Competências')}>Skills</a><a href="#about" ${put('nav.about', 'About', 'Sobre mim')}>About</a><a href="#experience" ${put('nav.experience', 'Experience', 'Experiência')}>Experience</a><a href="#contact" ${put('nav.contact', 'Contact', 'Contacto')}>Contact</a>`;
doc.querySelector('.core-stack').id = 'skills';
// Visitors see evidence first; technical keywords remain one tap away in the navigation.
doc.querySelector('.core-stack').before(doc.querySelector('#projects'));

doc.querySelector('.core-stack').innerHTML = `<div class="container">${node('h2', 'coreStack.heading', 'Technical skills backed by practical work', 'Competências técnicas demonstradas na prática', 'id="core-stack-heading"')}${node('p', 'coreStack.note', 'Core technologies are demonstrated in selected projects. Additional experience is listed separately; no arbitrary proficiency scores.', 'As tecnologias principais são demonstradas nos projetos selecionados. A experiência adicional aparece separadamente, sem níveis arbitrários.', 'class="core-stack-note"')}<div class="core-stack-grid">${Object.entries(profile.skills).map(([id, group]) => `<article class="core-stack-card">${node('h3', `coreStack.${id}.title`, group.title.en, group.title['pt-PT'])}<div class="core-stack-tags">${group.items.map((item, n) => node('span', `coreStack.${id}.item.${n}`, localize(item, 'en'), localize(item, 'pt-PT'))).join('')}</div></article>`).join('')}</div></div>`;

const recentProjectsHtml = fs.readFileSync(path.join(root, 'fragments/recent-projects.fragment'), 'utf8').trim();

const filterIntro = node('p', 'projects.filter.help', 'Choose what you want to explore:', 'Escolhe o tipo de projetos que queres explorar:', 'class="project-filter-help" id="project-filter-help"');
const filterButtons = [
  ['all', 'All projects', 'Todos os projetos'],
  ['published', 'Online demos', 'Demonstrações online'],
  ['source', 'Code & case studies', 'Código e estudos de caso']
].map(([id, en, pt]) => `<button type="button" class="project-filter-btn" data-project-filter="${id}" aria-pressed="${id === 'all' ? 'true' : 'false'}" ${put(`projects.filter.${id}`, en, pt)}>${escape(en)}</button>`).join('');
put('projects.filter.results', '{count} projects shown', 'A mostrar {count} projetos');
const projectExplorer = `<div class="project-explorer" hidden><div class="project-filter-controls">${filterIntro}<div class="project-filter-buttons" role="group" aria-labelledby="project-filter-help">${filterButtons}</div></div><p class="project-filter-results" id="project-filter-results" role="status" aria-live="polite">6 projects shown</p></div>`;

const cards = Object.entries(profile.projects).filter(([id]) => !['opus', 'tasks'].includes(id)).map(([id, p]) => `<article class="card" data-project-kind="${p.demo ? 'published' : 'source'}" ${p.demo ? `data-href="${p.demo}" tabindex="0"` : ''} aria-labelledby="project-card-title-${id}"><div class="card-media"><img src="${p.image}" alt="${escape(p.alt)}" width="720" height="480" loading="lazy" decoding="async"></div><div class="card-body">${node('p', `projects.${id}.status`, p.status.en, p.status['pt-PT'], 'class="project-status"')}<h3 id="project-card-title-${id}">${escape(p.name)}</h3>${node('p', `projects.${id}.objective`, p.objective.en, p.objective['pt-PT'], 'class="project-summary"')}<details class="project-more"><summary ${put('projects.more', 'Technical details', 'Detalhes técnicos')}>Technical details</summary><div class="project-more-body">${node('p', `projects.${id}.contribution`, p.contribution.en, p.contribution['pt-PT'], 'class="project-contribution"')}<ul class="project-flow">${p.features.map((feature, n) => node('li', `projects.${id}.feature.${n}`, feature.en, feature['pt-PT'])).join('')}</ul>${node('p', `projects.${id}.demonstrates`, p.demonstrates.en, p.demonstrates['pt-PT'], 'class="project-proof"')}</div></details><div class="tags">${p.stack.map(item => `<span>${escape(item)}</span>`).join('')}</div><div class="links"><a class="btn btn-light" href="${p.repo}" target="_blank" rel="noopener">GitHub</a>${p.demo ? `<a class="btn btn-ghost" href="${p.demo}" target="_blank" rel="noopener" ${put(`projects.${id}.demoLabel`, p.demoLabel?.en || 'Live site', p.demoLabel?.['pt-PT'] || 'Ver website')}>${escape(p.demoLabel?.en || 'Live site')}</a>` : ''}${p.review ? `<a class="btn btn-ghost" href="${p.review}" target="_blank" rel="noopener" ${put('projects.review', 'Validated Phase 2 PR', 'PR da Fase 2 validada')}>Validated Phase 2 PR</a>` : ''}</div></div></article>`).join('');
doc.querySelector('#projects').innerHTML = `<div class="container">${node('h2', 'projects.heading', 'Selected projects', 'Projetos selecionados')}${node('p', 'projects.intro', 'Recent Laravel and JavaScript projects, followed by four more examples of full-stack development, front-end quality and programming fundamentals.', 'Projetos recentes em Laravel e JavaScript, seguidos de mais quatro exemplos de desenvolvimento Full-Stack, qualidade frontend e fundamentos de programação.', 'class="section-intro"')}${projectExplorer}${recentProjectsHtml}<div class="grid cards" id="project-grid">${cards}</div></div>`;

doc.querySelector('#figma-designs').innerHTML = `<div class="container">${node('h2', 'figma.heading', 'UI/UX as a development complement', 'UI/UX como complemento ao desenvolvimento')}${node('p', 'figma.intro', 'I use UI/UX thinking and Figma to support interface structure, responsive layouts and usability decisions. The selected projects above show how those decisions translate into code.', 'Uso princípios de UI/UX e Figma para apoiar a estrutura das interfaces, layouts responsivos e decisões de usabilidade. Os projetos selecionados mostram como essas decisões se traduzem em código.', 'class="section-intro"')}</div>`;
put('nav.figma', 'UI/UX', 'UI/UX');
put('projects.intro', 'Explore recent Laravel and JavaScript projects alongside examples of full-stack development, responsive interfaces, teamwork and programming fundamentals.', 'Explora projetos recentes em Laravel e JavaScript, a par de exemplos de desenvolvimento Full-Stack, interfaces responsivas, trabalho em equipa e fundamentos de programação.');
const initialProjectCount = Object.keys(profile.projects).length;
doc.querySelector('#project-filter-results').textContent = `${initialProjectCount} projects shown`;
doc.querySelector('#skills-by-project')?.remove();
doc.querySelector('#selected-strengths')?.remove();
doc.querySelector('#about').innerHTML = `<div class="container">${node('h2', 'about.heading', 'About', 'Sobre mim')}${node('p', 'about.story', profile.about.en, profile.about['pt-PT'], 'class="profile-story"')}</div>`;
doc.querySelector('#courses').innerHTML = `<div class="container">${node('h2', 'courses.heading', 'Software Development training', 'Formação em Software Development')}${node('p', 'training.description', profile.training.description.en, profile.training.description['pt-PT'])}<div class="training-grid"><article>${node('h3', 'training.demonstrated.title', 'Already demonstrated', 'Já demonstrado')}${node('p', 'training.demonstrated.body', 'PHP/Laravel, MySQL, JavaScript, React/TypeScript, Java/Spring Boot, REST APIs, Git and automated testing are evidenced by completed or documented projects.', 'PHP/Laravel, MySQL, JavaScript, React/TypeScript, Java/Spring Boot, APIs REST, Git e testes automatizados têm evidência em projetos concluídos ou documentados.')}</article><article>${node('h3', 'training.developing.title', 'Currently developing', 'Em desenvolvimento')}${node('p', 'training.developing.body', profile.training.developing.en, profile.training.developing['pt-PT'])}</article><article>${node('h3', 'training.expected.title', 'Expected before internship', 'Previsto antes do estágio')}${node('p', 'training.expected.body', profile.training.expected.en, profile.training.expected['pt-PT'])}</article></div><article class="completed-training"><h3>${escape(profile.completedTraining.title)}</h3><p>${escape(profile.completedTraining.provider)}</p>${node('p', 'training.completed.description', profile.completedTraining.description.en, profile.completedTraining.description['pt-PT'])}</article>${node('p', 'training.additional', profile.additionalTraining.en, profile.additionalTraining['pt-PT'])}</div>`;
doc.querySelector('#experience').innerHTML = `<div class="container">${node('h2', 'experience.heading', 'Experience', 'Experiência')}<div class="timeline">${profile.experience.map(job => `<article class="item"><div class="when" ${put(`experience.${job.id}.dates`, typeof job.dates === 'string' ? job.dates : job.dates.en, typeof job.dates === 'string' ? job.dates : job.dates['pt-PT'])}></div><div class="what">${node('h3', `experience.${job.id}.role`, job.role.en, job.role['pt-PT'])}${job.organisation ? node('p', `experience.${job.id}.organisation`, localize(job.organisation, 'en'), localize(job.organisation, 'pt-PT')) : ''}${job.bullets.map((b, n) => node('p', `experience.${job.id}.bullet.${n}`, b.en, b['pt-PT'])).join('')}</div></article>`).join('')}</div></div>`;
put('contact.intro', 'Open to a 400-hour software development curricular internship from 1 March to 20 May 2027 and full-time Junior Software Developer opportunities from 21 May 2027.', 'Disponível para estágio curricular de 400 horas em desenvolvimento de software de 1 de março a 20 de maio de 2027 e para oportunidades de Junior Software Developer a tempo inteiro a partir de 21 de maio de 2027.');

const title = 'Daniela Torres Almeida | Software Developer · Front-End / Full-Stack';
const description = 'Software Developer in training in Cascais, Portugal. PHP/Laravel, MySQL, JavaScript, React/TypeScript and Java/Spring Boot. FPCT March–May 2027; full-time from 21 May.';
doc.title = title;
for (const selector of ['meta[name="description"]', 'meta[property="og:description"]', 'meta[name="twitter:description"]']) doc.querySelector(selector)?.setAttribute('content', description);
for (const selector of ['meta[property="og:title"]', 'meta[name="twitter:title"]']) doc.querySelector(selector)?.setAttribute('content', title);
const wanted = new Set(['projects.filter.results']);
for (const element of doc.querySelectorAll('*')) for (const attribute of element.attributes) if (attribute.name.startsWith('data-i18n')) wanted.add(attribute.value);
for (const key of Object.keys(maps['en-US'])) if (/^(theme\.|lang\.|toTop\.|contact\.|nav\.menu)/.test(key)) wanted.add(key);
for (const lang of Object.keys(maps)) maps[lang] = Object.fromEntries(Object.entries(maps[lang]).filter(([key]) => wanted.has(key)));
for (const attr of ['data-i18n', 'data-i18n-html', 'data-i18n-placeholder', 'data-i18n-aria']) for (const element of doc.querySelectorAll(`[${attr}]`)) {
  const value = maps['en-US'][element.getAttribute(attr)];
  if (!value) continue;
  if (attr === 'data-i18n-html') element.innerHTML = value;
  else if (attr === 'data-i18n-placeholder') element.setAttribute('placeholder', value);
  else if (attr === 'data-i18n-aria') element.setAttribute('aria-label', value);
  else element.textContent = value;
}
const declaration = `// Generated profile copy from resume/data/base.mjs; run npm run build:profile.\nconst TRANSLATIONS = {\n  [LANG_EN]: ${JSON.stringify(maps['en-US'], null, 2)},\n  [LANG_PT]: ${JSON.stringify(maps['pt-PT'], null, 2)}\n};\n\n`;
// The generated comment is kept outside the replaceable declaration.
script = script.slice(0, start).replace(/\/\/ Generated profile copy[^\n]*\n$/, '') + declaration + script.slice(end);
fs.writeFileSync(scriptPath, script);
fs.writeFileSync(htmlPath, dom.serialize() + '\n');
dom.window.close();
console.log('Updated portfolio content from shared facts. Run npm run sync:home.');
