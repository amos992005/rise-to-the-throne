const STORAGE_KEY='rise-audio-settings';
export class Soundscape {
  constructor(){this.ctx=null;this.master=null;this.ambient=null;this.muted=this.read().muted??false;this.started=false;}
  read(){try{return JSON.parse(localStorage.getItem(STORAGE_KEY))||{};}catch{return {};}}
  save(){try{localStorage.setItem(STORAGE_KEY,JSON.stringify({muted:this.muted}));}catch{}}
  async ensure(){if(this.ctx)return this.ctx;const Context=globalThis.AudioContext||globalThis.webkitAudioContext;if(!Context)return null;try{this.ctx=new Context();this.master=this.ctx.createGain();this.master.gain.value=this.muted?0:.65;this.master.connect(this.ctx.destination);this.startAmbient();await this.ctx.resume();return this.ctx;}catch{return null;}}
  startAmbient(){if(!this.ctx||this.started)return;this.started=true;const ctx=this.ctx;const windBuffer=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate),data=windBuffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*.18;const wind=ctx.createBufferSource();wind.buffer=windBuffer;wind.loop=true;const low=ctx.createBiquadFilter();low.type='lowpass';low.frequency.value=310;const windGain=ctx.createGain();windGain.gain.value=.08;wind.connect(low).connect(windGain).connect(this.master);wind.start();this.wind=wind;
    const strings=ctx.createGain();strings.gain.value=.025;strings.connect(this.master);[110,164.81,220].forEach((freq,index)=>{const osc=ctx.createOscillator(),filter=ctx.createBiquadFilter();osc.type=index===1?'triangle':'sine';osc.frequency.value=freq;filter.type='lowpass';filter.frequency.value=800;osc.connect(filter).connect(strings);osc.start();});
  }
  async toggle(){await this.ensure();this.muted=!this.muted;this.save();if(this.master){this.master.gain.cancelScheduledValues(this.ctx.currentTime);this.master.gain.setTargetAtTime(this.muted?0:.65,this.ctx.currentTime,.08);}return this.muted;}
  async setMuted(value){await this.ensure();this.muted=Boolean(value);this.save();if(this.master)this.master.gain.setTargetAtTime(this.muted?0:.65,this.ctx.currentTime,.08);}
  async play(kind='coin'){const ctx=await this.ensure();if(!ctx||this.muted)return;const now=ctx.currentTime;const tone=(frequency,duration,wave='sine',gain=.16,slide=0)=>{const osc=ctx.createOscillator(),vol=ctx.createGain();osc.type=wave;osc.frequency.setValueAtTime(frequency,now);if(slide)osc.frequency.exponentialRampToValueAtTime(Math.max(30,frequency+slide),now+duration);vol.gain.setValueAtTime(.0001,now);vol.gain.exponentialRampToValueAtTime(gain,now+.015);vol.gain.exponentialRampToValueAtTime(.0001,now+duration);osc.connect(vol).connect(this.master);osc.start(now);osc.stop(now+duration+.03);};
    if(kind==='sword'){tone(620,.16,'triangle',.18,-360);tone(940,.08,'square',.06,-500);}
    else if(kind==='horn'){tone(220,.48,'sawtooth',.1,95);tone(330,.55,'triangle',.06,40);}
    else if(kind==='thunder'){tone(80,.65,'sawtooth',.2,-45);tone(52,.9,'sine',.13,-20);}
    else if(kind==='coin'){tone(880,.24,'sine',.13,450);tone(1320,.18,'triangle',.07,180);}
    else tone(440,.18,'triangle',.1,-120);
  }
  dispose(){try{this.wind?.stop();this.ctx?.close();}catch{}}
}
