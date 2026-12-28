// Superman's sounds: the ride itself, cut from the player's front-row and
// off-ride videos (the times are in REALISM.md), placed where each one comes
// from, quieter with distance from the camera and panned to its side.
//
// Loops: the station, the lift from the train and from the ground, the train at
// speed and the drive tires. Station, lift from the ground and tires are long
// steady stretches made from the spectrum of the recording, because people
// speak near the camera there and a voice must not come round again and again.
// One-shots: a train rolling into the station, the first drop, the dive into
// the pretzel loop, the brake run, and a train passing over the camera on the
// ground. What the videos do not have by itself is synthesized below: buttons,
// buzzer and alarm, the seats' drive under the cars, its pins, the floor, the
// queue gates, the harnesses and foot flaps, hands on a harness, the transfer
// track and the electrical room.
import {toSpeakers} from '../../engine/limiter.js'
import {at,carS,frame,marks,zones,joints,speeds,P,RAIL,crestS,CARS} from './track.js'
import {station} from './platform.js'
import {room as plant} from './power.js'
import {points as lockPoints} from './lockout.js'
import {lockSound} from '../../engine/lockout.js'
import {toolSound,doorSound} from '../../engine/toolsound.js'
import {fieldSpots} from './footway.js'
import {lightSpot} from './booth.js'
import room from './audio/room.mp3'
import lift from './audio/lift.mp3'
import roar from './audio/roar.mp3'
import tires from './audio/tires.mp3'
import liftBelow from './audio/liftBelow.mp3'
import arrive from './audio/arrive.mp3'
import drop from './audio/drop.mp3'
import pretzel from './audio/pretzel.mp3'
import brakes from './audio/brakes.mp3'
import pass from './audio/pass.mp3'
const clips={room,lift,liftBelow,roar,tires,arrive,drop,pretzel,brakes,pass}
const looped={room:.8,lift:.6,liftBelow:.8,roar:.8,tires:.5}

export function soundscape(){
 let ctx,master,noise,sim,cam,volume=.7
 const loops={},buffers={},playing=new Set()
 let hum=null,rack=null,motor=null,fan=null,idle=null,sam=null,thumpAt=0,braked=null,rolled=null
 let samWas=null,samAt=0,samV=0
 const once=new Map(),passing=new Map()
 function start(){
  if(ctx){ctx.resume();return}
  const AC=globalThis.AudioContext||globalThis.webkitAudioContext
  if(!AC)return
  ctx=new AC()
  master=ctx.createGain();master.gain.value=volume
  // Several clips at once stay clear of clipping.
  toSpeakers(ctx,master)
  noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
  const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1
  for(const [name,url] of Object.entries(clips)){
   const data=Uint8Array.from(atob(url.split(',')[1]),c=>c.charCodeAt(0))
   ctx.decodeAudioData(data.buffer).then(buf=>{if(looped[name])addLoop(name,seamless(buf,looped[name]));else buffers[name]=buf}).catch(()=>{})
  }
  // The transfer track's drive: a low motor hum.
  const osc=ctx.createOscillator(),f=ctx.createBiquadFilter();osc.type='sawtooth';osc.frequency.value=62;f.type='lowpass';f.frequency.value=420
  hum=out();osc.connect(f).connect(hum.g);osc.start()
   // The evacuation platform's motor and its pinion in the rack.
   {const o=ctx.createOscillator(),w=ctx.createOscillator(),q=ctx.createBiquadFilter(),g=ctx.createGain();o.type='sawtooth';o.frequency.value=47;w.type='square';w.frequency.value=19;g.gain.value=.35;q.type='lowpass';q.frequency.value=520;rack=out();o.connect(q);w.connect(g).connect(q);q.connect(rack.g);o.start();w.start()}
  // The drive that swings the seats, under the train: a geared motor, its pitch
  // and loudness with its speed.
  {const o=ctx.createOscillator(),w=ctx.createOscillator(),q=ctx.createBiquadFilter(),g=ctx.createGain();o.type='sawtooth';w.type='triangle';q.type='lowpass';q.frequency.value=900;g.gain.value=.22
   sam=out();sam.o=o;sam.w=w;o.connect(q).connect(sam.g);w.connect(g).connect(sam.g);o.start();w.start()}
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
 const deck={x:0,y:P+1,z:0},speaker={x:-1,y:P+3.4,z:-3},desk={x:station.console.x,y:P+1,z:station.console.z},below={x:0,y:P-.6,z:0}
 const roomAt={x:(plant.x0+plant.x1)/2,y:1.2,z:(plant.front+plant.z1)/2}
 const tableAt=s=>({x:(joints[0]+joints[1])/2,y:RAIL,z:s.table.z})
 const boxAt=k=>fieldSpots[k]
 const point=s=>{const p=at(s);return {x:p.x,y:p.y-1.2,z:p.z||0}}
 // Where a train is heard from: the car nearest the camera, near enough the
 // truth for something fifteen meters long.
 const follow=(t,S)=>()=>{
  const off=t.phase==='shunt'||t.phase==='storage'||t.phase==='tableHold'?S.besides?.(t):null
  if(off)return {x:off.x,y:RAIL-1.2,z:off.z}
  let best=null,d=1e9
  for(let i=0;i<CARS;i+=2){const q=point(carS(t.s)[i]);const e=cam?Math.hypot(q.x-cam.position.x,q.y-cam.position.y,q.z-cam.position.z):0;if(e<d){d=e;best=q}}
  return best
 }
 function oneShots(s,events){
  let teeth=0
  const find=(...ph)=>s.trains.find(t=>ph.includes(t.phase))
  for(const e of events){
   // The seats' drive takes hold of the cars, turns their lock pins, swings.
   if(e==='linkOff'||e==='chassisPin'){const v=near(below,12);for(let i=0;i<CARS;i++){const at=(e==='chassisPin'?.05:.02)*i+Math.random()*.03;burst({freq:e==='chassisPin'?620:1100,q:1.4,dur:.09,vol:.24*v,at});tone({freq:e==='chassisPin'?118:170,dur:.1,vol:.1*v,type:'triangle',at})}burst({freq:2500,q:.7,dur:.4,attack:.03,vol:.13*v})}
   if(e==='seatsStop'){const v=near(below,12);tone({freq:74,dur:.22,vol:.32*v,type:'triangle'});burst({freq:380,q:.9,dur:.2,vol:.4*v})}
   if(e==='samStall'){const v=near(below,14);tone({freq:58,dur:.7,vol:.35*v,type:'sawtooth',glide:.6});burst({freq:300,q:.8,dur:.3,vol:.4*v})}
   // The floor reaches its end: down on its stops, or up against the platform.
   if(e==='floorEnd'){const v=near(below,12);for(const at of [0,.05,.13]){tone({freq:92+at*200,dur:.16,vol:.24*v,type:'triangle',at});burst({freq:460,q:1,dur:.12,vol:.3*v,at})}}
   if(e==='brakeClose'){const t=find('svHold')??find('sfHold','tableHold','storage');if(t){const v=near(follow(t,s)()??deck,13);burst({freq:2300,q:.7,dur:.55,attack:.03,vol:.32*v});tone({freq:96,dur:.16,vol:.3*v,type:'triangle',at:.04});burst({freq:520,q:1,dur:.12,vol:.34*v,at:.04})}}
   if(e==='brakeOpen'){const v=near(point(marks.sv),12);burst({freq:2600,q:.7,dur:.5,attack:.02,vol:.3*v});burst({freq:420,q:1.1,dur:.1,vol:.35*v})}
   if(e==='halt'){for(const c of playing)if(c.key==='arrive')stop(c,.15);const v=near(deck,20);burst({freq:2300,q:.6,dur:.8,attack:.02,vol:.5*v});tone({freq:82,dur:.3,vol:.4*v,type:'triangle'});burst({freq:420,q:.9,dur:.25,vol:.5*v})}
   // The queue gates: air to their latches, then the leaves against the stops.
   if(e==='gatesOpen'||e==='gatesHold'||e==='gate')for(let r=0;r<8;r+=2){
    const v=near({x:station.gate(r),y:P+1,z:station.gateZ},6),at=.02*r
    if(e==='gate')burst({freq:3000,q:.8,dur:.22,attack:.01,vol:.12*v,at})
    else{tone({freq:e==='gatesHold'?150:190,dur:.09,vol:.16*v,type:'triangle',at});burst({freq:1700,q:2,dur:.05,vol:.16*v,at})}
   }
   // Every vest lets go at once; then the harnesses swing up on their springs.
   if(e==='unlock'){const v=near(deck,11);for(let i=0;i<9;i++)burst({freq:1500+Math.random()*900,q:3,dur:.03,vol:.17*v,at:Math.random()*.12});burst({freq:520,q:.8,dur:.6,attack:.12,vol:.18*v,at:.08});burst({freq:380,q:1.2,dur:.1,vol:.3*v,at:.85})}
   // LATCH holds the vests where they are; LOCK drives the pins home.
   if(e==='latch'){const v=near(deck,11);for(let i=0;i<5;i++)burst({freq:900+Math.random()*400,q:2,dur:.03,vol:.14*v,at:Math.random()*.09})}
   if(e==='pinLock'&&teeth++<4){const v=near(deck,8);burst({freq:1900+Math.random()*300,q:4,dur:.02,vol:.26*v,at:Math.random()*.05});tone({freq:210,dur:.05,vol:.09*v,type:'triangle'})}
   if(e==='lock'){const v=near(deck,11);for(let i=0;i<6;i++)burst({freq:1300+Math.random()*600,q:3,dur:.025,vol:.15*v,at:Math.random()*.08})}
   // The foot flaps: a lever pushed shut, and all of them let go.
   if(e==='flap'&&teeth++<5){const v=near(deck,6);burst({freq:1250,q:2.5,dur:.035,vol:.26*v,at:Math.random()*.04});tone({freq:185,dur:.05,vol:.1*v,type:'triangle'})}
   if(e==='flapUnlock'){const v=near(deck,11);for(let i=0;i<8;i++)burst({freq:1000+Math.random()*500,q:2.4,dur:.04,vol:.17*v,at:Math.random()*.16})}
   // One tooth of a harness's ratchet.
   if(e==='click'&&teeth++<5){const v=near(deck,6);burst({freq:2100+Math.random()*700,q:5,dur:.018,vol:.24*v,at:Math.random()*.03});burst({freq:850,q:2,dur:.025,vol:.12*v})}
   // Somebody pulls on a harness.
   // The stool's feet over the floor in two goes, then the pad under weight.
   if(e==='stool'){const v=near({x:station.console.x,y:P+.2,z:station.console.z},5);for(const [at,f,l] of [[0,520,.17],[.24,430,.12]]){burst({freq:f,q:2.2,dur:l,vol:.3*v,at});burst({freq:f*3.1,q:5,dur:l*.8,vol:.07*v,at:at+.01})}burst({freq:240,q:1.2,dur:.12,vol:.2*v,at:.62})}
   if(e==='lightSwitch'){const v=near({x:lightSpot.x,y:P+1.3,z:lightSpot.z},4);burst({freq:2700,q:3,dur:.018,vol:.4*v});burst({freq:1300,q:2,dur:.03,vol:.3*v,at:.012})}
   if(e==='tug'){const v=near(deck,5);burst({freq:340,q:.7,dur:.12,attack:.02,vol:.22*v});burst({freq:300,q:.7,dur:.12,attack:.02,vol:.16*v,at:.24})}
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
   if(e==='cabinetOpen'||e==='cabinetShut')doorSound(e==='cabinetShut',near(roomAt,4),{burst,tone})
   // Maintenance's hands and tools. A harness pulled down by hand: its pins, then
   // the foam against the seat.
   if(e.startsWith('fix:')||e.startsWith('check:')||e.startsWith('gate:'))toolSound(e,.8,{burst,tone,hit:(n,v,q,rate,at)=>{
    if(n==='barHome'){burst({freq:210,q:.8,dur:.12,vol:.8*v,at});tone({freq:96,dur:.12,vol:.4*v,type:'triangle',at})}
    else{burst({freq:2000+Math.random()*700,q:5,dur:.018,vol:.7*v,at});burst({freq:850,q:2,dur:.025,vol:.35*v,at})}
   }})
   if(e.startsWith('lockout:')){
    const [,what,where]=e.split(':'),v=near(lockPoints[where].switch.at,3)
    lockSound(what,v,{burst,tone})
   }
   // The microphone's chime over the loudspeakers, and in the booth itself.
   if(e==='pa'){const v=Math.max(near(speaker,16),near(desk,5));[[659,0],[523,.28]].forEach(([f,at])=>{tone({freq:f,dur:1.1,vol:.2*v,at});tone({freq:f*2.01,dur:.7,vol:.05*v,at})})}
   // The phone: somebody else speaks.
   if(e==='radio'&&s.radio[0]?.from!=='Booth'){const v=near(desk,3);for(const at of [0,.09,.18,.27])tone({freq:at%.18?1180:940,dur:.08,vol:.1*v,type:'triangle',at})}
   // An evacuation: the keys off their hooks, a key turned; the step set up or
   // the platform stopping.
   if(e==='packTake'||e==='relKey'){
    const by=s.evac?.pack?.by??s.rescue?.pack?.by,w=by==='op'?s.op:s.crews[by],v=w?near({x:w.x,y:(w.y??P)+1,z:w.z},5):.4*near(desk,5)
    if(e==='packTake'){burst({freq:2600,q:4,dur:.06,vol:.2*v});tone({freq:1480,dur:.18,vol:.05*v,at:.02});burst({freq:700,q:1.3,dur:.08,vol:.3*v,at:.08})}
    else{burst({freq:3200,q:4,dur:.02,vol:.3*v});burst({freq:1200,q:2,dur:.05,vol:.35*v,at:.18});tone({freq:160,dur:.08,vol:.2*v,type:'triangle',at:.2})}
   }
   if(e==='stepUp'&&s.evac){const c=s.crews[s.evac.b],v=c?near({x:c.x,y:c.y??P,z:c.z},7):0;tone({freq:95,dur:.16,vol:.3*v,type:'triangle'});for(let i=0;i<4;i++)burst({freq:1500-i*180,q:3,dur:.045,vol:.32*v,at:i*.09})}
   // The small panels beside the lift, the brakes and on the transfer track:
   // whichever of them the camera is at.
   if(e==='panelButton'){const v=Math.max(...Object.keys(fieldSpots).map(k=>near(boxAt(k),3)));burst({freq:2400,q:3,dur:.03,vol:.3*v});burst({freq:1500,q:3,dur:.03,vol:.2*v,at:.05})}
   if(e==='rideStart'){const v=near(speaker,16);tone({freq:620,dur:.5,vol:.13*v,type:'square'});tone({freq:622,dur:.5,vol:.13*v,type:'square',at:.62})}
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
   // The lift: a train on the chain, the recording from the train close by and
   // the one from the ground farther off; without one, the chain in its guide,
   // slow with nothing on it.
   const lifting=s.trains.find(t=>t.phase==='lift'&&t.v>.05),k=Math.min(1.1,Math.abs(s.chainV)/speeds.chain)
   const mid=point((zones.chain[0]+zones.chain[1])/2),foot=point(zones.chain[0]+3),top=point(crestS-3)
   const q=lifting?follow(lifting,s)():null,far=q&&cam?Math.min(1,Math.max(0,(Math.hypot(q.x-cam.position.x,q.y-cam.position.y,q.z-cam.position.z)-4)/9)):0
   const go=lifting?Math.min(1,lifting.v/1.2):0,rate=Math.max(.3,lifting?lifting.v/speeds.chain:1)
   loop('lift',lifting?1.4*near(q,15)*go*Math.cos(far*Math.PI/2):0,q,rate)
   loop('liftBelow',lifting?1.7*near(q,20)*go*Math.sin(far*Math.PI/2):0,q,rate)
   const spots=[foot,mid,top].map(p=>[near(p,9),p]).sort((a,b)=>b[0]-a[0])[0]
   ease(idle.g.gain,k<.01?0:.34*spots[0]*Math.min(1,.35+k)*(lifting?.4:1),.12);ease(idle.lfo.frequency,Math.max(.8,21*k),.12);if(idle.p)ease(idle.p.pan,side(spots[1]),.1)
   // The train at speed: louder and higher the faster it goes. The clips of the
   // drop and the dive run once, from where the video's train was.
   for(const t of s.trains){
    const f=carS(t.s)[0],out=t.phase==='lift'&&t.v>1||t.phase==='course',lap=n=>{const id=t.id+n;if(once.get(id)===t.dispatchedAt)return false;once.set(id,t.dispatchedAt);return true}
    if(out&&f>=156&&f<200&&lap('drop'))play('drop',1.5,follow(t,s),{ref:30})
    if(out&&f>=292&&f<340&&lap('pretzel'))play('pretzel',1.6,follow(t,s),{ref:30})
    // Passing the camera on the ground: as it comes nearest.
    const pq=out&&t.v>12&&cam?follow(t,s)():null,d=pq?Math.hypot(pq.x-cam.position.x,pq.y-cam.position.y,pq.z-cam.position.z):null,was=passing.get(t.id)
    if(d!=null&&was!=null&&d>5&&d<26&&d<was&&d-(was-d)*28<9&&s.time-(once.get(t.id+'pass')??-9)>7){once.set(t.id+'pass',s.time);play('pass',1.3,follow(t,s),{ref:26})}
    passing.set(t.id,d)
   }
   const fast=s.trains.find(t=>t.phase==='course'&&t.v>2.5),fq=fast&&follow(fast,s)()
   loop('roar',fast?1.8*near(fq,26)*Math.min(1,(fast.v/18)**1.4):0,fq,fast?.72+Math.min(.5,fast.v/48):1)
   // The brakes squeeze as the first car reaches them.
   const braking=s.trains.find(t=>t.v>3&&(t.phase==='sv'||t.phase==='course'&&carS(t.s)[0]>=zones.sv[0]))
   if(braking&&braked!==braking.id){braked=braking.id;play('brakes',1.5,follow(braking,s),{ref:18})}
   if(!braking&&!s.trains.some(t=>t.phase==='sv'))braked=null
   // Drive tires moving a train along; the recording of a train rolling into
   // the station plays over its last meters.
   const slow=s.trains.find(t=>['depart','entry','turn','sf','advance','shunt'].includes(t.phase)&&Math.abs(t.v)>.05)
   const sq=slow&&follow(slow,s)()
   loop('tires',slow?1.1*near(sq,10)*Math.min(1,Math.abs(slow.v)/.9):0,sq,slow?.72+Math.min(.5,Math.abs(slow.v)*.18):1)
   const home=s.trains.find(t=>t.phase==='advance'&&t.v>.3&&s.desk.mode!=='transfer')
   if(home&&marks.station-home.s<6.8&&marks.station-home.s>0&&rolled!==home.id){rolled=home.id;play('arrive',1.3,follow(home,s),{ref:12})}
   if(!home)rolled=null
   // The seats' drive while they swing.
   {const m=s.stationTrain?1-s.sam:null,v=m!=null&&samWas!=null?Math.min(1,Math.abs(m-samWas)/Math.max(1e-3,s.time-samAt)*6):0
    if(s.time!==samAt){samV+=(v-samV)*.2;samWas=m;samAt=s.time}
    ease(sam.g.gain,.2*samV*near(below,11),.07);ease(sam.o.frequency,48+62*samV,.1);ease(sam.w.frequency,230+300*samV,.1);if(sam.p)ease(sam.p.pan,side(below),.1)}
   {const v=near(roomAt,3.2);ease(motor.g.gain,s.pumping?.5*v:0,.12);if(s.pumping&&v>.02&&(s.time>=thumpAt||thumpAt-s.time>1)){thumpAt=s.time+.085;tone({freq:88,dur:.05,vol:.3*v,type:'triangle'});burst({freq:900,q:.8,dur:.03,vol:.1*v})}ease(fan.g.gain,s.supply.ready.lift>0?.07*v:0,.3)}
   {const v=s.lup?.v?s.lup:null,p=v&&frame(v.s).p,at=p&&{x:p[0],y:p[1]-3,z:p[2]};ease(rack.g.gain,at?.3*near(at,8):0,.12);if(at&&rack.p)ease(rack.p.pan,side(at),.1)}
   const tq2=tableAt(s);ease(hum.g.gain,s.table.moving?.16*near(tq2,10):0,.06)
   oneShots(s,events)
  }
 }
}
