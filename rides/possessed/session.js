// A shift has cycles (passenger -> seat -> passenger), shared references
// (work order -> active fault), and methods. IndexedDB preserves identity.
import {Possessed} from './sim.js'
import {Launch} from './launch.js'
import {Line} from '../../engine/line.js'
import {path} from './queue.js'
import {updateDay} from './day.js'

export function snapshot(s){
 const root={...s,line:{...s.line},events:[],peers:{},pull:null}
 delete root.line.path;delete root.line.random;delete root.updateDay
 root.faults=s.faults.map(f=>{
  const copy={...f};delete copy.cause
  return copy
 })
 if(s.tech)root.tech={...s.tech,fault:root.faults[s.faults.indexOf(s.tech.fault)]}
 return {version:1,root}
}
export function restore(data,live=false){
 if(data?.version!==1||data.root?.seats?.length!==14)throw Error('Unknown shift format')
 const s=Object.setPrototypeOf(data.root,Possessed.prototype)
 Object.setPrototypeOf(s.train,Launch.prototype)
 Object.setPrototypeOf(s.line,Line.prototype)
 s.line.path=path;s.line.random=()=>s.random();s.updateDay=()=>updateDay(s)
 for(const f of s.faults){
  if(f.curtain)f.cause=()=>s.curtain.find(c=>c.name===f.curtain).blocked
  if(f.id==='pump')f.cause=()=>!s.desk.pump
  if(f.id==='wind')f.cause=()=>s.wind>s.windLimit-4
 }
 s.desk.operatorGates??=false
 s.desk.estop[1]??=false
 if(live)return s
 Object.assign(s.desk,{releaseHeld:false,home:false,jog:0,dispatchHeld:false,dispatchLeftDown:false,dispatchDown:false,test:false})
 if(s.radioHold)s.radioHold=s.playerSide<0?'Booth':s.playerSide?'Exit':'Load'
 s.enableHeld=false
 for(const x of s.all)x.tug=x.yank=x.push=0
 return s
}
export function checkpoint(s){
 return new Promise((resolve,reject)=>{
  const request=indexedDB.open('possessed-shift',1)
  request.onupgradeneeded=()=>request.result.createObjectStore('session')
  request.onerror=()=>reject(request.error)
  request.onsuccess=()=>{
   const db=request.result,tx=db.transaction('session',s?'readwrite':'readonly')
   try{
    const table=tx.objectStore('session'),op=s?table.put(snapshot(s),'last'):table.get('last')
    tx.oncomplete=()=>{db.close();resolve(op.result)}
    tx.onabort=()=>{db.close();reject(tx.error)}
   }catch(err){db.close();reject(err)}
  }
 })
}
// Local crew windows share one authority and a simulation clock. Input,
// camera, current pull and notes are specific to a post.
export function crewView(s,role){
 const side=role==='attendant'?0:1
 const local={player:role,role,playerSide:side,pull:null,note:''}
 return new Proxy(s,{
  get(target,key,receiver){
   if(key==='pull'&&local.epoch!==s.checkEpoch)local.pull=null
   return Object.hasOwn(local,key)?local[key]:Reflect.get(target,key,receiver)
  },
  set(target,key,value){
   if(key==='pull')local.epoch=s.checkEpoch
   if(Object.hasOwn(local,key))local[key]=value
   else target[key]=value
   return true
  }
 })
}
