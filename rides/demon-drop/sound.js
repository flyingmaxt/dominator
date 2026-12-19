// Original synthesized effects. The motor, guide wheels and air noise follow
// car speed and distance from the current camera, in simulation metres.
import {carPose,geo} from './sim.js'
export function soundscape(){
 let ac,master,noise,voices
 function start(){
  if(ac){ac.resume();return}
  if(!window.AudioContext)return
  ac=new AudioContext();master=ac.createGain();master.gain.value=.48;master.connect(ac.destination)
  noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate)
  const a=noise.getChannelData(0)
  for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
  voices=['triangle','noise','noise','sine'].map(type=>{
   const src=source(type),gain=ac.createGain(),filter=ac.createBiquadFilter()
   filter.type='lowpass';filter.frequency.value=460
   src.connect(filter).connect(gain).connect(master);gain.gain.value=0;src.start()
   return {src,gain,filter}
  })
 }
 function source(type){
  if(type==='noise'){const src=ac.createBufferSource();src.buffer=noise;src.loop=true;return src}
  const src=ac.createOscillator();src.type=type;return src
 }
 function pulse(hz,time,volume,type='noise',delay=0){
  const t=ac.currentTime+delay,src=source(type),amp=ac.createGain(),filter=ac.createBiquadFilter()
  filter.type='lowpass';filter.frequency.value=hz
  if(src.frequency)src.frequency.value=hz
  amp.gain.setValueAtTime(volume,t);amp.gain.exponentialRampToValueAtTime(.0001,t+time)
  src.connect(filter).connect(amp).connect(master);src.start(t);src.stop(t+time+.01)
 }
 function play(k){
  if(!ac)return
  if(k==='ratchet'){pulse(3600,.034,.08);pulse(690,.026,.02,'triangle');return}
  if(k==='selector'){pulse(3200,.028,.09);pulse(1250,.058,.18,'noise',.042);pulse(240,.052,.04,'triangle',.043);return}
  if(k==='mushroom'){pulse(1450,.075,.22);pulse(165,.095,.09,'triangle');pulse(2100,.038,.11,'noise',.023);return}
  if(k==='button'){pulse(2400,.039,.16);pulse(330,.06,.06,'triangle');return}
  if(k==='brake'){pulse(1900,1.9,.21);pulse(1280,.66,.022,'sine',.1);return}
  if(k==='alarm'||k==='estop'){for(const t of [0,.28,.56])pulse(810,.22,.13,'square',t);return}
  if(k==='thunder'){pulse(130,3.4,.7);pulse(78,2,.6,'noise',.4);return}
  if(k==='tilt'){pulse(210,2.6,.1,'noise');pulse(62,.6,.16,'triangle',2.4);return}
  if(['gate','hoist','summit','reverse','arrive','dispatch','release','start','unlatch'].includes(k)){
   pulse(1080,.11,.28);pulse(98,.31,.13,'triangle');pulse(680,.16,.2,'noise',.075)
   if(k==='release'||k==='unlatch')pulse(2200,.28,.13,'noise',.14)
  }
 }
 function update(s,eye,muted){
  if(!ac)return
  const set=(a,v)=>a.setTargetAtTime(v,ac.currentTime,.065)
  set(master.gain,muted?0:.48)
  if(muted)return
  let wheels=0,wind=0,lift=0,travel=0
  for(const c of s.cars){
   const p=carPose(c),vol=1/(1+.085*Math.hypot(p.x-eye.x,p.y-eye.y,eye.z))
   wheels+=Math.min(1,c.v/3)*vol;wind+=Math.pow(c.v/23,2)*vol
   if(c.sec==='lift')lift=c.v*vol
   travel=Math.max(travel,c.v)
  }
  const tone=(i,hz,g)=>{const {src,gain,filter}=voices[i];set(src.frequency||filter.frequency,hz);set(gain.gain,g)}
  tone(0,52+lift*20,.025*lift);tone(1,240+travel*19,Math.min(.42,wheels*.17))
  tone(2,650+wind*2100,.52*wind);tone(3,45+travel*2,.046*wheels)
 }
 return {start,play,update}
}
