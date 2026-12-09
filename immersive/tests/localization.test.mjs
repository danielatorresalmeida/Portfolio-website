import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {translateText,setBilingualText,localeFor,pickLanguage,starName,projectImageAlt,formatAngle,positionSummary} from '../core/localization.mjs';
import {brightStars} from '../sky/stellar-catalogue.mjs';
const element={dataset:{},textContent:''};
const root={querySelectorAll:selector=>{assert.equal(selector,'[data-en][data-pt]');return [element]}};
setBilingualText(element,'en','3D unavailable','3D indisponível');
assert.equal(element.textContent,'3D unavailable');
translateText(root,'pt-PT');assert.equal(element.textContent,'3D indisponível');
setBilingualText(element,'en','3D unavailable','3D indisponível');assert.equal(element.textContent,'3D unavailable');
setBilingualText(element,'pt-PT','','');assert.equal(element.textContent,'');
translateText(root,'en');assert.equal(element.textContent,'');
assert.equal(localeFor('en'),'en-GB');assert.equal(localeFor('pt-PT'),'pt-PT');assert.equal(pickLanguage('en','a','b'),'a');
for(const star of brightStars){assert.equal(starName(star.id,'en'),star.id);assert.ok(starName(star.id,'pt-PT').length);}
assert.equal(starName('Polaris','pt-PT'),'Estrela Polar');assert.equal(starName('Sirius','pt-PT'),'Sírius');
assert.equal(starName('constructor','pt-PT'),'constructor');
for(const id of ['portfolio','todo','penguin','webclient']){assert.equal(projectImageAlt(id,'Original','en'),'Original');assert.notEqual(projectImageAlt(id,'Original','pt-PT'),'Original');}
assert.equal(projectImageAlt('unknown','Original','pt-PT'),'Original');
assert.equal(formatAngle(12.345,'pt-PT'),'12,3°');assert.equal(formatAngle(-12.345,'en'),'-12.3°');
const p={sun:{azimuth:123.45,altitude:4.2},moon:{azimuth:90,altitude:5.2}};
assert.equal(positionSummary(p,'pt-PT'),'Sol: 123,5° az / 4,2° alt · Lua: 90,0° az / 5,2° alt · Ambos acima do horizonte');
assert.equal(positionSummary(p,'en'),'Sun: 123.5° az / 4.2° alt · Moon: 90.0° az / 5.2° alt · Both above horizon');
p.moon.altitude=-2;assert.ok(!positionSummary(p,'pt-PT').includes('Ambos'));
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const tags=[...html.matchAll(/<[^<>]+\bdata-(?:en|pt)="[^<>]*"[^<>]*>/g)].map(m=>m[0]);
assert.ok(tags.length>=100);for(const tag of tags){assert.match(tag,/\bdata-en="[^"]+"/);assert.match(tag,/\bdata-pt="[^"]+"/);}
assert.ok(!html.includes('Astronomy Engine 2.1.19 via CDN'));
console.log(`Localization: ${tags.length} paired HTML labels, asynchronous messages, star names, image descriptions and locale-aware angles passed.`);
