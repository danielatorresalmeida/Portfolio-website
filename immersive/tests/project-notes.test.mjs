import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PROJECT_NOTES,renderProjectNotes} from '../exhibits/project-notes.mjs';
class Element{constructor(tag){this.tag=tag;this.children=[];}append(...nodes){this.children.push(...nodes);}}
const doc={createElement:tag=>new Element(tag)};
let checks=0;
function check(fn){fn();checks++;}
check(()=>assert.deepEqual(Object.keys(PROJECT_NOTES).sort(),['devflow','opus','tasks','todo','webclient']));
for(const [id,note] of Object.entries(PROJECT_NOTES)){
    check(()=>assert.match(note.source,/^https:\/\/github\.com\/danielatorresalmeida\/[^/]+\/blob\/.+\/README\.md$/));
    check(()=>assert.ok(Object.isFrozen(note)&&Object.isFrozen(note.focus)&&Object.isFrozen(note.limits)));
    for(const pair of [...note.focus,...note.limits])check(()=>assert.ok(pair.length===2&&pair.every(s=>typeof s==='string'&&s.trim().length>0)));
    for(const lang of [0,1]){
        const panel=renderProjectNotes(id,(...s)=>s[lang],doc);
        check(()=>assert.equal(panel.tag,'details'));
        check(()=>assert.equal(panel.children[0].tag,'summary'));
        check(()=>assert.equal(panel.children[0].textContent,['Technical focus and evidence','Aspetos técnicos e evidências'][lang]));
        check(()=>assert.deepEqual(panel.children[2].children.map(n=>n.textContent),note.focus.map(p=>p[lang])));
        check(()=>assert.deepEqual(panel.children[4].children.map(n=>n.textContent),note.limits.map(p=>p[lang])));
        check(()=>assert.equal(panel.children[5].href,note.source));
        check(()=>assert.equal(panel.children[5].target,'_blank'));
        check(()=>assert.equal(panel.children[5].rel,'noopener noreferrer'));
    }
}
for(const id of ['portfolio','penguin','unknown','constructor','__proto__'])check(()=>assert.equal(renderProjectNotes(id,()=>'',doc),null));
const world=readFileSync(new URL('../world.mjs',import.meta.url),'utf8');
check(()=>assert.match(world,/renderProjectNotes\(key, tr\)/));
check(()=>assert.match(world,/Technology emblem · not a screenshot/));
console.log(`Project notes: ${checks} checks passed (source URLs, bilingual disclosures, text, unknown IDs and integration).`);
