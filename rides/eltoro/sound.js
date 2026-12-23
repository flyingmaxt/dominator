// El Toro's sounds: clips of the ride itself, cut from one of the player's
// front-row videos (the times are in REALISM.md) with the rumble of the
// camera's housing turned down, placed where each comes from, quieter with
// distance from the camera and panned to its side.
//
// Loops: standing on the waiting brake, the drive tires with their motors'
// whine, the train on the cable, the train at speed. One-shots: the station
// brakes letting go and the tires taking the train out, the tires of the lift
// foot and the catch car's hook, the drop, the brakes at the end of the course,
// and the next train coming in. What the video does not have is synthesized
// below: buttons and keys, the gates, the lap bars' release and their clicks,
// belts, the winch in its house.
import {at,carS,marks,crestS,liftFoot,P,CARS,speeds,L} from './track.js'
import {station} from './platform.js'
import room from './audio/room.mp3'
import lift from './audio/lift.mp3'
import roar from './audio/roar.mp3'
import tires from './audio/tires.mp3'
import depart from './audio/depart.mp3'
import catching from './audio/catch.mp3'
import drop from './audio/drop.mp3'
import brakes from './audio/brakes.mp3'
import arrive from './audio/arrive.mp3'
const clips={room,lift,roar,tires,depart,catch:catching,drop,brakes,arrive}
const looped={room:.7,lift:.8,roar:.9,tires:.45}
const winchTop=6.15                      // m/s, the cable at full speed

export function soundscape(winch){
 let ctx,master,noise,sim,cam,volume=.7,motor=null,cable=null,dropped=null,footed=null,braked=null
 const loops={},buffers={},playing=new Set()
 function start(){
  if(ctx){ctx.resume();return}
  const AC=globalThis.AudioContext||globalThis.webkitAudioContext;if(!AC)return
  ctx=new AC();master=ctx.createGain();master.gain.value=volume
  // Several clips at once stay clear of clipping.
  const comp=ctx.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=5;comp.attack.value=.004;comp.release.value=.2
  master.connect(comp).connect(ctx.destination)
  noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
  const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1
  for(const [name,url] of Object.entries(clips)){
   const data=Uint8Array.from(atob(url.split(',')[1]),c=>c.charCodeAt(0))
   ctx.decodeAudioData(data.buffer).then(buf=>{if(looped[name])addLoop(name,seamless(buf,looped[name]));else buffers[name]=buf}).catch(()=>{})
  }
  // The winch: two motors and their gears; and the cable over its sheaves.
  {const o=ctx.createOscillator(),o2=ctx.createOscillator(),f=ctx.createBiquadFilter(),h=ctx.createGain();o.type='sawtooth';o2.type='triangle';f.type='lowpass';f.frequency.value=700;h.gain.value=.35;motor={...out(),o,o2};o.connect(f);o2.connect(h).connect(f);f.connect(motor.g);o.start();o2.start()}
  {const n=ctx.createBufferSource(),f=ctx.createBiquadFilter();n.buffer=noise;n.loop=true;f.type='bandpass';f.Q.value=2.2;f.frequency.value=900;cable={...out(),f};n.connect(f).connect(cable.g);n.start()}
 }
 function out(){
  const g=ctx.createGain(),p=ctx.createStereoPanner?.();g.gain.value=0
  if(p)g.connect(p).connect(master);else g.connect(master)
  return {g,p}
 }
 // The clip's end is faded over its start, so it repeats without a seam.
 function seamless(buf,fade){
  const sr=buf.sampleRate,a=buf.getChannelData(0)
  // MP3 pads both ends with silence.
  let i0=0,i1=a.length-1;while(i0<sr*.12&&Math.abs(a[i0])<.004)i0++;while(i1>a.length-sr*.12&&Math.abs(a[i1])<.004)i1--
  const m=Math.floor(fade*sr),n=i1-i0-m,o=ctx.createBuffer(1,n,sr),b=o.getChannelData(0)
  for(let i=0;i<n;i++){b[i]=a[i0+i];if(i<m){const k=i/m*Math.PI/2;b[i]=a[i0+i]*Math.sin(k)+a[i0+n+i]*Math.cos(k)}}
  return o
 }
 function addLoop(name,buf){const src=ctx.createBufferSource();src.buffer=buf;src.loop=true;const o=out();src.connect(o.g);src.start(0,Math.random()*buf.duration);loops[name]={...o,src}}
 const ease=(param,v,tc=.08)=>param.setTargetAtTime(v,ctx.currentTime,tc)
 // How loud a source at a point sounds from the camera, and from which side.
 function near(q,ref=10){if(!cam)return .5;const p=cam.position,d=Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z);return 1/(1+(d/ref)**2)}
 function side(q){
  if(!cam)return 0
  const e=cam.matrixWorld.elements,p=cam.position,x=q.x-p.x,y=q.y-p.y,z=q.z-p.z,d=Math.hypot(x,y,z)
  return .65*(x*e[0]+y*e[1]+z*e[2])/(d+1.5)
 }
 function loop(name,v,q,rate=1){const l=loops[name];if(!l)return;ease(l.g.gain,v,.1);ease(l.src.playbackRate,rate,.12);if(q&&l.p)ease(l.p.pan,side(q),.1)}
 // Play a clip from where() (a point, or a function that follows the train).
 function play(name,vol,where,{ref=10,offset=0,rate=1,key=name}={}){
  const buf=buffers[name];if(!buf||offset>=buf.duration)return
  for(const c of playing)if(c.key===key)stop(c)
  const src=ctx.createBufferSource();src.buffer=buf;src.playbackRate.value=rate
  const o=out(),c={...o,src,key,vol,ref,where:typeof where==='function'?where:()=>where}
  const q=c.where();o.g.gain.value=vol*near(q,ref);if(o.p)o.p.pan.value=side(q)
  src.connect(o.g);src.onended=()=>playing.delete(c);src.start(ctx.currentTime,offset);playing.add(c)
 }
 function stop(c,tc=.05){if(!playing.delete(c))return;c.g.gain.cancelScheduledValues(ctx.currentTime);ease(c.g.gain,0,tc);c.src.stop(ctx.currentTime+tc*5)}
 function burst({freq=1200,q=1.2,dur=.25,vol=.4,type='bandpass',attack=.004,at=0}){
  const when=ctx.currentTime+at,src=ctx.createBufferSource();src.buffer=noise
  const f=ctx.createBiquadFilter();f.type=type;f.frequency.value=freq;f.Q.value=q
  const g=ctx.createGain();g.gain.setValueAtTime(0,when);g.gain.linearRampToValueAtTime(vol,when+attack);g.gain.exponentialRampToValueAtTime(.0001,when+dur)
  src.connect(f).connect(g).connect(master);src.start(when,Math.random()*1.5,dur+.05)
 }
 function tone({freq=440,dur=.2,vol=.2,type='sine',at=0}){
  const when=ctx.currentTime+at,o=ctx.createOscillator();o.type=type;o.frequency.setValueAtTime(freq,when)
  const g=ctx.createGain();g.gain.setValueAtTime(0,when);g.gain.linearRampToValueAtTime(vol,when+.006);g.gain.exponentialRampToValueAtTime(.0001,when+dur)
  o.connect(g).connect(master);o.start(when);o.stop(when+dur+.05)
 }
 const deck={x:0,y:P+1,z:0},desk={x:station.console.x,y:P+1.2,z:station.console.z},speaker={x:-1,y:P+3.6,z:1}
 const point=s=>{const p=at(s);return {x:p.x,y:p.y+.8,z:p.z||0}}
 // Where a train is heard from: its car nearest the camera.
 const follow=t=>()=>{
  let best=null,d=1e9
  for(let i=0;i<CARS;i+=2){const q=point(carS(t.s)[i]),e=cam?Math.hypot(q.x-cam.position.x,q.y-cam.position.y,q.z-cam.position.z):0;if(e<d){d=e;best=q}}
  return best
 }
 const air=(v,at=0)=>{burst({freq:3600,q:.5,dur:.42,attack:.008,vol:.5*v,at});burst({freq:300,q:1,dur:.09,vol:.3*v,at})}
 function oneShots(s,events){
  let teeth=0
  const find=(...ph)=>s.trains.find(t=>ph.includes(t.phase))
  for(const e of events){
   if(e==='dispatch'){const t=find('depart');if(t)play('depart',1.5,follow(t),{ref:13})}
   if(e==='advance'){const t=find('advance');if(t)play('arrive',1.4,follow(t),{ref:13})}
   if(e==='arrive')air(near(deck,9))
   if(e==='brakeClose'){const t=find('waitHold','brakeHold','entrance');if(t)air(.8*near(follow(t)(),12))}
   if(e==='brakeOpen'||e==='trim'){const q=e==='trim'?point(L-60):point(marks.brake);air(.8*near(q,14))}
   if(e==='halt'){for(const c of playing)if(['depart','arrive'].includes(c.key))stop(c,.15);air(1.1*near(deck,14));air(.6*near(deck,14),.18)}
   if(e==='catchHome'){const v=near(point(liftFoot),12);tone({freq:120,dur:.12,vol:.3*v,type:'triangle'});burst({freq:900,q:1.4,dur:.09,vol:.4*v})}
   // The gates in front of the rows, on their air cylinders.
   if(e==='gate'||e==='gatesOpen'||e==='gatesShut'){const v=near({x:0,y:P+1,z:station.gateZ},8);burst({freq:2700,q:.7,dur:.35,attack:.02,vol:.28*v});burst({freq:520,q:1.3,dur:.08,vol:.35*v,at:.45})}
   // The lap bars let go: the valves, then the bars coming up on their springs.
   if(e==='unlock'){const v=near(deck,11);burst({freq:2100,q:.8,dur:.3,attack:.02,vol:.28*v});for(let i=0;i<7;i++)burst({freq:700+Math.random()*500,q:2,dur:.05,vol:.16*v,at:.15+Math.random()*.35})}
   if(e==='lock'){const v=near(deck,11);burst({freq:1500,q:1.4,dur:.09,vol:.25*v});tone({freq:160,dur:.07,vol:.12*v,type:'triangle'})}
   if(e==='click'&&teeth++<4){const v=near(deck,6);burst({freq:1500+Math.random()*500,q:4,dur:.02,vol:.18*v,at:Math.random()*.03})}
   if(e==='tug'||e==='check'){const v=near(deck,5);burst({freq:340,q:.7,dur:.12,attack:.02,vol:.22*v});burst({freq:300,q:.7,dur:.12,attack:.02,vol:.16*v,at:.24})}
   if(e==='belt'){const v=near(deck,5);burst({freq:3400,q:3,dur:.035,vol:.3*v});burst({freq:900,q:.8,dur:.12,vol:.12*v,at:.06})}
   if(e==='button'){const v=near(desk,3);burst({freq:2200,q:3,dur:.025,vol:.3*v});burst({freq:1500,q:3,dur:.025,vol:.2*v,at:.06})}
   if(e==='keyTurn'){const v=near(desk,3);burst({freq:1300,q:2,dur:.03,vol:.34*v});tone({freq:240,dur:.04,vol:.14*v,type:'triangle'})}
   if(e==='enable'){const v=near({x:-9.5,y:P+1,z:2.2},6);burst({freq:2000,q:3,dur:.025,vol:.25*v})}
   if(e==='rideStart'){for(let i=0;i<2;i++)tone({freq:740,dur:.5,vol:.13*near(speaker,18),type:'square',at:i*.75})}
   if(e==='deny')tone({freq:330,dur:.35,vol:.16*near(desk,4),type:'square'})
   if(e==='alarm')for(let i=0;i<3;i++)tone({freq:880,dur:.14,vol:.12*near(desk,4),type:'square',at:i*.25})
   if(e==='pa'){const v=Math.max(near(speaker,16),near(desk,5));burst({freq:1100,q:.8,dur:.09,vol:.25*v});tone({freq:610,dur:.12,vol:.06*v,at:.05})}
   // The phone: somebody else speaks.
   if(e==='radio'&&s.radio[0]?.from!=='Booth'){const v=near(desk,3);for(const at of [0,.09,.18,.27])tone({freq:at%.18?1180:940,dur:.08,vol:.1*v,type:'triangle',at})}
  }
 }
 return {
  start,
  update(s,{quiet,camera,events=[],volume:vol=.7}={}){
   if(!ctx)return
   volume=vol;cam=camera;ease(master.gain,quiet?0:volume,.03)
   if(sim!==s||quiet)for(const c of playing)stop(c)
   sim=s;if(quiet)return
   for(const c of playing){const q=c.where();ease(c.g.gain,c.vol*near(q,c.ref),.05);if(c.p)ease(c.p.pan,side(q),.05)}
   loop('room',.8*near({x:0,y:P+1.5,z:0},14)+.04,{x:0,y:P+2,z:-5})
   // On the cable: from the hook to over the top.
   const up=s.trains.find(t=>t.phase==='lift'&&t.v>.05),uq=up&&follow(up)()
   loop('lift',up?1.5*near(uq,15)*Math.min(1,up.v/2):0,uq,up?.72+.28*Math.min(1.1,up.v/winchTop):1)
   // The winch and the cable run with the catch car, up and back.
   const c=Math.abs(s.catch.v),k=Math.min(1,c/winchTop),wq=winch??point(liftFoot+8)
   ease(motor.g.gain,c>.03?(.16+.22*k)*near(wq,9):0,.12);ease(motor.o.frequency,28+70*k,.1);ease(motor.o2.frequency,170+640*k,.1);if(motor.p)ease(motor.p.pan,side(wq),.1)
   const cq=[liftFoot+4,(liftFoot+crestS)/2,crestS-6].map(point).sort((a,b)=>near(b,8)-near(a,8))[0]
   ease(cable.g.gain,c>.03?.3*k*near(cq,8):0,.12);ease(cable.f.frequency,500+900*k,.1);if(cable.p)ease(cable.p.pan,side(cq),.1)
   for(const t of s.trains){
    const f=carS(t.s)[0],id=t.id+':'+t.dispatchedAt
    // The tires of the lift foot, then the hook: 5.8 s into the clip.
    if(t.phase==='entrance'&&t.v>2&&t.s>liftFoot-22&&footed!==id){footed=id;play('catch',1.4,follow(t),{ref:13})}
    if(t.phase==='main'&&t.v>8&&f>crestS+30&&f<crestS+110&&dropped!==id){dropped=id;play('drop',1.8,follow(t),{ref:34})}
   }
   const fast=s.trains.find(t=>t.phase==='main'&&t.v>2.5),fq=fast&&follow(fast)()
   loop('roar',fast?2*near(fq,30)*Math.min(1,(fast.v/20)**1.4):0,fq,fast?.7+Math.min(.45,fast.v/60):1)
   const braking=s.trains.find(t=>t.phase==='brake'&&t.v>3)
   if(braking&&braked!==braking.id){braked=braking.id;play('brakes',1.6,follow(braking),{ref:18})}
   if(!braking&&!s.trains.some(t=>t.phase==='brake'))braked=null
   // Drive tires moving a train along, their motors higher the faster.
   const slow=s.trains.find(t=>['depart','entrance','roll','advance'].includes(t.phase)&&t.v>.08&&![...playing].some(c=>c.key==='depart'&&t.phase==='depart'))
   const sq=slow&&follow(slow)()
   loop('tires',slow?1.25*near(sq,11)*Math.min(1,slow.v/.8):0,sq,slow?.62+Math.min(.5,slow.v/7):1)
   oneShots(s,events)
  }
 }
}
