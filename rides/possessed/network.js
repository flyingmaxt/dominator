// Only the booth runs the simulation. A guest may send inputs for one
// assigned post, never changes to the ride, a position or a clock.
import {deflateSync,inflateSync} from 'three/addons/libs/fflate.module.js'
import {crewView,snapshot,restore} from './session.js'
import {walk} from './walk.js'
import {radio} from '../../engine/messages.js'

export const posts=['Load','Exit'],jobs=['attendant','unload']
export const validSide=side=>side===0||side===1
export function claim(s,side){
 if(!validSide(side)||s.playerSide>=0||s.controlled(side)||!s.home||s.dispatching)return null
 s.peers??={};s.peers[side]=true
 s.resetChecks()
 radio(s,'Operations',posts[side]+' attendant joined. Recheck both sides.')
 return crewView(s,jobs[side])
}
export function releasePost(s,side){
 if(!s.peers?.[side])return
 delete s.peers[side]
 if(s.radioHold===posts[side])s.radioHold='Booth'
 if(!side)s.enableHeld=false
 s.enabled=false;s.signal(side,'none')
 const c=s.crews[side]
 Object.assign(c,{state:'post',action:null,goal:null,moving:false,part:null})
 for(const row of s.seats)row[side].push=row[side].tug=row[side].yank=0
 if(s.dispatching)s.cancelDispatch()
 radio(s,'Operations',posts[side]+' disconnected. Simulated crew taking over.')
}

const controls=['postStop','attendantAction','attendantTake','attendantSignal','attendantHold','callPost','beginPull','tension','endPull']
const row=r=>Number.isInteger(r)&&r>=0&&r<14
const bool=x=>x===true||x===false
export function validAction([name,a,b,c]){
 switch(name){
  case 'attendantAction':return (a==='return'||(['gates','checking'].includes(a)&&row(b)))&&(c==null||bool(c))
  case 'attendantTake':return true
  case 'attendantSignal':return a==='clear'||a==='stop'
  case 'postStop':
  case 'attendantHold':return bool(a)
  case 'callPost':return ['hold','resume','load','exit','cover','relief'].includes(a)
  case 'beginPull':return row(a)&&['bar','lift','belt'].includes(b)&&(c==null||bool(c))
  case 'tension':return Number.isFinite(a)
  case 'endPull':return a==null||bool(a)
  default:return false
 }
}

export class PostInput{
 constructor(view){
  this.view=view;this.seq=0;this.release()
 }
 release(){
  this.motion=null
  this.view.attendantHold(false)
  this.view.endPull(true)
  const c=this.view.crews[this.view.playerSide]
  if(!c.action)c.moving=false
 }
 receive(packet,blocked,now){
  const s=this.view
  if(!Array.isArray(packet)||packet.length>5)return
  const [seq,cmd,a,b,c]=packet
  if(!Number.isSafeInteger(seq)||seq<=this.seq)return
  this.seq=seq
  if(blocked||cmd==='release'){this.release();return}
  if(cmd==='walk'){
   if(Number.isFinite(a)&&Number.isInteger(b)&&b>=0&&b<9&&bool(c))
    this.motion={yaw:a,forward:Math.floor(b/3)-1,right:b%3-1,fast:c,at:now}
   return
  }
  if(!validAction([cmd,a,b,c]))return
  if(cmd==='attendantAction'||cmd==='attendantSignal')this.motion=null
  s[cmd](a,b,c)
 }
 step(dt,now){
  const m=this.motion
  if(!m)return
  if(now-m.at>400){this.motion=null;walk(this.view,m.yaw,0,0,0);return}
  walk(this.view,m.yaw,m.forward,m.right,dt,m.fast)
 }
}

// Live frames omit replay recordings and cap history to keep bandwidth
// independent of shift length. Seat links are restored after JSON decoding.
const encoder=new TextEncoder(),decoder=new TextDecoder()
export function packFrame(s,clients,events,paused){
 const {root}=snapshot(s)
 root.trace=root.lastTrace=null
 root.journal=s.journal.slice(-12);root.logbook=s.logbook.slice(-12)
 root.history=s.history.slice(0,40);root.conduct=s.conduct.slice(-20)
 root.peers=s.peers
 const inputs=[0,1].map(i=>{
  const input=clients.get(i)?.input
  return input&&{seq:input.seq,pull:input.view.pull,note:input.view.note}
 })
 const json=JSON.stringify({root,inputs,events,paused},(key,value)=>key==='seat'&&typeof value==='object'?undefined:value)
 return deflateSync(encoder.encode(json),{level:1})
}
export function readFrame(data,side){
 if(!validSide(side)||!data.byteLength||data.byteLength>512*1024)throw Error('Invalid crew frame')
 const {root,inputs,events,paused}=JSON.parse(decoder.decode(inflateSync(new Uint8Array(data),new Uint8Array(2**21))))
 const state=restore({version:1,root},true)
 if(!inputs?.[side]||!state.peers?.[side]||!Array.isArray(events)||!Number.isFinite(state.time))throw Error('Missing crew post')
 for(const x of state.all)if(x.p)x.p.seat=x
 state.role=state.player=jobs[side]
 return {state,input:inputs[side],events,paused}
}

// Keep one object for the renderer and audio engine. Predict only the
// attendant's hands while the ordered input is in flight. The next host
// acknowledgement wins, including rejected, short or cancelled pulls.
export function mirror(side,send,notify){
 let seq=0,lastPull=0,lastMove=-Infinity,lastAxis,lastYaw,received=0,base,paused=false
 const events=[]
 let state,view
 function command(...args){send([++seq,...args])}
 function receive(data,now){
  const frame=readFrame(data,side),{input}=frame
  const keep=state&&!frame.paused&&input.seq<lastPull&&state.checkEpoch===frame.state.checkEpoch
  frame.state.pull=keep?state.pull:input.pull
  if(!state){
   state=frame.state
   view=new Proxy(state,{get(target,key,receiver){
    if(!controls.includes(key))return Reflect.get(target,key,receiver)
    return (...args)=>{
     if(paused)return false
     if(['beginPull','tension','endPull'].includes(key)){
      if(key!=='beginPull'&&!state.pull)return false
      const ok=target[key](...args)
      if(key==='beginPull'&&!ok)return false
      command(key,...args);lastPull=seq
      return ok
     }
     command(key,...args);return true
    }
   }})
  }else{
   for(const k of Object.keys(state))if(!Object.hasOwn(frame.state,k))delete state[k]
   Object.assign(state,frame.state)
  }
  if(input.note)notify(input.note)
  events.push(...frame.events)
  paused=frame.paused;received=now
  base={s:state.train.s,t:state.train.t,time:state.time}
  return view
 }
 return {
  receive,events,get paused(){return paused},
  release(){lastAxis=undefined;command('release');lastPull=seq;if(state)state.pull=null},
  move(yaw,forward,right,fast,now){
   const axis=3*(forward+1)+right+1
   if(axis===lastAxis&&(now-lastMove<50||axis===4&&yaw===lastYaw))return
   lastAxis=axis;lastYaw=yaw;lastMove=now
   command('walk',yaw,axis,fast)
  },
  animate(now){
   if(!state||paused)return
   // A brief extrapolation smooths fly-throughs. Never advance the PLC.
   const dt=Math.min(.12,Math.max(0,(now-received)/1000)),tr=state.train
   state.time=base.time+dt
   if(tr.moving){tr.s=base.s+dt*tr.v;tr.t=base.t+dt}
  }
 }
}
