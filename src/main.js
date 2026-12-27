import {makeMidi,makeUst} from './midi.js';
import {loadSong,validateSong} from './project-manager.js';
import {setNote,removeNote,setInstrument,addTrack,hitNote,rollGeometry} from './editor.js';
import {drawRoll} from './piano-roll.js';
const $=id=>document.getElementById(id);let song=null,mix=[],request=0;const status=s=>$('status').textContent=s;
let progress=-1,selected=-1,history=[];
const draw=p=>{progress=p;if(!song)return;const t=song.tracks[+$('view').value]??song.tracks[0];const i=t.notes.findIndex(n=>p>=n.beat&&p<n.beat+n.length);drawRoll($('roll'),t.notes,i,p,selected);Array.from($('lyrics').children).forEach((el,j)=>el.classList.toggle('active',i===j));};
function view(){selected=-1;const t=song.tracks[+$('view').value];$('gmProgram').value=t.program??'';$('lyrics').replaceChildren(...(t.instrument==='vocal'?t.notes.map(n=>{const el=document.createElement('span');el.textContent=n.lyric;return el;}):[]));draw(progress);refreshEditor();}
function mixer(){const root=$('mixer');root.replaceChildren();song.tracks.forEach((t,i)=>{const row=document.createElement('div');row.className='mixrow';const name=document.createElement('strong');name.textContent=t.name??t.instrument;row.append(name);const slider=document.createElement('input');slider.type='range';slider.min=0;slider.max=100;slider.value=Math.round(mix[i].volume*100);slider.setAttribute('aria-label',name.textContent+' 音量');const val=document.createElement('output');val.textContent=slider.value+'%';slider.oninput=()=>{mix[i].volume=+slider.value/100;val.textContent=slider.value+'%';};row.append(slider,val);for(const [key,label] of [['mute','Mute'],['solo','Solo']]){const b=document.createElement('button');b.textContent=label;b.setAttribute('aria-pressed','false');b.onclick=()=>{mix[i][key]=!mix[i][key];b.setAttribute('aria-pressed',String(mix[i][key]));};row.append(b);}root.append(row);});}
function setSong(s){resetRendered();history=[];song=s;mix=s.tracks.map(t=>({volume:t.volume??.8,mute:false,solo:false}));$('title').textContent=s.title;$('songLyrics').textContent=Array.isArray(s.lyrics)?s.lyrics.join('\n'):'';$('tempo').value=s.bpm;$('tempoValue').value=s.bpm;$('view').replaceChildren(...s.tracks.map((t,i)=>new Option(t.name??t.instrument,i)));if(s.lyrics){const vi=s.tracks.findIndex(t=>t.instrument==='vocal');if(vi>=0)$('view').value=vi;}mixer();view();status('再生できます');}
async function preset(){const id=++request;try{const s=await loadSong('./songs/'+$('preset').value+'.json');if(id===request)setSong(s);}catch(e){if(id===request)status(e.message);}}
$('preset').onchange=preset;$('view').onchange=view;
for(const k of ['tempo','pitch'])$(k).oninput=()=>$(k+'Value').value=$(k).value;
$('file').onchange=async()=>{const id=++request;try{const f=$('file').files[0];if(f){const s=validateSong(JSON.parse(await f.text()));if(id===request)setSong(s);}}catch(e){if(id===request)status(e.message);}};

const trackIndex=()=>+$('view').value;
function refreshEditor(){
 if(!song)return;const t=song.tracks[trackIndex()];$('kind').value=t.instrument;
 $('noteList').replaceChildren(new Option('新規音符',-1),...t.notes.map((n,i)=>new Option((i+1)+': '+n.note+' / '+n.beat+'拍 '+(n.lyric??''),i)));
 $('noteList').value=selected;const n=t.notes[selected];if(n){$('notePitch').value=n.note;$('noteBeat').value=n.beat;$('noteLength').value=n.length;$('velocity').value=n.velocity??.8;$('lyric').value=n.lyric??'あ';$('vowel').value=n.vowel??'a';}
 $('deleteNote').disabled=!n;$('undo').disabled=!history.length;$('lyric').disabled=$('vowel').disabled=t.instrument!=='vocal';draw(progress);
}
function commitEdit(next,index=selected,track=trackIndex()){
 history.push(JSON.parse(JSON.stringify(song)));if(history.length>30)history.shift();song=next;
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
$('undo').onclick=()=>{if(!history.length)return;song=history.pop();mix=mix.slice(0,song.tracks.length);const i=Math.min(trackIndex(),song.tracks.length-1);$('view').replaceChildren(...song.tracks.map((t,j)=>new Option(t.name??t.instrument,j)));$('view').value=i;mixer();view();status('編集を元に戻しました');};
$('save').onclick=()=>safe(()=>{const copy=JSON.parse(JSON.stringify(song));copy.bpm=+$('tempo').value;copy.tracks.forEach((t,i)=>t.volume=mix[i].volume);validateSong(copy);const url=URL.createObjectURL(new Blob([JSON.stringify(copy,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='soundforge-song.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});

let audioUrl=null,renderEpoch=0;
function resetRendered(){renderEpoch++;$('sfAudio').pause();$('sfAudio').removeAttribute('src');$('sfAudio').load();$('sfSave').hidden=true;if(audioUrl)URL.revokeObjectURL(audioUrl);audioUrl=null;}
const settings=()=>({bpm:+$('tempo').value,pitch:+$('pitch').value});
function download(data,name,type){const u=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
let fontReady=false;
async function refreshFonts(){try{const res=await fetch('/api/audio-status');if(!res.ok)throw Error('server.pyで起動してください');const s=await res.json();$('sfFont').replaceChildren(...s.fonts.map(f=>new Option(f,f)));fontReady=!!(s.fluidsynth&&s.fonts.length);$('sfRender').disabled=!fontReady;$('exploreGenerate').disabled=!fontReady;$('sfStatus').textContent='FluidSynth: '+(s.fluidsynth?'検出':'未設定')+' / SF2: '+s.fonts.length+'件';}catch(e){$('sfStatus').textContent=e.message;$('sfRender').disabled=true; fontReady=false;$('exploreGenerate').disabled=true;}}
$('sfRefresh').onclick=refreshFonts;
$('midiSave').onclick=()=>safe(()=>download(makeMidi(song,mix,settings()),'soundforge.mid','audio/midi'));
$('ustSave').onclick=()=>safe(()=>download(makeUst(song,trackIndex(),+$('tempo').value,+$('pitch').value,$('ustLanguage').value),'soundforge.ust','text/plain;charset=utf-8'));
$('gmApply').onclick=()=>safe(()=>{const next=JSON.parse(JSON.stringify(song)),t=next.tracks[trackIndex()],raw=$('gmProgram').value;if(raw==='')delete t.program;else{const n=Number(raw);if(!Number.isInteger(n)||n<0||n>127)throw Error('GM番号は0〜127');t.program=n;}commitEdit(validateSong(next));});
async function renderSoundFont(excludeVocals=false){if(!song||busy)return;resetRendered();const epoch=renderEpoch;$('sfRender').disabled=true;$('sfRefresh').disabled=true;$('backingRender').disabled=true;$('sfStatus').textContent='SoundFontでWAV生成中';try{const midi=makeMidi(song,mix,{...settings(),excludeVocals}),res=await fetch('/api/render',{method:'POST',headers:{'Content-Type':'audio/midi','X-SoundFont':encodeURIComponent($('sfFont').value)},body:midi});if(!res.ok)throw Error((await res.json()).error);const blob=await res.blob();if(epoch!==renderEpoch)return;audioUrl=URL.createObjectURL(blob);$('sfAudio').src=audioUrl;$('sfAudio').loop=$('loop').checked;$('sfSave').href=audioUrl;$('sfSave').download='soundforge.wav';$('sfSave').hidden=false;$('sfStatus').textContent='編集中の曲：試聴プレイヤーで再生';$('playHint').textContent='編集中の曲（評価対象外）';$('sfAudio').play().catch(()=>{});}catch(e){$('sfStatus').textContent=e.message;}finally{$('sfRender').disabled=false;$('sfRefresh').disabled=false;$('backingRender').disabled=false;}}
$('sfRender').onclick=()=>renderSoundFont(false);
$('backingRender').onclick=()=>renderSoundFont(true);
$('loop').onchange=()=>$('sfAudio').loop=$('loop').checked;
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
 $('sfAudio').pause();
 const res=await fetch('/api/openutau/project',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 const data=await res.json();if(!res.ok)throw Error(data.error);
 $('ouStatus').textContent='OpenUtau起動を要求しました。先頭から再生してください。';
 }catch(e){$('ouStatus').textContent=e.message;}finally{$('ouOpen').disabled=$('ouTogether').disabled=false;}
}
$('ouOpen').onclick=()=>openProject(false);
$('ouTogether').onclick=()=>openProject(true);
fetch('/api/openutau/status').then(r=>r.json()).then(s=>{$('ouStatus').textContent=s.template?'歌手テンプレート検出済み':'local/openutau_template.ustx を配置してください';}).catch(()=>{});

let study='battle';let candidates=[],candidateIndex=-1,ratings={},blobs=[],batchFont='',busy=false,cancel=false,taste=null,dirty=false,shortlist=false;
try{ratings=JSON.parse(localStorage.getItem('soundforge-explore-ratings')||'{}')||{};}catch{}
const key=s=>JSON.stringify(s.exploration);
function rating(s){const a=ratings[key(s)];return a&&(!a.font||a.font===batchFont)?a:{};}
function updateButtons(){
 for(const b of $('tasteButtons').children)b.setAttribute('aria-pressed',String(+b.dataset.score===taste));
 $('exploreRate').disabled=!taste||!blobs[candidateIndex]||busy;
}
['採用しない','採用候補に残す','ぜひ採用したい'].forEach((label,i)=>{const b=document.createElement('button');b.type='button';b.dataset.score=i+1;b.textContent=label;b.onclick=()=>{taste=i+1;dirty=true;updateButtons();};$('tasteButtons').append(b);});
$('exploreMemo').oninput=()=>dirty=true;
function counts(){const n=candidates.filter(s=>rating(s).taste).length;$('reviewShortlist').disabled=busy||!candidates.some((s,i)=>blobs[i]&&rating(s).taste>=2);$('evalCount').textContent='評価済み '+n+' / '+candidates.length+' 曲';for(let i=0;i<candidates.length;i++)$('exploreSong').options[i].textContent=(i+1)+'曲目 '+(rating(candidates[i]).taste?'✓ 評価済み':'未評価')+(blobs[i]?'':'（音声なし）');return n;}
function confirmDiscard(){return !dirty||confirm('未保存の評価を破棄しますか？');}
function chooseCandidate(i,play=false){
 if(busy||!candidates.length||!confirmDiscard())return;$('studio').open=false;
 request++;candidateIndex=(i+candidates.length)%candidates.length;const s=candidates[candidateIndex];$('exploreSong').value=candidateIndex;
 setSong(JSON.parse(JSON.stringify(s)));$('pitch').value=0;$('pitchValue').value=0;
 $('listenTitle').textContent=(candidateIndex+1)+' / '+candidates.length+' 曲目：'+s.title;$('ratingPurpose').textContent=s.exploration.purpose==='battle'?'この曲を通常戦闘のBGMとして採用したいですか？':'この曲をゲームのメインテーマとして採用したいですか？';$('exploreInfo').textContent=s.bpm+' BPM / '+s.title+' / '+s.exploration.style+' / '+JSON.stringify(s.exploration.parameters);
 const a=rating(s);taste=a.taste??null;$('exploreMemo').value=a.memo??'';dirty=false;
 const blob=blobs[candidateIndex];$('ratingFields').disabled=!blob;$('exploreListen').disabled=!blob;
 if(blob){audioUrl=URL.createObjectURL(blob);$('sfAudio').src=audioUrl;$('sfAudio').loop=$('loop').checked;$('sfSave').href=audioUrl;$('sfSave').download='candidate-'+(candidateIndex+1)+'.wav';$('sfSave').hidden=false;$('playHint').textContent='この音声を聴いて評価してください。';if(play)playCurrent();}
 else $('playHint').textContent='音声未生成。探索を再開始してください。';
 counts();updateButtons();
}
function playCurrent(){const a=$('sfAudio');a.currentTime=0;a.play().catch(()=>{$('playHint').textContent='自動再生できない場合はプレイヤーの▶を押してください。';});}
function lock(value){busy=value;for(const id of ['exploreGenerate','studySet','sfRefresh','sfFont','sfRender','backingRender','ouOpen','ouTogether','explorePrev','exploreNext','exploreSong','exploreListen','exploreReport','reviewShortlist'])$(id).disabled=value;$('exploreCancel').disabled=!value;$('ratingFields').disabled=true;$('exploreGenerate').disabled=value||!fontReady;}
$('exploreGenerate').onclick=async()=>{
 if(busy||!confirmDiscard())return;
 try{
 study=$('studySet').value;const next=study==='battle'?[await loadSong('./songs/steelflash.json')]:study==='direct'?[await loadSong('./songs/beyond-the-dawn.json')]:await Promise.all(Array.from({length:10},(_,i)=>loadSong('./songs/theme-study-'+String(i+1).padStart(2,'0')+'.json')));batchFont=$('sfFont').value;if(!batchFont)throw Error('音源を選択してください');
 dirty=false;shortlist=false;$('reviewShortlist').textContent='採用候補だけ再試聴';resetRendered();candidates=next;blobs=[];candidateIndex=-1;cancel=false;lock(true);
 $('exploreSong').replaceChildren(...candidates.map((s,i)=>new Option(s.title,i)));$('exploreProgress').max=candidates.length;$('exploreProgress').value=0;
 for(let i=0;i<candidates.length&&!cancel;i++){
 $('exploreStatus').textContent='音声生成中 '+(i+1)+' / '+candidates.length;
 const s=candidates[i],m=s.tracks.map(t=>({volume:t.volume??.8,mute:false,solo:false}));
 const res=await fetch('/api/render',{method:'POST',headers:{'Content-Type':'audio/midi','X-SoundFont':encodeURIComponent(batchFont)},body:makeMidi(s,m,{bpm:s.bpm,pitch:0})});
 if(!res.ok)throw Error((await res.json()).error);blobs[i]=await res.blob();$('exploreProgress').value=i+1;
 }
 $('exploreStatus').textContent=cancel?'生成を中止しました。生成済みの曲は評価できます。':'音声生成完了。下で試聴・評価してください。';
 }catch(e){$('exploreStatus').textContent='生成エラー：'+e.message;}finally{lock(false);if(candidates.length)chooseCandidate(Math.max(0,candidates.findIndex((s,i)=>blobs[i]&&!rating(s).taste)),true);else{for(const id of ['explorePrev','exploreNext','exploreSong','exploreListen','exploreReport'])$(id).disabled=true;}}
};
$('exploreCancel').onclick=()=>{cancel=true;$('exploreStatus').textContent='現在の1曲が終了したら中止します。';};
$('exploreSong').onchange=()=>{const i=+$('exploreSong').value;chooseCandidate(i,true);$('exploreSong').value=candidateIndex;};
function move(dir){if(!shortlist){chooseCandidate(candidateIndex+dir,true);return;}for(let j=1;j<=candidates.length;j++){const i=(candidateIndex+dir*j+candidates.length)%candidates.length;if(blobs[i]&&rating(candidates[i]).taste>=2){chooseCandidate(i,true);return;}}}
$('explorePrev').onclick=()=>move(-1);$('exploreNext').onclick=()=>move(1);
$('reviewShortlist').onclick=()=>{if(busy||!confirmDiscard())return;dirty=false;shortlist=!shortlist;$('reviewShortlist').textContent=shortlist?'全候補に戻る':'採用候補だけ再試聴';if(shortlist){const i=candidates.findIndex((s,i)=>blobs[i]&&rating(s).taste>=2);if(i>=0)chooseCandidate(i,true);} };
$('exploreListen').onclick=()=>{if(blobs[candidateIndex])playCurrent();};
$('exploreRate').onclick=()=>{
 if(busy||!taste||!blobs[candidateIndex])return;const s=candidates[candidateIndex];
 ratings[key(s)]={...ratings[key(s)],title:s.title,exploration:s.exploration,font:batchFont,taste,decision:['','reject','candidate','adopt'][taste],purpose:s.exploration.purpose,memo:$('exploreMemo').value};
 dirty=false;try{localStorage.setItem('soundforge-explore-ratings',JSON.stringify(ratings));}catch(e){$('exploreStatus').textContent='ブラウザ保存失敗：評価JSONを出力してください';}
 const n=counts();if(n===candidates.length){$('sfAudio').pause();$('playHint').textContent='全曲評価完了！ 下の評価JSON出力を押してください。';return;}
 for(let j=1;j<=candidates.length;j++){const i=(candidateIndex+j)%candidates.length;if(blobs[i]&&!rating(candidates[i]).taste){chooseCandidate(i,true);return;}}
 $('playHint').textContent='生成済みの曲の評価完了。未生成曲は探索を再開始してください。';
};
$('exploreReport').onclick=()=>download(JSON.stringify({purpose:candidates[0]?.exploration.purpose??'main-theme',round:study==='battle'?'battle-direct-1':study==='direct'?'direct-score-1':1,font:batchFont,candidates:candidates.map(s=>({title:s.title,bpm:s.bpm,exploration:s.exploration,evaluation:rating(s).taste?rating(s):null,song:s}))},null,2),'music-explorer-report.json','application/json');
$('studio').addEventListener('toggle',()=>{if($('studio').open){$('sfAudio').pause();$('ratingFields').disabled=true;$('exploreListen').disabled=true;}});
refreshFonts();preset();
