export const instruments=['piano','bass','drums','strings','synth','vocal'];
export function validateSong(s){
 if(!s||typeof s.title!=='string'||!Number.isFinite(s.bpm)||s.bpm<50||s.bpm>180||!Array.isArray(s.tracks)||s.tracks.length<1||s.tracks.length>16)throw Error('楽曲形式: 1〜16トラック、50〜180 BPM');
 let count=0;
 for(const t of s.tracks){
  if(!t||!instruments.includes(t.instrument)||!Array.isArray(t.notes)||t.notes.length>2048|| (t.volume!==undefined&&(!Number.isFinite(t.volume)||t.volume<0||t.volume>1)))throw Error('トラック形式が不正');
  if(t.program!==undefined&&(!Number.isInteger(t.program)||t.program<0||t.program>127))throw Error('GM番号が不正');
  count+=t.notes.length;
  for(const n of t.notes){if(!n||!Number.isInteger(n.note)||n.note<24||n.note>96||!Number.isFinite(n.beat)||n.beat<0||!Number.isFinite(n.length)||n.length<.0625||n.beat+n.length>256||(n.velocity!==undefined&&(!Number.isFinite(n.velocity)||n.velocity<=0||n.velocity>1))||(t.instrument==='vocal'&&(typeof n.lyric!=='string'||!['a','i','u','e','o'].includes(n.vowel))))throw Error('音符形式が不正');}
 }
 if(count>4096)throw Error('最大4096音符');
 return s;
}
export async function loadSong(url){const r=await fetch(url);if(!r.ok)throw Error('楽曲読込失敗: '+r.status);return validateSong(await r.json());}
export function mixLevels(mix){const solo=mix.some(m=>m.solo&&!m.mute);return mix.map(m=>m.mute||(solo&&!m.solo)?0:m.volume);}
export function songEnd(tracks){return Math.max(0,...tracks.flatMap(t=>t.notes.map(n=>n.beat+n.length)));}

export function playbackKind(kind,mode){return kind==='vocal'&&mode==='instrument'?'piano':kind;}
