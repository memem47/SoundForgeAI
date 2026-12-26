import {instrument} from './instrument-engine.js';
import {vocal} from './vocal-engine.js';
import {mixLevels} from './project-manager.js';
export class AudioEngine{
 ctx=null;bus=null;comp=null;sources=[];gains=[];
 async ready(){this.ctx??=new AudioContext();await this.ctx.resume();}
 setMix(mix){if(!this.ctx)return;mixLevels(mix).forEach((v,i)=>this.gains[i]?.gain.setTargetAtTime(v,this.ctx.currentTime,.015));}
 start(tracks,mode,settings,mix){
  this.stop();const c=this.ctx;this.bus=c.createGain();this.bus.gain.value=.55;this.comp=c.createDynamicsCompressor();this.bus.connect(this.comp).connect(c.destination);
  const start=c.currentTime+.08,beat=60/settings.bpm;
  this.gains=tracks.map(()=>{const g=c.createGain();g.gain.value=0;g.connect(this.bus);return g;});this.setMix(mix);
  tracks.forEach((track,i)=>{for(const n of track.notes){const f=440*2**((n.note+(track.instrument==='drums'?0:settings.pitch)-69)/12),t=start+n.beat*beat,d=n.length*beat*.95;
   const kind=track.instrument==='vocal'&&mode==='instrument'?'piano':track.instrument;
   this.sources.push(...(kind==='vocal'?vocal(c,f,t,d,this.gains[i],n,settings):instrument(c,f,t,d,this.gains[i],kind,n)));
  }});return {start,beat};
 }
 stop(){if(!this.ctx)return;const t=this.ctx.currentTime;if(this.bus)this.bus.gain.setTargetAtTime(0,t,.01);for(const s of this.sources){try{s.stop(t+.03);}catch{}}this.sources=[];const bus=this.bus,comp=this.comp;this.bus=null;this.comp=null;this.gains=[];if(bus)setTimeout(()=>{bus.disconnect();comp.disconnect();},100);}
}
