// Factual source for the public portfolio and every CV. Never edit generated copies.
// Evidence and unresolved details: docs/phase3-audit.md and docs/resume-content.md.
const l = (en, pt) => ({ en, 'pt-PT': pt });
export const profile = {
  name: 'Daniela Torres Almeida',
  location: 'Cascais / Lisbon area, Portugal',
  title: l('Software Developer in training · Front-End / Full-Stack', 'Software Developer em formação · Front-End / Full-Stack'),
  links: {
    portfolio: 'https://danielatorresalmeida.github.io/Portfolio-website/home/',
    github: 'https://github.com/danielatorresalmeida',
    linkedin: 'https://www.linkedin.com/in/daniela-torres-almeida-945884205/'
  },
  training: {
    totalHours: 1050, transversalHours: 50, technicalHours: 600, internshipHours: 400,
    status: 'in-progress', start: '2026-09-22', end: '2027-05-20',
    expectedStart: '2027-03-01', internshipEnd: '2027-05-20', provider: 'CESAE Digital', officialTitle: 'Software Developer',
    programme: 'PRO_MOV by Reskilling4Employment', modules: [],
    description: l('Software Developer · CESAE Digital · PRO_MOV by Reskilling4Employment. In progress: 22 Sep 2026 - 20 May 2027. 1050h total: 50h transversal skills, 600h technical training and 400h FPCT (curricular internship), scheduled for 1 Mar - 20 May 2027.', 'Software Developer · CESAE Digital · PRO_MOV by Reskilling4Employment. Em curso: 22 set 2026 - 20 mai 2027. 1050h no total: 50h de competências transversais, 600h de formação técnica e 400h de FPCT (estágio curricular), prevista para 1 mar - 20 mai 2027.'),
    developing: l('Continuing C#, UML, software testing and web development practice during CESAE training.', 'A continuar a praticar C#, UML, testes de software e desenvolvimento web no CESAE.'),
    expected: l('Further QA and mobile development modules are scheduled before the curricular placement. These are planned learning outcomes, not completed training.', 'Estão previstos módulos adicionais de QA e desenvolvimento mobile antes do estágio curricular. São aprendizagens previstas, não formação concluída.')
  },
  completedTraining: {
    title: 'Linguagens de Programação - Programação em JAVA',
    provider: 'IEFP / Centro de Emprego e Formação Profissional de Faro', hours: 350, completed: '2026-07-30',
    description: l('350h · Completed Jul 2026. Java and Java web development, algorithms, C/C++ fundamentals, SQL, database access, software engineering, development methodologies and programming projects.', '350h · Concluído em jul 2026. Java e aplicações web em Java, algoritmos, fundamentos de C/C++, SQL, acesso a bases de dados, engenharia de software, metodologias de desenvolvimento e projetos de programação.')
  },
  summary: l('Software Developer in training at CESAE Digital, with hands-on startup experience in web interfaces, APIs and automation. Built OPUS, a Laravel/MySQL classical music library integrating the Open Opus API, and a JavaScript task manager; other projects use React/TypeScript and Java/Spring Boot. Seeking a 400-hour curricular placement from 1 March to 20 May 2027, with full-time Junior Software Developer availability from 21 May 2027.', 'Software Developer em formação no CESAE Digital, com experiência prática numa startup em interfaces web, APIs e automação. Desenvolvi o OPUS, uma biblioteca de música erudita em Laravel/MySQL com integração da API Open Opus, e um gestor de tarefas em JavaScript; outros projetos utilizam React/TypeScript e Java/Spring Boot. Procuro FPCT de 400 horas de 1 de março a 20 de maio de 2027, com disponibilidade para trabalho a tempo inteiro como Junior Software Developer a partir de 21 de maio de 2027.'),
  about: l('I worked as a music teacher before moving into software development. After gaining practical experience in a technology startup and completing IEFP Java training in July 2026, I joined the CESAE Digital Software Developer programme. My projects range from React/TypeScript interfaces and Java/Spring Boot APIs to the completed Laravel/MySQL OPUS classical music library, which brings my musical and technical backgrounds together. I care about clear interfaces, useful functionality and reliable data. My 400-hour curricular internship is scheduled for March–May 2027; I can start a full-time junior developer role from 21 May 2027.', 'Fui professora de música antes de mudar para o desenvolvimento de software. Depois de ganhar experiência prática numa startup tecnológica e concluir a formação IEFP de Java em julho de 2026, entrei no curso Software Developer do CESAE Digital. Os meus projetos vão de interfaces React/TypeScript e APIs Java/Spring Boot ao OPUS, uma biblioteca de música erudita em Laravel/MySQL já concluída, que junta as minhas áreas de experiência. Valorizo interfaces claras, funcionalidades úteis e dados bem organizados. O estágio curricular de 400 horas está previsto entre março e maio de 2027; tenho disponibilidade para uma função júnior a tempo inteiro a partir de 21 de maio de 2027.'),
  skills: {
    frontend: { title: l('Core · Front-End', 'Principais · Front-End'), items: ['React', 'TypeScript', 'JavaScript', 'HTML', 'CSS', l('Responsive interfaces', 'Interfaces responsivas'), l('Accessibility', 'Acessibilidade')] },
    backend: { title: l('Core · Backend & data', 'Principais · Backend e dados'), items: ['Java', 'Spring Boot', 'PHP', 'Laravel', 'Blade', 'REST APIs', l('External API integration', 'Integração de APIs externas'), 'JPA', 'MySQL', 'PostgreSQL', 'SQL'] },
    engineering: { title: l('Core · Engineering foundations', 'Principais · Fundamentos de engenharia'), items: ['C', 'Git', 'GitHub', l('Automated testing', 'Testes automatizados'), 'GitHub Actions / CI'] },
    additional: { title: l('Other tools & technologies', 'Outras ferramentas e tecnologias'), items: [l('Python / FastAPI exposure', 'Contacto com Python / FastAPI'), 'Firebase', 'Selenium', l('Automation', 'Automação'), 'Figma / UI/UX', l('C# (in training)', 'C# (em formação)')] }
  },
  experience: [
    { id: 'flolabs', role: l('Software Development Intern', 'Estagiária de Desenvolvimento de Software'), organisation: l('FloLabs Innovations Group · Remote / US startup', 'FloLabs Innovations Group · Remoto / startup americana'), dates: l('Aug 2025 - Sep 2026', 'Ago 2025 - Set 2026'), bullets: [l('Contributed to front-end interfaces and UI/UX implementation using HTML, CSS, JavaScript and TypeScript.', 'Contribuí para interfaces frontend e implementação de UI/UX com HTML, CSS, JavaScript e TypeScript.'), l('Worked with APIs, automation and integrations, including exposure to Python/FastAPI, alongside a technology team.', 'Trabalhei com APIs, automação e integrações, incluindo contacto com Python/FastAPI, numa equipa tecnológica.'), l('Supported testing and documentation of implementation work.', 'Apoiei testes e documentação do trabalho de implementação.')] },
    { id: 'llm', role: l('LLM Trainer · Portuguese & English', 'LLM Trainer · Português e Inglês'), organisation: l('Remote', 'Remoto'), dates: l('Aug 2024 - Sep 2026', 'Ago 2024 - Set 2026'), bullets: [l('Reviewed AI-generated prompts and responses for linguistic accuracy and cultural relevance.', 'Revi prompts e respostas gerados por IA quanto à correção linguística e adequação cultural.')] },
    { id: 'previous', role: l('Earlier experience', 'Experiência anterior'), organisation: '', dates: '2016 - 2025', bullets: [l('Music educator (2018-2025); cook and baker roles (2016-2018). Experience in communication, teamwork and precise execution.', 'Educação musical (2018-2025); funções de cozinha e padaria (2016-2018). Experiência de comunicação, trabalho em equipa e execução rigorosa.')] }
  ],
  education: [
    l('Kitchen Management & Production, Level V course · Escola de Hotelaria e Turismo de Setúbal · 2015-2016', 'Curso de Gestão e Produção de Cozinha, Nível V · Escola de Hotelaria e Turismo de Setúbal · 2015-2016'),
    l('Secondary education, Science & Technology · Escola Secundária de Vergílio Ferreira · 2013-2015', 'Ensino secundário, Ciências e Tecnologias · Escola Secundária de Vergílio Ferreira · 2013-2015'),
    l('Viola d’arco studies, 8th grade · 2006-2018', 'Formação em Viola d’Arco, 8.º grau · 2006-2018')
  ],
  additionalTraining: l('IEFP · Conceção de Web sites (UFCD 7903), 25h, completed March 2026. UI/UX and Figma complement practical interface development.', 'IEFP · Conceção de Web sites (UFCD 7903), 25h, concluída em março de 2026. UI/UX e Figma complementam o desenvolvimento prático de interfaces.'),
  languages: l('Portuguese: native · English: very good spoken and written command (self-assessed)', 'Português: língua materna · Inglês: muito bom domínio oral e escrito (autoavaliação)'),
  projects: {
    opus: {
      name: 'OPUS — Classical Music Library',
      repo: 'https://github.com/danielatorresalmeida/opus-laravel',
      overview: 'https://danielatorresalmeida.github.io/Portfolio-website/projects/opus/',
      demo: null,
      stack: ['PHP', 'Laravel', 'MySQL', 'Blade', 'Open Opus API'],
      status: l('Completed · November 2026 · CESAE Digital', 'Concluído · novembro de 2026 · CESAE Digital'),
      short: l('Completed Laravel/MySQL classical music catalogue with composer and work search, role-based permissions, favourites, PDF scores and selective Open Opus API imports.', 'Catálogo de música erudita concluído em Laravel/MySQL, com pesquisa de compositores e obras, permissões por perfil, favoritos, partituras PDF e importação seletiva da API Open Opus.')
    },
    tasks: {
      name: 'Intelligent Task Manager',
      repo: 'https://github.com/danielatorresalmeida/gestor-tarefas-inteligente',
      demo: 'https://danielatorresalmeida.github.io/gestor-tarefas-inteligente/',
      stack: ['JavaScript', 'HTML', 'CSS', 'Open-Meteo API'],
      status: l('Published · November 2026 · CESAE Digital', 'Publicado · novembro de 2026 · CESAE Digital'),
      short: l('Published JavaScript task manager with deadlines, status filters, browser storage, themes and Open-Meteo weather. Sign-in is simulated, not authenticated.', 'Gestor de tarefas em JavaScript publicado, com prazos, filtros, armazenamento no navegador, temas e meteorologia Open-Meteo. O login é simulado, sem autenticação real.')
    },
    devflow: { name: 'DevFlow Hub', repo: 'https://github.com/danielatorresalmeida/DevFlow_Hub', demo: null, review: 'https://github.com/danielatorresalmeida/DevFlow_Hub/pull/53', image: 'assets/devflow-phase2-login.png', alt: 'DevFlow Hub local demo login screen', stack: ['React', 'TypeScript', 'Java 21', 'Spring Boot', 'PostgreSQL'],
      objective: l('Manage projects, tasks and team access in a full-stack web application.', 'Gerir projetos, tarefas e acesso de equipas numa aplicação web Full-Stack.'),
      contribution: l('Implemented a React/TypeScript client, a Spring Boot REST API and PostgreSQL persistence, with automated backend/frontend validation.', 'Implementei um cliente React/TypeScript, uma API REST Spring Boot e persistência PostgreSQL, com validação automatizada backend/frontend.'),
      features: [l('JWT authentication and project/task workflows', 'Autenticação JWT e fluxos de projetos/tarefas'), l('System roles and project memberships', 'Papéis globais e memberships de projeto'), l('Phase 2 (PR #53): document resource authorization', 'Fase 2 (PR #53): autorização de documentos por recurso'), l('Automated tests and CI; reproducible local demo in Phase 2', 'Testes automatizados e CI; demo local reproduzível na Fase 2')],
      demonstrates: l('API design, persistence, authorization rules and regression testing.', 'Desenho de APIs, persistência, regras de autorização e testes de regressão.'),
      status: l('Academic release · Phase 2 under review', 'Versão académica · Fase 2 em revisão'),
      short: l('Full-stack workspace for projects, tasks, team permissions and time tracking. Stable academic release; Phase 2 adds document authorization and a reproducible local demo, validated separately in PR #53.', 'Plataforma Full-Stack para projetos, tarefas, permissões de equipas e registo de tempo. Versão académica estável; a Fase 2 acrescenta autorização de documentos e uma demo local reproduzível, validadas separadamente na PR #53.') },
    portfolio: { name: 'Portfolio Website', repo: 'https://github.com/danielatorresalmeida/Portfolio-website', demo: 'https://danielatorresalmeida.github.io/Portfolio-website/home/', image: 'assets/portfolio-phase3.png', alt: 'Software Developer portfolio homepage', stack: ['HTML', 'CSS', 'JavaScript', 'Selenium'],
      objective: l('Present professional experience and technical work in an accessible web portfolio.', 'Apresentar experiência profissional e trabalho técnico num portfolio web acessível.'),
      contribution: l('Designed and implemented the responsive interface, bilingual content and browser interactions, with automated checks.', 'Desenhei e implementei a interface responsiva, conteúdo bilingue e interações no browser, com verificações automatizadas.'),
      features: [l('Responsive layouts and keyboard navigation', 'Layouts responsivos e navegação por teclado'), l('English/Portuguese and light/dark themes', 'Inglês/Português e temas claro/escuro'), l('Unit, accessibility, Selenium and visual checks', 'Testes unitários, acessibilidade, Selenium e verificações visuais')],
      demonstrates: l('Semantic HTML, accessible interaction and frontend quality workflows.', 'HTML semântico, interação acessível e validação de qualidade frontend.'), status: l('Published portfolio', 'Portfolio publicado'), short: l('Responsive bilingual HTML/CSS/JavaScript portfolio with keyboard navigation, theme controls and automated accessibility, Selenium and visual checks.', 'Portfolio responsivo bilingue em HTML/CSS/JavaScript, com navegação por teclado, temas e verificações automatizadas de acessibilidade, Selenium e regressão visual.') },
    todo: { name: 'To-Do List App', repo: 'https://github.com/danielatorresalmeida/To-Do-List-App', demo: 'https://danielatorresalmeida.github.io/To-Do-List-App/', image: 'assets/todo-sign-in.png', alt: 'To-Do List App introductory screen', demoLabel: l('Open demo · sign-in required for tasks', 'Abrir demo · tarefas requerem autenticação'), stack: ['React', 'TypeScript', 'Firebase'],
      objective: l('Organise personal tasks with authentication and calendar integration.', 'Organizar tarefas pessoais com autenticação e integração de calendário.'),
      contribution: l('Implemented React/TypeScript task flows with Firebase authentication, synchronisation and Google Calendar integration.', 'Implementei fluxos de tarefas em React/TypeScript com autenticação Firebase, sincronização e integração Google Calendar.'),
      features: [l('Authenticated task management', 'Gestão autenticada de tarefas'), l('Task synchronisation', 'Sincronização de tarefas'), l('Google Calendar integration and logic tests', 'Integração Google Calendar e testes de lógica')], demonstrates: l('State management, external services and tested task logic.', 'Gestão de estado, serviços externos e lógica de tarefas testada.'), status: l('Source available', 'Código disponível'), short: l('React/TypeScript task application with Firebase authentication, synchronisation, Google Calendar integration and logic tests.', 'Aplicação de tarefas React/TypeScript com autenticação Firebase, sincronização, integração Google Calendar e testes de lógica.') },
    penguin: { name: 'Penguin Fishing Game', repo: 'https://github.com/danielatorresalmeida/Projeto_Final_C_Penguin_Fishing_Game', demo: null, image: 'assets/penguin-fishing-game.png', alt: 'Penguin Fishing Game terminal screen', stack: ['C'],
      objective: l('Build a terminal game around player choices and progression.', 'Construir um jogo de terminal com escolhas do jogador e progressão.'),
      contribution: l('Implemented a modular C game with explicit state, input validation and scoring and game-state logic.', 'Implementei um jogo modular em C com estado explícito, validação de input e pontuação e lógica de estado do jogo.'),
      features: [l('Modular game logic', 'Lógica de jogo modular'), l('Validated terminal input', 'Input de terminal validado'), l('State and session progression', 'Estado e pontuação e lógica de estado do jogo')], demonstrates: l('Programming fundamentals, control flow and decomposition.', 'Fundamentos de programação, controlo de fluxo e decomposição.'), status: l('Academic C project · local execution', 'Projeto académico em C · execução local'), short: l('Modular C terminal game demonstrating state management, input validation and scoring and game-state logic.', 'Jogo modular de terminal em C que demonstra gestão de estado, validação de input e pontuação e lógica de estado do jogo.') }
  }
};

export function localize(value, lang = 'en') {
  if (value === null || typeof value !== 'object') return value;
  if ('en' in value && 'pt-PT' in value) return value[lang] ?? value.en;
  if (Array.isArray(value)) return value.map(item => localize(item, lang));
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, localize(item, lang)]));
}
