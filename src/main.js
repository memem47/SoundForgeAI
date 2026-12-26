import {loadSong,validateSong} from './project-manager.js';
import {AudioEngine} from './audio-engine.js';
import {Sequencer} from './sequencer.js';
import {drawRoll} from './piano-roll.js';
const $=id=>document.getElementById(id);let song=null,mix=[],request=0;const engine=new AudioEngine(),status=s=>$('status').textContent=s;
let progress=-1;
const draw=p=>{progress=p;if(!song)return;const t=song.tracks[+$('view').value]??song.tracks[0];const i=t.notes.findIndex(n=>p>=n.beat&&p<n.beat+n.length);drawRoll($('roll'),t.notes,i,p);Array.from($('lyrics').children).forEach((el,j)=>el.classList.toggle('active',i===j));};
const seq=new Sequencer(engine,draw,()=>status('再生完了'));
function view(){const t=song.tracks[+$('view').value];$('lyrics').replaceChildren(...(t.instrument==='vocal'?t.notes.map(n=>{const el=document.createElement('span');el.textContent=n.lyric;return el;}):[]));draw(progress);}
function mixer(){const root=$('mixer');root.replaceChildren();song.tracks.forEach((t,i)=>{const row=document.createElement('div');row.className='mixrow';const name=document.createElement('strong');name.textContent=t.name??t.instrument;row.append(name);const slider=document.createElement('input');slider.type='range';slider.min=0;slider.max=100;slider.value=Math.round(mix[i].volume*100);slider.setAttribute('aria-label',name.textContent+' 音量');const val=document.createElement('output');val.textContent=slider.value+'%';slider.oninput=()=>{mix[i].volume=+slider.value/100;val.textContent=slider.value+'%';engine.setMix(mix);};row.append(slider,val);for(const [key,label] of [['mute','Mute'],['solo','Solo']]){const b=document.createElement('button');b.textContent=label;b.setAttribute('aria-pressed','false');b.onclick=()=>{mix[i][key]=!mix[i][key];b.setAttribute('aria-pressed',String(mix[i][key]));engine.setMix(mix);};row.append(b);}root.append(row);});}
function setSong(s){seq.stop();song=s;mix=s.tracks.map(t=>({volume:t.volume??.8,mute:false,solo:false}));$('title').textContent=s.title;$('tempo').value=s.bpm;$('tempoValue').value=s.bpm;$('view').replaceChildren(...s.tracks.map((t,i)=>new Option(t.name??t.instrument,i)));mixer();view();$('vocal').disabled=$('instrument').disabled=false;status('再生できます');}
async function preset(){const id=++request;try{const s=await loadSong('./songs/'+$('preset').value+'.json');if(id===request)setSong(s);}catch(e){if(id===request)status(e.message);}}
$('preset').onchange=preset;$('view').onchange=view;
for(const k of ['tempo','pitch','vib'])$(k).oninput=()=>$(k+'Value').value=$(k).value;
for(const mode of ['vocal','instrument'])$(mode).onclick=async()=>{if(!song)return;status('再生中');try{await seq.play(song.tracks,mode,{bpm:+$('tempo').value,pitch:+$('pitch').value,vib:+$('vib').value/100,voice:$('voice').value},mix,()=>$('loop').checked);}catch(e){seq.stop();status(e.message);}};
$('stop').onclick=()=>{seq.stop();status('停止');};
$('file').onchange=async()=>{const id=++request;try{const f=$('file').files[0];if(f){const s=validateSong(JSON.parse(await f.text()));if(id===request)setSong(s);}}catch(e){if(id===request)status(e.message);}};
preset();
