import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source = readFileSync(new URL('../world.mjs', import.meta.url), 'utf8');
const start = source.indexOf('const weatherAudio = (() => {');
const end = source.indexOf('\nfunction createWorld(T)', start);
assert.ok(start >= 0 && end > start);
const code = source.slice(start,end)+'\nglobalThis.audio = weatherAudio;';
let checks = 0;
function eq(a,b){assert.equal(a,b);checks++}
function harness(saved = {}, blocked = false, supported = true) {
  const elements = new Map(), store = new Map(Object.entries(saved)), contexts = [];
  function el(id){
    if (!elements.has(id)) {
      const handlers = {}, attrs = {}, icons = new Map();
      elements.set(id,{handlers, attrs, hidden:id==='experience', value:id==='weather-audio-volume'?'15':'', disabled:false,
        addEventListener(name,fn){(handlers[name]??=[]).push(fn)}, setAttribute(k,v){attrs[k]=v},
        querySelector(sel){if(!icons.has(sel))icons.set(sel,{style:{}});return icons.get(sel)},
        fire(name,e={}){for(const fn of handlers[name]??[])fn(e)} });
    }
    return elements.get(id);
  }
  const param = () => ({value:0,cancelScheduledValues(){},setValueAtTime(v){this.value=v},setTargetAtTime(v){this.value=v}});
  const node = () => ({gain:param(),frequency:param(),threshold:param(),knee:param(),ratio:param(),attack:param(),release:param(),connect(other){return other},start(){},stop(){}});
  class Audio {
    constructor(){this.state='suspended';this.currentTime=0;this.sampleRate=20;this.destination=node();this.listeners=[];this.master=null;contexts.push(this)}
    addEventListener(_,fn){this.listeners.push(fn)}
    setState(state){this.state=state;for(const fn of this.listeners)fn()}
    resume(){if(blocked)return Promise.reject(Error('blocked'));this.setState('running');return Promise.resolve()}
    suspend(){this.setState('suspended');return Promise.resolve()}
    createGain(){const n=node();this.master??=n;return n}
    createBuffer(_,n){const a=new Float32Array(n);return {getChannelData(){return a}}}
    createBufferSource(){return node()}
    createBiquadFilter(){return node()}
    createDynamicsCompressor(){return node()}
  }
  const env = {window:{AudioContext:supported?Audio:undefined},document:el('document'),$:el, matchMedia:()=>el('media'),localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},
    MutationObserver:class{observe(){}},setInterval:()=>1,clearInterval(){},setTimeout:()=>1,clearTimeout(){},world:null,loading:false,currentWeather:'snow',bellToggle:{checked:false},tr:(en)=>en,solarLabel:(e,en)=>e.textContent=en};
  vm.createContext(env);vm.runInContext(code,env);
  return {env,el,contexts,store,allow(){blocked=false},enter(){env.loading=true;env.audio.prepare();env.world={};el('experience').hidden=false;env.audio.sync();env.loading=false},click(id='weather-audio-quick'){el(id).fire('click')},visible(v){env.document.hidden=!v;env.audio.sync()},exit(){env.world=null;el('experience').hidden=true;env.audio.sync()}};
}
const h=harness();
eq(h.contexts.length,0);eq(h.el('weather-audio-quick').attrs['aria-pressed'],'true');eq(h.el('weather-audio-volume').value,'15');h.enter();await Promise.resolve();
eq(h.contexts.length,1);eq(h.contexts[0].state,'running');eq(h.el('weather-audio-status').textContent,'Sound on');assert.ok(h.contexts[0].master.gain.value>0);checks++;
h.click();eq(h.store.get('portfolio-ambient-enabled'),'off');eq(h.el('weather-audio-toggle').attrs['aria-pressed'],'false');eq(h.contexts[0].state,'suspended');eq(h.contexts[0].master.gain.value,0);
h.exit();h.enter();eq(h.contexts[0].state,'suspended');h.click('weather-audio-toggle');await Promise.resolve();eq(h.contexts[0].state,'running');eq(h.store.get('portfolio-ambient-enabled'),'on');eq(h.el('weather-audio-quick').attrs['aria-pressed'],'true');
h.visible(false);eq(h.contexts[0].state,'suspended');h.visible(true);await Promise.resolve();eq(h.contexts[0].state,'running');h.exit();eq(h.contexts[0].state,'suspended');
const muted=harness({'portfolio-ambient-enabled':'off','portfolio-ambient-volume':'42'});muted.enter();eq(muted.contexts.length,0);eq(String(muted.el('weather-audio-volume').value),'42');eq(muted.el('weather-audio-volume').disabled,true);
const denied=harness({},true);denied.enter();await Promise.resolve();eq(denied.contexts[0].state,'suspended');eq(denied.el('weather-audio-quick').attrs['aria-pressed'],'true');denied.allow();denied.el('experience').fire('pointerup',{isTrusted:true});await Promise.resolve();eq(denied.contexts[0].state,'running');eq(denied.el('weather-audio-status').textContent,'Sound on');
const unsupported=harness({},false,false);unsupported.enter();eq(unsupported.contexts.length,0);eq(unsupported.el('weather-audio-quick').disabled,true);eq(unsupported.el('weather-audio-status').textContent,'Audio unavailable');
const failed=harness();failed.env.loading=true;failed.env.audio.prepare();failed.env.loading=false;failed.exit();await Promise.resolve();eq(failed.contexts[0].state,'suspended');
console.log(`PASS ${checks} ambient sound preference and lifecycle checks (mock Web Audio and DOM; no real browser audio)`);
