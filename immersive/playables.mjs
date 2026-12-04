// Original, local illustrations; no samples, remote requests or backend.
export const whiteNotes=[60,62,64,65,67,69,71,72,74,76,77,79,81];
export const blackSlots=[0,1,3,4,5,7,8,10,11];
export function noteName(midi,pt=false){
 const names=pt?['Dó','Dó♯','Ré','Ré♯','Mi','Fá','Fá♯','Sol','Sol♯','Lá','Lá♯','Si']:['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];
 return names[midi%12]+(Math.floor(midi/12)-1);
}
export function createInstrument(){
 let audio=null,voices=new Set();
 async function play(midi){
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)throw Error('Web Audio unavailable');
  audio??=new Audio();
  const current=audio;
  if(current.state==='suspended')await current.resume();
  if(audio!==current||current.state!=='running')throw Error('Audio unavailable');
  if(voices.size>=12)return;
  const now=current.currentTime;
  const envelope=current.createGain();envelope.gain.setValueAtTime(.001,now);
  envelope.gain.exponentialRampToValueAtTime(.16,now+.012);
  envelope.gain.exponentialRampToValueAtTime(.001,now+.72);
  envelope.connect(current.destination);
  const voice={envelope,oscillators:[]};voices.add(voice);
  const frequency=440*2**((midi-69)/12);
  for(const [ratio,volume] of [[1,.85],[2,.17],[3,.065]]){
   const oscillator=current.createOscillator(),gain=current.createGain();
   oscillator.type='sine';oscillator.frequency.value=frequency*ratio;gain.gain.value=volume;
   oscillator.connect(gain);gain.connect(envelope);
   voice.oscillators.push(oscillator);oscillator.start(now);oscillator.stop(now+.75);
   oscillator.onended=()=>{oscillator.disconnect();gain.disconnect();if(oscillator===voice.oscillators.at(-1)){envelope.disconnect();voices.delete(voice)}};
  }
 }
 function stop(){for(const voice of voices){for(const oscillator of voice.oscillators){try{oscillator.stop()}catch{}}}voices.clear()}
 function dispose(){stop();const old=audio;audio=null;if(old&&old.state!=='closed')old.close().catch(()=>{})}
 return {play,stop,dispose};
}
export const gridSize=5;
const fish=new Set([2,6,13,15,24]);
export function newFishingGame(){return {score:0,turns:5,cells:Array(gridSize*gridSize).fill('water'),last:null}}
export function castAt(state,index){
 if(!Number.isInteger(index)||index<0||index>=state.cells.length||state.turns===0||state.cells[index]!=='water')return false;
 const result=fish.has(index)?'fish':'empty';
 state.cells[index]=result;state.last={index,result};state.turns--;if(result==='fish')state.score+=10;return true;
}
