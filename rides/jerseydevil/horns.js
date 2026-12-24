// The two warnings Jersey Devil Coaster gives before something moves, as
// samples: the beeper before the station's tires start, and the horn before
// the lift's chain does. DOM-free; sound.js plays them.
//
// The beeper is the real one, measured in the back-seat video as a train waits
// behind the station (2:23 to 2:36): a tone of 1,013 Hz with little above it,
// on for 0.4 s in every 0.91, fourteen times. The train rolls 1.1 s after the
// first beep, and it goes on beeping while the train is under way. No video
// has the lift being started; its horn is modeled on the usual electric one
// before a conveyor starts: a plate struck 120 times a second behind a short bell.
export const beeper={freq:1013.1,on:.4,every:.91,times:14,lead:1.1}
export const horn={hum:120,on:2.1,lead:2.2}
const tau=2*Math.PI
// Under the station's metal roof: the first echoes off the deck, the sheets and
// the booth, then a short, dull tail.
function room(dry,sr,wet,tail=.5){
 const n=dry.length+Math.floor(tail*sr*1.6),o=new Float32Array(n);o.set(dry)
 for(const [t,g] of [[.0113,.5],[.0171,-.36],[.0237,.3],[.0341,-.22],[.0463,.17]]){const d=Math.floor(t*sr);for(let i=0;i<dry.length;i++)o[i+d]+=dry[i]*g*wet}
 const sum=new Float32Array(n)
 for(const t of [.0397,.0453,.0521,.0587]){
  const d=Math.floor(t*sr),fb=10**(-3*t/tail),b=new Float32Array(d);let low=0
  for(let i=0,k=0;i<n;i++){const y=b[k];low+=(y-low)*.45;b[k]=(i<dry.length?dry[i]:0)+low*fb;sum[i]+=y;if(++k===d)k=0}
 }
 for(let i=0;i<n;i++)o[i]+=sum[i]*.16*wet
 return o
}
const level=(a,to)=>{let m=0;for(const v of a)m=Math.max(m,Math.abs(v));for(let i=0;i<a.length;i++)a[i]*=to/m;return a}
// One beep.
export function beepWave(sr){
 const n=Math.floor((beeper.on+.02)*sr),a=new Float32Array(n);let ph=0
 for(let i=0;i<n;i++){
  const t=i/sr,f=beeper.freq*(1-.012*Math.exp(-t/.006)),e=Math.min(1,t/.005)*(t<beeper.on?1:Math.exp(-(t-beeper.on)/.005));ph+=tau*f/sr
  a[i]=e*(Math.sin(ph)+.1*Math.sin(2*ph+.6)+.022*Math.sin(3*ph)+.022*Math.sin(4*ph+1.1)+.01*Math.sin(5*ph))
 }
 return level(room(a,sr,.5,.32),.9)
}
// The whole blast. Each stroke of the plate rings in the bell.
export function hornWave(sr){
 const n=Math.floor((horn.on+.25)*sr),a=new Float32Array(n)
 const bell=[[388,.9965,.9],[742,.996,.95],[1180,.9945,1],[1790,.992,.9],[2650,.988,.6],[3700,.98,.3]].map(([f,r,g])=>{const q=r**(44100/sr);return {b1:2*q*Math.cos(tau*f/sr),b2:-q*q,g:g*(1-q),y1:0,y2:0}})
 let ph=0,k=1
 for(let i=0;i<n;i++){
  const t=i/sr,up=1-Math.exp(-t/.05),e=(t<horn.on?up:up*Math.exp(-(t-horn.on)/.035)),was=ph
  ph+=horn.hum*(.86+.14*(1-Math.exp(-t/.09)))/sr
  if(Math.floor(ph)!==Math.floor(was))k=.94+.12*((Math.floor(ph)*.754877)%1)
  // The plate snaps against its stop and springs back.
  const p=ph%1,hit=(p<.09?Math.sin(p/.09*Math.PI)*1.6:p<.5?-.34:.1)*k*e
  let s=0;for(const q of bell){const y=hit*q.g+q.b1*q.y1+q.b2*q.y2;q.y2=q.y1;q.y1=y;s+=y}
  a[i]=Math.tanh(s*3.2+hit*.25)
 }
 let x1=0,y1=0;for(let i=0;i<n;i++){const y=a[i]-x1+.985*y1;x1=a[i];a[i]=y1=y}
 return level(room(a,sr,.42,.45),.9)
}
