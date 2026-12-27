import {initial,generateBatch} from './music-explorer.js';
import {makeMidi,makeUst} from './midi.js';
import {loadSong,validateSong} from './project-manager.js';
import {AudioEngine} from './audio-engine.js';
import {Sequencer} from './sequencer.js';
import {setNote,removeNote,setInstrument,addTrack,hitNote,rollGeometry} from './editor.js';
import {drawRoll} from './piano-roll.js';
const $=id=>document.getElementById(id);let song=null,mix=[],request=0;const engine=new AudioEngine(),status=s=>$('status').textContent=s;
let progress=-1,selected=-1,history=[];
const draw=p=>{progress=p;if(!song)return;const t=song.tracks[+$('view').value]??song.tracks[0];const i=t.notes.findIndex(n=>p>=n.beat&&p<n.beat+n.length);drawRoll($('roll'),t.notes,i,p,selected);Array.from($('lyrics').children).forEach((el,j)=>el.classList.toggle('active',i===j));};
const seq=new Sequencer(engine,draw,()=>status('再生完了'));
function view(){selected=-1;const t=song.tracks[+$('view').value];$('gmProgram').value=t.program??'';$('lyrics').replaceChildren(...(t.instrument==='vocal'?t.notes.map(n=>{const el=document.createElement('span');el.textContent=n.lyric;return el;}):[]));draw(progress);refreshEditor();}
function mixer(){const root=$('mixer');root.replaceChildren();song.tracks.forEach((t,i)=>{const row=document.createElement('div');row.className='mixrow';const name=document.createElement('strong');name.textContent=t.name??t.instrument;row.append(name);const slider=document.createElement('input');slider.type='range';slider.min=0;slider.max=100;slider.value=Math.round(mix[i].volume*100);slider.setAttribute('aria-label',name.textContent+' 音量');const val=document.createElement('output');val.textContent=slider.value+'%';slider.oninput=()=>{mix[i].volume=+slider.value/100;val.textContent=slider.value+'%';engine.setMix(mix);};row.append(slider,val);for(const [key,label] of [['mute','Mute'],['solo','Solo']]){const b=document.createElement('button');b.textContent=label;b.setAttribute('aria-pressed','false');b.onclick=()=>{mix[i][key]=!mix[i][key];b.setAttribute('aria-pressed',String(mix[i][key]));engine.setMix(mix);};row.append(b);}root.append(row);});}
function setSong(s){resetRendered();seq.stop();history=[];song=s;mix=s.tracks.map(t=>({volume:t.volume??.8,mute:false,solo:false}));$('title').textContent=s.title;$('songLyrics').textContent=Array.isArray(s.lyrics)?s.lyrics.join('\n'):'';$('tempo').value=s.bpm;$('tempoValue').value=s.bpm;$('view').replaceChildren(...s.tracks.map((t,i)=>new Option(t.name??t.instrument,i)));if(s.lyrics){const vi=s.tracks.findIndex(t=>t.instrument==='vocal');if(vi>=0)$('view').value=vi;}mixer();view();$('vocal').disabled=$('instrument').disabled=false;status('再生できます');}
async function preset(){const id=++request;try{const s=await loadSong('./songs/'+$('preset').value+'.json');if(id===request)setSong(s);}catch(e){if(id===request)status(e.message);}}
$('preset').onchange=preset;$('view').onchange=view;
for(const k of ['tempo','pitch','vib'])$(k).oninput=()=>$(k+'Value').value=$(k).value;
for(const mode of ['vocal','instrument'])$(mode).onclick=async()=>{if(!song)return;$('sfAudio').pause();if(!song.tracks.some(t=>t.notes.length)){status('音符を追加してください');return;}status(mode==='instrument'?'再生中：全ボーカルをピアノに置換':'再生中：通常演奏');$('modeLabel').textContent=mode==='instrument'?'歌声 → ピアノ':'通常演奏';try{await seq.play(song.tracks,mode,{bpm:+$('tempo').value,pitch:+$('pitch').value,vib:+$('vib').value/100,voice:$('voice').value},mix,()=>$('loop').checked);}catch(e){seq.stop();status(e.message);}};
$('stop').onclick=()=>{$('sfAudio').pause();seq.stop();status('停止');};
$('file').onchange=async()=>{const id=++request;try{const f=$('file').files[0];if(f){const s=validateSong(JSON.parse(await f.text()));if(id===request)setSong(s);}}catch(e){if(id===request)status(e.message);}};

const trackIndex=()=>+$('view').value;
function refreshEditor(){
 if(!song)return;const t=song.tracks[trackIndex()];$('kind').value=t.instrument;
 $('noteList').replaceChildren(new Option('新規音符',-1),...t.notes.map((n,i)=>new Option((i+1)+': '+n.note+' / '+n.beat+'拍 '+(n.lyric??''),i)));
 $('noteList').value=selected;const n=t.notes[selected];if(n){$('notePitch').value=n.note;$('noteBeat').value=n.beat;$('noteLength').value=n.length;$('velocity').value=n.velocity??.8;$('lyric').value=n.lyric??'あ';$('vowel').value=n.vowel??'a';}
 $('deleteNote').disabled=!n;$('undo').disabled=!history.length;$('lyric').disabled=$('vowel').disabled=t.instrument!=='vocal';draw(progress);
}
function commitEdit(next,index=selected,track=trackIndex()){
 seq.stop();history.push(JSON.parse(JSON.stringify(song)));if(history.length>30)history.shift();song=next;
 while(mix.length<song.tracks.length)mix.push({volume:.8,mute:false,solo:false});
 $('view').replaceChildren(...song.tracks.map((t,i)=>new Option(t.name??t.instrument,i)));$('view').value=track;mixer();view();selected=index;refreshEditor();status('編集済み：再生またはJSON保存できます');
}
function safe(fn){try{if(!song)throw Error('楽曲を読み込んでください');fn();}catch(e){status(e.message);}}
$('noteList').onchange=()=>{selected=+$('noteList').value;refreshEditor();};
$('roll').onclick=e=>{if(!song)return;const c=$('roll'),r=c.getBoundingClientRect(),x=(e.clientX-r.left)*c.width/r.width,y=(e.clientY-r.top)*c.height/r.height,t=song.tracks[trackIndex()],g=rollGeometry(c,t.notes);if(x<g.L||y<g.T)return;selected=hitNote(c,t.notes,x,y);if(selected<0){$('notePitch').value=Math.max(24,Math.min(96,g.hi-Math.floor((y-g.T)/g.rh)));$('noteBeat').value=Math.min(255.75,Math.floor((x-g.L)/g.cw*4)/4);$('noteLength').value=.25;}refreshEditor();};
$('applyNote').onclick=()=>safe(()=>{const n={note:+$('notePitch').value,beat:+$('noteBeat').value,length:+$('noteLength').value,velocity:+$('velocity').value};if(song.tracks[trackIndex()].instrument==='vocal'){n.lyric=$('lyric').value;n.vowel=$('vowel').value;const prev=song.tracks[trackIndex()].notes[selected];if(prev?.lyric===n.lyric&&prev.phonetics)n.phonetics=prev.phonetics;}const i=selected<0?song.tracks[trackIndex()].notes.length:selected;commitEdit(setNote(song,trackIndex(),selected,n),i);});
$('deleteNote').onclick=()=>safe(()=>commitEdit(removeNote(song,trackIndex(),selected),-1));
$('kind').onchange=()=>safe(()=>commitEdit(setInstrument(song,trackIndex(),$('kind').value)));
$('addTrack').onclick=()=>safe(()=>commitEdit(addTrack(song,$('newKind').value),-1,song.tracks.length));
$('undo').onclick=()=>{if(!history.length)return;seq.stop();song=history.pop();mix=mix.slice(0,song.tracks.length);const i=Math.min(trackIndex(),song.tracks.length-1);$('view').replaceChildren(...song.tracks.map((t,j)=>new Option(t.name??t.instrument,j)));$('view').value=i;mixer();view();status('編集を元に戻しました');};
$('save').onclick=()=>safe(()=>{const copy=JSON.parse(JSON.stringify(song));copy.bpm=+$('tempo').value;copy.tracks.forEach((t,i)=>t.volume=mix[i].volume);validateSong(copy);const url=URL.createObjectURL(new Blob([JSON.stringify(copy,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='soundforge-song.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});

let audioUrl=null,renderEpoch=0;
function resetRendered(){renderEpoch++;$('sfAudio').pause();$('sfAudio').removeAttribute('src');$('sfAudio').load();$('sfSave').hidden=true;if(audioUrl)URL.revokeObjectURL(audioUrl);audioUrl=null;}
const settings=()=>({bpm:+$('tempo').value,pitch:+$('pitch').value});
function download(data,name,type){const u=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
async function refreshFonts(){try{const res=await fetch('/api/audio-status');if(!res.ok)throw Error('server.pyで起動してください');const s=await res.json();$('sfFont').replaceChildren(...s.fonts.map(f=>new Option(f,f)));$('sfRender').disabled=!(s.fluidsynth&&s.fonts.length);$('sfStatus').textContent='FluidSynth: '+(s.fluidsynth?'検出':'未設定')+' / SF2: '+s.fonts.length+'件';}catch(e){$('sfStatus').textContent=e.message;$('sfRender').disabled=true;}}
$('sfRefresh').onclick=refreshFonts;
$('midiSave').onclick=()=>safe(()=>download(makeMidi(song,mix,settings()),'soundforge.mid','audio/midi'));
$('ustSave').onclick=()=>safe(()=>download(makeUst(song,trackIndex(),+$('tempo').value,+$('pitch').value,$('ustLanguage').value),'soundforge.ust','text/plain;charset=utf-8'));
$('gmApply').onclick=()=>safe(()=>{const next=JSON.parse(JSON.stringify(song)),t=next.tracks[trackIndex()],raw=$('gmProgram').value;if(raw==='')delete t.program;else{const n=Number(raw);if(!Number.isInteger(n)||n<0||n>127)throw Error('GM番号は0〜127');t.program=n;}commitEdit(validateSong(next));});
async function renderSoundFont(excludeVocals=false){if(!song)return;seq.stop();resetRendered();const epoch=renderEpoch;$('sfRender').disabled=true;$('sfRefresh').disabled=true;$('backingRender').disabled=true;$('sfStatus').textContent='SoundFontでWAV生成中';try{const midi=makeMidi(song,mix,{...settings(),excludeVocals}),res=await fetch('/api/render',{method:'POST',headers:{'Content-Type':'audio/midi','X-SoundFont':encodeURIComponent($('sfFont').value)},body:midi});if(!res.ok)throw Error((await res.json()).error);const blob=await res.blob();if(epoch!==renderEpoch)return;audioUrl=URL.createObjectURL(blob);$('sfAudio').src=audioUrl;$('sfAudio').loop=$('loop').checked;$('sfSave').href=audioUrl;$('sfSave').download='soundforge.wav';$('sfSave').hidden=false;$('sfStatus').textContent='生成完了：下のプレイヤーで再生';}catch(e){$('sfStatus').textContent=e.message;}finally{$('sfRender').disabled=false;$('sfRefresh').disabled=false;$('backingRender').disabled=false;}}
$('sfRender').onclick=()=>renderSoundFont(false);
$('backingRender').onclick=()=>renderSoundFont(true);
$('sfAudio').onplay=()=>seq.stop();$('loop').onchange=()=>$('sfAudio').loop=$('loop').checked;
async function openProject(withBacking){
 if(!song)return;
 $('ouOpen').disabled=$('ouTogether').disabled=true;
 $('ouStatus').textContent=withBacking?'伴奏と歌唱プロジェクトを生成中':'歌唱プロジェクトを生成中';
 try{
 const ust=makeUst(song,trackIndex(),+$('tempo').value,+$('pitch').value,$('ustLanguage').value);
 const body={ust,title:song.title};
 if(withBacking){
  const m=makeMidi(song,mix,{...settings(),excludeVocals:true});
  body.midi=btoa(Array.from(m,b=>String.fromCharCode(b)).join(''));
  body.font=$('sfFont').value;
 }
 seq.stop();$('sfAudio').pause();
 const res=await fetch('/api/openutau/project',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 const data=await res.json();if(!res.ok)throw Error(data.error);
 $('ouStatus').textContent='OpenUtau起動を要求しました。先頭から再生してください。';
 }catch(e){$('ouStatus').textContent=e.message;}finally{$('ouOpen').disabled=$('ouTogether').disabled=false;}
}
$('ouOpen').onclick=()=>openProject(false);
$('ouTogether').onclick=()=>openProject(true);
fetch('/api/openutau/status').then(r=>r.json()).then(s=>{$('ouStatus').textContent=s.template?'歌手テンプレート検出済み':'local/openutau_template.ustx を配置してください';}).catch(()=>{});
const labels={melody:'旋律の複雑さ',harmony:'和声の複雑さ',melancholy:'哀愁',fantasy:'幻想性',speed:'疾走感',folk:'民族音楽度',rhythm:'リズムの複雑さ',development:'展開の豊かさ'};
const fields={};let candidates=[],candidateIndex=-1,ratings={};
try{ratings=JSON.parse(localStorage.getItem('soundforge-explore-ratings')||'{}')||{};}catch{}
for(const [k,label] of Object.entries(labels)){const l=document.createElement('label');l.textContent=label;const n=document.createElement('input');n.type='number';n.min=0;n.max=100;n.value=initial[k]??50;const c=document.createElement('input');c.type='checkbox';c.checked=initial[k]===null;n.disabled=c.checked;c.onchange=()=>n.disabled=c.checked;const a=document.createElement('span');a.textContent=' ランダム';l.append(n,c,a);$('exploreParams').append(l);fields[k]={n,c};}
for(const id of ['scoreMelody','scoreHarmony','scoreTaste'])$(id).replaceChildren(new Option('未評価',''),...[1,2,3,4,5].map(n=>new Option(n,n)));
function candidateKey(s){return JSON.stringify(s.exploration);}
function chooseCandidate(i){if(!candidates.length)return;request++;candidateIndex=(i+candidates.length)%candidates.length;const s=candidates[candidateIndex];$('exploreSong').value=candidateIndex;setSong(JSON.parse(JSON.stringify(s)));$('exploreInfo').textContent=s.bpm+' BPM / '+Object.entries(s.exploration.parameters).map(([k,v])=>labels[k]+': '+v).join(' / ');const a=ratings[candidateKey(s)]||{};$('scoreMelody').value=a.melody??'';$('scoreHarmony').value=a.harmony??'';$('scoreTaste').value=a.taste??'';$('exploreMemo').value=a.memo??'';$('exploreStatus').textContent=(candidateIndex+1)+' / '+candidates.length;}
$('exploreGenerate').onclick=()=>{try{const cfg={...initial,count:+$('exploreCount').value};for(const [k,{n,c}] of Object.entries(fields))cfg[k]=c.checked?null:Number(n.value);const seed=+$('exploreSeed').value;if(!Number.isInteger(seed)||seed<0||seed>4294967295)throw Error('シードが不正');candidates=generateBatch(cfg,seed).map(validateSong);$('exploreSong').replaceChildren(...candidates.map((s,i)=>new Option(s.title,i)));chooseCandidate(0);}catch(e){$('exploreStatus').textContent=e.message;}};
$('exploreSong').onchange=()=>chooseCandidate(+$('exploreSong').value);
$('explorePrev').onclick=()=>chooseCandidate(candidateIndex-1);$('exploreNext').onclick=()=>chooseCandidate(candidateIndex+1);
$('exploreListen').onclick=()=>{if(candidateIndex<0||song?.exploration?.seed!==candidates[candidateIndex].exploration.seed){$('exploreStatus').textContent='候補を選択してください';return;}if($('sfRender').disabled){$('exploreStatus').textContent='SoundFontの準備・生成状況を確認してください';return;}renderSoundFont(false);};
$('exploreRate').onclick=()=>{if(candidateIndex<0||song?.exploration?.seed!==candidates[candidateIndex].exploration.seed){$('exploreStatus').textContent='候補を選択してください';return;}const s=candidates[candidateIndex];ratings[candidateKey(s)]={title:s.title,exploration:s.exploration,melody:+$('scoreMelody').value||null,harmony:+$('scoreHarmony').value||null,taste:+$('scoreTaste').value||null,memo:$('exploreMemo').value};try{localStorage.setItem('soundforge-explore-ratings',JSON.stringify(ratings));$('exploreStatus').textContent='評価保存済み';}catch(e){$('exploreStatus').textContent='ブラウザ保存失敗：評価JSONを出力してください';}};
$('exploreReport').onclick=()=>download(JSON.stringify({candidates:candidates.map(s=>({title:s.title,bpm:s.bpm,exploration:s.exploration,evaluation:ratings[candidateKey(s)]??null}))},null,2),'music-explorer-report.json','application/json');
refreshFonts();preset();

