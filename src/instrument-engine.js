const noiseCache=new WeakMap();
function noise(ctx){if(!noiseCache.has(ctx)){const b=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),a=b.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;noiseCache.set(ctx,b);}return noiseCache.get(ctx);}
export function instrument(ctx,freq,t,d,output,type='piano',n={}){
 const v=n.velocity??.8,g=ctx.createGain(),sources=[];
 g.connect(output);const env=(peak,attack,decay,sustain)=>{g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(peak*v,t+d*attack);g.gain.exponentialRampToValueAtTime(Math.max(.0002,peak*v*sustain),t+d*decay);g.gain.exponentialRampToValueAtTime(.0001,t+d);};
 const osc=(wave,hz,level=1,detune=0)=>{const o=ctx.createOscillator(),a=ctx.createGain();o.type=wave;o.frequency.value=hz;o.detune.value=detune;a.gain.value=level;o.connect(a).connect(g);o.start(t);o.stop(t+d);sources.push(o);return o;};
 if(type==='drums'){
  if(n.note===36){env(.65,.025,.25,.28);const o=osc('sine',140);o.frequency.setValueAtTime(140,t);o.frequency.exponentialRampToValueAtTime(43,t+d*.7);}
  else{env(n.note===38?.32:.13,.025,.3,.2);const s=ctx.createBufferSource(),f=ctx.createBiquadFilter();s.buffer=noise(ctx);f.type='highpass';f.frequency.value=n.note===38?1200:6500;s.connect(f).connect(g);s.start(t);s.stop(t+d);sources.push(s);if(n.note===38)osc('triangle',170,.25);}
 }else if(type==='bass'){env(.34,.04,.55,.62);osc('triangle',freq);osc('sine',freq,.65);}
 else if(type==='strings'){env(.085,.18,.8,.85);osc('sawtooth',freq,.55,-5);osc('triangle',freq,.8,5);}
 else if(type==='synth'){env(.13,.04,.5,.42);osc('square',freq,.45);osc('triangle',freq,.75);}
 else{env(.22,.025,.36,.25);osc('triangle',freq);osc('sine',freq*2,.25);osc('sine',freq*3,.09);}
 return sources;
}
