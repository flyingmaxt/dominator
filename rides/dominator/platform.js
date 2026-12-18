// Local coordinates. The booth is on +Z. Seat numbers travel clockwise on the map.
export const rows=[4,2,4,2],starts=[0,4,6,10]
export function pos(side,lateral,r){
 const a=side*Math.PI/2
 return {x:Math.cos(a)*lateral+Math.sin(a)*r,z:Math.cos(a)*r-Math.sin(a)*lateral}
}
export const layout=rows.flatMap((n,side)=>Array.from({length:n},(_,k)=>{
 const u=(k-(n-1)/2)*.708,depth=n===4?1.27:1.54,seat=starts[side]+k
 return {seat,side,u,depth,...pos(side,u,depth+.62),goal:pos(side,u,depth+1.65)}
}))
export function station(drop){
 const side=drop?1:2,angle=side*Math.PI/2
 return {...pos(side,-.74,3.86),side,angle,yaw:Math.PI-angle-.35,pitch:.39}
}
export const dist=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z)
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
export const booth={x:1.34,z:6.58}
export const doorway={x:-.66,z:5.01}
export const homePose={yaw:-.185,pitch:.425}
export function inReach(w){
 return !!w&&w.z>=6.10&&Math.hypot(w.x-booth.x,w.z-booth.z)<.75
}
export function open(x,z){
 if(z>4.64&&z<5.48)return Math.abs(x-doorway.x)<.645
 if(z>=5.48)return z<=7.68&&Math.abs(x)<1.98&&(x<.19||z>6.16-.142*(x-1.1))
 return Math.abs(x)<4.61&&z>=-4.6&&(Math.abs(x)>2.57||Math.abs(z)>2.30)
}
function line(a,b,ok=open){
 let n=Math.ceil(dist(a,b)*25)
 for(let i=0;i<=n;i++){
  const q=i/Math.max(n,1)
  if(!ok(a.x+(b.x-a.x)*q,a.z+(b.z-a.z)*q))return false
 }
 return true
}
// The load attendant's safe zone: a fenced stand beside the load gate, outside
// the ride's restricted area and in the booth's view, with its own gate onto
// the platform (separate from the load and unload gates). The attendant panel
// stands in it.
// Section-local coordinates (u along the fence, r out from the tower) of the
// side with the load gate, and back to station coordinates.
export const loadSide=drop=>drop?1:2
export function local(p,side){
 const a=side*Math.PI/2,c=Math.cos(a),s=Math.sin(a)
 return {u:c*p.x-s*p.z,r:s*p.x+c*p.z}
}
export function crewZone(drop){
 const m=drop?-1:1,side=loadSide(drop),P=(u,r)=>pos(side,u,r)
 // Beside the load gate, outside the perimeter fence, on a stretch the booth
 // can see past both the car and the booth's CCTV monitor (Space Shot: past
 // the car's far corner; Turbo Drop: just past the queue lane, on the far side
 // of the gate from the booth). The crew gate is on the end nearer the load
 // gate (dir 1: the high-u end, dir -1: the low-u end). The panel is on the
 // fence side, facing out, so the attendant at it faces the platform and the
 // booth.
 const dir=drop?-1:1,lo=drop?1.25:-3.9,hi=lo+1.45,near=dir>0?hi:lo,far=dir>0?lo:hi
 const g=near-dir*.4,pu=far+dir*.4,su=far+dir*.73
 const stand=P(su,5.51),panel=P(pu,5.11),inner=P(g,4.3)
 return {m,side,dir,lo,hi,back:6.02,
  gate:{u:g,half:.37,...P(g,4.94)},
  panel:{...panel,u:pu,r:5.11},
  stand:{...stand,angle:Math.atan2(panel.x-stand.x,panel.z-stand.z)},
  inner:{...inner,angle:Math.atan2(-inner.x,-inner.z)},outer:P(g,5.4),
  exit:{x:m*-2.17,z:4.36,angle:Math.atan2(-m,.4)}}
}
// Inside the platform perimeter: the restricted area around the car.
export const restricted=p=>!!p&&Math.abs(p.x)<4.94&&Math.abs(p.z)<4.94
export function inPen(p,drop){
 if(!p)return false
 const c=crewZone(drop),{u,r}=local(p,c.side)
 return r>4.94&&r<c.back&&u>c.lo&&u<c.hi
}
const deck=(x,z)=>Math.abs(x)<4.61&&z>=-4.6&&z<=4.6&&(Math.abs(x)>2.57||Math.abs(z)>2.30)
// Where the platform crew can stand: the deck, the gap through their own gate
// and the inside of the safe zone (clear of the pedestal).
export function crewOpen(x,z,drop){
 if(deck(x,z))return true
 const c=crewZone(drop),{u,r}=local({x,z},c.side)
 if(r>4.5&&r<5.3&&Math.abs(u-c.gate.u)<c.gate.half-.08)return true
 return r>=5.12&&r<=5.82&&u>c.lo+.15&&u<c.hi-.15&&Math.hypot(u-c.panel.u,r-c.panel.r)>.38
}
export function crewRoute(a,b,drop){
 const c=crewZone(drop)
 return route(a,b,(x,z)=>crewOpen(x,z,drop),[c.inner,c.outer,c.stand,{x:c.gate.x,z:c.gate.z}])
}
export function route(a,b,ok=open,extra=[]){
 const nodes=[a,b,...extra,{x:-.66,z:4.28},{x:0,z:3.45},{x:-.66,z:5.76},{x:-.23,z:6.57},{x:.18,z:6.62}]
 for(const x of [-3.25,3.25])for(const z of [-3.28,3.28])nodes.push({x,z})
 const costs=nodes.map(()=>Infinity),done=new Set(),prev=[]
 costs[0]=0
 while(done.size<nodes.length){
  let i=costs.reduce((best,v,k)=>!done.has(k)&&(best<0||v<costs[best])?k:best,-1)
  if(i<0||i===1)break
  done.add(i)
  nodes.forEach((p,j)=>{
   const c=costs[i]+dist(nodes[i],p)
   if(!done.has(j)&&c<costs[j]&&line(nodes[i],p,ok)){costs[j]=c;prev[j]=i}
  })
 }
 if(!Number.isFinite(costs[1]))return []
 let q=[]
 for(let i=1;i!==0;i=prev[i])q.unshift(nodes[i])
 return q
}
const delta=a=>Math.atan2(Math.sin(a),Math.cos(a))
// While the ride is in operation nobody may step from the safe zone into the
// restricted area.
const barred=(sim,a,b)=>sim.role==='attendant'&&sim.inOperation&&restricted(b)&&!restricted(a)
export class Walker{
 constructor(){
  Object.assign(this,booth,homePose,{lookGoal:null,steps:0,bob:0,path:[],keys:new Set(),stickX:0,stickY:0,goal:null,target:-1,progress:0,holding:false,pressId:-1,departed:false})
 }
 get inside(){return this.z>5.65}
 get forward(){return {x:Math.sin(this.yaw),z:-Math.cos(this.yaw)}}
 turn(x,y){
  this.path=[];this.goal=null;this.lookGoal=null
  this.yaw+=x;this.pitch=clamp(this.pitch+y,-1.25,1.27)
 }
 canReach(i){
  let p=layout[i];if(!p)return false
  const r=pos(p.side,0,1)
  return (this.x-p.x)*r.x+(this.z-p.z)*r.z>.34&&dist(this,p)<=1.69
 }
 nearest(verified){
  let score=Infinity,id=-1
  for(let p of layout){
   if(!this.canReach(p.seat)||verified[p.seat])continue
   const offset=Math.abs(delta(Math.atan2(p.x-this.x,this.z-p.z)-this.yaw))
   const vert=Math.abs(Math.atan2(.48,dist(this,p))-this.pitch)
   const value=offset+dist(this,p)*.16
   if(offset<.43&&vert<.65&&value<score){score=value;id=p.seat}
  }
  return id
 }
 to(i){
  this.cancel()
  this.goal=i<0?null:layout[i]
  this.lookGoal=i===-1?homePose:i===-2?{yaw:.18,pitch:.23}:null
  const to=i===-2?{x:-.66,z:3.86}:this.goal?.goal||booth
  this.path=this.drop!=null?crewRoute(this,to,this.drop):route(this,to)
 }
 // Walk the platform crew to a spot (the panel, a gate) by their own routes.
 go(spot,look=null){
  this.cancel();this.goal=null;this.lookGoal=look
  this.path=this.drop!=null?crewRoute(this,spot,this.drop):route(this,spot)
 }
 cancel(){this.progress=0;this.holding=false;this.pressId=-1}
 start(i,sim){
  if(i<0||sim.verified[i]||!this.canReach(i)||sim.bar!==1||sim.done||sim.stop)return
  this.goal=null;this.lookGoal=null;this.path=[];this.target=this.pressId=i;this.holding=true;this.progress=0
  this.yaw=Math.atan2(layout[i].x-this.x,this.z-layout[i].z)
  this.pitch=Math.atan2(.48,dist(this,layout[i]))
 }
 update(dt,sim){
  const key=n=>Number(this.keys.has(n)),move=(x,z)=>{
   const old={x:this.x,z:this.z}
   if(barred(sim,old,{x:this.x+x,z:this.z+z})){this.barred=sim.time;return 0}
   if(sim.role==='attendant'){
    if(crewOpen(this.x+x,this.z,sim.drop))this.x+=x
    if(crewOpen(this.x,this.z+z,sim.drop))this.z+=z
    return dist(this,old)
   }
   if(sim.runningDesk){
    if(this.x+x<-.08)x=0
    if(this.z+z<(sim.drop?6.03:5.72)||this.z+z>7.52)z=0
   }
   if(open(this.x+x,this.z))this.x+=x
   if(open(this.x,this.z+z)&&(sim.role==="attendant"||this.z+z>=5.58||sim.walker===this||sim.canWalk))this.z+=z
   return dist(this,old)
  }
  let vx=key('KeyD')-key('KeyA')+this.stickX,vy=key('KeyW')-key('KeyS')+key('ArrowUp')-key('ArrowDown')+this.stickY
  let turn=key('ArrowRight')-key('ArrowLeft'),walked=0
  if(vx||vy||turn){
   this.cancel();this.turn(turn*dt*2.12,0)
   let f=this.forward,l=dt*(key('ShiftLeft')?3.9:2.48)/Math.max(1,Math.hypot(vx,vy))
   walked=move((f.x*vy-f.z*vx)*l,(f.z*vy+f.x*vx)*l)
  }else if(this.path.length){
   const p=this.path[0],a=Math.atan2(p.x-this.x,this.z-p.z),d=dist(this,p)
   const amount=Math.min(dt*(this.z>4.3?1.9:2.72),d)
   const step={x:this.x+(p.x-this.x)*Math.min(1,amount/Math.max(d,1e-6)),z:this.z+(p.z-this.z)*Math.min(1,amount/Math.max(d,1e-6))}
   if(sim.role==='attendant'?barred(sim,this,step):p.z<5.58&&!sim.walker&&!sim.canWalk){this.path=[];this.goal=null;this.lookGoal=null;if(sim.role==='attendant')this.barred=sim.time;return}
   if(d>.03){
    // Blend toward the hardware during the last step around a corner.
    const focus=this.goal&&this.path.length===1?clamp((1.12-d)/.99,0,1):0
    const gaze=focus?a+delta(Math.atan2(this.goal.x-this.x,this.z-this.goal.z)-a)*focus:a
    this.yaw+=delta(gaze-this.yaw)*Math.min(1,dt*10)
   }
   const arriving=this.goal&&this.path.length===1&&d<1.14
   this.pitch+=((arriving?.44:.21)-this.pitch)*Math.min(1,dt*10)
   if(d<=amount+.015){walked=d;this.x=p.x;this.z=p.z;this.path.shift()}
   else {this.x+=Math.sin(a)*amount;this.z-=Math.cos(a)*amount;walked=amount}
  }else if(this.lookGoal){
   this.yaw+=delta(this.lookGoal.yaw-this.yaw)*Math.min(1,dt*9)
   this.pitch+=(this.lookGoal.pitch-this.pitch)*Math.min(1,dt*9)
  }else if(this.goal){
   this.yaw+=delta(Math.atan2(this.goal.x-this.x,this.z-this.goal.z)-this.yaw)*Math.min(1,dt*11)
   this.pitch+=((sim.bankSeats?.[this.goal.seat]?.bar===0?.08:.44)-this.pitch)*Math.min(1,dt*9)
  }
  if(this.z<4.77)this.departed=true
  this.steps+=walked
  this.bob+=((walked?.025*Math.sin(this.steps*9):0)-this.bob)*Math.min(1,dt*13)
  this.target=this.holding?this.pressId:this.path.length?-1:this.nearest(sim.verified)
  if(this.holding){
   if(!this.canReach(this.pressId)){this.cancel();return}
   this.progress+=dt/.86
   if(this.progress>=1){
    sim.verify(this.pressId);this.cancel();this.target=-1
   }
  }
 }
}
// Build a walking path from the real opening in the simulated fence, around the car.
export function passengerRoute(drop,exit,p){
 const sign=drop?1:-1
 const door=exit?{x:sign*3.41,z:4.45}:pos(drop?1:2,.19,4.44)
 const outside=exit?{x:sign*3.41,z:10.94}:pos(drop?1:2,.19,6.84)
 const points=[outside,door,...route(door,p.goal)]
 const lengths=points.slice(1).map((pt,i)=>dist(points[i],pt))
 const total=lengths.reduce((a,b)=>a+b,0)
 return {total,at(q){
  let length=total*q
  for(let k=0;k<lengths.length;k++){
   if(length<=lengths[k]){
    const a=points[k],b=points[k+1],offset=length/(lengths[k]||1)
    return {x:a.x+(b.x-a.x)*offset,z:a.z+(b.z-a.z)*offset,heading:Math.atan2(b.x-a.x,b.z-a.z)+(exit?Math.PI:0)}
   }
   length-=lengths[k]
  }
  return {...p.goal,heading:p.side*Math.PI/2}
 }}
}

// Metre coordinates for the two separate feeder lanes, in station space.
// The render and walking paths share the same bends.
export function feeder(drop){
 const u=-8.1,v=drop?1.17:-2.68,c=Math.cos(.997),s=Math.sin(.997)
 const lot=(x,z)=>[15.7+c*x-s*z,-7.9+s*x+c*z]
 const points=drop?[[11.74,-.19],[12.78,-.19],[12.78,-5.3],lot(-1,4.23),lot(-9.3,4.23),lot(-9.3,v)]:[[-5.51,-6.42],[-5.51,-7.25],[3.1,-7.25],[5.96,-17.93],[12.04,-18.49]]
 points.push([15.7+c*u-s*v,-7.9+s*u+c*v])
 return points
}
