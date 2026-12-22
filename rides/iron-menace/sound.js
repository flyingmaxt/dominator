// Iron Menace sounds, synthesised with Web Audio. No recording of the ride
// could be obtained for this project (see REALISM.md), so every sound here
// is a plain stand-in for its real source, placed where that source is and
// quieter with distance from the camera: the lift chain with the
// anti-rollback dogs clacking under the train, the drive tyres, the brakes
// closing and opening, the restraint locks, the front floor's drive, the
// gates, the holding brake's release and the train's roar on the drop,
// over the station room tone. The desk's buzzer for a refused command and
// the alarm beep are assumptions.
import {at,carS,marks,zones,joints,P} from './track.js'
import {transferTravel} from './equipment.js'
import {station} from './platform.js'

export function soundscape(){
 let ctx,master,noise,sim,cam,volume=.7
 const loops={}
 let nextDog=0
 function start(){
  if(ctx){ctx.resume();return}
  const AC=globalThis.AudioContext||globalThis.webkitAudioContext
  if(!AC)return
  ctx=new AC()
  master=ctx.createGain();master.gain.value=volume;master.connect(ctx.destination)
  noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
  const d=noise.getChannelData(0);let b=0
  for(let i=0;i<d.length;i++){const w=Math.random()*2-1;b=.97*b+.03*w;d[i]=w*.6+b*3}
  // Continuous sources: filtered noise and a low tone each.
  loops.room=loop('lowpass',380,.7,48)
  loops.tyres=loop('bandpass',260,1.4,72)
  loops.chain=loop('bandpass',900,2.2,46)
  loops.roar=loop('bandpass',520,.6,0)
  loops.floor=loop('lowpass',900,1,118,'sawtooth')
  loops.transfer=loop('lowpass',500,1,62,'sawtooth')
  loops.eddy=loop('bandpass',900,5,0)
  loops.room.og.gain.value=.12
 }
 function loop(type,freq,q,hum,wave='sine'){
  const src=ctx.createBufferSource();src.buffer=noise;src.loop=true
  const f=ctx.createBiquadFilter();f.type=type;f.frequency.value=freq;f.Q.value=q
  const g=ctx.createGain();g.gain.value=0
  src.connect(f).connect(g).connect(master);src.start()
  let osc=null,og=null
  if(hum){osc=ctx.createOscillator();osc.type=wave;osc.frequency.value=hum;og=ctx.createGain();og.gain.value=0;osc.connect(og).connect(g);osc.start()}
  return {g,f,osc,og}
 }
 const set=(param,v,tc=.08)=>param.setTargetAtTime(v,ctx.currentTime,tc)
 // How loud a source at a point sounds from the camera.
 function near(x,y,z,ref=10){
  if(!cam)return .5
  const d=Math.hypot(x-cam.x,y-cam.y,z-cam.z)
  return 1/(1+(d/ref)**2)
 }
 function burst({freq=1200,q=1.2,dur=.25,vol=.4,type='bandpass',attack=.004,at=0}){
  const when=ctx.currentTime+at
  const src=ctx.createBufferSource();src.buffer=noise
  const f=ctx.createBiquadFilter();f.type=type;f.frequency.value=freq;f.Q.value=q
  const g=ctx.createGain();g.gain.setValueAtTime(0,when);g.gain.linearRampToValueAtTime(vol,when+attack);g.gain.exponentialRampToValueAtTime(.0001,when+dur)
  src.connect(f).connect(g).connect(master);src.start(when,Math.random()*1.5,dur+.05)
 }
 function tone({freq=440,dur=.2,vol=.2,type='sine',glide=0,at=0}){
  const when=ctx.currentTime+at
  const o=ctx.createOscillator();o.type=type;o.frequency.setValueAtTime(freq,when)
  if(glide)o.frequency.exponentialRampToValueAtTime(freq*glide,when+dur)
  const g=ctx.createGain();g.gain.setValueAtTime(0,when);g.gain.linearRampToValueAtTime(vol,when+.006);g.gain.exponentialRampToValueAtTime(.0001,when+dur)
  o.connect(g).connect(master);o.start(when);o.stop(when+dur+.05)
 }
 const deck={x:0,y:P+1,z:0},desk={x:station.console.x,y:P+1,z:station.console.z-.6}
 const transferAt=s=>({x:(joints[0]+joints[1])/2,y:P,z:2.5+transferTravel*s.table.pos})
 const brakeAt=m=>{const p=at(m);return {x:p.x,y:p.y,z:0}}
 function oneShots(s,events){
  const k=(p,ref)=>near(p.x,p.y,p.z,ref)
  for(const e of events){
   if(e==='lock'){const v=k(deck,9);for(let i=0;i<6;i++)burst({freq:1800,q:.8,dur:.09,vol:.25*v,at:i*.03+Math.random()*.05});burst({freq:500,q:.7,dur:.5,vol:.18*v,at:.12})}
   if(e==='unlock'){const v=k(deck,9);burst({freq:2600,q:.5,dur:.9,vol:.22*v});for(let i=0;i<5;i++)burst({freq:900,q:1,dur:.08,vol:.2*v,at:.25+i*.04})}
   if(e==='gate'){const v=k({x:0,y:P+1,z:station.gateZ},6);tone({freq:180,dur:.12,vol:.25*v,type:'triangle'});burst({freq:3000,q:4,dur:.08,vol:.12*v})}
   if(e==='check'){const v=k(deck,5);burst({freq:700,q:1,dur:.06,vol:.18*v})}
   if(e==='floor'){const v=k(deck,9);burst({freq:2000,q:.6,dur:.35,vol:.12*v})}
   if(e==='floorEnd'){const v=k(deck,9);tone({freq:90,dur:.18,vol:.3*v,type:'triangle'})}
   if(e==='brakeClose'||e==='brakeOpen'){
    const tr=s.trains.find(t=>['br1Hold','br2Hold','br1','br2'].includes(t.phase))
    const p=tr?brakeAt(tr.s):brakeAt(marks.br2),v=k(p,14)
    burst({freq:e==='brakeOpen'?3200:2200,q:.5,dur:e==='brakeOpen'?.8:.5,vol:.3*v})
   }
   if(e==='return'){const p=brakeAt(zones.magnets[0]),v=k(p,18);burst({freq:1400,q:3,dur:1.6,vol:.25*v,attack:.08});tone({freq:1900,dur:1.4,vol:.05*v,glide:.7})}
   if(e==='hold'){const p=brakeAt(marks.hold),v=k(p,16);burst({freq:2000,q:.7,dur:.6,vol:.3*v})}
   if(e==='holdOpen'){const p=brakeAt(marks.hold),v=k(p,16);burst({freq:3000,q:.4,dur:1.1,vol:.35*v})}
   if(e==='deny')tone({freq:330,dur:.35,vol:.16*k(desk,4),type:'square'})
   if(e==='alarm'){for(let i=0;i<3;i++)tone({freq:880,dur:.14,vol:.12*k(desk,4),type:'square',at:i*.25})}
   if(e==='halt'){const v=k(deck,25);burst({freq:2400,q:.5,dur:1,vol:.3*v})}
   // The transfer track: its pins with their air, and stopping at the end.
   if(e==='pin'){const v=k(transferAt(s),9);burst({freq:2600,q:.6,dur:.5,vol:.22*v});tone({freq:140,dur:.12,vol:.3*v,type:'triangle',at:1.2});burst({freq:700,q:1.2,dur:.1,vol:.3*v,at:1.2})}
   if(e==='tableStop'){const v=k(transferAt(s),9);tone({freq:80,dur:.25,vol:.3*v,type:'triangle'});burst({freq:420,q:1,dur:.2,vol:.25*v})}
   if(e==='panelButton'){const v=k(transferAt(s),3);burst({freq:2400,q:3,dur:.03,vol:.2*v});burst({freq:1500,q:3,dur:.03,vol:.14*v,at:.05})}
  }
 }
 return {
  start,
  update(s,{quiet,camera,events=[],volume:vol=.7}={}){
   if(!ctx)return
   volume=vol;cam=camera
   set(master.gain,quiet?0:volume,.03)
   if(quiet){sim=s;return}
   sim=s
   // Station room: fans, voices, the building's hum.
   set(loops.room.g.gain,.05*near(0,P+2,0,14)+.012)
   // Drive tyres: wherever a train is moving on them near the station.
   let tyre=0,tyreSpeed=0
   for(const t of s.trains){
    if(!['advance','depart','br2','shunt'].includes(t.phase)||Math.abs(t.v)<.05)continue
    const bay=t.phase==='shunt',p=at(carS(t.s)[1]),v=near(p.x+(bay?11.4*t.st:0),p.y,bay?transferTravel:0,9)*Math.min(1,Math.abs(t.v)/3)
    if(v>tyre){tyre=v;tyreSpeed=Math.abs(t.v)}
   }
   set(loops.tyres.g.gain,.26*tyre);set(loops.tyres.f.frequency,180+tyreSpeed*40);loops.tyres.osc&&set(loops.tyres.osc.frequency,50+tyreSpeed*18)
   set(loops.tyres.og.gain,.4*tyre)
   // The lift chain runs whether or not a train is on it; the dogs clack
   // under a train being pulled up.
   const lifting=s.trains.find(t=>(t.phase==='lift'||t.phase==='depart'&&t.s>zones.chain[0])&&t.v>.1)
   let cv=0
   if(s.chainOn){const p=lifting?at(carS(lifting.s)[1]):at((zones.chain[0]+zones.chain[1])/2);cv=near(p.x,p.y,0,lifting?14:10)}
   set(loops.chain.g.gain,.16*cv);set(loops.chain.og.gain,.5*cv)
   if(lifting&&ctx.currentTime>=nextDog){
    const p=at(carS(lifting.s)[2]),v=near(p.x,p.y,0,14)
    // About one clack every 0.45 m of the ratchet strip.
    for(let i=0;i<3;i++)burst({freq:2400,q:2,dur:.05,vol:.32*v,at:i*.055})
    nextDog=ctx.currentTime+.45/Math.max(.5,lifting.v)
   }
   // Roar on the drop, from the train's position.
   const dropping=s.trains.find(t=>t.phase==='drop')
   let rv=0,rf=400
   if(dropping){const p=at(carS(dropping.s)[1]);rv=near(p.x,p.y,0,24)*Math.min(1,dropping.v/20);rf=300+dropping.v*22}
   const back=s.trains.find(t=>t.phase==='br1'&&t.v>3)
   if(back){const p=at(back.s),v=near(p.x,p.y,0,20)*.7;if(v>rv){rv=v;rf=700}}
   set(loops.roar.g.gain,.5*rv,.15);set(loops.roar.f.frequency,rf)
   // Front floor drive.
   const moving=s.floor!==s.floorCmd
   set(loops.floor.g.gain,moving?.07*near(station.aisle(0),P,0,7):0,.05);set(loops.floor.og.gain,moving?.3:0)
   // The transfer track's drive while it travels.
   const q=transferAt(s),tm=s.table.moving?near(q.x,q.y,q.z,10):0
   set(loops.transfer.g.gain,.12*tm,.06);set(loops.transfer.og.gain,.5*tm,.06)
   // The magnets' hum under a train being slowed by the raised fins.
   const braking=s.trains.find(t=>t.phase==='br1'&&t.s>zones.magnets[0]-2&&t.v>1)
   let ev=0
   if(braking){const p=at(braking.s);ev=near(p.x,p.y,0,14)*Math.min(1,braking.v/9);set(loops.eddy.f.frequency,240+braking.v*70)}
   set(loops.eddy.g.gain,.5*ev,.06)
   oneShots(s,events)
  }
 }
}
