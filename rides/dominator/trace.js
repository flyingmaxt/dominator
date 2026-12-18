import {CAR} from './console.js'
// Sample once per four physics steps. Keep a bounded history even during
// an extended hold, with extra samples on phase changes.
const capacity=4*60*61
export class Trace{
 constructor(){
  this.rows=[];this.head=0;this.step=0
 }
 update(s){
  if(++this.step%4&&this.phase===s.phase)return
  this.phase=s.phase
  this.rows[this.head]=[s.time,s.phase,s.height,s.v,s.g,s.tank*300,s.air*340,s.count,CAR+s.riderKg.slice(0,s.count).reduce((sum,kg)=>sum+kg,0),s.weightValid&&s.mass?s.mass:'',s.posts,s.pneumatics.tank,s.pneumatics.receiver,s.pneumatics.used,s.pneumatics.valve,s.plc.inputs,s.plc.out]
  this.head=(this.head+1)%capacity
 }
 chronological(){
  return this.rows.length===capacity?this.rows.slice(this.head).concat(this.rows.slice(0,this.head)):this.rows
 }
 csv(){
  const header='time_s,phase,height_m,speed_up_m_s,apparent_g,tank_psi,supply_psi,riders,physical_kg,accepted_kg,post_m,tank_C,receiver_C,charges,fill_fraction,input_bits,output_bits'
  return [header,...this.chronological().map(row=>row.map(x=>typeof x==='number'?+x.toFixed(5):x).join(','))].join('\r\n')+'\r\n'
 }
}
