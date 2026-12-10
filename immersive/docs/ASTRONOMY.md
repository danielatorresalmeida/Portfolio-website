# Astronomy and eclipses / Astronomia e eclipses

This update is based on the previous `portfolio-immersive-astros.zip` plus its unchanged calendar, navigation, HTML and CSS files. Extract into `immersive/` of the existing portfolio (not a standalone website).

The `astronomy.mjs` adapter loads Astronomy Engine 2.1.19 via `https://cdn.jsdelivr.net/npm/astronomy-engine@2.1.19/esm/astronomy.js` when the world opens. All astronomical calculations and coordinates are local to the browser. The browser needs network access to load the pinned library; failure leaves the existing approximate moon phase and manual eclipse simulation usable. Reload astronomy offers another attempt. The third-party library is not bundled because downloading it in the editing environment was unavailable. Reference: https://github.com/cosinekitty/astronomy/tree/master/source/js

Automatic eclipses require valid coordinates from the existing optional location permission or manually entered coordinates. The date and time are interpreted in the selected IANA time zone (default: device zone until coordinates are resolved). Automatic mode uses event contacts and topocentric Sun/Moon geometry; lunar shadow geometry and exposure remain artistic approximations. The scene is not an observational astronomy tool. The ordinary sky remains stylised, not a full ephemeris star map. Manual mode intentionally forces the corresponding daytime/nighttime scene (visual preference and weather may alter appearance); 0% and 100% are contact/end, 50% is maximum. Off restores the previous appearance. Coordinates typed into this new panel are not saved to local storage and do not request live weather.

Test commands (from repository root):

```
node --check immersive/world.mjs
node immersive/astronomy.test.mjs
node immersive/celestial-art.test.mjs
node immersive/camera-navigation.test.mjs
node immersive/calendar.test.mjs
node immersive/calendar-scene.test.mjs
```

The new automated tests use mocked ephemeris responses, not the live external package. Validate actual event calculations and visual rendering in the complete browser application. No precise astronomical certification is implied.

## Navigation update

The map (Move) mode is the default. Choose Rotate for classic orbit navigation. Left drag or one-finger drag follows the selected mode; right drag and Shift+left-drag perform the opposite action; middle drag always pans. Single primary clicks still activate exhibits. Two fingers pan, pinch or twist. The mode is saved under `portfolio-navigation-mode` in localStorage (storage errors are ignored). The `?` button opens bilingual help and the same preference selector. With the viewport focused, arrows move, Q/E rotate, and +/- zoom. The Overview button resets the view. UI checks use an isolated Chromium harness with mocked storage; live WebGL and physical touch/trackpad gestures require manual validation.

## Geographic compass

The enamel/brass ring around the TA medallion is fixed to the world; its north is +Z, east +X, south -Z, west -X, matching `directionFromAzimuth` used by the directional light. The four labels are N/E/S/W in English and N/E/S/O in Portuguese. The texture is repainted only when the language changes. No device magnetometer or additional location permission is requested. This is geographic orientation of the simulated scene, not a physical phone compass. Without ephemerides/location, the sky still uses the artistic fallback. Test with `node immersive/compass.test.mjs`.

## Simultaneous celestial bodies

With valid observer coordinates and loaded ephemerides, the independent Sun and Moon layers use their own altitude/azimuth. The Moon fades near the horizon and is less prominent in daylight; a near-new Moon is hidden. During a solar eclipse the solar texture already incorporates the Moon silhouette, so the extra layer is hidden. Manual eclipses deliberately show the simulated body only. Without ephemerides the previous single-body approximate fallback remains. The sky projection is an artistic arc, not a physical panoramic projection; the dominant light still uses one shadow map. Twilight now uses real solar altitude when available. Time zone is configurable; see the section below. Run `node immersive/sky-bodies.test.mjs` for simulated positions and projection checks. Live ephemerides and WebGL must be checked in the complete application.

## Civil time, analogue clock and bright planets

`civil-time.mjs` converts a selected civil date/time to an instant using the IANA timezone data in the browser. The independent date/time automatic toggles read the selected zone, not the device when a different zone is selected. During daylight-saving gaps the requested time advances by the gap; on a repeated hour the earlier occurrence is selected. Fully automatic time preserves the current instant. The local civil day is used by the cultural and liturgical calendars; the instant is used for lunar phases, positions and eclipse contacts. Solar rise/set labels still use an approximate formula with the selected zone offset. The analogue clock is located within the existing environment drawer.

Automatic mode defaults to the device zone; when the visitor clicks **Resolve zone from coordinates**, the selected coordinates are sent to Open-Meteo (https://open-meteo.com/en/docs) to obtain the timezone name. An already authorized live-weather request also returns its timezone; no additional coordinate request occurs in that case. Resolved zones are cached only in memory per coordinates. Manual timezone selection requires no network; only the selected zone preference is persisted. Coordinates are not persisted by this change. A failed lookup retains the device zone and displays a fallback notice. The browser's timezone database may lack some historical changes.

`night-sky.mjs` generates a deterministic decorative starfield with three apparent point sizes and a palette of restrained colours. Mercury, Venus, Mars, Jupiter and Saturn use the existing Astronomy Engine horizontal-coordinate adapter with a minute cache, plus approximate horizon/twilight/clarity filtering. Apparent sizes and sky projection are artistic, not to scale; the visibility heuristic does not model actual limiting magnitude or atmospheric extinction. Without valid observer coordinates or the loaded engine the planets remain hidden. They can be disabled independently. The star catalogue is decorative, not a measured sky map; actual constellations and the Milky Way remain pending.

Run `node immersive/civil-time.test.mjs` and `node immersive/night-sky.test.mjs` in addition to the prior tests. Live Open-Meteo lookup, external Astronomy Engine, physical gestures, audio and full WebGL rendering still require validation.

## Named stars and seasonal events

- `stellar-catalogue.mjs` contains 17 named stars with rounded J2000 right ascension/declination and representative visual magnitudes. GMST and observer latitude/longitude yield approximate horizontal coordinates. Proper motion, precession, atmospheric refraction and extinction are not modelled. The existing artistic sky projection is retained; decorative background stars remain and do not represent real positions.
- The bright-star checkbox is persisted independently. Named stars require selected coordinates and a calculated solar altitude; they are suppressed by daylight, opaque weather or manual eclipse preview. Summer/Winter Triangle status describes all three stars being above the geometric horizon, not actual visibility or constellation outlines.
- `seasonal-events.mjs` uses the documented Astronomy Engine `Seasons(year)` adapter (`mar_equinox`, `jun_solstice`, `sep_equinox`, `dec_solstice`) when available. It displays the next event in the selected civil time zone, caches years and handles missing library/errors. This does not switch the meteorological season model to astronomical seasons.
- Sources: https://openstax.org/books/astronomy/pages/j-the-brightest-twenty-stars ; https://astro101.wwu.edu/a101_brightstars.html ; https://nrtechstudio.com/tools/star-chart-calculator/ ; https://www.npmjs.com/package/astronomy-engine .

### Desenho opcional de asterismos

O interruptor `sky-asterisms` ativa as linhas dos triângulos de Verão e Inverno. `asterismPaths` recebe apenas estrelas atualmente visíveis e reutiliza a projeção artística usada pelos pontos. A opacidade das linhas acompanha a menor opacidade dos vértices. Não é uma representação completa das constelações nem uma carta celeste rigorosa. Desligado por predefinição; preferência guardada em localStorage.

### Seleção de estação astronómica

O modo `auto` de estação usa `resolveSeason` em `seasonal-events.mjs` com o instante UTC e os eventos fornecidos pelo motor. Os equinócios de março/setembro iniciam primavera/outono no Norte; os solstícios de junho/dezembro iniciam verão/inverno. No Sul, as estações são invertidas. O modo `meteorological` mantém os limites mensais e os modos manuais mantêm a estação escolhida. A indicação bilingue da origem da estação distingue uma escolha manual, a astronomia, o calendário meteorológico e a alternativa de contingência. O evento anterior à data é necessário; quando não existe uma sequência válida, usa-se a alternativa meteorológica. As datas litúrgicas e culturais permanecem independentes. As mudanças visuais usam os estados existentes da cena, não interpolam o crescimento das árvores. Testes com motor simulado; a execução da biblioteca real ainda não foi verificada neste pacote.

## Via Láctea e Cinturão de Orion

`galactic-sky.mjs` utiliza a transposta da matriz de rotação ICRS → galáctica publicada na [documentação Gaia DR3, secção 4.1.7](https://gea.esac.esa.int/archive/documentation/GDR3/Data_processing/chap_cu3ast/sec_cu3ast_intro/ssec_cu3ast_intro_tansforms.html). Gera 960 amostras decorativas determinísticas em torno do plano galáctico; não são estrelas catalogadas nem fotometria medida. A conversão horizontal utiliza a mesma aproximação do catálogo J2000, sem precessão ou refração. A projeção artística comprime o céu e não é adequada para navegação astronómica.

A faixa usa uma camada de pontos com geometria e material próprios e a textura suave existente. Só aparece com coordenadas e posições solares disponíveis, acima do horizonte, com Sol abaixo de −12° e em céu limpo ou parcialmente nublado. O brilho é heurístico e diminui com a altitude e iluminação da Lua; não modela poluição luminosa. A opção é ativada por predefinição e pode ser desligada. As amostras horizontais são recalculadas por minuto/localização; a projeção é recalculada quando muda a câmara. Não há pedidos de rede adicionais.

O catálogo passa a 20 estrelas com Mintaka, Alnilam e Alnitak. Coordenadas e magnitudes arredondadas de TheSkyLive: [Mintaka](https://theskylive.com/sky/stars/mintaka-delta-orionis-star), [Alnilam](https://theskylive.com/sky/stars/alnilam-epsilon-orionis-star), [Alnitak](https://theskylive.com/sky/stars/alnitak-zeta-orionis-star). O Cinturão de Orion é um asterismo aberto (não a constelação completa), desenhado apenas quando as três estrelas estão visíveis e a opção de asterismos está ativa.
