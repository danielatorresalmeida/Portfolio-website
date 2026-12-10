# Shared project gallery and professional profile (2026-12-04)

This cumulative package adds a shared `project-gallery.mjs` and CSS for reuse in the reading route, with 12 real DevFlow QA images, bilingual descriptions, accessible buttons, keyboard controls, status and error handling. The package also includes the Web Client project emblem (not a screenshot), the shared professional data patch, and the previous seven-chapter reading-view patch. See README-INSTALACAO.md at the package root. The patches must be applied and the generated pages rebuilt in the complete repository. All 12 packaged Node test files passed. Eight isolated Chromium gallery scenarios passed with embedded image URLs; real URL navigation was blocked. No WebGL, full-site generation or remote deployment was validated.

---

# Cloud artwork and release preparation (2026-12-04)

Base: `portfolio-immersive-refinamento.zip`. Install into the existing repository's `immersive/` directory. Cumulative package, not a standalone site.

- `cloud-art.mjs`: deterministic periodic noise and cloud envelopes produce distinct masks for partly cloudy, overcast, rain, storm and snow. Masks are reused while the weather kind remains the same. Daylight and twilight recolour the cloud texture; existing wind-driven horizontal motion and weather transitions remain in use. Transparent render order places clouds over stars and planets as well as the celestial bodies, before the transition overlay. This is artistic weather, not physical volumetric simulation. Fog and clear weather retain their existing handling. No extra light sources or external images.
- `verify-release.mjs`: static package check for duplicate HTML IDs, literal JavaScript ID references, HTML label/ARIA references, direct local imports, stylesheet, DevFlow screenshot availability and WebP headers, and module syntax. With `--strict`, fails if the five companion repository files are missing. Not a complete dependency graph or link checker.
- The reading route on the GitHub branch has six chapters (logic through next), while the 3D version has seven. The music introduction still needs a corresponding reading-view chapter; no link to a nonexistent anchor has been added.
- All 11 packaged Node test files passed (6100 checks in total, including 67 new cloud tests). The static release check passed in package-only mode; the five expected companion modules are absent from this ZIP and must remain in the existing repository. The 15 cloud previews were generated from the actual cloud pixel function over illustrative gradients and inspected. No real WebGL, CDN, device FPS, or full-site integration test was performed.
- No branch or deployed website changed. Run `node immersive/tools/verify-release.mjs --strict` after extraction; then run the test suites and review the Live Server. Do not publish before validating.

---

# Additional polish / Refinamento adicional (2026-12-04)

Base: `portfolio-immersive-fuso-horario-e-ceu.zip`. This cumulative version retains all prior files, assets and tests. The only modified source files are `calendar-scene.mjs`, `world.mjs`, `world.css`, `index.html`; the scene test double now implements the Shape API needed by the shared extruded festive star.

- Seasonal models: smoother shared sphere, cylinder, cone and torus geometries; layered tapered stone plinths with gold trim; soil, tapered trunks, varied crowns, alternating bare and evergreen winter trees; sculpted five-point stars; a fuller Advent wreath with foliage and berries, candle holders and wicks; layered Christmas tree and ornaments aligned to the conical surfaces. All models remain non-pickable and do not cast shadows. More decorative meshes and polygons are used: performance must be measured on the real device.
- Chapter summary: smaller title and card; accessible collapse/expand button with bilingual accessible name and aria-expanded; the title remains visible. Chapter buttons scroll into view when selected.
- Frame scheduling: explicitly cancel pending world frames when the page is hidden, schedule one on return, and remove the visibility listener at disposal. This is not a complete performance audit; timers and API animation have separate lifecycles.
- All ten existing Node test files passed (6033 assertions including the mocked engine tests); all module syntax checks passed. The isolated chapter summary (actual HTML, CSS and handler with a minimal fixture) passed Chromium tests at 1440x900, 768x1024, 390x844 and 320x640: collapse, height reduction, title visibility, keyboard activation, Portuguese accessible label and no horizontal page overflow. No full WebGL integration, actual device FPS or rendered model preview was verified.

Still needed: full WebGL review, current screenshots for the other projects, accurate real star catalogue and constellations, offline dependencies, further modularisation and release checks. No remote branch or deployment modified.

---

# Portfolio — consolidated next iteration / Próxima versão consolidada

Base: `portfolio-immersive-sol-lua.zip`. Extract into the `immersive/` directory of the existing Portfolio-Redesign worktree, not a standalone site. Existing companion modules (`playables.mjs`, `interface-lab.mjs`, `task-lab.mjs`, `api-lab.mjs`) and `../resume/data/base.mjs` are required and are intentionally not overwritten. Keep local work backed up. No GitHub branch or deployment was changed by this package.

## New functionality

- IANA time zone selection, including DST and date rollover; optional explicit coordinate lookup through Open-Meteo. If live weather is already enabled, reuse the timezone in its response. Default automatic mode falls back to the device zone until lookup succeeds. No automatic location permission prompt is introduced.
- Analogue clock, simulated civil date and zone status inside the existing environment drawer. Digital time remains visible in the toolbar.
- Three decorative star sizes and restrained colour palette; soft procedural dot texture, shared by stars and planet points. Static deterministic field, not a real stellar catalogue.
- Mercury, Venus, Mars, Jupiter and Saturn calculated when the existing astronomy engine and observer coordinates are available. Minute cache; approximate visibility based on altitude, twilight and weather. Planets can be disabled. Manual eclipse mode does not display calculated planets.

## Automated checks

From the repository root in PowerShell:

```powershell
node --check immersive/world.mjs
Get-ChildItem immersive -Filter '*.test.mjs' | ForEach-Object {
    node $_.FullName
    if ($LASTEXITCODE -ne 0) { throw "Test failed: $($_.Name)" }
}
git diff --check
git status --short
```

All packaged Node test suites passed in the editing environment. The timezone/clock UI passed isolated Chromium tests at 1440x900, 768x1024 and 390x844 with mocked lookup responses and localStorage. The environment cannot access jsDelivr or the external weather service; full WebGL, actual astronomy and actual network lookup are not verified. These are unit/isolated UI tests, not release certification.

## Manual acceptance — high priority

1. Load via Live Server; verify the world enters, seven chapters and every interaction remain functional. Verify the default sound and immediate mute, returning from a hidden tab, exit, reload, and keyboard/touch controls.
2. In Environment > Time & location: choose Europe/Lisbon and Asia/Tokyo; enable/disable automatic date and time separately. Date, digital clock, analogue clock, illumination and calendar decorations should agree. Try 2027-03-28 01:30 in Europe/Lisbon (advances to 02:30) and 2027-10-31 01:30 (first occurrence). Change to Australia/Sydney for the local calendar date and use matching manual coordinates for seasonal/astronomical calculations.
3. Choose manual observer coordinates. In automatic timezone mode, verify the device fallback message, then explicitly resolve coordinates; verify network errors are handled. Test manual timezone with location off. Confirm coordinates are not persisted by the new module. The lookup intentionally sends selected coordinates to Open-Meteo only on explicit request or existing live weather authorization.
4. Verify the astronomical engine loads. Try real eclipse examples, both bodies above the horizon, dark sky planets, overcast/rain/fog suppressing planets, and manual eclipse with no extraneous planets. The visual sky projection is artistic. Verify stars at several zoom levels and verify brightness transitions.
5. Capture desktop/mobile FPS, memory, contrast and focus visibility, and check page errors in DevTools. Check both languages. Verify historical project image captions and links.

## Release priorities still open

- **P0: presentation and reliability:** update current project screenshots and CV data (DevFlow gallery is from QA 2026-11-30, not the most recent demo candidate); verify actual WebGL and external-library behavior; decide whether to vendor pinned Three.js/Astronomy Engine and preserve their license files; make sure reading view works without WebGL; accessibility, responsiveness, privacy review; final Git branch/PR and deployment only after validation.
- **P1: polish:** project panel and remaining galleries, chapter navigation on narrow screens, refine tree/seasonal/liturgical model shapes, surfaces and cloud geometry; performance and disposal audit, split large `world.mjs` responsibilities into modules.
- **P2: optional richness:** real star catalogue/constellation lines and true sky projection, Milky Way, exact equinoxes and solstices, tropical seasons, more complete regional calendars and thematic sounds. No claim these are implemented.

Do not present approximate simulations as observation-grade astronomy. Do not invent screenshots or imply that features from unmerged candidates are part of the stable release.

## Named-star and seasonal-event increment

14/14 packaged Node test files passed, including 2,380 stellar coordinate samples across seven latitudes, five longitudes and four times of day; horizon, invalid inputs, twilight and weather tests also passed. Seasonal events were checked against mocked `Seasons()` responses, including year boundaries and unavailable-library behavior. Static release verification passed for 103 HTML IDs; five existing companion imports still required. No real Astronomy Engine, full browser/WebGL or remote requests tested in this increment. Test the named-star checkbox, night/day transition, observer coordinate changes and next event's date/time in Lisbon and Sydney. The display is approximate, not an observational chart. Constellation line art, Milky Way and astronomical-season vegetation transitions remain open.

## Incremento — acabamentos e asterismos

- 16/16 ficheiros de testes Node aprovados; 48 perfis arredondados e 74 triângulos projetados, além dos casos de entradas inválidas e visibilidade.
- 104 IDs HTML e verificação estática do pacote aprovados. Os cinco módulos complementares continuam necessários.
- Validar visualmente o contorno dos plintos, o friso lateral, as sombras, os efeitos de chuva/neve, a seleção de capítulos e a fluidez em WebGL. Confirmar a opção de asterismos, a sua persistência, e o desaparecimento de linhas durante o dia ou tempo encoberto. A projeção estelar permanece artística.

### WebGL lifecycle
18 Node test files passed, including 222 new lifecycle assertions with simulated resources, event targets, partial failures and static wiring. Static package validation passed (104 HTML IDs); five existing companion modules still required. Real WebGL re-entry, context loss and memory profiling remain unverified. No remote changes.

### Preparação de dependências locais
20/20 ficheiros de testes Node aprovados; 43 verificações de seleção de dependências e integridade com fixtures temporárias. `--vendor` rejeita ausência das bibliotecas; instalação offline sem cache preservou o modo anterior. A obtenção real das duas bibliotecas npm e o teste integrado permanecem pendentes. Consultar `DEPENDENCIAS.md`.

### Revisão linguística

`localization.test.mjs`: 116 pares HTML, mensagens dinâmicas, nomes das estrelas, descrições alternativas e formatação dos ângulos. Todos os 21 ficheiros de testes Node aprovados. Chromium: 8 cenários isolados (320, 390, 768, 1440 px, PT-PT/EN) com tradução real de HTML e mensagem dinâmica; sem WebGL nem módulos complementares. Testar no site integral a atualização das texturas durante a mudança de idioma, a galeria, os restantes textos dos módulos interativos e as versões geradas dos CVs.

## Unified release preflight

`node immersive/tools/preflight.mjs` discovers all packaged tests, runs the existing static verifier and checks patch syntax. `--strict --patch-dir <directory>` additionally requires complete patch integration, checks generated home/CV pages and staged/unstaged whitespace. Patch sequence checks use disposable copies, not the live working tree. `--json` emits a structured report. Package-only success explicitly leaves integrated acceptance pending. Current package: 25/25 Node test files passed; 27 grouped checks passed, two pending. The new synthetic overlapping-patch test covers absent, first-applied, both-applied and conflicting states. Real repository integration, WebGL, real astronomy, external requests and full site/browser checks remain unverified. No deployment performed.

## Incremento: regressão da inicialização no navegador

- A entrada 3D e o seletor de idioma só aparecem após a inicialização da interface, incluindo os controlos ambientais. O temporizador do relógio só começa depois dessa inicialização. Se esta falhar, os sete links estáticos continuam disponíveis.
- `immersive/tests/browser/browser-smoke.py` é um teste opcional de Chromium que usa o HTML, CSS e módulos reais do pacote com import map em memória. Os cinco módulos complementares são substituídos por fixtures mínimas; as bibliotecas gráficas e astronómicas externas são deliberadamente rejeitadas. O teste não verifica WebGL, os minijogos reais, os CVs ou os serviços externos.
- Executar, se Python, Playwright e Chromium já estiverem instalados: `python immersive/tests/browser/browser-smoke.py` (opcionalmente definir `CHROMIUM_PATH`). Não é necessário para executar o preflight Node.
- Resultado: oito cenários (320, 390, 768, 1440 px; PT/EN) verificam idioma, sete links, ausência de overflow horizontal, retorno da falha de importação e recuperação do foco. Um cenário adicional injeta uma falha na inicialização do relógio e verifica a alternativa estática e ausência de erros repetidos do temporizador. Todos passaram. Preflight: 27 verificações agrupadas aprovadas, duas pendências de integração; 25 ficheiros de testes Node aprovados.
- A integração no repositório, os testes WebGL reais e a regeneração dos CVs continuam por realizar. Não houve alterações remotas.

## Incremento: coerência das fichas técnicas na leitura independente

- O patch `03-fichas-tecnicas-leitura.patch` reutiliza `project-notes.mjs` em `journey/journey.mjs`, sem duplicar o conteúdo. A folha de estilos partilhada inclui a apresentação e o foco do componente. Identificadores `notes:<projeto>` distinguem as fichas dos detalhes técnicos existentes, permitindo restaurar os estados abertos independentemente na mudança PT/EN.
- Os patches 01 e 02 mantêm-se inalterados. O comparador e o preflight reconhecem os três patches; o teste de sequência verifica os quatro estados válidos e conflitos em fixtures.
- 27/27 ficheiros de testes Node; 29 verificações agrupadas aprovadas e duas pendências de integração. `journey-notes-smoke.py`: 8/8 cenários isolados no Chromium, com aplicação e reversão real do terceiro patch numa fixture, navegação por teclado, estados independentes, alternância PT/EN e quatro larguras. Não é um teste da rota journey integral.
- A integração dos patches no repositório, a regeneração dos CVs, a validação WebGL e os serviços externos permanecem pendentes. Não houve alteração remota.

## 4 December 2026 — navigation contract

Added a read-only navigation audit to the static release verifier. It inspects local href/src destinations in immersive and journey HTML, known runtime page links, static IDs, chapter order/project assignments, and profile project image paths when available. It uses the project’s existing chapter declaration format and explicit dynamic chapter anchors; it is not a general HTML/JS crawler. Case-sensitive path matching helps detect issues before deployment on Linux. External URLs are deliberately not fetched.

Package check: 16 local destination references inspected, 7 chapters, 6 navigation companion files pending, 108 HTML IDs. 28 Node test files passed; 30 grouped checks passed, 0 failed, 2 pending. New fixture tests cover a complete artificial repository, mismatched chapter/project sets, missing anchors, images, case sensitivity, URL resolution, ignored external links, and read-only behaviour. The actual journey route and profile sources still need integration; no real browser navigation, external link availability or WebGL validation is claimed.


### Entry loading and acceptance matrix

The actual packaged interface passed the eight existing Chromium smoke scenarios, the startup-failure fallback and three delayed-import scenarios (button, Escape and accelerated timeout). A late rejected import did not overwrite the cancellation message; retry returned to the normal failure fallback. The 20-second timer was accelerated only in the timeout fixture. Companion modules were stubbed; no actual WebGL or real CDN requests were exercised. Dynamic import cannot be physically cancelled; the attempt token invalidates its eventual result. `MATRIZ-ACEITACAO.md` lists the pending integrated tests.

## Integridade do pacote

- `package-integrity.test.mjs`: 32 verificações em Linux. O manifesto não se inclui a si próprio e deteta alterações, ausência e entradas extra. O modo CLI é só de leitura. Não substitui assinatura, auditoria de segurança ou testes integrados em Windows.
