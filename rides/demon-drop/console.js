// Demon Drop's operator console, laid out after a photograph of the real panel:
// a green sheet on a white desk, a red keyed block top left, a yellow e-stop
// block top right, an Allen-Bradley PanelView Plus 1000 in the middle and a row
// of car buttons along the bottom. Labels are as photographed. What each
// control does beyond its label, and the screen pages, are reconstructions.
import {clock} from '../../engine/park.js'

export const consoleHTML=`
<div class="ddc" id="ddc">
 <div class="blk red">
  <button class="key" data-cmd="mode" data-key="mode"><span class="lbl">OPERATION<br>MODE</span><b><i></i></b><span class="pos"><em>AUTO</em><em>MANUAL</em></span><small>O</small></button>
  <button class="key tag" data-cmd="parkKey" data-key="park"><span class="lbl">PARK<br>RIDE<br>ENABLE</span><b><i></i></b><span class="pos"><em>OFF</em><em>ON</em></span><small>K</small></button>
 </div>
 <div class="blk lg">
  <button class="op g" data-cmd="ack" data-lamp="ack"><span class="lbl">ACKNOWLEDGE</span><i></i><small>A</small></button>
  <button class="op g" data-cmd="reset" data-lamp="reset"><span class="lbl">EMERGENCY<br>RESET</span><i></i><small>F</small></button>
 </div>
 <div class="pvwrap"><span class="velcro"></span>
  <div class="pv"><div class="pvtop"><span>Allen-Bradley</span><span>PanelView Plus 1000</span></div><div class="pvscreen" id="pvScreen"></div></div>
 <span class="velcro"></span></div>
 <div class="blk yl">
  <button class="lockout" data-cmd="lockout" data-key="lockout"><span class="lbl">E-STOP<br>LOCKOUT</span><b><i></i></b><small>L</small></button>
  <button class="mush" data-cmd="estop" data-key="estop"><span class="lbl">ESTOP</span><b><i></i></b><small>X</small></button>
 </div>
 <div class="blk rg">
  <button class="op g" data-cmd="rideStart" data-lamp="rideStart"><span class="lbl">RIDE START</span><i></i><small>Z</small></button>
  <button class="op r" data-cmd="rideStop" data-lamp="rideStop"><span class="lbl">RIDE STOP</span><i></i><small>C</small></button>
  <button class="op g" data-cmd="stationStart" data-lamp="stationStart"><span class="lbl">STATION<br>START</span><i></i><small>V</small></button>
  <button class="op r" data-cmd="stationStop" data-lamp="stationStop"><span class="lbl">STATION<br>STOP</span><i></i><small>B</small></button>
 </div>
 <div class="row">
  <button class="op big g" data-cmd="dispatch" data-pos="2" data-lamp="dispatch2"><span class="lbl">DISPATCH<br>CAR 3</span><i></i><small>3</small></button>
  <button class="op big g" data-cmd="dispatch" data-pos="1" data-lamp="dispatch1"><span class="lbl">DISPATCH<br>CAR 2</span><i></i><small>2</small></button>
  <button class="op big g" data-cmd="dispatch" data-pos="0" data-lamp="dispatch0"><span class="lbl">DISPATCH<br>CAR 1</span><i></i><small>1</small></button>
  <button class="op blk0" id="pvEnable" data-lamp="pv"><span class="lbl">PANELVIEW<br>ENABLE</span><i></i><small>hold P</small></button>
  <button class="op a" data-cmd="release" data-pos="2" data-lamp="release2"><span class="lbl">CAR 3<br>RESTRAINT<br>RELEASE</span><i></i><small>E</small></button>
  <button class="op a" data-cmd="release" data-pos="1" data-lamp="release1"><span class="lbl">CAR 2<br>RESTRAINT<br>RELEASE</span><i></i><small>W</small></button>
  <button class="op a" data-cmd="release" data-pos="0" data-lamp="release0"><span class="lbl">CAR 1<br>RESTRAINT<br>RELEASE</span><i></i><small>Q</small></button>
 </div>
</div>`

export const consoleCSS=`
.ddc{--sheet:#3f9a4c;background:#e9e7df;border-radius:6px;padding:10px;display:grid;grid-template-columns:24% 1fr 24%;grid-template-rows:auto auto auto;gap:0;box-shadow:0 3px 0 #9a978d,inset 0 1px #fff;position:relative}
.ddc::before{content:'';position:absolute;inset:8px;background:var(--sheet);border-radius:10px;z-index:0}
.ddc>*{position:relative;z-index:1}
.ddc .blk{display:flex;justify-content:space-around;align-items:flex-start;padding:8px 4px 6px;gap:4px}
.ddc .red{grid-column:1;grid-row:1;background:#d23a2c;border-radius:10px 10px 0 0}
.ddc .yl{grid-column:3;grid-row:1;background:#f2d43a;border-radius:10px 10px 0 0}
.ddc .lg{grid-column:1;grid-row:2;align-items:flex-end;padding-bottom:10px}
.ddc .rg{grid-column:3;grid-row:2;flex-wrap:wrap;row-gap:8px}
.ddc .rg .op{width:46%}
.ddc .pvwrap{grid-column:2;grid-row:1/3;background:#efede6;margin:8px 4px 0;border-radius:4px;display:flex;align-items:center;gap:6px;padding:6px 4px;border:1px solid #c9c6bc}
.ddc .velcro{width:9px;align-self:stretch;background:repeating-linear-gradient(0deg,#141414 0 2px,#262626 2px 4px);border-radius:2px}
.ddc .pv{flex:1;background:linear-gradient(#d9dadb,#bfc1c3);border-radius:7px;padding:6px 8px 10px;box-shadow:inset 0 1px #fff,0 2px 3px #0005}
.ddc .pvtop{display:flex;justify-content:space-between;font:italic 700 7.5px Arial;color:#fff;background:linear-gradient(90deg,#2b5aa7,#3b75cf);border-radius:2px;padding:2px 5px;margin-bottom:5px}
.ddc .pvtop span:first-child{font-style:normal}
.pvscreen{background:#9ea3a8;border:5px solid #8c9094;border-radius:4px;aspect-ratio:4/3;overflow:hidden;font:600 8.5px Arial,sans-serif;color:#111;display:flex;flex-direction:column;cursor:pointer;position:relative}
.pvscreen .bar{display:flex;align-items:center;gap:4px;background:#1f2329;color:#d9dde2;padding:2px 3px;font-size:8px;min-height:15px}
.pvscreen .bar b{flex:1;font-weight:700;line-height:1.05;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pvscreen .bar.tabs b{font-size:7px}
.pvscreen .bar button,.pvscreen .tab{background:#3c424a;color:#e6e9ec;border:1px solid #5a626c;border-radius:2px;font:700 7.5px Arial;padding:2px 4px}
.pvscreen .tab.on{background:#d9dde2;color:#111}
.pvscreen .body{flex:1;background:#2b3340;color:#e9edf1;padding:4px 5px;display:grid;grid-template-columns:1fr 1fr;gap:1px 6px;align-content:start;font:600 7.6px Menlo,Consolas,monospace}
.pvscreen .body .full{grid-column:1/-1}.pvscreen .off{color:#6f7c8a}.pvscreen .bad{color:#ff8a7a}.pvscreen .warn{color:#ffd377}.pvscreen .ok{color:#8ef0b4}
.pvscreen .login{flex:1;background:#7d8b9b;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px}
.pvscreen .logo{background:#131317;border:2px solid #b8a27a;padding:2px 12px;font:italic 900 19px 'Brush Script MT','Segoe Script',cursive;color:#e3262b;line-height:.95;text-align:center;transform:skew(-6deg);letter-spacing:-.5px}
.pvscreen .user{font:600 7.5px Arial;color:#111}.pvscreen .user span{background:#e8e8e0;padding:0 6px;margin-left:3px}
.pvscreen .loginBtn{background:#1f5f43;color:#fff;border:1px solid #9cc;border-radius:2px;padding:3px 14px;font:700 8px Arial}
.pvscreen .hint{position:absolute;left:0;right:0;bottom:0;background:#000c;color:#ffd377;font:700 8px Arial;text-align:center;padding:3px;opacity:0;transition:opacity .2s;pointer-events:none}
.pvscreen .hint.show{opacity:1}
.pvscreen .alarms{grid-template-columns:1fr}
.ddc .row{grid-column:1/-1;grid-row:3;display:grid;grid-template-columns:repeat(7,1fr);align-items:end;padding:8px 2px 8px;gap:2px}
.ddc .op,.ddc .key,.ddc .lockout,.ddc .mush{display:flex;flex-direction:column;align-items:center;gap:4px;font:700 7.4px Arial;letter-spacing:.3px;color:#111;text-align:center;line-height:1.1}
.ddc .red .lbl,.ddc .red .pos{color:#111}
.ddc .lbl{min-height:16px;display:flex;align-items:flex-end;justify-content:center}
.ddc small{font:600 7.5px Menlo,monospace;color:#10301a;opacity:.75}
.ddc .op i{width:34px;height:34px;border-radius:50%;background:radial-gradient(circle,var(--lens) 0 52%,#9aa0a6 54%,#eef0f2 62%,#7f858b 74%,#d7dadd 86%,#5d6268 100%);box-shadow:0 3px 3px #0006;display:block;position:relative;filter:brightness(.6) saturate(.6)}
.ddc .op i::after{content:'';position:absolute;inset:30%;border-radius:50%;background:repeating-radial-gradient(circle,#0003 0 1.5px,transparent 1.5px 3px)}
.ddc .op.big i{width:46px;height:46px;background:radial-gradient(circle at 45% 40%,#8af0a4,var(--lens) 55%,#0d4d22 72%,#9aa0a6 75%,#e9ecee 82%,#6c7177 100%)}
.ddc .g{--lens:#2fbf55;--glow:#5dff8a}.ddc .r{--lens:#c8201c;--glow:#ff5a4a}.ddc .a{--lens:#f08a1c;--glow:#ffb14a}
.ddc .blk0{--lens:#151515;--glow:#151515}.ddc .blk0 i{filter:none;background:radial-gradient(circle,#202020 0 50%,#9aa0a6 54%,#eef0f2 62%,#7f858b 74%,#d7dadd 86%,#5d6268 100%)}
.ddc .op.on i{filter:none;box-shadow:0 3px 3px #0006,0 0 12px var(--glow)}
.ddc .op.flash i{animation:ddflash 1s steps(1) infinite}
@keyframes ddflash{50%{filter:none;box-shadow:0 3px 3px #0006,0 0 12px var(--glow)}}
.ddc .op:active i,.ddc .op.held i{transform:translateY(2px)}
.ddc .key b{width:30px;height:30px;border-radius:50%;background:radial-gradient(circle,#c8cbce 0 40%,#f1f2f3 48%,#8e9398 66%,#e4e6e8 80%,#62676c 100%);display:grid;place-items:center;box-shadow:0 3px 3px #0006;transition:transform .2s}
.ddc .key b i{width:4px;height:16px;background:#3b3e42;border-radius:2px}
.ddc .key.on b{transform:rotate(60deg)}
.ddc .key.tag b{position:relative}
.ddc .key.tag.on b::after{content:'';position:absolute;width:10px;height:17px;left:25px;top:6px;background:linear-gradient(#fff 0 60%,#e8e8e8 60%);border:1px solid #bbb;border-radius:2px;transform:rotate(-25deg);box-shadow:0 1px 2px #0004}
.ddc .pos{display:flex;gap:5px;font:700 6px Arial}.ddc .pos em{font-style:normal;opacity:.45}
.ddc .key .pos{position:relative;z-index:1}
.ddc .key:not(.on) .pos em:first-child,.ddc .key.on .pos em:last-child{opacity:1}
.ddc .lockout b{width:38px;height:38px;background:#f0c419;border:2px solid #c99b0a;border-radius:4px;display:grid;place-items:center;box-shadow:0 3px 3px #0005}
.ddc .lockout b i{width:30px;height:30px;border-radius:50%;background:radial-gradient(circle,#c22a1e 0 30%,#9b1a12 60%,#c22a1e 62%);position:relative;transition:transform .2s}
.ddc .lockout b i::before{content:'';position:absolute;left:12px;top:-2px;width:6px;height:34px;background:#d23224;border-radius:3px;box-shadow:0 1px 2px #0006}
.ddc .lockout.on b i{transform:rotate(90deg)}
.ddc .mush b{width:38px;height:38px;border-radius:50%;background:radial-gradient(circle,#cfd2d5 0 46%,#f1f2f3 54%,#7f858b 74%,#d7dadd 86%,#5d6268 100%);display:grid;place-items:center;box-shadow:0 3px 3px #0006}
.ddc .mush b i{width:22px;height:22px;border-radius:50%;background:radial-gradient(circle at 40% 35%,#ff6656,#b5140c 70%);box-shadow:0 3px 0 #6e0a05;transition:transform .1s}
.ddc .mush.on b i{transform:scale(.9) translateY(2px);box-shadow:0 1px 0 #6e0a05}
`

// Lamp states: flash when the action is available, steady while it is active.
export function lamps(s){
 const L={
  ack:{flash:s.alarm},
  reset:{flash:s.tripped&&!s.estop&&!s.lockout&&s.parkEnable},
  rideStart:{on:s.rideOn,flash:!s.rideOn&&s.run},
  rideStop:{on:!s.rideOn},
  stationStart:{on:s.stationOn,flash:!s.stationOn&&s.run},
  stationStop:{on:!s.stationOn}
 }
 for(const k of [0,1,2]){
  const c=s.stationCars[k]
  L['dispatch'+k]={flash:s.canDispatch(k)}
  // Released and still open: steady. Locked with riders back, or locked and empty: flash.
  const needs=!!c&&c.seats.some(x=>x.locked)&&(c.seats.some(x=>x.p?.rode)||!c.seats.some(x=>x.p))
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
 const bar=(title)=>(page==='login'?`<div class="bar"><b>Demon Drop<br>${title}</b>`:`<div class="bar tabs"><b>${title}</b>`)+(page==='login'?'':['main','cars','alarms'].map(p=>`<span class="tab${p===page?' on':''}" data-go="${p}">${{main:'Main',cars:'Cars',alarms:'Alarms'}[p]}</span>`).join('')+`<span class="tab" data-go="login">Logout</span>`)+`</div>`
 function paint(s){
  const n=s.sensed,on=(x,t,cls='')=>`<span class="${x?cls:'off'}">${t}</span>`
  let out
  if(page==='login'){
   out=bar('Login Screen')+`<div class="login"><div class="logo">Demon<br>&nbsp;&nbsp;DROP</div><div class="user">Current User:<span>ops</span></div><span class="loginBtn" data-go="main">Login</span></div>`
  }else if(page==='main'){
   const state=n.tripped?`<span class="bad">EMERGENCY STOP${n.estop?' · ESTOP IN':''}${n.lockout?' · LOCKOUT':''}</span>`:!n.parkEnable?'<span class="warn">PARK RIDE ENABLE OFF</span>':n.fault?`<span class="bad">FAULT ${n.fault.toUpperCase()}</span>`:n.windHold?`<span class="warn">WIND HOLD ${Math.round(n.wind)} MPH</span>`:'<span class="ok">READY</span>'
   out=bar('Main')+`<div class="body"><span class="full">${state}${n.alarm?' <span class="warn">· ALARM</span>':''}</span>`+
    `<span>MODE ${n.mode.toUpperCase()}</span>${on(n.ride,'RIDE RUNNING','ok')}`+
    `<span>${clock(s)}</span>${on(n.station,'STATION RUNNING','ok')}`+
    [0,1,2].map(k=>`<span class="full">CAR ${k+1} ${n.slots[k]?n.locked[k].map((l,i)=>l?(n.closed[k][i]?'■':'▣'):'□').join(''):'---- NO CAR'}</span>`).join('')+
    `<span>TOWER BASE ${n.base}</span>${on(n.lift,'LIFT')}${on(n.top,'TOP · HOLD')}${on(n.drop,'DROP · BRAKES')}${on(n.transfer,'TRANSFER RAMP')}<span>RETURN ${n.returnCount}</span>`+
    `${on(n.entry,'ENTRY GATE OPEN','warn')}${on(n.exit,'EXIT GATE OPEN','warn')}<span class="full">WIND ${Math.round(n.wind)} MPH · ■ LOCK+CLSD ▣ LOCK □ OPEN</span></div>`
  }else if(page==='cars'){
   out=bar('Car Status')+`<div class="body">`+[0,1,2].map(k=>{
    const c=s.stationCars[k],p=s.permissives(k)
    return `<span class="full">CAR ${k+1}${c?' · VEHICLE '+(c.id+1):' · EMPTY POSITION'}</span>`+(c?n.locked[k].map((l,i)=>`<span>S${i+1} ${l?'LOCK':'----'} ${n.closed[k][i]?'CLSD':'OPEN'}</span>`).join('')+`<span class="full ${s.canDispatch(k)?'ok':'off'}">DISPATCH ${s.canDispatch(k)?'READY':'NOT READY: '+Object.keys(p).filter(q=>!p[q]).join(' ').toUpperCase()}</span>`:'')
   }).join('')+`</div>`
  }else{
   const list=s.faults.slice(-7).reverse().map(f=>`<span class="${f.active?'bad':'off'}">${clockAt(s,f.at)} ${f.id.toUpperCase()} ${f.active?'ACTIVE':'CLEARED'}</span>`).join('')||'<span class="off">NO ALARMS</span>'
   out=bar('Alarms')+`<div class="body alarms">${n.alarm?'<span class="warn">UNACKNOWLEDGED · PRESS ACKNOWLEDGE</span>':''}${list}</div>`
  }
  out+='<div class="hint">Hold PANELVIEW ENABLE to use the screen</div>'
  if(out!==html){root.innerHTML=out;html=out}
 }
 return {paint,get page(){return page},set page(p){page=p}}
}
const clockAt=(s,t)=>clock({hour:s.hour-(s.time-t)/3600})
