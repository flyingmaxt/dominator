// Only recordings from the supplied videos. The two perspectives share a
// launch-time origin. Muting, changing views and coming back from fast
// forward all seek to the current train time. See REALISM.md for sources.
// The startup horn and the light curtain tone are from the Vertical
// Velocity control system video (one beep of the horn, and the tone).
import platform from './audio/platform.mp3'
import front from './audio/front.mp3'
import station from './audio/station.mp3'
import contact from './audio/contact.mp3'
import horn from './audio/horn.mp3'
import curtain from './audio/curtain.mp3'

export function soundscape(){
 let ctx,master,ride,room,sim
 const buffers={},playing=new Set()
 function start(){
  if(ctx){ctx.resume();return}
  const AC=globalThis.AudioContext||globalThis.webkitAudioContext
  if(!AC)return
  ctx=new AC()
  master=ctx.createGain();master.gain.value=.72;master.connect(ctx.destination)
  for(const [name,url] of Object.entries({platform,front,station,contact,horn,curtain})){
   const data=Uint8Array.from(atob(url.split(',')[1]),c=>c.charCodeAt(0))
   ctx.decodeAudioData(data.buffer).then(buf=>{buffers[name]=buf}).catch(()=>{})
  }
 }
 function play(name,volume,offset=0,loop=null){
  const buffer=buffers[name]
  if(!buffer||offset>=buffer.duration)return
  const src=ctx.createBufferSource(),gain=ctx.createGain(),when=ctx.currentTime
  src.buffer=buffer;src.loop=name==='station'||!!loop
  if(loop){src.loopStart=loop[0];src.loopEnd=loop[1]}
  gain.gain.setValueAtTime(0,when)
  gain.gain.linearRampToValueAtTime(volume,when+(offset||src.loop?.055:.003))
  src.connect(gain).connect(master)
  const clip={src,gain,name,origin:when-offset}
  src.onended=()=>playing.delete(clip)
  src.start(when,offset);playing.add(clip)
  return clip
 }
 function stop(clip){
  if(!playing.delete(clip))return
  const now=ctx.currentTime
  clip.gain.gain.cancelScheduledValues(now)
  clip.gain.gain.setTargetAtTime(0,now,.009)
  clip.src.stop(now+.05)
 }
 return {
  start,
  update(s,quiet,seat,events,view,volume=.72){
   if(!ctx)return
   master.gain.setTargetAtTime(volume,ctx.currentTime,.025)
   if(sim!==s||quiet){
    for(const clip of playing)stop(clip)
    sim=s;ride=room=null
   }
   if(quiet)return
   const tr=s.train,name=seat?'front':'platform'
   const moving=!tr.estop&&s.run!==false&&(tr.phase==='launch'||tr.phase==='return'||tr.phase==='creep'&&tr.pass===5)
   // The station room tone is mostly the LIM cooling fans: an E-stop
   // turns them off and the station goes quiet.
   const fans=s.fans??true
   if(!room&&!moving&&fans)room=play('station',.107)
   if(room&&(moving||!fans)){stop(room);room=null}
   // Recovery uses only the recorded slow return. Never restart the
   // launch tape for a manual jog. A coast has no isolated source.
   const jog=!tr.estop&&(tr.jogSpeed||tr.moving&&(tr.phase==='drive'||tr.phase==='creep'&&(!s.run||tr.homing||tr.pass!==5)))
   const volumeAtView=seat?1:view==='booth'?.65:view==='queue'?.37:view==='offride'?.75:.95
   const key=jog?'jog':moving?'cycle':''
   if(ride&&(!key||ride.key!==key||ride.name!==name||!playing.has(ride)||!jog&&Math.abs(ctx.currentTime-ride.origin-tr.t)>.32)){
    stop(ride);ride=null
   }
   if(!ride&&key){
    ride=jog?play(name,.48*volumeAtView,50,[50,56]):play(name,volumeAtView,tr.t)
    if(ride)ride.key=key
   }
   if(ride)ride.gain.gain.setTargetAtTime(volumeAtView*(jog?.48:1),ctx.currentTime,.09)

   if(events.includes('contact'))play('contact',.91*volumeAtView)
   if(events.includes('horn'))play('horn',.5)
   if(events.includes('curtain'))play('curtain',.5)
  }
 }
}
