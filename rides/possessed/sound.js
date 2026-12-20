// Possessed's sounds, synthesised: the stators' hum rising with speed while
// they push or brake, wind and wheel roar with speed, pneumatic hisses for the
// harness release and the brakes, clicks for the desk. A game soundscape,
// not recordings of the ride.
export function soundscape(){
 let ctx=null,master,lim,limGain,roar,roarGain,noise
 function start(){
  if(ctx){ctx.resume?.();return}
  const AC=globalThis.AudioContext||globalThis.webkitAudioContext
  if(!AC)return
  ctx=new AC();master=ctx.createGain();master.gain.value=.5;master.connect(ctx.destination)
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
   if(e==='release')burst(1.1,1800,.35)
   else if(e==='home')burst(.7,900,.25)
   else if(e==='lock')tone(900,.025,.05,'square')
   else if(e==='estop'){tone(70,.4,.3,'sine');burst(.5,300,.3,'lowpass')}
   else if(e==='refused')tone(320,.18,.08)
   else if(e==='fault'){tone(880,.25,.06);setTimeout(()=>tone(660,.25,.06),260)}
  },
  update(s,quiet){
   if(!ctx)return
   const t=ctx.currentTime,tr=s.train,v=Math.abs(tr.v)
   const push=quiet?0:Math.min(1,Math.abs(tr.thrust)/3.5)
   lim.frequency.setTargetAtTime(90+v*11,t,.05)
   limGain.gain.setTargetAtTime(push*.22,t,.06)
   roarGain.gain.setTargetAtTime(quiet?0:Math.min(.5,(v/30)**2*.5),t,.1)
  }
 }
}
