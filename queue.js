import {profile} from './passengers.js'
import {feeder} from './platform.js'

// Distances run backwards from the waiting mark, so removing a group never
// moves the next person discontinuously. All coordinates here are world metres.
export const spacing=.94
export const limit=46
export function lotPoint(u,v){
 const c=Math.cos(.997),s=Math.sin(.997)
 return [15.7+c*u-s*v,-7.9+s*u+c*v]
}
const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
function path(drop){
 const v=drop?.01:-3.84
 const nodes=[drop?[12.16,-.19]:[-5.51,-6.84],...feeder(drop).slice(1),
  ...[[7.5,v+1.16],[7.5,v],[-7.5,v],[-7.5,v-1.16],[9.65,v-1.16],[13,v-1.16],[17,v-1.16]].map(p=>lotPoint(...p))]
 const points=[nodes[0]]
 // Round each turn inside the rails. The two hairpins have a 1.16 m lane pitch.
 for(let i=1;i<nodes.length-1;i++){
  const a=nodes[i-1],b=nodes[i],c=nodes[i+1]
  const cut=Math.min(i>=nodes.length-7?.575:.64,.49*length(a,b),.49*length(b,c))
  const toward=p=>b.map((x,j)=>x+(p[j]-x)*cut/length(p,b))
  const l=toward(a),r=toward(c)
  for(let j=0;j<=12;j++){
   const t=j/12
   points.push(b.map((x,k)=>l[k]*(1-t)**2+2*x*t*(1-t)+r[k]*t*t))
  }
 }
 points.push(nodes.at(-1))
 const d=[0]
 for(let i=1;i<points.length;i++)d.push(d[i-1]+length(points[i-1],points[i]))
 const total=d.at(-1)
 function sample(distance){
  const u=Math.max(0,Math.min(total,distance))
  let a=0,b=d.length-1
  while(b-a>1){const mid=(a+b)>>1;if(d[mid]<u)a=mid;else b=mid}
  const t=(u-d[a])/(d[b]-d[a])
  return [points[a][0]*(1-t)+points[b][0]*t,points[a][1]*(1-t)+points[b][1]*t]
 }
 return {total,at(u){
  const [x,z]=sample(u),a=sample(u-.17),b=sample(u+.17)
  return {x,z,heading:Math.atan2(a[0]-b[0],a[1]-b[1])}
 }}
}
export const paths=[path(false),path(true)]
export class Line{
 constructor(drop){
  this.path=paths[Number(drop)]
  this.drop=drop;this.people=[];this.nextId=0;this.timer=0;this.buffer=0;this.staged=0;this.clock=0;this.demand=1;this.overflow=[];this.departed=0;this.party=0;this.remaining=0
  // Fast Lane: a short parallel lane that merges at the load gate. share is the
  // fraction of arrivals holding a Fast Lane pass.
  this.fast=[];this.fastShare=0;this.fastTimer=6;this.fastServed=0
 }
 // Merge ratio at the gate: about one Fast Lane guest for every three in the
 // main line, never more than four a load.
 fastQuota(n){
  const waiting=this.fast.filter(p=>p.d<=this.fastSlot(this.fast.indexOf(p))+.01).length
  return Math.min(waiting,n<3?0:Math.min(4,Math.round(n/4)))
 }
 fastSlot(i){return i*spacing}
 ready(n){return this.staged>=n-this.fastQuota(n)}
 // Where a Fast Lane guest stands: beside the main lane, offset to the outside.
 fastSpot(d){
  const p=this.path.at(Math.max(0,d)),side=this.drop?-1.05:1.05
  return {x:p.x+Math.cos(p.heading)*side,z:p.z-Math.sin(p.heading)*side,heading:p.heading}
 }
 get front(){return this.people[0]?.d??this.path.total}
 take(n){
  if(!this.ready(n))throw Error('Group still approaching')
  const k=this.fastQuota(n)
  this.staged=0
  const merged=this.fast.splice(0,k)
  this.fastServed+=k
  return [...merged,...this.people.splice(0,n-k)]
 }
 update(dt,boarding,n){
  this.buffer+=dt
  const h=1/30
  while(this.buffer>=h){
   this.buffer-=h
   const people=this.people
   this.clock+=h;this.timer-=h*this.demand
   if(this.demand&&this.timer<=0&&this.overflow.length<64){
    const id=this.nextId++
    if(!this.remaining){this.party++;this.remaining=1+Math.floor(Math.random()*4)}
    this.remaining--
    const clearance=Math.random()
    this.overflow.push({id,party:this.party,joined:this.clock,bag:clearance<.13,assistance:Math.random()<.1,kg:48+Math.round(Math.random()*52),d:this.path.total,v:1.55,...profile(id,this.party)})
    this.timer=id>=14&&this.remaining?.96:id<14?1.03+.23*Math.sin(id*2.93+(this.drop?.8:0)):people.length<26?2.1+Math.random()*1.5:4.5+Math.random()*4
   }
   this.fastTimer-=h*this.demand*this.fastShare
   if(this.demand&&this.fastShare&&this.fastTimer<=0&&this.fast.length<4){
    const id=this.nextId++
    this.fast.push({id,party:++this.party,joined:this.clock,fastLane:true,bag:false,assistance:false,kg:48+Math.round(Math.random()*52),d:6,v:1.4,...profile(id,this.party)})
    this.fastTimer=2.6+Math.random()*2.2
   }
   this.fast.forEach((p,i)=>{
    const gap=Math.max(0,p.d-Math.max(this.fastSlot(i),i?this.fast[i-1].d+spacing:0))
    p.v=Math.min(p.v+h*2.2,Math.min(p.pace,Math.sqrt(4*gap)))
    p.d-=Math.min(gap,h*p.v)
   })
   if(people.length<limit&&this.overflow.length&&(!people.length||people.at(-1).d<this.path.total-1.22)){
    people.push(this.overflow.shift())
   }
   // Keep the next group behind the last admitted guest until they move off.
   let stop=boarding==null?0:Math.min(n*spacing,Math.max(0,(n-1)*1.02*1.97+spacing-boarding*1.97))
   this.staged=0
   for(const p of people){
    const gap=Math.max(0,p.d-stop)
    const desired=Math.min(p.pace,Math.sqrt(4*gap))
    p.v=Math.min(p.v+h*2.2,desired)
    p.d-=Math.min(gap,h*p.v)
    if(Math.abs(p.d-this.staged*spacing)<.001&&boarding==null)this.staged++
    stop=p.d+spacing
   }
  }
 }
}
