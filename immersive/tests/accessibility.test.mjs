import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {restoreFocus,translateAccessibleLabels} from '../core/accessibility.mjs';
const doc={activeElement:null};
function target(options={}){return {isConnected:true,disabled:false,ownerDocument:doc,closest:()=>null,getClientRects:()=>[{}],focus(){doc.activeElement=this},...options};}
const valid=target(),fallback=target();
assert.equal(restoreFocus(valid,fallback),true);assert.equal(doc.activeElement,valid);
for(const bad of [null,target({isConnected:false}),target({disabled:true}),target({closest:()=>({})}),target({getClientRects:()=>[]}),target({focus(){}})]){
 doc.activeElement=null;assert.equal(restoreFocus(bad,fallback),true);assert.equal(doc.activeElement,fallback);
}
assert.equal(restoreFocus(null,null),false);
let label='';let writes=0;
const element={dataset:{ariaEn:'Portfolio',ariaPt:'Portefólio'},getAttribute:()=>label,setAttribute:(k,v)=>{assert.equal(k,'aria-label');label=v;writes++}};
const root={querySelectorAll:()=>[element]};
translateAccessibleLabels(root,'pt-PT');assert.equal(label,'Portefólio');translateAccessibleLabels(root,'pt-PT');assert.equal(writes,1);translateAccessibleLabels(root,'en');assert.equal(label,'Portfolio');
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const ids=['camera-toolbar','environment-panel','world-status','viewport','landmarks','chapter-panel','detail-panel'];
for(let i=1;i<ids.length;i++)assert.ok(html.indexOf(`id="${ids[i-1]}"`)<html.indexOf(`id="${ids[i]}"`));
assert.equal([...html.matchAll(/href="\.\.\/journey\/#(?:music|logic|interfaces|interaction|backend|opus|next)"/g)].length,7);
assert.ok(html.includes('id="content" tabindex="-1"'));
console.log('Accessibility: focus recovery, bilingual labels, logical navigation and seven fallback links passed.');
