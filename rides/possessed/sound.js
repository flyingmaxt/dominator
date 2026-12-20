// Short location sounds cut from the supplied off-ride and front-seat
// videos. See REALISM.md for source windows. The generated bed covers
// speed, distance and browsers without MP3 decoding.
import launch from './audio/launch.mp3'
import onboard from './audio/onboard.mp3'
import inbound from './audio/pass-back.mp3'
import outbound from './audio/pass-out.mp3'
import braking from './audio/brake.mp3'
import jog from './audio/jog.mp3'
export function soundscape(){
 let ctx=null,master,lim,limGain,roar,roarGain,noise
 const buffers={}
 let train,active,played
 function stop(){
  if(active){active.stop();active=null}
 }
 function play(name,offset){
  if(!buffers[name]||offset>=buffers[name].duration)return
  stop()
  const src=ctx.createBufferSource()
  src.buffer=buffers[name]
  src.connect(master);src.start(0,offset)
  active=src
  src.onended=()=>{if(active===src)active=null}
 }
 function sync(tr,quiet,seat){
  if(train!==tr){stop();train=tr;played=new Set()}
  if(quiet||tr.estop||tr.done){stop();return}
  // A different load changes the arrival time. Trigger each pass by
  // remaining distance rather than playing a fixed one-minute soundtrack.
  const p=tr.pass
  if(tr.phase==='launch'&&p===0&&tr.t<3){
   const name=seat?'onboard':'launch'
   if(buffers[name]&&!played.has(p)){played.add(p);play(name,tr.t)}
  }else if(tr.phase==='launch'&&p>0&&!played.has(p)){
   const inboundLeg=p%2===1,dir=inboundLeg?-1:1
   if(dir*tr.v>0&&-dir*tr.s<(inboundLeg?45:32)){
    played.add(p);play(inboundLeg?'inbound':'outbound',0)
   }
  }else if(tr.phase==='return'&&tr.s<62&&!played.has('brake')){
   played.add('brake');play('braking',0)
  }else if(tr.phase==='creep'&&p===5&&!played.has('jog')){
   played.add('jog');play('jog',0)
  }
 }
 function start(){
  if(ctx){ctx.resume?.();return}
  const AC=globalThis.AudioContext||globalThis.webkitAudioContext
  if(!AC)return
  ctx=new AC();master=ctx.createGain();master.gain.value=.5;master.connect(ctx.destination)
  for(const [name,url] of Object.entries({launch,onboard,inbound,outbound,braking,jog})){
   const data=Uint8Array.from(atob(url.split(',')[1]),c=>c.charCodeAt(0))
   ctx.decodeAudioData(data.buffer).then(buf=>{buffers[name]=buf}).catch(()=>{})
  }
  const len=ctx.sampleRate*2,buf=ctx.createBuffer(1,len,ctx.sampleRate),d=buf.getChannelData(0)
  for(let i=0;i<len;i++)d[i]=Math.random()*2-1
  noise=buf
  lim=ctx.createOscillator();lim.type='sawtooth';lim.frequency.value=120
  const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=900
  limGain=ctx.createGain();limGain.gain.value=0
  lim.connect(lp).connect(limGain).connect(master);lim.start()
  roar=ctx.createBufferSource();roar.buffer=noise;roar.loop=true
  const bp=ctx.createBiquadFilter();bp.type='lowpass';bp.frequency.value=500
  roarGain=ctx.createGain();roarGain.gain.value=0
  roar.connect(bp).connect(roarGain).connect(master);roar.start()
 }
 function burst(dur,freq,gain,type='highpass'){
  if(!ctx)return
  const src=ctx.createBufferSource();src.buffer=noise
  const f=ctx.createBiquadFilter();f.type=type;f.frequency.value=freq
  const g=ctx.createGain(),t=ctx.currentTime
  g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.001,t+dur)
  src.connect(f).connect(g).connect(master);src.start(t);src.stop(t+dur+.05)
 }
 function tone(freq,dur,gain=.15,type='square'){
  if(!ctx)return
  const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime
  o.type=type;o.frequency.value=freq
  g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.001,t+dur)
  o.connect(g).connect(master);o.start(t);o.stop(t+dur+.05)
 }
 return {
  start,
  click(kind){if(kind==='key'||kind==='sel')tone(1800,.03,.08,'triangle');else tone(2400,.02,.06,'triangle')},
  event(e){
   if(e==='magnet'){burst(.083,620,.21,'lowpass');tone(372,.08,.12,'triangle')}
   else if(e==='tug'){burst(.065,1250,.085);tone(640,.085,.08,'triangle')}
   else if(e==='release')burst(1.1,1800,.35)
   else if(e==='home')burst(.7,900,.25)
   else if(e==='lock')tone(900,.025,.05,'square')
   else if(e==='estop'){tone(70,.4,.3,'sine');burst(.5,300,.3,'lowpass')}
   else if(e==='refused')tone(320,.18,.08)
   else if(e==='fault'){tone(880,.25,.06);setTimeout(()=>tone(660,.25,.06),260)}
  },
  update(s,quiet,seat){
   if(!ctx)return
   const t=ctx.currentTime,tr=s.train,v=Math.abs(tr.v)
   sync(tr,quiet,seat)
   const blend=active?.17:1
   const push=quiet?0:Math.min(1,Math.abs(tr.thrust)/3.5)
   lim.frequency.setTargetAtTime(90+v*11,t,.05)
   limGain.gain.setTargetAtTime(push*.17*blend,t,.06)
   roarGain.gain.setTargetAtTime(quiet?0:Math.min(.5,(v/30)**2*.46*blend),t,.1)
  }
 }
}
