// Jersey Devil Coaster's sounds: clips of the ride itself, cut from the
// player's videos (the times are in REALISM.md), placed where each comes
// from, quieter with distance from the camera and panned to its side.
//
// Loops: optional synthesized station ambience, the train on the chain, the train
// at speed from the front seat, the turn into the station. One-shots: over the
// top and down the drop from the ground, a train passing, a hill, the block
// brake and the brakes at the end, a train rolling in. The first drop from the
// seat too. Effects (muted in recorded-only mode): the station's beeper
// and the lift's horn (horns.js), and below buttons, keys, the panel's buzzer, the contacts letting a
// lap bar's ratchet go, the crew's hands on a bar, the tires' motors, the chain
// when no train is on it, the transfer table. The ratchet's teeth as the crew
// brings a bar down are real (ratchet.js).
import {toSpeakers} from '../../engine/limiter.js'
import {bay,at,carS,crestS,chainStart,onTable,speeds,P,CARS} from './track.js'
import {station,seatX,inBooth} from './platform.js'
import {beeper,beepWave,hornWave} from './horns.js'
import {clickKinds,pieces} from './ratchet.js'
import {points as lockPoints} from './lockout.js'
import {room as plant} from './power.js'
import {lockSound} from '../../engine/lockout.js'
import {toolSound} from '../../engine/toolsound.js'
import room from './audio/room.mp3'
import lift from './audio/lift.mp3'
import roar from './audio/roar.mp3'
import turn from './audio/turn.mp3'
import rush from './audio/rush.mp3'
import drop from './audio/drop.mp3'
import pass from './audio/pass.mp3'
import hop from './audio/hop.mp3'
import block from './audio/block.mp3'
import brakes from './audio/brakes.mp3'
import home from './audio/home.mp3'
import ratchet from './audio/ratchet.wav'
const clips={room,lift,roar,turn,rush,drop,pass,hop,block,brakes,home,ratchet}
const looped={room:.7,lift:.6,roar:.9,turn:.6}

export function soundscape(){
 let natural=false,filter,reflection,effects
 let ctx,master,noise,sim,cam,volume=.7,motor=null,chain=null,pump=null,fan=null,thumpAt=0,done={},beeps=-1
 const thud={}
 const ticks=new Map()
 const loops={},buffers={},playing=new Set()
 // Browsers can suspend or interrupt audio when the device locks or the tab loses focus.
 function resume(){
  if(ctx&&(ctx.state==='suspended'||ctx.state==='interrupted'))ctx.resume().catch(()=>{})
 }
 function start(){
  if(ctx){resume();return}
  const AC=globalThis.AudioContext||globalThis.webkitAudioContext;if(!AC)return
  ctx=new AC();resume();master=ctx.createGain();master.gain.value=volume
  // Several clips at once stay clear of clipping.
  toSpeakers(ctx,master)
  // The booth window cuts the top end. Early roof reflections use only
  // recorded material. Keep optional synthesized cues on an independent bus.
  filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=20000;filter.Q.value=-3;filter.connect(master)
  effects=ctx.createGain();effects.gain.value=0;effects.connect(master)
  reflection=ctx.createGain();reflection.gain.value=0;reflection.connect(master)
  const echo=ctx.createDelay(.1);echo.delayTime.value=.036;filter.connect(echo);echo.connect(reflection)

  noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
  const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1
  for(const [name,url] of Object.entries(clips)){
   const data=Uint8Array.from(atob(url.split(',')[1]),c=>c.charCodeAt(0))
   ctx.decodeAudioData(data.buffer).then(buf=>{if(name==='ratchet')for(const [part,from,long] of pieces)buffers[part]=cut(buf,from,long);else if(looped[name])addLoop(name,seamless(buf,looped[name]));else buffers[name]=buf}).catch(err=>console.warn('Jersey Devil audio clip failed to decode',name,err))
  }
  for(const [name,wave] of [['beep',beepWave],['horn',hornWave]]){const a=wave(ctx.sampleRate);buffers[name]=ctx.createBuffer(1,a.length,ctx.sampleRate);buffers[name].copyToChannel(a,0)}
  // Drive tires: gear motors under the platform and along the brakes.
  {const o=ctx.createOscillator(),o2=ctx.createOscillator(),f=ctx.createBiquadFilter(),h=ctx.createGain();o.type='sawtooth';o2.type='triangle';f.type='lowpass';f.frequency.value=620;h.gain.value=.4;motor={...out(effects),o,o2};o.connect(f);o2.connect(h).connect(f);f.connect(motor.g);o.start();o2.start()}
  // The chain in its trough while nothing hangs on it.
  {const n=ctx.createBufferSource(),f=ctx.createBiquadFilter(),l=ctx.createOscillator(),lg=ctx.createGain(),am=ctx.createGain();n.buffer=noise;n.loop=true;f.type='bandpass';f.Q.value=1.6;f.frequency.value=1500;am.gain.value=.5;l.type='sine';lg.gain.value=.45;l.connect(lg).connect(am.gain);chain={...out(effects),f,l};n.connect(f).connect(am).connect(chain.g);n.start();l.start()}
  // The power room: the compressor's motor, and the drives' fans.
  {const o=ctx.createOscillator(),q=ctx.createBiquadFilter();o.type='sawtooth';o.frequency.value=59;q.type='lowpass';q.frequency.value=260;pump=out(effects);o.connect(q).connect(pump.g);o.start()
   const n=ctx.createBufferSource(),w=ctx.createBiquadFilter();n.buffer=noise;n.loop=true;w.type='bandpass';w.frequency.value=620;w.Q.value=.6;fan=out(effects);n.connect(w).connect(fan.g);n.start()}
 }
 // One piece of a recording as a sample of its own.
 function cut(buf,from,long){
  const sr=buf.sampleRate,b=ctx.createBuffer(1,Math.round(long*sr),sr);b.copyToChannel(buf.getChannelData(0).subarray(Math.round(from*sr),Math.round(from*sr)+b.length),0);return b
 }
 function out(dest=filter){
  const g=ctx.createGain(),p=ctx.createStereoPanner?.();g.gain.value=0
  if(p)g.connect(p).connect(dest);else g.connect(dest)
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
 function addLoop(name,buf){const src=ctx.createBufferSource();src.buffer=buf;src.loop=true;const o=out(name==='room'?effects:filter);src.connect(o.g);src.start(0,Math.random()*buf.duration);loops[name]={...o,src}}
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
  const o=out(name==='beep'||name==='horn'?effects:filter),c={...o,src,key,vol,ref,where:typeof where==='function'?where:()=>where}
  const q=c.where();o.g.gain.value=vol*near(q,ref);if(o.p)o.p.pan.value=side(q)
  src.connect(o.g);src.onended=()=>playing.delete(c);src.start(ctx.currentTime,offset);playing.add(c)
 }
 // One short sample from a point, any number at once.
 function hit(name,vol,q,rate=1,at=0){
  const buf=buffers[name];if(!buf||vol<.004)return
  const src=ctx.createBufferSource(),o=out();src.buffer=buf;src.playbackRate.value=rate;o.g.gain.value=vol;if(o.p)o.p.pan.value=side(q)
  src.connect(o.g);src.start(ctx.currentTime+at)
 }
 function stop(c,tc=.05){if(!playing.delete(c))return;c.g.gain.cancelScheduledValues(ctx.currentTime);ease(c.g.gain,0,tc);c.src.stop(ctx.currentTime+tc*5)}
 function burst({freq=1200,q=1.2,dur=.25,vol=.4,type='bandpass',attack=.004,at=0}){
  if(natural)return
  const when=ctx.currentTime+at,src=ctx.createBufferSource();src.buffer=noise
  const f=ctx.createBiquadFilter();f.type=type;f.frequency.value=freq;f.Q.value=q
  const g=ctx.createGain();g.gain.setValueAtTime(0,when);g.gain.linearRampToValueAtTime(vol,when+attack);g.gain.exponentialRampToValueAtTime(.0001,when+dur)
  src.connect(f).connect(g).connect(effects);src.start(when,Math.random()*1.5,dur+.05)
 }
 function tone({freq=440,dur=.2,vol=.2,type='sine',at=0}){
  if(natural)return
  const when=ctx.currentTime+at,o=ctx.createOscillator();o.type=type;o.frequency.setValueAtTime(freq,when)
  const g=ctx.createGain();g.gain.setValueAtTime(0,when);g.gain.linearRampToValueAtTime(vol,when+.006);g.gain.exponentialRampToValueAtTime(.0001,when+dur)
  o.connect(g).connect(effects);o.start(when);o.stop(when+dur+.05)
 }
 const deck={x:0,y:P+1,z:0},desk={x:station.console.x,y:P+1.1,z:station.console.z+.4},speaker={x:0,y:P+3.4,z:2.6},roomAt={x:(plant.x0+plant.x1)/2,y:1.2,z:plant.z1-.7}
 // The beeper hangs in the roof by the booth, the horn on the lift's first column.
 const beepAt={x:3.95,y:P+2.9,z:-1.7},hornAt={x:22.6,y:P+2.6,z:-1.2}
 const point=s=>{const p=at(s);return {x:p.x,y:p.y+.8,z:p.z||0}}
 // Where a train is heard from: its car nearest the camera.
 const follow=t=>()=>{
  let best=null,d=1e9
  for(const pos of carS(t.s)){const q=point(pos),e=cam?Math.hypot(q.x-cam.position.x,q.y-cam.position.y,q.z-cam.position.z):0;if(e<d){d=e;best=q}}
  return best
 }
 const air=(v,at=0)=>{burst({freq:3600,q:.5,dur:.4,attack:.008,vol:.45*v,at});burst({freq:300,q:1,dur:.09,vol:.28*v,at})}
 function oneShots(s,events){
  const find=(...ph)=>s.trains.find(t=>ph.includes(t.phase))
  // Out on the track, where whoever has the release bar stands.
  const by=s.lever.by!=null?s.who(s.lever.by):null,out=by&&s.evac&&s.outThere(by)?{x:by.x,y:(by.y??P)+.6,z:by.z}:null
  for(const e of events){
   if(e==='arrive'){const t=[...s.platformTrains].pop();if(t)play('home',1.1,follow(t),{ref:9})}
   if(e==='brakeClose'||e==='brakeOpen'){const t=find('block','brakes','turn');if(t)air(.8*near(follow(t)(),12))}
   if(e==='halt'){for(const c of playing)if(c.key==='home')stop(c,.15);air(.9*near(deck,12));air(.5*near(deck,12),.18)}
   if(e==='stationHalt')air(.5*near(deck,10))
   if(e==='catch'){const v=near(point(chainStart),12);tone({freq:105,dur:.14,vol:.34*v,type:'triangle'});burst({freq:800,q:1.3,dur:.1,vol:.45*v});burst({freq:1500,q:1.5,dur:.05,vol:.25*v,at:.11})}
   if(e==='rollback'){const t=find('lift');if(t){const v=near(follow(t)(),14);for(const at of [0,.08])burst({freq:950,q:1.5,dur:.06,vol:.4*v,at})}}
   // The contacts at the platform's rear end let one bar's ratchet go; its pawls
   // fall back in when the screen locks it; its teeth while a bar comes down.
   if(e==='unlock'||e==='latch'){const v=near(out??{x:e==='latch'?0:-13.5,y:P+.3,z:.3},8);burst({freq:1500,q:2.2,dur:.03,vol:.3*v});burst({freq:620,q:1.6,dur:.05,vol:.24*v,at:.012})}
   if(e.startsWith('ratchet:')||e.startsWith('barHome:')){
    const [what,n,k]=e.split(':'),t=s.trains[n],q=t.phase==='station'?{x:seatX(t,+k),y:P+.95,z:.15}:point(carS(t.s)[k]),key=n+':'+k
    if(what==='barHome'){hit('barHome',.6*near(q,11),q,.95+.1*Math.random(),.03);continue}
    // One by one, not a buzz: those that would run into the last are left out.
    const now=ctx.currentTime,at=Math.max(now,(ticks.get(key)??0)+.024);if(at>now+.02)continue
    ticks.set(key,at)
    hit('click'+Math.floor(Math.random()*clickKinds),(.72+.2*Math.random())*near(q,11),q,.95+.12*Math.min(1,t.seats[k].h),at-now)
   }
   // The release bar: steel off its hooks or back on them.
   if(e==='barTake'){const v=near({x:-3.6,y:P+.8,z:3},8);for(const [at,f] of [[0,1],[.05,.8],[.16,1.15]]){tone({freq:1240*f,dur:.16,vol:.07*v,at});tone({freq:2870*f,dur:.09,vol:.05*v,at});burst({freq:2400,q:2,dur:.03,vol:.2*v,at})}}
   // An attendant's hands: a bar pushed and pulled, or swung up.
   if(e==='tug'){const v=near(deck,5);burst({freq:340,q:.7,dur:.12,attack:.02,vol:.24*v});burst({freq:300,q:.7,dur:.12,attack:.02,vol:.17*v,at:.26})}
   if(e==='lift'){const v=near({x:-9,y:P+1,z:.5},6);burst({freq:520,q:.8,dur:.28,attack:.06,vol:.17*v});burst({freq:260,q:1,dur:.07,vol:.22*v,at:.62})}
   if(e==='button'){const v=near(desk,3);burst({freq:2200,q:3,dur:.025,vol:.3*v});burst({freq:1500,q:3,dur:.025,vol:.2*v,at:.06})}
   if(e==='breaker'){const v=near(roomAt,4);burst({freq:620,q:1.1,dur:.09,vol:.75*v});tone({freq:120,dur:.13,vol:.45*v,type:'triangle'});burst({freq:2300,q:2.5,dur:.03,vol:.35*v,at:.012});burst({freq:380,q:1.2,dur:.12,vol:.35*v,at:.16})}
   // A cabinet's door: the swing handle turns its three-point latch out, the
   // sheet steel gives; shut again on its gasket, then the latch.
   if(e==='cabinetOpen'||e==='cabinetShut'){
    const v=near(roomAt,4),shut=e==='cabinetShut',latch=at=>{burst({freq:1900,q:3,dur:.03,vol:.3*v,at});tone({freq:310,dur:.07,vol:.16*v,type:'triangle',at:at+.02});burst({freq:900,q:1.6,dur:.05,vol:.34*v,at:at+.09})}
    if(shut){burst({freq:150,q:.8,dur:.16,vol:.7*v,at:.62});tone({freq:88,dur:.22,vol:.4*v,type:'triangle',at:.62});latch(.8)}else{latch(0);burst({freq:240,q:.8,dur:.12,vol:.35*v,at:.2});burst({freq:3100,q:9,dur:.3,attack:.12,vol:.035*v,at:.45})}
   }
   if(e.startsWith('fix:')||e.startsWith('check:')||e.startsWith('gate:'))toolSound(e,.8,{burst,tone,hit:(n,v,q,rate,at)=>hit(n,v,cam?.position??deck,rate,at)})
   if(e.startsWith('lockout:')){const [,what,where='booth']=e.split(':');lockSound(what,near(lockPoints[where][what==='take'?'holder':'switch'].at,3),{burst,tone})}
   if(e==='keyTurn'||e==='keyIn'||e==='keyOut'){const v=near(desk,3);burst({freq:1300,q:2,dur:.03,vol:.34*v});tone({freq:240,dur:.04,vol:.14*v,type:'triangle'});if(e!=='keyTurn')for(const at of [.1,.17,.27])burst({freq:4200,q:5,dur:.05,vol:.12*v,at})}
   // The contactors in the power room.
   if(e==='rideStart'){const v=near(roomAt,9);for(const [t,k] of [[0,1],[.16,.8]]){burst({freq:900,q:1.6,dur:.05,vol:.4*v*k,at:t});tone({freq:115,dur:.12,vol:.26*v*k,type:'triangle',at:t})}}
   // The horn first; then the brake of the lift's drive lets go and the chain moves.
   if(e==='liftStart')play('horn',.9,hornAt,{ref:26})
   if(e==='liftStop')for(const c of playing)if(c.key==='horn')stop(c,.03)
   if(e==='liftMove'||e==='liftStop'){const v=near({x:24.4,y:1,z:-.8},14);tone({freq:70,dur:.35,vol:.3*v,type:'triangle'});air(.4*v,.05)}
   if(e==='deny')tone({freq:330,dur:.35,vol:.15*near(desk,4),type:'square'})
   if(e==='alarm')for(let i=0;i<4;i++)tone({freq:465,dur:.24,vol:.11*near(desk,4),type:'square',at:i*.4})
   if(e==='tableMove'||e==='tableLock'){const v=near(point(onTable),12);tone({freq:90,dur:.12,vol:.3*v,type:'triangle'});burst({freq:700,q:1.4,dur:.1,vol:.35*v})}
   // A roll-up door: the motor over it, slats running into the guides.
   if(e==='bayDoor'){const v=near({x:bay.x,y:3.6,z:6.6},13);for(let i=0;i<30;i++)burst({freq:1500+300*(i%3),q:1.1,dur:.12,vol:.16*v,at:i*bay.door.up/30});tone({freq:104,dur:bay.door.up,vol:.1*v,type:'sawtooth'})}
   if(e==='bayDoorStop'){const v=near({x:bay.x,y:3.6,z:6.6},13);tone({freq:82,dur:.2,vol:.3*v,type:'triangle'});burst({freq:500,q:1,dur:.16,vol:.35*v})}
   if(e==='thunder'){burst({freq:90,q:.4,dur:3.2,attack:.25,vol:.5,type:'lowpass'});burst({freq:160,q:.5,dur:1.6,attack:.1,vol:.22,type:'lowpass',at:.7})}
   if(e==='pa'){const v=Math.max(near(speaker,16),near(desk,5));burst({freq:1100,q:.8,dur:.09,vol:.25*v});tone({freq:610,dur:.12,vol:.06*v,at:.05})}
   // The phone: somebody else speaks.
   if(e==='radio'&&s.radio[0]?.from!=='Booth'){const v=near(desk,3);for(const at of [0,.09,.18,.27])tone({freq:at%.18?1180:940,dur:.08,vol:.1*v,type:'triangle',at})}
  }
 }
 return {
  start,resume,
  update(s,{quiet,camera,events=[],volume:vol=.7,recordedOnly=false}={}){
   if(!ctx)return
   natural=recordedOnly;effects.gain.value=natural?0:1
   const pos=camera?.position,booth=pos&&inBooth(pos.x,pos.z)&&pos.y>P
   const roof=pos&&pos.x>station.rear&&pos.x<station.front&&pos.y>P&&pos.y<P+4&&Math.abs(pos.z)<5
   ease(filter.frequency,booth?4800:19000,.12)
   ease(reflection.gain,roof?(booth?.045:.095):0,.12)
   volume=vol;cam=camera;ease(master.gain,quiet?0:volume,.03)
   if(sim!==s||quiet)for(const c of playing)stop(c)
   if(sim!==s){done={};ticks.clear();beeps=-1}
   sim=s;if(quiet)return
   for(const c of playing){const q=c.where();ease(c.g.gain,c.vol*near(q,c.ref),.05);if(c.p)ease(c.p.pan,side(q),.05)}
   loop('room',(.32+.48*Math.min(1,(s.line?.people.length??0)/55))*near({x:0,y:P+1.5,z:0},14)+.04,{x:0,y:P+2,z:-4})
   // On the chain, from the hook to over the top.
   const up=s.trains.find(t=>t.phase==='lift'&&t.v>.05),uq=up&&follow(up)()
   loop('lift',up?1.5*near(uq,15)*Math.min(1,up.v/1.6):0,uq,up?.7+.3*Math.min(1.1,up.v/speeds.lift):1)
   const c=Math.abs(s.chainV),k=Math.min(1,c/speeds.lift),cq=[chainStart+4,(chainStart+crestS)/2,crestS-4].map(point).sort((a,b)=>near(b,8)-near(a,8))[0]
   ease(chain.g.gain,c>.03?(up?.12:.3)*(.35+.65*k)*near(cq,8):0,.12);ease(chain.f.frequency,900+900*k,.1);ease(chain.l.frequency,2+11*k,.1);if(chain.p)ease(chain.p.pan,side(cq),.1)
   // Once per lap each: a key per train and lap.
   const once=(t,name,when)=>{const id=t.id+':'+t.dispatchedAt;if(!when||done[name+t.id]===id)return false;done[name+t.id]=id;return true}
   const riding=cam&&s.trains.find(t=>{const q=follow(t)();return Math.hypot(q.x-cam.position.x,q.y-cam.position.y,q.z-cam.position.z)<2.6})
   for(const t of s.trains){
    const f=t.s+carS(0)[0]
    if(once(t,'drop',t.phase==='course'&&f>crestS+9&&f<crestS+40))play(riding===t?'rush':'drop',1.8,follow(t),{ref:32,offset:riding===t?1.2:0,key:'drop'+t.id})
    if(riding!==t){
     if(once(t,'dive',t.phase==='course'&&f>168&&f<190))play('pass',1.7,follow(t),{ref:28,key:'pass'+t.id})
     if(once(t,'stall',t.phase==='course'&&f>352&&f<374))play('hop',1.7,follow(t),{ref:28,key:'pass'+t.id})
     if(once(t,'roll',t.phase==='course'&&f>528&&f<548))play('pass',1.5,follow(t),{ref:26,key:'pass'+t.id})
     if(once(t,'hills',t.phase==='course2'&&f>718&&f<740))play('hop',1.7,follow(t),{ref:28,key:'pass'+t.id})
    }
    if(once(t,'block',t.phase==='block'&&t.v>speeds.blockOut+.8))play('block',1.4,follow(t),{ref:17})
    if(once(t,'brakes',t.phase==='brakes'&&t.v>4))play('brakes',1.5,follow(t),{ref:17})
   }
   const fast=s.trains.filter(t=>['course','course2'].includes(t.phase)&&t.v>2.5).sort((a,b)=>near(follow(b)(),30)-near(follow(a)(),30))[0],fq=fast&&follow(fast)()
   loop('roar',fast?2*near(fq,24)*Math.min(1,(fast.v/18)**1.4):0,fq,fast?.72+Math.min(.42,fast.v/62):1)
   // Rolling out of the brakes and round the turn; the tires' motors only where
   // there are any: on the transfer table, in the station and up to the chain.
   // Keep the recorded rolling sound through pre-station and the moving platform.
   // Compare audible level so a distant train cannot mask a nearby one at creep.
   let slow=null,sq=null,rolling=0
   for(const t of s.trains){
    if(!['launch','turn','block','brakes','pre','station'].includes(t.phase)||Math.abs(t.v)<=.03)continue
    const q=follow(t)(),level=near(q,11)*Math.min(1,Math.abs(t.v)/2.4)**.65
    if(level>rolling){slow=t;sq=q;rolling=level}
   }
   loop('turn',1.1*rolling,sq,slow?.68+Math.min(.42,Math.abs(slow.v)/7):1)
   const driven=s.trains.find(t=>t.phase==='launch'&&t.v>.03)||s.trains.find(t=>t.phase==='pre'&&t.v>.03),creep=s.platformTrains.find(t=>t.v>.03),mv=creep?.v??driven?.v??0,mq=creep?{x:Math.max(station.rear,Math.min(station.front,cam?cam.position.x:0)),y:P-.6,z:0}:driven&&follow(driven)()
   ease(motor.g.gain,mv>.03&&mq?.16*near(mq,7):0,.15);ease(motor.o.frequency,46+60*Math.min(1,mv/3),.15);ease(motor.o2.frequency,230+520*Math.min(1,mv/3),.15);if(motor.p&&mq)ease(motor.p.pan,side(mq),.1)
   {const v=near(roomAt,3.2);ease(pump.g.gain,s.pumping?.5*v:0,.12);if(s.pumping&&v>.02&&(s.time>=thumpAt||thumpAt-s.time>1)){thumpAt=s.time+.085;tone({freq:88,dur:.05,vol:.3*v,type:'triangle'});burst({freq:900,q:.8,dur:.03,vol:.1*v})}ease(fan.g.gain,s.supply.ready.lift>0?.07*v:0,.3)}
   oneShots(s,events)
   // A train with a bad wheel is heard as it goes by.
   for(const t of s.trains)if(Math.abs(t.v)>.25&&s.rattles?.(t)){const d=s.time*Math.min(9,Math.abs(t.v)*1.94);if(Math.floor(d)!==thud[t.id]){thud[t.id]=Math.floor(d);const v=near(follow(t)(),12);if(v>.03){burst({freq:260+90*Math.random(),q:1.4,dur:.07,vol:.55*v});burst({freq:1500,q:2,dur:.03,vol:.16*v})}}}
   // The beeper: on its own time as long as the station is starting.
   const n=s.stationOn&&s.startedAt!=null?Math.floor((s.time-s.startedAt)/beeper.every):-1
   if(n!==beeps){if(n>=0&&n<beeper.times)play('beep',.5,beepAt,{ref:13});beeps=n}
  }
 }
}
