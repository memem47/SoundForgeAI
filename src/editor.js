import {validateSong,instruments} from './project-manager.js';
export function editSong(song,change){const copy=JSON.parse(JSON.stringify(song));change(copy);return validateSong(copy);}
export function setNote(song,track,index,note){return editSong(song,s=>{const a=s.tracks[track].notes;if(index===-1)a.push(note);else if(a[index])a[index]=note;else throw Error('音符がありません');});}
export function removeNote(song,track,index){return editSong(song,s=>{if(!s.tracks[track].notes[index])throw Error('音符を選択してください');s.tracks[track].notes.splice(index,1);});}
export function setInstrument(song,track,kind){if(!instruments.includes(kind))throw Error('楽器が不正');return editSong(song,s=>{const t=s.tracks[track];t.instrument=kind;if(kind==='vocal')for(const n of t.notes){n.lyric??='あ';n.vowel??='a';}});}
export function addTrack(song,kind){return editSong(song,s=>s.tracks.push({instrument:kind,name:kind,volume:.8,notes:[]}));}
export function rollGeometry(canvas,notes){const hi=Math.max(72,...notes.map(n=>n.note)),lo=Math.min(60,...notes.map(n=>n.note)),end=Math.max(4,Math.ceil(Math.max(0,...notes.map(n=>n.beat+n.length))/4)*4);return {hi,lo,end,L:55,T:22,rh:(canvas.height-22)/(hi-lo+1),cw:(canvas.width-60)/end};}
export function hitNote(canvas,notes,x,y){const g=rollGeometry(canvas,notes);for(let i=notes.length-1;i>=0;i--){const n=notes[i];if(x>=g.L+n.beat*g.cw&&x<=g.L+(n.beat+n.length)*g.cw&&y>=g.T+(g.hi-n.note)*g.rh&&y<g.T+(g.hi-n.note+1)*g.rh)return i;}return -1;}
