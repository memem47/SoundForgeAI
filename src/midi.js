// Standard MIDI file, format 0, 480 ticks per quarter note.
const ascii=s=>Array.from(s,c=>c.charCodeAt(0));
const be=(n,k)=>Array.from({length:k},(_,i)=>(n>>>((k-i-1)*8))&255);
export function vlq(n){const a=[n&127];while((n>>=7)>0)a.unshift((n&127)|128);return a;}
const programs={piano:0,bass:33,strings:48,synth:81,vocal:0};
export function makeMidi(song,mix,settings={}) {
 const bpm=settings.bpm??song.bpm,pitch=settings.pitch??0,tempo=Math.round(60000000/bpm);
 const events=[{tick:0,order:0,data:[255,81,3,...be(tempo,3)]}];
 const solo=mix.some(m=>m.solo&&!m.mute);let ch=0;
 song.tracks.forEach((t,i)=>{
 const m=mix[i];if(settings.excludeVocals&&t.instrument==='vocal')return;if(m.mute||(solo&&!m.solo)||!m.volume||!t.notes.length)return;
 let channel;if(t.instrument==='drums')channel=9;else{if(ch===9)ch++;if(ch>15)throw Error('MIDI: 最大15の旋律トラック');channel=ch++;}
 const prog=t.program??programs[t.instrument]??0;
 if(channel!==9)events.push({tick:0,order:0,data:[192|channel,prog]});
 // Use per-note velocity scaling, including for shared percussion channel.
 for(const n of t.notes){const key=Math.max(0,Math.min(127,n.note+(channel===9?0:pitch)));
 const tick=Math.round(n.beat*480),end=Math.max(tick+1,Math.round((n.beat+n.length*.95)*480));
 const vel=Math.max(1,Math.min(127,Math.round(127*(n.velocity??.8)*m.volume)));
 events.push({tick,order:2,data:[144|channel,key,vel]},{tick:end,order:1,data:[128|channel,key,0]});
 }});
 events.sort((a,b)=>a.tick-b.tick||a.order-b.order);
 const data=[];let last=0;for(const e of events){data.push(...vlq(e.tick-last),...e.data);last=e.tick;}
 const end=Math.max(last,Math.round(480*Math.max(0,...song.tracks.flatMap(t=>t.notes.map(n=>n.beat+n.length)))));
 data.push(...vlq(end-last),255,47,0);
 return new Uint8Array([...ascii('MThd'),...be(6,4),0,0,0,1,1,224,...ascii('MTrk'),...be(data.length,4),...data]);
}
export function normalizeUstLyric(value,language='auto'){
 const s=String(value).replace(/[\r\n]/g,' ');
 return language==='en'?s:s.replace(/[\u30a1-\u30f6]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60));
}
export function makeUst(song,index,bpm=song.bpm,pitch=0,language='auto'){
 const t=song.tracks[index];if(t?.instrument!=='vocal'||!t.notes.length)throw Error('歌声トラックを選択してください');
 const a=['[#VERSION]','UST Version1.2','Charset=UTF-8','[#SETTING]','Tempo='+bpm,'Tracks=1'];let pos=0,k=0;
 const add=(len,lyric,note)=>a.push('[#'+String(k++).padStart(4,'0')+']','Length='+len,'Lyric='+lyric,'NoteNum='+note,'Intensity=100');
 for(const n of [...t.notes].sort((a,b)=>a.beat-b.beat)){const start=Math.round(n.beat*480),end=Math.round((n.beat+n.length)*480);if(start<pos)throw Error('UST: 重複する歌唱音符は分離してください');if(start>pos)add(start-pos,'R',60);add(Math.max(1,end-start),normalizeUstLyric(n.lyric,language==='auto'?(t.language??song.language??'auto'):language),Math.max(0,Math.min(127,n.note+pitch)));pos=end;}
 return a.concat('[#TRACKEND]','').join('\r\n');
}
