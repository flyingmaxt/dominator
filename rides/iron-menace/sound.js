// Iron Menace's sounds: clips of the ride itself, cut from the player's two
// front-row videos (the times are in REALISM.md), placed where each one
// comes from, quieter with distance from the camera and panned to its side.
//
// Loops: the station (no voices in it), the lift heard from the train and
// from the station, the crest, the train at speed and the drive tires
// creeping a train along. One-shots: the "Attention please" announcement as
// the air gates open, the dispatch sequence in one piece (the noise as the
// floor lets go, then the front gate creaking open), the train leaving, the
// chain taking it, the drop, the brake run, the clamps, the next train
// rolling in and the front gate shutting. The restraints are hydraulic (the
// player): locking, unlocking and lowering them make no sound. What the
// videos do not have is synthesised below: buttons, buzzer and alarm, the air
// gates, an attendant's hands on a vest and a belt, and the transfer track.
import {lipS,at,carS,marks,zones,joints,speeds,P} from './track.js'
import {transferTravel,storeTravel} from './equipment.js'
import {station} from './platform.js'
import {room as plant} from './power.js'
import {points as lockPoints} from './lockout.js'
import room from './audio/room.mp3'
import lift from './audio/lift.mp3'
import climb from './audio/climb.mp3'
import roar from './audio/roar.mp3'
import crest from './audio/crest.mp3'
import creep from './audio/creep.mp3'
import sequence from './audio/sequence.mp3'
import depart from './audio/depart.mp3'
import arrive from './audio/arrive.mp3'
import gate from './audio/gate.mp3'
import attention from './audio/attention.mp3'
import set from './audio/set.mp3'
import catching from './audio/catch.mp3'
import drop from './audio/drop.mp3'
import brakes from './audio/brakes.mp3'
import clamp from './audio/clamp.mp3'
const clips={room,lift,climb,roar,crest,creep,sequence,depart,arrive,gate,attention,set,catch:catching,drop,brakes,clamp}
const looped={room:.8,lift:.6,climb:.5,roar:.6,crest:.5,creep:.35}

export function soundscape(){
 let ctx,master,noise,sim,cam,volume=.7
 const loops={},buffers={},playing=new Set()
 let hum=null,motor=null,fan=null,thumpAt=0,braked=null
 function start(){
  if(ctx){ctx.resume();return}
  const AC=globalThis.AudioContext||globalThis.webkitAudioContext
  if(!AC)return
  ctx=new AC()
  master=ctx.createGain();master.gain.value=volume
  // Several clips at once stay clear of clipping.
  const comp=ctx.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=5;comp.attack.value=.004;comp.release.value=.2
  master.connect(comp).connect(ctx.destination)
  noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
  const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1
  for(const [name,url] of Object.entries(clips)){
   const data=Uint8Array.from(atob(url.split(',')[1]),c=>c.charCodeAt(0))
   ctx.decodeAudioData(data.buffer).then(buf=>{if(looped[name])addLoop(name,seamless(buf,looped[name]));else buffers[name]=buf}).catch(()=>{})
  }
  // The transfer track's drive: a low motor hum.
  const osc=ctx.createOscillator(),f=ctx.createBiquadFilter();osc.type='sawtooth';osc.frequency.value=62;f.type='lowpass';f.frequency.value=420
  hum=out();osc.connect(f).connect(hum.g);osc.start()
  // The electrical room: the compressor's motor, and the drives' fans.
  {const o=ctx.createOscillator(),q=ctx.createBiquadFilter();o.type='sawtooth';o.frequency.value=59;q.type='lowpass';q.frequency.value=260;motor=out();o.connect(q).connect(motor.g);o.start()
   const n=ctx.createBufferSource(),w=ctx.createBiquadFilter();n.buffer=noise;n.loop=true;w.type='bandpass';w.frequency.value=620;w.Q.value=.6;fan=out();n.connect(w).connect(fan.g);n.start()}
 }
 // A gain and a panner into the master.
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
  for(let i=0;i<n;i++){
   b[i]=a[i0+i]
   if(i<m){const k=i/m*Math.PI/2;b[i]=a[i0+i]*Math.sin(k)+a[i0+n+i]*Math.cos(k)}
  }
  return o
 }
 function addLoop(name,buf){
  const src=ctx.createBufferSource();src.buffer=buf;src.loop=true
  const o=out();src.connect(o.g);src.start(0,Math.random()*buf.duration);loops[name]={...o,src}
 }
 const ease=(param,v,tc=.08)=>param.setTargetAtTime(v,ctx.currentTime,tc)
 // How loud a source at a point sounds from the camera, and from which side.
 function near(q,ref=10){
  if(!cam)return .5
  const p=cam.position,d=Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z)
  return 1/(1+(d/ref)**2)
 }
 function side(q){
  if(!cam)return 0
  const e=cam.matrixWorld.elements,p=cam.position,x=q.x-p.x,y=q.y-p.y,z=q.z-p.z,d=Math.hypot(x,y,z)
  return .65*(x*e[0]+y*e[1]+z*e[2])/(d+1.5)
 }
 function loop(name,v,q,rate=1){
  const l=loops[name];if(!l)return
  ease(l.g.gain,v,.1);ease(l.src.playbackRate,rate,.12);if(q&&l.p)ease(l.p.pan,side(q),.1)
 }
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
 function tone({freq=440,dur=.2,vol=.2,type='sine',glide=0,at=0}){
  const when=ctx.currentTime+at,o=ctx.createOscillator();o.type=type;o.frequency.setValueAtTime(freq,when)
  if(glide)o.frequency.exponentialRampToValueAtTime(freq*glide,when+dur)
  const g=ctx.createGain();g.gain.setValueAtTime(0,when);g.gain.linearRampToValueAtTime(vol,when+.006);g.gain.exponentialRampToValueAtTime(.0001,when+dur)
  o.connect(g).connect(master);o.start(when);o.stop(when+dur+.05)
 }
 const deck={x:0,y:P+1,z:0},front={x:4.6,y:P+1,z:0},speaker={x:-1,y:P+2.6,z:-3},desk={x:station.console.x,y:P+1,z:station.console.z-.6}
 const roomAt={x:(plant.x0+plant.x1)/2,y:1.2,z:(plant.front+plant.z1)/2}
 const crestP=at(lipS),liftAt={x:crestP.x-7.3,y:crestP.y+1.6,z:3.5}
 const transferAt=s=>({x:(joints[0]+joints[1])/2,y:P,z:2.5+transferTravel*s.table.pos})
 const point=s=>{const p=at(s);return {x:p.x,y:p.y+.8,z:p.z||0}}
 const follow=t=>()=>point(carS(t.s)[1])
 function oneShots(s,events){
  const find=(...ph)=>s.trains.find(t=>ph.includes(t.phase))
  for(const e of events){
   // The floor and front gate: away at a dispatch (or on PLATFORM RETRACT),
   // back up for the next train.
   if(e==='floor')play(s.floorCmd?'gate':'sequence',s.floorCmd?1.15:1.35,front,{ref:14,key:'floor'})
   if(e==='gatesOpen')play('attention',1.2,speaker,{ref:15})
   if(e==='dispatch'){const t=find('depart');if(t)play('depart',1.4,follow(t),{ref:14})}
   if(e==='catch'){const t=find('lift');if(t)play('catch',1.3,follow(t),{ref:13})}
   if(e==='advance'&&s.desk.mode!=='transfer'){const t=find('advance');if(t)play('arrive',1.35,follow(t),{ref:12})}
   if(e==='drop'){const t=find('drop');if(t)play('drop',1.7,follow(t),{ref:32})}
   if(e==='hold'){const t=find('hold');if(t){const v=near(follow(t)(),12);tone({freq:74,dur:.3,vol:.34*v,type:'triangle'});burst({freq:260,q:.9,dur:.16,vol:.34*v});burst({freq:1500,q:2.5,dur:.05,vol:.12*v,at:.03})}}
   // The motor's brake lets go and the chain takes up its slack.
   if(e==='chainRelease'){const v=near(point(marks.hold),13);burst({freq:480,q:1,dur:.12,vol:.4*v});tone({freq:96,dur:.18,vol:.25*v,type:'triangle'});for(let i=0;i<7;i++)burst({freq:2100-i*60,q:4,dur:.02,vol:.15*v,at:.1+i*(.085-i*.007)})}
   if(e==='brakeClose'){const t=find('br1Hold');if(t)play('clamp',1.1,follow(t),{ref:13});else{const w=find('br2Hold');play('set',1.2,w?follow(w):point(marks.br2),{ref:11})}}
   if(e==='brakeOpen')play('set',.8,point(marks.br1),{ref:11,rate:1.2})
   if(e==='halt'){for(const c of playing)if(['floor','depart','arrive'].includes(c.key))stop(c,.15);play('set',1.6,deck,{ref:24,rate:.8,key:'halt'})}
   if(e==='gate'){const v=near({x:0,y:P+1,z:station.gateZ},6);tone({freq:180,dur:.12,vol:.25*v,type:'triangle'});burst({freq:3000,q:4,dur:.08,vol:.14*v})}
   // Hands on the vest's padding; then the belt is pulled.
   if(e==='lightSwitch'){const v=near({x:4.2,y:P+.9,z:4.7},4);burst({freq:2700,q:3,dur:.018,vol:.4*v});burst({freq:1300,q:2,dur:.03,vol:.3*v,at:.012})}
   if(e==='tug'){const v=near(deck,5);burst({freq:340,q:.7,dur:.12,attack:.02,vol:.22*v});burst({freq:300,q:.7,dur:.12,attack:.02,vol:.16*v,at:.24})}
   if(e==='belt'){const v=near(deck,5);burst({freq:3400,q:3,dur:.035,vol:.3*v});burst({freq:900,q:.8,dur:.12,vol:.12*v,at:.06})}
   if(e==='deny')tone({freq:330,dur:.35,vol:.16*near(desk,4),type:'square'})
   if(e==='alarm')for(let i=0;i<3;i++)tone({freq:880,dur:.14,vol:.12*near(desk,4),type:'square',at:i*.25})
   // The transfer track: its pins with their air, and stopping at the end.
   const tv=near(transferAt(s),9)
   if(e==='pin'){play('set',1,transferAt(s),{ref:9});tone({freq:140,dur:.12,vol:.3*tv,type:'triangle',at:1.2});burst({freq:700,q:1.2,dur:.1,vol:.4*tv,at:1.2})}
   if(e==='tableStop'){tone({freq:80,dur:.25,vol:.3*tv,type:'triangle'});burst({freq:420,q:1,dur:.2,vol:.4*tv})}
   // The panel's keys: the blade over its pins, the switch's detent.
   if(e==='keyIn'||e==='keyOut'||e==='keyTurn'){const v=near(desk,3);if(e==='keyTurn'){burst({freq:1300,q:2,dur:.03,vol:.34*v});tone({freq:240,dur:.04,vol:.14*v,type:'triangle'})}else for(let i=0;i<4;i++)burst({freq:4200-i*260,q:5,dur:.018,vol:.17*v,at:i*.028})}
   if(e==='liftButton'){const v=near(liftAt,3);burst({freq:2400,q:3,dur:.03,vol:.3*v});burst({freq:1500,q:3,dur:.03,vol:.2*v,at:.05})}
   if(e==='isolator'){const v=near(s.evac?.site==='brakes'?transferAt(s):liftAt,s.evac?6:3);burst({freq:900,q:1.5,dur:.05,vol:.5*v});tone({freq:210,dur:.06,vol:.3*v,type:'triangle',at:.01})}
   // The electrical room: a disconnect going over.
   if(e==='breaker'){const v=near(roomAt,4);burst({freq:620,q:1.1,dur:.09,vol:.75*v});tone({freq:120,dur:.13,vol:.45*v,type:'triangle'});burst({freq:2300,q:2.5,dur:.03,vol:.35*v,at:.012});burst({freq:380,q:1.2,dur:.12,vol:.35*v,at:.16})}
   // Locking out: the switch turning over, the hasp, a padlock, its key.
   if(e.startsWith('lockout:')){
    const [,what,where]=e.split(':'),v=near(lockPoints[where].switch.at,3)
    if(what==='switch'){burst({freq:760,q:1.2,dur:.07,vol:.7*v});tone({freq:150,dur:.09,vol:.35*v,type:'triangle'});burst({freq:1900,q:2,dur:.04,vol:.35*v,at:.09})}
    if(what==='take')for(let i=0;i<3;i++)burst({freq:3000+700*i,q:7,dur:.035,vol:(.3-.06*i)*v,at:.07*i+.02*Math.random()})
    if(what==='hasp'){burst({freq:2700,q:6,dur:.05,vol:.35*v});burst({freq:1700,q:4,dur:.04,vol:.4*v,at:.12})}
    if(what==='padlock'){burst({freq:3600,q:5,dur:.03,vol:.45*v});burst({freq:2500,q:4,dur:.05,vol:.35*v,at:.09})}
    if(what==='key')for(let i=0;i<4;i++)burst({freq:5200+600*(i%2),q:9,dur:.025,vol:.2*v,at:.06*i})
   }
   // The microphone's chime over the loudspeakers, and in the booth itself.
   if(e==='pa'){const v=Math.max(near(speaker,16),near(desk,5));[[659,0],[523,.28]].forEach(([f,at])=>{tone({freq:f,dur:1.1,vol:.2*v,at});tone({freq:f*2.01,dur:.7,vol:.05*v,at})})}
   // The phone: somebody else speaks.
   if(e==='radio'&&s.radio[0]?.from!=='Booth'){const v=near(desk,3);for(const at of [0,.09,.18,.27])tone({freq:at%.18?1180:940,dur:.08,vol:.1*v,type:'triangle',at})}
   // An evacuation: the battery pack, its plug and RELEASE, the ratchet strap.
   if(e==='packTake'||e==='plug'||e==='packRelease'){
    const by=s.packWork?.by,w=by==='op'?s.op:s.crews[by],v=w?near({x:w.x,y:(w.y??P)+1,z:w.z},5):.4*near(desk,5)
    if(e==='packTake'){burst({freq:420,q:.9,dur:.12,vol:.35*v});burst({freq:1500,q:2,dur:.05,vol:.16*v,at:.05})}
    if(e==='plug'){burst({freq:1900,q:2.5,dur:.04,vol:.4*v});burst({freq:700,q:1.4,dur:.09,vol:.4*v,at:.07});tone({freq:1560,dur:.1,vol:.07*v,at:.3})}
    if(e==='packRelease'){for(const [f,at] of [[1320,0],[1760,.14]])tone({freq:f,dur:.12,vol:.12*v,at});burst({freq:520,q:.8,dur:.35,attack:.05,vol:.2*v,at:.12})}
   }
   if(e==='strap'&&s.evac){const c=s.crews[s.evac.b],v=c?near({x:c.x,y:c.y??P,z:c.z},7):0;for(let i=0;i<7;i++)burst({freq:2300-i*60,q:5,dur:.03,vol:.3*v,at:i*.075+(i>3?.18:0)})}
   if(e==='panelButton'){const v=near(transferAt(s),3);burst({freq:2400,q:3,dur:.03,vol:.3*v});burst({freq:1500,q:3,dur:.03,vol:.2*v,at:.05})}
  }
 }
 return {
  start,
  update(s,{quiet,camera,events=[],volume:vol=.7}={}){
   if(!ctx)return
   volume=vol;cam=camera
   ease(master.gain,quiet?0:volume,.03)
   if(sim!==s||quiet)for(const c of playing)stop(c)
   sim=s
   if(quiet)return
   for(const c of playing){const q=c.where();ease(c.g.gain,c.vol*near(q,c.ref),.05);if(c.p)ease(c.p.pan,side(q),.05)}
   // The station: its fans and the ride's drives idling.
   loop('room',.75*near({x:0,y:P+1.5,z:0},13)+.02,{x:0,y:P+2,z:-5})
   // The lift. On the train it is the train on the chain; away from it, the
   // chain in its guide, with or without a train on it.
   const lifting=s.trains.find(t=>t.phase==='lift'&&t.v>.1),k=Math.min(1.1,s.chainV/speeds.chain)
   const mid=point((zones.chain[0]+zones.chain[1])/2),foot=point(zones.chain[0]+3)
   const q=lifting?follow(lifting)():null,aboard=q?near(q,7):0
   loop('lift',lifting?1.5*aboard*Math.min(1,lifting.v/2):0,q,Math.max(.4,lifting?lifting.v/speeds.chain:1))
   const chain=k<.02?0:Math.max(near(foot,11),near(mid,17),q?near(q,13):0)
   loop('climb',chain*(lifting?1.1:.55)*Math.min(1,k*1.3)*(1-.7*aboard),q&&near(q,13)>near(foot,11)?q:foot,Math.max(.4,k))
   const top=s.trains.find(t=>t.phase==='crest'||t.phase==='hold'),tq=top&&follow(top)()
   loop('crest',top?1.1*near(tq,11):0,tq)
   // The train at speed: down the drop and all round the course, louder the
   // faster it goes.
   const fast=s.trains.find(t=>['drop','course','br1'].includes(t.phase)&&t.v>2.5),fq=fast&&follow(fast)()
   loop('roar',fast?1.9*near(fq,26)*Math.min(1,fast.v/22):0,fq,fast?.8+Math.min(.4,fast.v/60):1)
   // The brakes take hold as the first car reaches the fins.
   const braking=s.trains.find(t=>t.phase==='br1'&&carS(t.s)[0]>zones.magnets[0]&&t.v>4)
   if(braking&&braked!==braking.id){braked=braking.id;play('brakes',1.6,follow(braking),{ref:18})}
   if(!s.trains.some(t=>t.phase==='br1'))braked=null
   // Drive tires creeping a train along.
   const slow=s.trains.find(t=>(t.phase==='br2'||t.phase==='br1'&&t.s>marks.br1-6||t.phase==='shunt'||t.phase==='advance'&&s.desk.mode==='transfer')&&Math.abs(t.v)>.05)
   const sq=slow&&follow(slow)();if(slow?.phase==='shunt'){sq.x+=storeTravel*slow.st;sq.z=transferTravel}
   loop('creep',slow?1.3*near(sq,10)*Math.min(1,Math.abs(slow.v)/.8):0,sq,slow?.75+Math.min(.45,Math.abs(slow.v)*.3):1)
   {const v=near(roomAt,3.2);ease(motor.g.gain,s.pumping?.5*v:0,.12);if(s.pumping&&v>.02&&(s.time>=thumpAt||thumpAt-s.time>1)){thumpAt=s.time+.085;tone({freq:88,dur:.05,vol:.3*v,type:'triangle'});burst({freq:900,q:.8,dur:.03,vol:.1*v})}ease(fan.g.gain,s.supply.ready.lift>0?.07*v:0,.3)}
   const tq2=transferAt(s);ease(hum.g.gain,s.table.moving?.16*near(tq2,10):0,.06)
   oneShots(s,events)
  }
 }
}
