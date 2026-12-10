import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DEVFLOW_QA, DEVFLOW_SHOTS, screenshotURL, wrapIndex,renderDevflowGallery} from '../project-gallery.mjs';
assert.equal(DEVFLOW_SHOTS.length,12);assert.equal(new Set(DEVFLOW_SHOTS.map(x=>x[0])).size,12);assert.equal(DEVFLOW_QA.revision,'c004318');
for(const [id,en,pt] of DEVFLOW_SHOTS){assert.ok(en&&pt);const b=readFileSync(screenshotURL(id));assert.equal(b.subarray(0,4).toString(),'RIFF');assert.equal(b.subarray(8,12).toString(),'WEBP');}
for(let i=-48;i<=48;i++){assert.ok(wrapIndex(i)>=0&&wrapIndex(i)<12);assert.equal(wrapIndex(i+12),wrapIndex(i));}
class Element{constructor(tag){this.tag=tag;this.children=[];this.handlers={};this.attributes={};}append(...els){this.children.push(...els);}setAttribute(k,v){this.attributes[k]=v;}addEventListener(k,f){this.handlers[k]=f;}}
globalThis.document={createElement:tag=>new Element(tag)};
for(const locale of [0,1]){const host=renderDevflowGallery((...s)=>s[locale]);const fig=host.children[2],ctrl=host.children[3];const [img,caption,link]=fig.children;const [prev,count,next,select]=ctrl.children;assert.equal(count.textContent,'1 / 12');assert.equal(img.alt,DEVFLOW_SHOTS[0][locale+1]);assert.equal(link.href,img.src);prev.handlers.click();assert.equal(count.textContent,'12 / 12');next.handlers.click();assert.equal(count.textContent,'1 / 12');select.value='6';select.handlers.change();assert.equal(count.textContent,'7 / 12');assert.equal(caption.textContent,DEVFLOW_SHOTS[6][locale+1]);img.handlers.error();assert.equal(img.hidden,true);next.handlers.click();assert.equal(img.hidden,false);assert.equal(count.textContent,'8 / 12');let blocked=false;ctrl.handlers.keydown({target:next,key:'ArrowRight',preventDefault(){blocked=true},stopPropagation(){}});assert.equal(blocked,true);assert.equal(count.textContent,'9 / 12');ctrl.handlers.keydown({target:select,key:'ArrowLeft'});assert.equal(count.textContent,'9 / 12');}
delete globalThis.document;
console.log('Shared gallery: asset, navigation, keyboard, error fallback and bilingual tests passed.');
