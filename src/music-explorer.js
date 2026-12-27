export const initial={preset:'幻想叙情曲',melody:80,harmony:70,melancholy:85,fantasy:80,speed:null,folk:null,rhythm:null,development:80,count:10};
export function rng(seed){let s=seed>>>0;return ()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296;};}
export function generateBatch(config=initial,seed=271226){
 const random=rng(seed),count=config.count;if(!Number.isInteger(count)||count<1||count>100)throw Error('曲数は1〜100');
 const keys=['melody','harmony','melancholy','fantasy','speed','folk','rhythm','development'];
 for(const k of keys)if(config[k]!==null&&(!Number.isFinite(config[k])||config[k]<0||config[k]>100))throw Error('設定範囲は0〜100');
 const axes={};for(const k of keys){if(config[k]!==null)continue;let a=Array.from({length:count},(_,i)=>Math.floor(100*(i+random())/count));for(let i=a.length-1;i>0;i--){let j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}axes[k]=a;}
 return Array.from({length:count},(_,i)=>{const p={};for(const k of keys)p[k]=config[k]??axes[k][i];return compose(p,Math.floor(random()*4294967296),i+1,seed);});
}
export function compose(p,seed,index,batchSeed){
 const random=rng(seed),pick=a=>a[Math.floor(random()*a.length)],chance=n=>random()*100<n;
 const bpm=Math.round(62+p.speed*.76),root=pick([57,59,60,62,64]),minor=chance(p.melancholy);
 const scale=minor?(chance(p.folk*.7)?[0,2,3,5,7,9,10]:[0,2,3,5,7,8,10]):[0,2,4,5,7,9,11];
 const pitch=d=>root+scale[((d%7)+7)%7]+12*Math.floor(d/7);
 const t=[{instrument:'piano',name:'主旋律',program:pick(p.folk>55?[73,74,75,79,46]:[0,8,11,68,71]),volume:.84,notes:[]},{instrument:'piano',name:'分散和音',program:pick([0,24,46]),volume:.52,notes:[]},{instrument:'strings',name:'和声',program:pick([48,49,50]),volume:.4,notes:[]},{instrument:'bass',name:'低音',program:pick([32,33,42]),volume:.55,notes:[]},{instrument:'synth',name:'対旋律',program:pick([8,10,68,73]),volume:.32,notes:[]}];
 if(p.speed>40||p.rhythm>55)t.push({instrument:'drums',name:'打楽器',volume:.27,notes:[]});
 const add=(i,n,b,l,v)=>t[i].notes.push({note:n,beat:b,length:l,velocity:v});
 const progressions=[[0,5,3,4,0,2,3,4],[0,3,5,2,3,1,4,0],[0,2,5,3,1,3,4,0]];
 const prog=pick(progressions),motif=[0,pick([1,2,4]),pick([2,3,4,5]),pick([0,1,2])];
 const patterns=[[1,1,1,1],[.5,.5,1,2],[1.5,.5,.5,1.5],[.75,.75,.5,1,1],[.5,1,.5,.5,1.5]];
 for(let b=0;b<24;b++){
 const section=Math.floor(b/8),j=b%8,start=b*4;
 const degree=b===23?0:section===1&&chance(p.development)?pick([1,2,3,5,6]):prog[j];
 const chord=[degree,degree+2,degree+4];if(chance(p.harmony))chord.push(degree+6);if(chance(p.fantasy*.35))chord.push(degree+8);
 const harmonic=chord.map(d=>pitch(d));
 let pat=pick(patterns.slice(0,p.rhythm>65?5:p.rhythm>30?3:2));
 if(b%8===7)pat=[1,1,2];
 let offset=0;
 for(let k=0;k<pat.length;k++){
 let d=motif[k%4]+(section===1?2:0)+(j%4===2?2:0);
 if(chance(p.melody*.45))d+=pick([-2,-1,1,2]);
 if(k===0||k===pat.length-1)d=chord.reduce((a,c)=>Math.abs(c-d)<Math.abs(a-d)?c:a,chord[0]);
 if(b===23&&k===pat.length-1)d=0;
 const len=pat[k];add(0,pitch(d)+12,start+offset,len*.94,Math.min(.98,.66+random()*.14+(section===1?.12:0)));offset+=len;
 }
 for(const n of harmonic)add(2,n,start,3.86,section===1?.66:.48);
 add(3,pitch(degree)-12,start,1.9,.72);add(3,pitch(degree+4)-12,start+2,1.85,.55);
 const arp=p.rhythm>55?8:4;
 for(let k=0;k<arp;k++){const d=chord[(k%2?chord.length-1-k%chord.length:k%chord.length+chord.length)%chord.length];add(1,pitch(d),start+k*4/arp,4/arp*.83,.43+random()*.17);}
 if(section===1||chance(p.development*.45)){add(4,pitch(degree+4)+12,start+1,1.35,.48);add(4,pitch(degree+2)+12,start+2.5,1.35,.43);}
 if(t[5]){const step=p.rhythm>65?.5:1;for(let k=0;k<4;k+=step)add(5,42,start+k,.12,.3+random()*.15);add(5,36,start,.18,.63);if(p.speed>55)add(5,38,start+2,.2,.5);}
 }
 for(const tr of t)tr.notes.sort((a,b)=>a.beat-b.beat);
 return {title:'幻想叙情 '+String(index).padStart(2,'0')+' / '+batchSeed,bpm,tracks:t,exploration:{preset:'幻想叙情曲',seed,batchSeed,index,parameters:p,method:'rule-based-v1'}};
}
