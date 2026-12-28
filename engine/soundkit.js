// Sounds made on the spot, placed in the world: quieter with distance from
// the camera and panned to their side. A ride's own sound file says what makes
// which noise where; here is what it makes them with.
//
// burst, tone: one short sound. hiss, hum: one that goes on, whose loudness,
// pitch and place are set every picture.
import {toSpeakers} from './limiter.js'
export function soundKit(){
 let ctx=null,master=null,noise=null,cam=null
 const ease=(param,v,tc=.08)=>param.setTargetAtTime(v,ctx.currentTime,tc)
 const kit={
  // From a click or key: browsers let nothing sound before. True the first time.
  start(){
   if(ctx){ctx.resume();return false}
   const AC=globalThis.AudioContext||globalThis.webkitAudioContext;if(!AC)return false
   ctx=new AC();master=ctx.createGain();master.gain.value=0;toSpeakers(ctx,master)
   noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
   const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1
   return true
  },
  get on(){return !!ctx},
  listen(camera,volume){cam=camera;ease(master.gain,volume,.03)},
  near(q,ref=10){if(!cam)return .5;const p=cam.position,d=Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z);return 1/(1+(d/ref)**2)},
  side(q){
   if(!cam)return 0
   const e=cam.matrixWorld.elements,p=cam.position,x=q.x-p.x,y=q.y-p.y,z=q.z-p.z,d=Math.hypot(x,y,z)
   return .65*(x*e[0]+y*e[1]+z*e[2])/(d+1.5)
  },
  burst({freq=1200,to,q=1.2,dur=.25,vol=.4,type='bandpass',attack=.004,at=0,where}){
   if(vol<.0006)return
   const when=ctx.currentTime+at,src=ctx.createBufferSource();src.buffer=noise
   const f=ctx.createBiquadFilter();f.type=type;f.frequency.setValueAtTime(freq,when);if(to)f.frequency.exponentialRampToValueAtTime(to,when+dur);f.Q.value=q
   const g=ctx.createGain();g.gain.setValueAtTime(0,when);g.gain.linearRampToValueAtTime(vol,when+attack);g.gain.exponentialRampToValueAtTime(.0001,when+Math.max(dur,attack+.01))
   src.connect(f).connect(g);place(g,where);src.start(when,Math.random()*2.5,dur+.05)
  },
  tone({freq=440,to,dur=.2,vol=.2,type='sine',attack=.006,at=0,where}){
   if(vol<.0006)return
   const when=ctx.currentTime+at,o=ctx.createOscillator();o.type=type;o.frequency.setValueAtTime(freq,when);if(to)o.frequency.exponentialRampToValueAtTime(to,when+dur)
   const g=ctx.createGain();g.gain.setValueAtTime(0,when);g.gain.linearRampToValueAtTime(vol,when+attack);g.gain.exponentialRampToValueAtTime(.0001,when+dur)
   o.connect(g);place(g,where);o.start(when);o.stop(when+dur+.05)
  },
  hiss({type='bandpass',q=1}={}){
   const n=ctx.createBufferSource(),f=ctx.createBiquadFilter();n.buffer=noise;n.loop=true;f.type=type;f.Q.value=q;n.connect(f)
   n.start(0,Math.random()*2);return voice(f,f.frequency)
  },
  // Partials: [how many times the pitch, how loud] each; cut: the lowpass, in
  // times the pitch.
  hum(parts,{type='sawtooth',cut=6}={}){
   const f=ctx.createBiquadFilter(),os=parts.map(([k,v])=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;g.gain.value=v;o.connect(g).connect(f);o.start();return [o,k]});f.type='lowpass'
   return voice(f,{setTargetAtTime(v,t,tc){for(const [o,k] of os)o.frequency.setTargetAtTime(v*k,t,tc);f.frequency.setTargetAtTime(v*cut,t,tc)}})
  }
 }
 function place(node,where){
  const p=where&&ctx.createStereoPanner?.();if(p){p.pan.value=kit.side(where);node.connect(p).connect(master)}else node.connect(master)
 }
 function voice(from,pitch){
  const g=ctx.createGain(),p=ctx.createStereoPanner?.();g.gain.value=0;from.connect(g);if(p)g.connect(p).connect(master);else g.connect(master)
  return (vol,freq,where,tc=.08)=>{ease(g.gain,vol,tc);if(freq)ease(pitch,freq,tc);if(p&&where)ease(p.pan,kit.side(where),tc)}
 }
 return kit
}
