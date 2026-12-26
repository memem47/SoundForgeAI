import {songEnd} from './project-manager.js';
export class Sequencer{
 constructor(engine,draw,done){Object.assign(this,{engine,draw,done});}
 token=0;frame=0;
 stop(){this.token++;cancelAnimationFrame(this.frame);this.engine.stop();this.draw(-1);}
 async play(tracks,mode,settings,mix,loop){this.stop();const token=this.token;await this.engine.ready();if(token!==this.token)return;const end=songEnd(tracks);
 const run=()=>{const {start,beat}=this.engine.start(tracks,mode,settings,mix);const tick=()=>{if(token!==this.token)return;const p=(this.engine.ctx.currentTime-start)/beat;if(p>=end){if(loop())run();else{this.stop();this.done();}return;}this.draw(Math.max(0,p));this.frame=requestAnimationFrame(tick);};tick();};run();}
}
