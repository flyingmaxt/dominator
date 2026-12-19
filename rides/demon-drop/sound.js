import welcome from './pa/welcome.mp3'
import items from './pa/items.mp3'
import bars from './pa/bars.mp3'
import wait from './pa/wait.mp3'
import exit from './pa/exit.mp3'
import close from './pa/close.mp3'
const clips={welcome,items,bars,wait,exit,close}
// Original synthesized effects. The motor, guide wheels and air noise follow
// car speed and distance from the current camera, in simulation metres.
import {carPose,geo} from './sim.js'
export function soundscape(){
 let ac,master,noise,voices,echo,room,ear,world
 const field=new Map(),active=new Set()
 const sections={hoist:'lift',release:'drop',brake:'drop',reverse:'right',tilt:'right'}
 let audition
 // Copy only the selected interval, with short fades at the edits.
 // No file, URL or audio samples are sent outside this tab.
 async function decode(file){
  start()
  if(!ac||file.size>64*1024*1024)throw Error('Use a clip under 64 MB in a Web Audio browser.')
  return ac.decodeAudioData(await file.arrayBuffer())
 }
 function trim(input,at,length){
  const rate=input.sampleRate,offset=Math.round(at*rate)
  const size=Math.min(input.length-offset,Math.round(length*rate))
  if(!(at>=0&&length<=30&&size>=.05*rate))throw Error('Check start time and choose 0.05 to 30 seconds of audio.')
  const out=ac.createBuffer(1,size,rate),data=out.getChannelData(0)
  for(let c=0;c<input.numberOfChannels;c++){
   const samples=input.getChannelData(c)
   for(let i=0;i<size;i++)data[i]+=samples[offset+i]/input.numberOfChannels
  }
  for(let i=0;i<size;i++)data[i]*=Math.min(1,i/(rate*.006),(size-i-1)/(rate*.02))
  return out
 }
 function preview(buffer){
  audition?.stop();audition=null
  if(!buffer)return
  start()
  audition=ac.createBufferSource();audition.buffer=buffer
  const level=ac.createGain();level.gain.value=.45
  audition.connect(level).connect(ac.destination);audition.start()
 }
 function playClip(k,sim){
  const clip=field.get(k)
  if(!clip)return false
  const src=ac.createBufferSource(),gain=ac.createGain(),filter=ac.createBiquadFilter(),stereo=ac.createStereoPanner()
  src.buffer=clip.buffer
  const sec=sections[k],car=sec&&sim?.cars.find(c=>c.sec===sec)
  const playback={src,gain,filter,stereo,k,sim,car}
  src.connect(filter).connect(gain).connect(stereo).connect(master)
  src.onended=()=>active.delete(playback)
  mix(playback);active.add(playback);src.start()
  return true
 }
 function mix({k,sim,src,gain,filter,stereo,car},rate=1){
  const p=car&&carPose(car),[level,side,muffle]=spatial(...(p?[p.x,p.y]:sources[k]))
  gain.gain.setTargetAtTime(level,ac.currentTime,.025)
  stereo.pan.setTargetAtTime(side,ac.currentTime,.025)
  filter.frequency.value=16000*muffle*muffle
  const powered=car&&car.sec!=='drop'
  const stopped=powered&&(!sim.rideRun||car.sec==='right'&&(sim.blocked('tyre')||sim.blocked('tilt')))
  src.playbackRate.value=stopped?0:rate
 }
 let announcement=null,owner=null,paused=false
 function silence(){
  for(const {src} of active)src.stop()
  active.clear()
  endPA()
 }
 function endPA(){
  if(announcement)announcement.pause()
  announcement=owner=null
 }
 let attenuation=1,cutoff=1,pan=0
 const sources={hoist:[geo.liftX,1],summit:[geo.liftX,geo.top],release:[geo.dropX,geo.top],latch:[geo.dropX,geo.top],
  brake:[geo.brakeFrom,geo.runY],tilt:[geo.tiltTop-geo.tiltRise/2,(geo.runY+geo.lowY)/2],reverse:[geo.runEnd,geo.runY],
  setDown:[geo.landX,geo.lowY],land:[geo.landX,geo.lowY],gate:[12,1],arrive:[12,1],dispatch:[12,1],ratchet:[12,1],unlatch:[12,1]}
 function spatial(x,y,z=0){
  if(!ear)return [1,0,1]
  const dx=x-ear.x,dy=y-ear.y,dz=z-ear.z,distance=Math.hypot(dx,dy,dz)
  const right=ear.right
  const side=(dx*right.x+dy*right.y+dz*right.z)/(1+distance)
  return [(ear.booth?.56:1)/(1+.115*distance),Math.max(-1,Math.min(1,side)),ear.booth?.52:1]
 }
 function start(){
  if(ac){ac.resume();return}
  if(!window.AudioContext)return
  ac=new AudioContext();master=ac.createGain();master.gain.value=.48;master.connect(ac.destination)
  noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate)
  const a=noise.getChannelData(0)
  let seed=395
  for(let i=0;i<a.length;i++)a[i]=((seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648)-1
  echo=ac.createDelay();echo.delayTime.value=.056;room=ac.createGain()
  echo.connect(room).connect(master)
  voices=['triangle','noise','noise','sine','noise','triangle','noise','noise','sine','triangle','sine','sine'].map(type=>{
   const src=source(type),gain=ac.createGain(),filter=ac.createBiquadFilter()
   filter.type='lowpass';filter.frequency.value=460
   const panner=ac.createStereoPanner()
   src.connect(filter).connect(gain).connect(panner).connect(master);panner.connect(echo);gain.gain.value=0;src.start()
   return {src,gain,filter,panner}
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
  filter.frequency.value*=cutoff
  amp.gain.setValueAtTime(volume*attenuation,t);amp.gain.exponentialRampToValueAtTime(.0001,t+time)
  const panner=ac.createStereoPanner();panner.pan.value=pan
  src.connect(filter).connect(amp).connect(panner).connect(master)
  if(attenuation!==1)panner.connect(echo)
  src.start(t);src.stop(t+time+.01)
 }
 function play(k,sim){
  if(k.startsWith('pa:')){
   announcement?.pause()
   owner=sim
   announcement=new Audio(clips[k.slice(3)])
   announcement.volume=.58;paused=false
   announcement.play().catch(()=>{})
   return
  }
  if(!ac)return
  const dropping=world?.cars.find(c=>c.sec==='drop')
  const pos=k==='joint'&&dropping?carPose(dropping):null
  ;[attenuation,pan,cutoff]=pos?spatial(pos.x,pos.y):sources[k]?spatial(...sources[k]):[1,0,1]
  if(playClip(k,sim))return
  // Broad resonances and the double impact are based on the field
  // recording. No sampled waveform or voices from it are bundled.
  if(k==='brake'){
   pulse(1900,.45,.14);pulse(1280,.38,.022,'sine',.1)
   pulse(210,.38,.08,'triangle');pulse(340,.29,.047,'sine',.085)
   return
  }
  if(k==='setDown'){
   for(const [at,v] of [[0,1],[.086,.66]]){
    pulse(1650,.123,.32*v,'noise',at)
    pulse(150,.46,.22*v,'sine',at+.014)
    pulse(296,.19,.09*v,'triangle',at+.018)
   }
   return
  }
  if(k==='land'){pulse(940,.15,.13);pulse(142,.24,.075,'triangle',.027);return}
  if(k==='radio'){pulse(960,.065,.035,'sine');pulse(1850,.095,.026,'noise',.062);return}
  if(k==='padsOff'){pulse(1850,.21,.13);pulse(95,.08,.07,'triangle');return}
  if(k==='joint'){pulse(1400,.042,.07);pulse(105,.07,.048,'triangle',.012);return}
  if(k==='latch'){pulse(2660,.042,.21);pulse(154,.16,.13,'triangle',.038);return}
  if(k==='reverse'){pulse(460,.55,.12);pulse(137,.23,.043,'triangle',.15);return}
  if(k==='release'&&dropping){
   for(const [i,x] of dropping.seats.entries())if(x.p&&x.p.fear>.38){
    const pitch=315+185*x.p.excitement
    pulse(pitch,.82,.027,'triangle',.35+i*.071)
    pulse(pitch*1.29,1.15,.023,'sine',.52+i*.071)
   }
  }
  if(k==='ratchet'){pulse(3600,.034,.08);pulse(690,.026,.02,'triangle');return}
  if(k==='selector'){pulse(3200,.028,.09);pulse(1250,.058,.18,'noise',.042);pulse(240,.052,.04,'triangle',.043);return}
  if(k==='mushroom'){pulse(1450,.075,.22);pulse(165,.095,.09,'triangle');pulse(2100,.038,.11,'noise',.023);return}
  if(k==='button'){pulse(2400,.039,.16);pulse(330,.06,.06,'triangle');return}
  if(k==='alarm'||k==='estop'){for(const t of [0,.28,.56])pulse(810,.22,.13,'square',t);return}
  if(k==='thunder'){pulse(130,3.4,.7);pulse(78,2,.6,'noise',.4);return}
  if(k==='tilt'){pulse(1100,.34,.25);pulse(218,.73,.09,'triangle');pulse(284,.39,.056,'sine',.05);return}
  if(['gate','hoist','summit','reverse','arrive','dispatch','release','start','unlatch'].includes(k)){
   pulse(1080,.11,.28);pulse(98,.31,.13,'triangle');pulse(680,.16,.2,'noise',.075)
   if(k==='release'||k==='unlatch')pulse(2200,.28,.13,'noise',.14)
  }
 }
 function update(s,camera,muted,frozen=false,speed=1){
  const eye=camera.position
  if(announcement){
   if(owner!==s||announcement.ended)endPA()
   else{
    announcement.volume=.68/(1+.095*Math.max(0,Math.hypot(eye.x-12,eye.y-2,eye.z)-6))
    if(muted!==paused){
     if(muted)announcement.pause()
     else announcement.play().catch(()=>{})
     paused=muted
    }
   }
  }
  if(!ac)return
  ear={x:eye.x,y:eye.y,z:eye.z,right:eye.clone().set(1,0,0).applyQuaternion(camera.quaternion),
   booth:Math.abs(eye.x-20.2)<1.6&&Math.abs(eye.z+3.3)<1.25}
  world=s
  const set=(a,v)=>a.setTargetAtTime(v,ac.currentTime,.065)
  set(master.gain,muted?0:.48)
  for(const clip of active){
   const {car,k}=clip
   if(clip.sim!==s||car&&(car.sec!==sections[k]||k==='release'&&car.braking||k==='reverse'&&s.tilt>0||k==='brake'&&car.pickup)){
    clip.src.stop();active.delete(clip);continue
   }
   mix(clip,frozen?0:speed)
  }
  if(muted)return
  set(room.gain,eye.x>5&&eye.x<22&&eye.y<4?.13:.015)
  function tone(i,hz,volume,x,y,pitch=1){
   const {src,gain,filter,panner}=voices[i],[level,stereo,muffle]=spatial(x,y)
   set(src.frequency||filter.frequency,hz*pitch*(src.frequency?1:muffle))
   if(src.playbackRate)set(src.playbackRate,pitch)
   set(gain.gain,level*volume);set(panner.pan,stereo)
  }
  const fast=s.cars.reduce((best,c)=>best.v>c.v?best:c)
  const p=carPose(fast),d=Math.hypot(p.x-eye.x,p.y-eye.y,eye.z)
  // Ignore camera cuts. A receding car has a lower perceived pitch.
  const dt=s.time-(earliest.time??s.time),delta=(d-(earliest.d??d))
  const radial=earliest.car===fast&&dt>0&&Math.abs(delta)<30*dt?delta/dt:0
  Object.assign(earliest,{car:fast,d,time:s.time})
  const pitch=343/(343+radial),v=fast.v
  const custom=k=>active.size>0&&[...active].some(a=>a.k===k)
  const lift=s.cars.find(c=>c.sec==='lift')?.v||s.cradleV
  tone(0,52+lift*20,custom('hoist')?0:.025*lift,geo.liftX,s.cradle)
  tone(1,240+v*22,Math.min(.32,v*.035),p.x,p.y,pitch)
  tone(2,650+v*82,Math.min(.58,(v/23)**2*.55),p.x,p.y,pitch)
  tone(3,48+v*2,Math.min(.08,v*.02),p.x,p.y,pitch)
  const passenger=s.cars.find(c=>c.sec==='right'),q=passenger&&carPose(passenger)
  const moving=s.tilt>0&&s.tilt<1&&s.rideRun&&!s.blocked('tilt')&&(!passenger||!s.blocked('tyre'))
  const stroke=passenger?s.tilt:1-s.tilt
  const force=moving?(.46+.54*Math.cos(stroke*Math.PI*2)**2):0
  // The lowering and raising cylinders, loudest at the ends of the stroke.
  // Keep the empty return audible at a lower level.
  const level=custom('tilt')?0:force*(passenger?1:.48)
  const x=q?.x??geo.tiltTop-geo.tiltRise/2,y=q?.y??(geo.runY+geo.lowY)/2
  tone(4,530+stroke*410,level*.19,x,y)
  tone(9,218+16*stroke,.041*level,x,y)
  tone(10,194+42*stroke,.026*level,x,y)
  tone(11,600+20*stroke,.016*level*Math.max(0,1-Math.abs(stroke-.8)*10),x,y)
  const drive=s.cars.find(c=>c.sec==='right'||c.sec==='drop'&&c.pickup)
  tone(5,92+(drive?.v||0)*29,drive?.v&&s.rideRun?.036:0,geo.runEnd,geo.runY)
  const braking=s.cars.find(c=>c.sec==='drop'&&c.braking&&!c.pickup)
  const load=custom('brake')?0:s.pairs.reduce((sum,p)=>sum+p.contact,0)
  const velocity=braking?.v??0,bx=braking?carPose(braking).x:geo.brakeFrom
  tone(7,480+velocity*86,load*.135*Math.min(1,velocity/6),bx,geo.runY)
  tone(8,710+velocity*19,load*.009*Math.min(1,velocity/3),bx,geo.runY)
  tone(6,850+s.wind*19,.025*(s.wind/20)*(1+eye.y/12)+(s.wet?.065:0),eye.x,eye.y)
 }
 const earliest={}
 return {start,play,update,silence,decode,trim,preview,field}
}
