// Where the player can walk around El Toro: the booth and its steps, both
// platforms, across in front of a parked train, the queue's side, the way
// out and round the front of the building to the queue's stairs. DOM-free.
// Rectangles in plan that touch where one leads to the next, each already
// leaving room for the walker's shoulders. Off the platform's ends begins the
// restricted area.
import {station,levelAt,inBooth} from './platform.js'
import {CAR,P,carS,wrap,at} from './track.js'
const box=(x0,x1,z0,z1,o={})=>({x0,x1,z0,z1,...o})
const away='Stay clear of the track while a train is moving.'
const front=2.5*CAR+1.62                       // the parked train's nose
export function areas(s){
 const t=s.stationTrain,parked=!!t&&!t.v&&!s.trains.some(q=>q!==t&&q.v&&['advance','station'].includes(q.phase)),b=station.booth
 const cross=parked&&!s.clearing?null:away,yard=[-17.5,17.9]
 return [
  // The booth, clear of what stands along the half wall; its two steps.
  box(b.x0+.05,b.x1-.28,b.z0+.24,-2.02),box(b.x0-.75,b.x0+.1,b.z0+.24,-1.62),
  // The unload platform, and past the exit's railing to its door.
  box(-9.1,8.5,-3.02,-1.06),box(-16.05,8.5,-3.02,-2.3),box(-15.35,-13.1,-1.9,-1.06),box(-13.05,-12.95,-3,-1.06),
  // The load platform, up to the gates' railing.
  box(-16.05,13.95,1.06,2.12),
  // Across the track in front of the train, on the wooden deck.
  box(front+.05,9.0,-1.7,1.1,{no:cross}),box(9,13.6,-.95,1.1,{no:cross}),box(8.55,9.05,-1.75,-.8,{no:cross}),
  // The queue's side of the gates and out to its stairs.
  box(-16.05,13.95,2.62,5.6),box(-20.3,-15.9,4.25,5.65),box(-26.3,-20.2,4.35,5.55),
  // Through the unload wall at the rear, down beside the building.
  box(station.exitDoor.x0+.22,station.exitDoor.x1-.22,-4.95,-2.9),box(-15.3,-12.7,-4.95,-4.2),box(-12.9,-7.3,-4.85,-4.05),box(-7.5,15.9,-4.95,-4.2),
  // Round the front of the building over the paving to the queue's stairs.
  box(15.2,yard[1],-4.95,9),box(yard[0],yard[1],6.95,9),box(-27.4,yard[0]+.2,7.1,8.4),box(-27.4,-26.1,4.35,8.4)
 ]
}
export function cars(s){
 return s.trains.flatMap(t=>carS(t.s).map((c,k)=>{const q=at(wrap(c));return {x:q.x,y:q.y,z:q.z??0,first:!k}})).filter(c=>c.x>-24&&c.x<20&&Math.abs(c.z)<3&&c.y<P+1)
}
const body=.19,side=.76
const inCar=(list,x,z)=>list.reduce((d,c)=>Math.max(d,Math.min(CAR/2+body-Math.abs(x-c.x)+(c.first&&x>c.x?.16:0),side+body-Math.abs(z-c.z))),0)
const within=(a,x,z)=>x>=a.x0-1e-9&&x<=a.x1+1e-9&&z>=a.z0-1e-9&&z<=a.z1+1e-9
export function footing(s,x,z){return areas(s).some(a=>within(a,x,z))?levelAt(x,z):null}
// One step of dx, dz for me {x,z,y}: straight on, sliding along whatever is in
// the way, or past it when the way is within reach. Returns why not, if a
// closed area is what stopped it.
export function step(s,me,dx,dz,others=[]){
 const list=areas(s),y=me.y??P,here=list.filter(a=>within(a,me.x,me.z)),inside=here.length>0&&here.every(a=>a.no),train=y>P-.6?cars(s):[],deep=inCar(train,me.x,me.z)
 let why=null
 const floor=(x,z)=>{
  const c=inCar(train,x,z);if(c>1e-9&&c>=deep)return null
  // The half wall is not to be walked through where areas come close.
  if(inBooth(x,z)!==inBooth(me.x,me.z)&&(z>-1.35||me.z>-1.35))return null
  const hits=list.filter(a=>within(a,x,z)),ok=hits.filter(a=>!a.no||inside);if(!ok.length){why??=hits.find(a=>a.no)?.no??null;return null}
  const h=levelAt(x,z);return Math.abs(h-y)<.5?h:null
 }
 const to=(x,z)=>{const h=floor(x,z);if(h==null)return false;me.x=x;me.z=z;me.y=h;return true}
 const len=Math.hypot(dx,dz);if(!len)return null
 for(const p of others){
  const rx=me.x+dx-p.x,rz=me.z+dz-p.z,d=Math.hypot(rx,rz)
  if(d>=.46||Math.abs((p.y??P)-y)>1||rx*dx+rz*dz>0&&d>Math.hypot(me.x-p.x,me.z-p.z))continue
  const k=d>.01?.46/d:1,sx=p.x+rx*k-me.x,sz=p.z+rz*k-me.z,q=Math.min(1,len*1.2/(Math.hypot(sx,sz)||1));let tx=sx*q,tz=sz*q
  if(Math.hypot(tx,tz)<len*.15){tx=-dz;tz=dx}
  to(me.x+tx,me.z+tz)||to(me.x+dz,me.z-dx);return null
 }
 if(to(me.x+dx,me.z+dz))return null
 const first=why
 for(const [ax,az] of Math.abs(dx)>Math.abs(dz)?[[dx,0],[0,dz]]:[[0,dz],[dx,0]])if(Math.hypot(ax,az)>.4*len&&to(me.x+ax,me.z+az))return null
 const ux=dx/len,uz=dz/len
 for(let k=.05;k<.61;k+=.05)for(const d of [1,-1]){
  const nx=-uz*d,nz=ux*d;if(floor(me.x+nx*k,me.z+nz*k)==null||floor(me.x+nx*k+ux*.12,me.z+nz*k+uz*.12)==null)continue
  const q=Math.min(k,len);if(to(me.x+nx*q,me.z+nz*q))return null
 }
 for(const [ax,az] of [[dx,0],[0,dz]])if((ax||az)&&to(me.x+ax,me.z+az))return first
 return first??why
}
