// Demon Drop's operator console, laid out after a photograph of the real panel:
// a green sheet on a white desk, a red keyed block top left, a yellow e-stop
// block top right, an Allen-Bradley PanelView Plus 1000 in the middle and a row
// of car buttons along the bottom. Labels are as photographed. What each
// control does beyond its label, and the screen pages, are reconstructions.
import {clock} from '../../engine/park.js'

import {buttons} from './hardware.js'
export const consoleHTML=`
<div class="ddc" id="ddc">
 <canvas id="ddPlate" aria-hidden="true"></canvas>${buttons}
 <div class="pvscreen" id="pvScreen"></div>
</div>`

export const consoleCSS=`
.ddc{position:relative;aspect-ratio:1200/660;background:#ced5db;border-radius:5px;box-shadow:0 4px #7c8589,0 9px 19px #0006;overflow:hidden;container-type:inline-size}
#ddPlate{position:absolute;inset:0;width:100%;height:100%}
.ddc>button{position:absolute;width:9.6%;height:18%;transform:translate(-50%,-59%);border-radius:9%;touch-action:none}
.ddc>button:hover,.ddc>button:focus-visible{box-shadow:inset 0 0 0 1px #ffffff88;background:#ffffff0a}
.ddc>button.held{box-shadow:inset 0 0 0 2px #ffffffad}
.pvscreen{position:absolute;left:34.5%;width:31.33%;top:16.36%;height:42.88%;background:#83919e;color:white;display:flex;flex-direction:column;overflow:hidden;font:600 1.04cqw Arial;box-shadow:inset 0 3px 9px #050b21bc;container-type:inline-size}
.pvscreen:after{content:'';position:absolute;inset:0;pointer-events:none;background:linear-gradient(117deg,#cfddff1a 0 13%,transparent 16% 63%,#def2ff15 65%,#d2edff2e)}
.pvscreen .bar{background:#242f40;display:flex;align-items:center;justify-content:space-between;padding:1% 2%;font:500 3.6cqw Arial;min-height:14%;color:#d9e5fa}
.pvscreen .bar b{font-weight:500;line-height:1}
.pvscreen [data-go]{cursor:pointer;padding:1% 2%;color:#fff;background:#223948;border:1px solid #628b98}
.pvscreen .tab.on{background:#bfcbd8;color:#111}
.pvscreen .login{flex:1;display:grid;place-items:center;background:#83939f;color:#12171b;font:500 3.3cqw Arial}
.pvscreen .logo{width:93%;height:100%;min-height:38cqw;background:#121928 var(--logo) center/contain no-repeat;border:1cqw solid #b39582;box-shadow:0 0 0 .55cqw #b5adad}
.pvscreen .user span{background:#ced0cb;padding:0 6cqw;margin-left:1cqw}
.pvscreen .loginBtn{min-width:23%;text-align:center}
.pvscreen .body{flex:1;background:#242f42;display:grid;grid-template-columns:1fr 1fr;align-content:start;gap:.88cqw 2cqw;padding:1.6cqw;font:600 3.45cqw/1.1 Arial;overflow:auto}
.pvscreen .full,.pvscreen .alarms span{grid-column:1/-1}
.pvscreen .off{color:#a3b1c3}.pvscreen .bad{color:#ff9383}.pvscreen .warn{color:#ffd165}.pvscreen .ok{color:#65fc84}
.pvscreen .hint{position:absolute;bottom:0;background:#09161f;color:#ffd776;padding:3%;width:100%;font:600 4cqw Arial;opacity:0;pointer-events:none}
.pvscreen .hint.show{opacity:1}
.pvscreen .rack{grid-column:1/-1;display:grid;grid-template-columns:22% repeat(4,1fr);align-items:center;text-align:center;gap:1cqw}
.rack>span{background:#47556b;padding:1.4cqw 0}.rack .green{color:#071b10;background:#39d773}.rack .partial{background:#c88a23}.rack .open{background:#a1332f}
.pvscreen .denied{font-size:3cqw;min-height:3cqw;color:#d2daea}
`

// Lamp states: flash when the action is available, steady while it is active.
export function lamps(s){
 const held=s.stationCars
 const L={
  ack:{flash:s.alarm},
  reset:{flash:s.tripped&&!s.estop&&!s.lockout&&s.parkEnable},
  rideStart:{on:s.rideOn,flash:!s.rideOn&&s.run},
  rideStop:{on:!s.rideOn},
  stationStart:{on:s.stationOn,flash:!s.stationOn&&s.run},
  stationStop:{on:!s.stationOn}
 }
 for(const k of [0,1,2]){
  const c=held[k]
  L['dispatch'+k]={on:s.time<(s.dispatchUntil?.[k]??-1),flash:s.canDispatch(k)}
  // Released and still open: steady. Locked with riders back, or locked and empty: flash.
  const needs=!!c&&c.seats.some(x=>x.locked)
  L['release'+k]={on:s.releasing(c),flash:needs&&s.run}
 }
 return L
}

// The PanelView: a login page, then status, cars and alarms. Touches only
// register while PANELVIEW ENABLE is held.
export function panelView(root,{enabled,onDenied}){
 let page='login',html=''
 root.addEventListener('click',e=>{
  const t=e.target.closest('[data-go]');if(!t)return
  if(!enabled()){onDenied?.();root.querySelector('.hint')?.classList.add('show');setTimeout(()=>root.querySelector('.hint')?.classList.remove('show'),1400);return}
  page=t.dataset.go
 })
 const rack=(n,k)=>'<div class="rack"><b>CAR '+(k+1)+'</b>'+n.locked[k].map((l,i)=>'<span class="'+(!n.slots[k]?'':n.closed[k][i]?'green':l?'partial':'open')+'">'+(i+1)+' '+(!n.slots[k]?'—':n.closed[k][i]?'CLSD':l?'LOCK':'OPEN')+'</span>').join('')+'</div>'
 const bar=(title)=>(page==='login'?`<div class="bar"><b>Demon Drop<br>${title}</b>`:`<div class="bar tabs"><b>${title}</b>`)+(page==='login'?'':['main','cars','alarms'].map(p=>`<span class="tab${p===page?' on':''}" data-go="${p}">${{main:'Main',cars:'Cars',alarms:'Alarms'}[p]}</span>`).join('')+`<span class="tab" data-go="login">Logout</span>`)+`</div>`
 function paint(s){
  const n=s.sensed,on=(x,t,cls='')=>`<span class="${x?cls:'off'}">${t}</span>`
  let out
  if(page==='login'){
   out=bar('Login Screen').replace('</div>','<span>'+clock(s)+'</span><span>Ride '+(n.ride?'ON':'OFF')+'</span><span>Station '+(n.station?'ON':'OFF')+'</span></div>')+`<div class="login"><div class="logo" aria-label="Demon Drop"></div><div class="user">Current User:<span>ops</span></div><span class="loginBtn" data-go="main">Login</span></div>`
  }else if(page==='main'){
   const state=n.tripped?`<span class="bad">EMERGENCY STOP${n.estop?' · ESTOP IN':''}${n.lockout?' · LOCKOUT':''}</span>`:!n.parkEnable?'<span class="warn">PARK RIDE ENABLE OFF</span>':n.fault?`<span class="bad">FAULT ${n.fault.toUpperCase()}</span>`:n.windHold?`<span class="warn">WIND HOLD ${Math.round(n.wind)} MPH</span>`:!n.ride||!n.station?'<span class="warn">STOPPED</span>':'<span class="ok">RUN</span>'
   out=bar('Main')+`<div class="body"><span class="full">${state}${n.alarm?' <span class="warn">· ALARM</span>':''}</span>`+
    `<span>MODE ${n.mode.toUpperCase()}</span>${on(n.ride,'RIDE RUNNING','ok')}`+
    `<span>${clock(s)}</span>${on(n.station,'STATION RUNNING','ok')}`+
    [0,1,2].map(k=>rack(n,k)).join('')+
    `<span>TOWER BASE ${n.base}</span>${on(n.lift,'LIFT')}${on(n.top,'TOP · HOLD')}${on(n.drop,'DROP · BRAKES')}${on(n.transfer,'TRANSFER RAMP')}<span>RETURN ${n.returnCount}</span>`+
    `${on(n.entry,'ENTRY GATE OPEN','warn')}${on(n.exit,'EXIT GATE OPEN','warn')}<span class="full">WIND ${Math.round(n.wind)} MPH · CLSD = LOCK + CLOSED</span></div>`
  }else if(page==='cars'){
   out=bar('Car Status')+`<div class="body">`+[0,1,2].map(k=>{
    const c=s.stationCars[k],p=s.permissives(k)
    return rack(n,k)+'<span class="full denied">'+(c?'VEH '+(c.id+1)+' / '+(s.canDispatch(k)?'DISPATCH READY':Object.keys(p).filter(q=>!p[q]).join(' ').toUpperCase()):'NO CAR IN POSITION')+'</span>'
   }).join('')+`</div>`
  }else{
   const list=s.faults.slice(-7).reverse().map(f=>`<span class="${f.active?'bad':'off'}">${clockAt(s,f.at)} ${f.id==='prox'?'VEH '+(f.car+1)+' SEAT '+(f.seat+1)+' PROX':f.id==='short'?'BRAKE RUN STOP':f.id.toUpperCase()} ${f.active?'ACTIVE':'CLEARED'}</span>`).join('')||'<span class="off">NO ALARMS</span>'
   out=bar('Alarms')+`<div class="body alarms">${n.alarm?'<span class="warn">UNACKNOWLEDGED · PRESS ACKNOWLEDGE</span>':''}${list}</div>`
  }
  out+='<div class="hint">Hold PANELVIEW ENABLE to use the screen</div>'
  if(out!==html){root.innerHTML=out;html=out}
 }
 return {paint,get page(){return page},set page(p){page=p}}
}
const clockAt=(s,t)=>clock({hour:s.hour-(s.time-t)/3600})
