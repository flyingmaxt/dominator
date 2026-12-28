// Locking a ride out by hand, shared by the rides: a rotary LOCKOUT switch, a
// hasp that goes through it at OFF, everybody's own padlock on the hasp with
// its key in their pocket, and a holder where it all hangs when it is not used.
// DOM-free. A ride keeps one record per place in s.lockout (rest()), says what
// its control system senses (lockSensed) and mixes lockHands(points) in.
//
// The control system senses the switch, nothing else. The hasp, the locks and
// their keys are the crew's own business and never on its screen.
export const hung=4              // padlocks on each holder
// One hand's work after another. where: at the switch or the holder; len: how
// long somebody takes over it. name: the switch as its plate has it.
export const stepsFor=name=>({
 off:{where:'switch',len:1,label:'Turn the '+name+' switch OFF'},
 take:{where:'holder',len:1.2,label:'Take the hasp and a padlock off the holder'},
 hasp:{where:'switch',len:1.3,label:'Put the hasp through the switch'},
 lock:{where:'switch',len:1.1,label:'Close your padlock on the hasp'},
 key:{where:'switch',len:.8,label:'Take the key out and keep it'},
 keyIn:{where:'switch',len:1.3,label:'Key in, take your padlock off'},
 haspOff:{where:'switch',len:1,label:'Take the hasp off the switch'},
 on:{where:'switch',len:1,label:'Turn the '+name+' switch ON'},
 hang:{where:'holder',len:1.2,label:'Hang it back on the holder'}
})
const who2=who=>who==='maintenance'?'maintenance':who==='second'?'the second technician':who==='op'?'the operator':'an attendant'
export const rest=()=>({on:true,hasp:false,locks:[],hands:{},work:{}})
// points: the switch's and the holder's places (a ride's lockout.js).
export const lockHands=(points,lockSteps)=>({
 // The switch ON and everything back on the holder.
 lockRest(at){const q=this.lockout[at];return q.on&&!q.hasp&&!q.locks.length&&!Object.keys(q.hands).length},
 // Somebody in the middle of it: a lock on the hasp or in their hand.
 lockBusy(at,who){const q=this.lockout[at];return q.locks.some(l=>l.who===who)||who in q.hands||who in q.work},
 // ---- What somebody does next, or null when there is nothing left. on: true
 // to lock out, false to clear it, left out for whichever they are at.
 lockNext(at,who,on){
  const q=this.lockout[at],mine=q.locks.find(l=>l.who===who),h=q.hands[who]
  if(on===undefined)on=mine?mine.key:!h?.back
  if(on){
   if(mine)return mine.key?'key':null
   if(q.on)return 'off'
   return !h?.lock?'take':!q.hasp?'hasp':'lock'
  }
  if(mine)return 'keyIn'
  if(q.hasp&&!q.locks.length)return 'haspOff'
  if(!q.on&&!q.hasp&&!Object.entries(q.hands).some(([k,n])=>k!==String(who)&&!n.back))return 'on'
  return h?'hang':null
 },
 // Does it. Returns why not, or null.
 lockDo(at,step,who){
  const q=this.lockout[at],h=q.hands[who],mine=q.locks.find(l=>l.who===who),done=k=>{this.event('lockout:'+k+':'+at);return null}
  if(step==='off'||step==='on'){
   const on=step==='on';if(q.on===on)return null
   if(on&&q.hasp)return 'The hasp is through the switch, so it does not turn. '+(q.locks.length?'The locks come off first, then the hasp.':'Take the hasp off first.')
   q.on=on;this.lockSensed(at);return done('switch')
  }
  if(step==='take'){
   if(h||mine)return null
   if(q.locks.length+Object.values(q.hands).filter(n=>n.lock).length>=hung)return 'There is no padlock left on the holder.'
   q.hands[who]={lock:true,hasp:!q.hasp&&!Object.values(q.hands).some(n=>n.hasp)};return done('take')
  }
  if(step==='hasp'){
   if(q.on)return 'The hasp only goes through the switch when it is OFF.'
   if(q.hasp)return null
   const from=h?.hasp?h:Object.values(q.hands).find(n=>n.hasp);if(from)from.hasp=false
   q.hasp=true;return done('hasp')
  }
  if(step==='lock'){
   if(!q.hasp)return 'The hasp has to be on the switch first.'
   if(!h?.lock)return 'Take a padlock off the holder first.'
   delete q.hands[who];q.locks.push({who,key:true,at:this.time});return done('padlock')
  }
  if(step==='key'){if(!mine?.key)return null;mine.key=false;mine.at=this.time;return done('key')}
  if(step==='keyIn'){
   if(!mine)return 'That is not your lock. Only whoever hung a lock takes it off.'
   q.locks.splice(q.locks.indexOf(mine),1);q.hands[who]={lock:true,hasp:false,back:true};return done('padlock')
  }
  if(step==='haspOff'){
   if(q.locks.length)return 'There is still a lock on the hasp. It is '+(q.locks[0].who===who?'yours: take it off first.':who2(q.locks[0].who)+"'s, and only they take it off.")
   if(!q.hasp)return null
   q.hasp=false;q.hands[who]={lock:false,...h,hasp:true,back:true};return done('hasp')
  }
  if(step==='hang'){if(!h)return null;delete q.hands[who];q.hungAt=this.time;return done('take')}
  return null
 },
 // What a click means: on the switch with whatever hangs on it, or on the
 // holder. Returns a step.
 lockTouch(at,what,who){
  const q=this.lockout[at],h=q.hands[who],mine=q.locks.find(l=>l.who===who)
  if(what==='holder')return h?'hang':'take'
  if(mine)return mine.key?'key':'keyIn'
  if(q.on)return 'off'
  if(h&&!h.back&&(h.hasp||h.lock))return q.hasp?'lock':'hasp'
  return q.hasp?'haspOff':'on'
 },
 // ---- Somebody working through it by themselves: true once it is done.
 // go(place): brings them there, true once they stand there.
 lockWork(at,who,on,dt,go){
  const q=this.lockout[at],step=this.lockNext(at,who,on)
  if(!step){delete q.work[who];return true}
  const w=q.work[who]??={step:null,t:0}
  if(w.step!==step){w.step=step;w.t=0}
  if(!go(points[at][lockSteps[step].where]))return false
  w.t+=dt
  if(w.t>=lockSteps[step].len){w.step=null;this.lockDo(at,step,who)}
  return false
 }
})

// What each of these sounds like, on a ride's own burst and tone; v: how loud.
export function lockSound(what,v,{burst,tone}){
 if(what==='switch'){burst({freq:760,q:1.2,dur:.07,vol:.7*v});tone({freq:150,dur:.09,vol:.35*v,type:'triangle'});burst({freq:1900,q:2,dur:.04,vol:.35*v,at:.09})}
 if(what==='take')for(let i=0;i<3;i++)burst({freq:3000+700*i,q:7,dur:.035,vol:(.3-.06*i)*v,at:.07*i+.02*Math.random()})
 if(what==='hasp'){burst({freq:2700,q:6,dur:.05,vol:.35*v});burst({freq:1700,q:4,dur:.04,vol:.4*v,at:.12})}
 if(what==='padlock'){burst({freq:3600,q:5,dur:.03,vol:.45*v});burst({freq:2500,q:4,dur:.05,vol:.35*v,at:.09})}
 if(what==='key')for(let i=0;i<4;i++)burst({freq:5200+600*(i%2),q:9,dur:.025,vol:.2*v,at:.06*i})
}
