// Hydra's sounds: clips of the ride itself, cut from the player's front-row
// video (the times are in REALISM.md), placed where each one comes from,
// quieter with distance from the camera and panned to its side.
//
// Loops: the station with nobody speaking, the lift heard from the train (its
// anti-rollback dogs are in it), the train at speed and the drive tires.
// One-shots: the dispatch sequence in one piece (the floor plates let go, their
// air, the front gate's leaves reaching the end), the floor and the gate coming
// back (the same three sounds in the order they happen then), the train
// leaving, the chain taking it, the drop, the brake run, the brakes' stop and
// the next train rolling in. What the video does not have is synthesized
// below: buttons, buzzer and alarm, the loading gates' magnets, the harnesses'
// ratchet teeth, their release, hands on a harness and a belt, the transfer
// track and the electrical room.
import {at,carS,marks,zones,joints,speeds,tableZ,P,crestS,CARS,totalLength} from './track.js'
import {station} from './platform.js'
import {room as plant} from './power.js'
import {points as lockPoints} from './lockout.js'
import {fieldSpots} from './footway.js'
import {lightSpot} from './booth.js'
import room from './audio/room.mp3'
import lift from './audio/lift.mp3'
import roar from './audio/roar.mp3'
import tires from './audio/tires.mp3'
import sequence from './audio/sequence.mp3'
import floorUp from './audio/floorUp.mp3'
import depart from './audio/depart.mp3'
import arrive from './audio/arrive.mp3'
import catching from './audio/catch.mp3'
import drop from './audio/drop.mp3'
import brakes from './audio/brakes.mp3'
import stopping from './audio/stop.mp3'
const clips={room,lift,roar,tires,sequence,floorUp,depart,arrive,catch:catching,drop,brakes,stop:stopping}
const looped={room:.8,lift:.44,roar:.7,tires:.3}

export function soundscape(){
 let ctx,master,noise,sim,cam,volume=.7
 const loops={},buffers={},playing=new Set()
 let hum=null,motor=null,fan=null,idle=null,thumpAt=0,braked=null,dropped=null,caught=null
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
  // The empty chain in its guide, heard from beside the lift.
  {const n=ctx.createBufferSource(),w=ctx.createBiquadFilter(),h=ctx.createBiquadFilter(),am=ctx.createGain(),lfo=ctx.createOscillator(),d=ctx.createGain()
   n.buffer=noise;n.loop=true;w.type='bandpass';w.frequency.value=900;w.Q.value=.7;h.type='highpass';h.frequency.value=180
   lfo.type='triangle';lfo.frequency.value=21;d.gain.value=.45;am.gain.value=.55;lfo.connect(d).connect(am.gain);idle=out();idle.lfo=lfo
   n.connect(w).connect(h).connect(am).connect(idle.g);n.start();lfo.start()}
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
 const deck={x:0,y:P+1,z:0},front={x:6.5,y:P+.4,z:0},speaker={x:-1,y:P+3,z:-3},desk={x:station.console.x,y:P+1,z:station.console.z}
 const roomAt={x:(plant.x0+plant.x1)/2,y:1.2,z:(plant.front+plant.z1)/2}
 const tableAt=s=>({x:(joints[0]+joints[1])/2,y:P,z:tableZ*s.table.pos})
 const boxAt=(k,s)=>{const q=fieldSpots[k];return {x:q.x,y:q.y,z:q.z+(k==='transfer'?tableZ*s.table.pos:0)}}
 const point=s=>{const p=at(s);return {x:p.x,y:p.y+.8,z:p.z||0}}
 // Where a train is heard from: the car nearest the camera, near enough the
 // truth for something fifteen meters long.
 const follow=(t,S)=>()=>{
  const off=t.phase==='shunt'||t.phase==='storage'?S.besides?.(t):null
  if(off)return {x:off.x,y:P,z:off.z}
  let best=null,d=1e9
  for(let i=0;i<CARS;i+=2){const q=point(carS(t.s)[i]);const e=cam?Math.hypot(q.x-cam.position.x,q.y-cam.position.y,q.z-cam.position.z):0;if(e<d){d=e;best=q}}
  return best
 }
 function oneShots(s,events){
  let teeth=0
  const find=(...ph)=>s.trains.find(t=>ph.includes(t.phase))
  for(const e of events){
   // The floor and front gate: away at a dispatch, back up for the next train.
   if(e==='floor')play(s.floorCmd?'floorUp':'sequence',1.35,front,{ref:14,key:'floor'})
   if(e==='dispatch'){const t=find('depart');if(t)play('depart',1.4,follow(t,s),{ref:14})}
   // The video's train takes 13.3 s from the wait to its stop, as this one does.
   if(e==='advance'&&s.desk.mode!=='transfer'){const t=find('advance');if(t)play('arrive',1.35,follow(t,s),{ref:12})}
   if(e==='brakeClose'){const t=find('br1Hold')??find('br2Hold','tableHold','storage');if(t)play('stop',.9,follow(t,s),{ref:12})}
   if(e==='brakeOpen'){const v=near(point(marks.br1),12);burst({freq:2600,q:.7,dur:.5,attack:.02,vol:.3*v});burst({freq:420,q:1.1,dur:.1,vol:.35*v})}
   if(e==='halt'){for(const c of playing)if(['floor','depart','arrive'].includes(c.key))stop(c,.15);play('stop',1.2,deck,{ref:24,rate:.85,key:'halt'})}
   // The magnets of the loading gates let go with a click and take hold with a
   // knock as the leaves fall shut.
   if(e==='gatesOpen'||e==='gatesHold'||e==='gate')for(let r=0;r<8;r+=2){
    const v=near({x:station.gate(r),y:P+1,z:station.gateZ},6),at=.02*r
    if(e==='gatesHold'){tone({freq:150,dur:.09,vol:.16*v,type:'triangle',at});burst({freq:1700,q:2,dur:.05,vol:.16*v,at})}
    else {burst({freq:2900,q:4,dur:.03,vol:.18*v,at});tone({freq:520,dur:.03,vol:.06*v,type:'square',at})}
   }
   if(e==='exitGate'){const v=near({x:4.6,y:P+1,z:7.3},6);if(s.desk.unload==='hold')tone({freq:150,dur:.09,vol:.2*v,type:'triangle'});else burst({freq:2900,q:4,dur:.03,vol:.2*v})}
   // Every harness's pawl is lifted at once; then the harness comes up on its springs.
   if(e==='unlock'){const v=near(deck,11);for(let i=0;i<9;i++)burst({freq:1500+Math.random()*900,q:3,dur:.03,vol:.17*v,at:Math.random()*.12});burst({freq:520,q:.8,dur:.6,attack:.12,vol:.18*v,at:.08});burst({freq:380,q:1.2,dur:.1,vol:.3*v,at:.85})}
   if(e==='lock'){const v=near(deck,11);for(let i=0;i<6;i++)burst({freq:1300+Math.random()*600,q:3,dur:.025,vol:.15*v,at:Math.random()*.08})}
   // One tooth of a harness's ratchet.
   if(e==='click'&&teeth++<5){const v=near(deck,6);burst({freq:2100+Math.random()*700,q:5,dur:.018,vol:.24*v,at:Math.random()*.03});burst({freq:850,q:2,dur:.025,vol:.12*v})}
   // Somebody pushes a harness down and pulls it up; a belt's buckle.
   if(e==='lightSwitch'){const v=near({x:lightSpot.x,y:P+1.3,z:lightSpot.z},4);burst({freq:2700,q:3,dur:.018,vol:.4*v});burst({freq:1300,q:2,dur:.03,vol:.3*v,at:.012})}
   if(e==='tug'){const v=near(deck,5);burst({freq:340,q:.7,dur:.12,attack:.02,vol:.22*v});burst({freq:300,q:.7,dur:.12,attack:.02,vol:.16*v,at:.24})}
   if(e==='belt'){const v=near(deck,5);burst({freq:3400,q:3,dur:.035,vol:.3*v});burst({freq:900,q:.8,dur:.12,vol:.12*v,at:.06})}
   if(e==='deny')tone({freq:330,dur:.35,vol:.16*near(desk,4),type:'square'})
   if(e==='alarm')for(let i=0;i<3;i++)tone({freq:880,dur:.14,vol:.12*near(desk,4),type:'square',at:i*.25})
   // The transfer track: its pins with their air, and stopping at the end.
   const tv=near(tableAt(s),9)
   if(e==='pin'){burst({freq:2400,q:.7,dur:.7,attack:.03,vol:.35*tv});tone({freq:140,dur:.12,vol:.3*tv,type:'triangle',at:1.2});burst({freq:700,q:1.2,dur:.1,vol:.4*tv,at:1.2})}
   if(e==='tableStop'){tone({freq:80,dur:.25,vol:.3*tv,type:'triangle'});burst({freq:420,q:1,dur:.2,vol:.4*tv})}
   // The panel's keys: the blade over its pins, the switch's detent.
   if(e==='keyIn'||e==='keyOut'||e==='keyTurn'){const v=near(desk,3);if(e==='keyTurn'){burst({freq:1300,q:2,dur:.03,vol:.34*v});tone({freq:240,dur:.04,vol:.14*v,type:'triangle'})}else for(let i=0;i<4;i++)burst({freq:4200-i*260,q:5,dur:.018,vol:.17*v,at:i*.028})}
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
   // The small panels beside the lift, the brakes and on the transfer track:
   // whichever of them the camera is at.
   if(e==='panelButton'){const v=Math.max(...Object.keys(fieldSpots).map(k=>near(boxAt(k,s),3)));burst({freq:2400,q:3,dur:.03,vol:.3*v});burst({freq:1500,q:3,dur:.03,vol:.2*v,at:.05})}
   if(e==='enable'){const v=near(deck,7);burst({freq:2000,q:3,dur:.025,vol:.22*v})}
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
   loop('room',.75*near({x:0,y:P+1.5,z:0},14)+.03,{x:0,y:P+2,z:-5})
   // The lift: a train on the chain with its dogs falling over the teeth; away
   // from it, the chain in its guide, slow with nothing on it.
   const lifting=s.trains.find(t=>t.phase==='lift'&&t.v>.05),k=Math.min(1.1,Math.abs(s.chainV)/speeds.chain)
   const mid=point((zones.chain[0]+zones.chain[1])/2),foot=point(zones.chain[0]+3),top=point(crestS-3)
   const q=lifting?follow(lifting,s)():null
   loop('lift',lifting?1.55*near(q,15)*Math.min(1,lifting.v/1.2):0,q,Math.max(.12,lifting?lifting.v/speeds.chain:1))
   const spots=[foot,mid,top].map(p=>[near(p,9),p]).sort((a,b)=>b[0]-a[0])[0]
   ease(idle.g.gain,k<.01?0:.34*spots[0]*Math.min(1,.35+k)*(lifting?.4:1),.12);ease(idle.lfo.frequency,Math.max(.8,21*k),.12);if(idle.p)ease(idle.p.pan,side(spots[1]),.1)
   // The train at speed: louder and higher the faster it goes. The clip of the
   // first drop runs once, from where the video's front row was at its start.
   for(const t of s.trains){
    const f=carS(t.s)[0],out=t.phase==='lift'&&t.v>1||t.phase==='course'
    // Onto the lift: the train slowing on the hill, then the chain has it.
    if(t.phase==='entry'&&f>=162.5&&f<168&&caught!==t.id+':'+t.dispatchedAt){caught=t.id+':'+t.dispatchedAt;play('catch',1.2,follow(t,s),{ref:13})}
    if(out&&f>=251&&f<290&&dropped!==t.id+':'+t.dispatchedAt){dropped=t.id+':'+t.dispatchedAt;play('drop',1.7,follow(t,s),{ref:32})}
   }
   const fast=s.trains.find(t=>['entry','course','br1'].includes(t.phase)&&t.v>2.5),fq=fast&&follow(fast,s)()
   loop('roar',fast?1.9*near(fq,26)*Math.min(1,(fast.v/17)**1.4):0,fq,fast?.72+Math.min(.5,fast.v/46):1)
   // The brakes squeeze as the first car reaches them, and once more at the stop.
   const braking=s.trains.find(t=>t.v>4&&(t.phase==='br1'||t.phase==='course'&&carS(t.s)[0]>=totalLength+3))
   if(braking&&braked!==braking.id){braked=braking.id;play('brakes',1.6,follow(braking,s),{ref:18})}
   if(!braking&&!s.trains.some(t=>t.phase==='br1'))braked=null
   // Drive tires moving a train along.
   const slow=s.trains.find(t=>(t.phase==='br2'||t.phase==='br1'&&t.v<2.4||t.phase==='shunt'||t.phase==='advance'&&s.desk.mode==='transfer')&&Math.abs(t.v)>.05)
   const sq=slow&&follow(slow,s)()
   loop('tires',slow?1.2*near(sq,10)*Math.min(1,Math.abs(slow.v)/.8):0,sq,slow?.7+Math.min(.45,Math.abs(slow.v)*.25):1)
   {const v=near(roomAt,3.2);ease(motor.g.gain,s.pumping?.5*v:0,.12);if(s.pumping&&v>.02&&(s.time>=thumpAt||thumpAt-s.time>1)){thumpAt=s.time+.085;tone({freq:88,dur:.05,vol:.3*v,type:'triangle'});burst({freq:900,q:.8,dur:.03,vol:.1*v})}ease(fan.g.gain,s.supply.ready.lift>0?.07*v:0,.3)}
   const tq2=tableAt(s);ease(hum.g.gain,s.table.moving?.16*near(tq2,10):0,.06)
   oneShots(s,events)
  }
 }
}
