// Only recordings from the supplied videos. The two perspectives share a
// launch-time origin. Muting, changing views and coming back from fast
// forward all seek to the current train time. See REALISM.md for sources.
import platform from './audio/platform.mp3'
import front from './audio/front.mp3'
import station from './audio/station.mp3'
import contact from './audio/contact.mp3'
import tooth0 from './audio/tooth0.mp3'
import tooth1 from './audio/tooth1.mp3'
import tooth2 from './audio/tooth2.mp3'
import tooth3 from './audio/tooth3.mp3'

export function soundscape(){
 let ctx,master,ride,room,sim
 const buffers={},playing=new Set()
 function start(){
  if(ctx){ctx.resume();return}
  const AC=globalThis.AudioContext||globalThis.webkitAudioContext
  if(!AC)return
  ctx=new AC()
  master=ctx.createGain();master.gain.value=.72;master.connect(ctx.destination)
  for(const [name,url] of Object.entries({platform,front,station,contact,tooth0,tooth1,tooth2,tooth3})){
   const data=Uint8Array.from(atob(url.split(',')[1]),c=>c.charCodeAt(0))
   ctx.decodeAudioData(data.buffer).then(buf=>{buffers[name]=buf}).catch(()=>{})
  }
 }
 function play(name,volume,offset=0,delay=0){
  const buffer=buffers[name]
  if(!buffer||offset>=buffer.duration)return
  const src=ctx.createBufferSource(),gain=ctx.createGain(),when=ctx.currentTime+delay
  src.buffer=buffer;src.loop=name==='station'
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
  update(s,quiet,seat,events){
   if(!ctx)return
   if(sim!==s||quiet){
    for(const clip of playing)stop(clip)
    sim=s;ride=room=null
   }
   if(quiet)return
   const tr=s.train,name=seat?'front':'platform'
   const moving=!tr.estop&&(tr.phase==='launch'||tr.phase==='return'||tr.phase==='creep'&&tr.pass===5)
   if(!room&&!moving)room=play('station',.107)
   if(room&&moving){stop(room);room=null}
   if(ride&&(!moving||ride.name!==name||Math.abs(ctx.currentTime-ride.origin-tr.t)>.32)){
    stop(ride);ride=null
   }
   if(!ride&&moving)ride=play(name,1,tr.t)

   // Preserve tooth spacing even when several crossings arrive in a
   // single frame. Limit the combined gain of simultaneous seat checks.
   const teeth=events.filter(e=>e.kind==='tooth')
   const voices=new Set(teeth.map(e=>e.seat)).size
   const earliest=teeth.reduce((t,e)=>Math.min(t,e.at),s.time)
   for(const e of teeth){
    const sample=(e.seat+[0,2,1,3,2,0,3,1,2,3][e.i])%4
    play('tooth'+sample,(e.i===9?.34:.23)/Math.max(1,voices**.72),0,e.at-earliest)
   }
   if(events.includes('contact'))play('contact',.91)
  }
 }
}
