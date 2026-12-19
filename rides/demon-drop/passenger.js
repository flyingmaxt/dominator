// Follow the same ticket from the queue, across both platforms and back
// to the midway. Vehicle identity is independent of its current bay.
import {seatedAt,standingAt} from './platform.js'
export function locate(s,p){
 if(!p)return null
 if(s.line.people.includes(p))return {at:s.line.path.at(p.d),p,phase:'Queue',v:p.v,d:-p.d}
 if(s.line.fast.includes(p))return {at:s.line.fastSpot(p.d),p,phase:'Fast Lane',v:p.v,d:-p.d}
 for(const row of s.rows||[]){
  const g=row?.guests.find(g=>g.p===p)
  if(g)return {at:g.r.at(g.r.d),p,phase:'At the gate',v:g.r.v,d:g.r.d}
 }
 for(const c of s.cars){
  const i=c.seats.findIndex(x=>x.p===p)
  if(i<0)continue
  const x=c.seats[i]
  if(c.mode==='held'){
   const r=p.rode?x.leave>standingAt&&x.outbound:x.sit<seatedAt&&x.inbound
   if(r)return {at:r.at(r.d),phase:p.rode?'Exit':s.marker?.p===p?'Height check':'Boarding',v:r.v,d:r.d,p}
  }
  return {c,i,p,phase:c.mode==='held'?(p.rode?'Unloading':'Seated'):'Riding'}
 }
 const r=s.departures.find(a=>a.p===p)
 return r?{at:r.at(r.d),phase:'Midway',v:r.v,d:r.d,p}:null
}
export function nextTicket(s){
 const front=s.line.people[0]||s.line.fast[0]
 if(front)return front
 for(const row of s.rows||[])if(row)return row.guests[0].p
 for(const c of s.held){
  const x=c.seats.find(x=>x.p&&!x.p.rode)
  if(x)return x.p
 }
 return null
}
