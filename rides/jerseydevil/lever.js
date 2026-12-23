// The manual release bar in 3D: a painted steel bar with a flat, bent end and
// a rubber grip, on two hooks on the unload side's railing, in somebody's
// hands or on a car's valve arm (releasebar.js; engine/cast.js moves the
// hands). Needs the DOM (canvas textures).
import * as T from 'three'
import {prep,bx,cy} from '../../engine/along.js'
import {hook,barLength} from './releasebar.js'
import {seatX} from './platform.js'
import {RAIL} from './track.js'

// Where the valve arm of a car stands beside the contacts.
export const valveAt=(s,w)=>new T.Vector3(seatX(s.trains[w.train],w.k)+.02,RAIL-.045,.385)
export function makeLever(world){
 const orange=new T.MeshStandardMaterial({color:0xd9661a,roughness:.45,metalness:.2}),steel=new T.MeshStandardMaterial({color:0xaeb3b5,roughness:.35,metalness:.8}),rubber=new T.MeshStandardMaterial({color:0x17181a,roughness:.8}),zinc=new T.MeshStandardMaterial({color:0xa7acae,roughness:.45,metalness:.6})
 // From its flat end at the origin along x.
 const bar=new T.Group(),L=barLength,part=(g,m)=>{const o=new T.Mesh(g,m);o.castShadow=true;bar.add(o)}
 part(cy(.0145,L-.36,'x',.1+(L-.36)/2,0,0,14),orange);part(prep([bx(.11,.012,.034,.05,-.004,0),bx(.03,.012,.034,-.002,.008,0,.7),cy(.0155,.03,'x',.1,0,0,14)]),steel);part(prep([cy(.0165,.25,'x',L-.13,0,0,16),cy(.019,.012,'x',L-.006,0,0,16)]),rubber)
 bar.userData.keep=true;world.add(bar)
 const add=(g,m)=>{const o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true;world.add(o);return o}
 const {x,y,z}=hook;for(const d of [-.3,.3])add(prep([bx(.03,.1,.012,x+d,y+.02,z+.035),bx(.03,.012,.07,x+d,y-.022,z+.005),bx(.03,.035,.01,x+d,y-.008,z-.027)]),zinc)
 const c=document.createElement('canvas');c.width=512;c.height=112;const k=c.getContext('2d');k.fillStyle='#e8bd12';k.fillRect(0,0,512,112);k.strokeStyle='#17181a';k.lineWidth=6;k.strokeRect(6,6,500,100);k.fillStyle='#17181a';k.textAlign='center';k.textBaseline='middle';k.font='bold 40px Arial';k.fillText('MANUAL RELEASE BAR',256,59,470)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;const sign=add(new T.PlaneGeometry(.42,.092),new T.MeshStandardMaterial({map,roughness:.5}));sign.position.set(x,y-.12,z+.02);sign.rotation.y=Math.PI
 const back=add(new T.BoxGeometry(.43,.1,.006),zinc);back.position.set(x,y-.12,z+.025)
 const home=new T.Quaternion(),q=new T.Quaternion(),v=new T.Vector3()
 return {
  bar,
  // tool: where the hands have it; cam: the player's own eyes, for whom it
  // lies in front of them when they have it themselves.
  update(s,tool,cam){
   const l=s.lever,mine=cam&&l.by!=null&&l.by===(s.role==='operator'?'op':s.playerCrew)
   if(l.by==null){bar.position.set(x-L/2,y,z);bar.quaternion.copy(home);return}
   if(mine){
    if(l.work){const p=valveAt(s,l.work),dip=.05*Math.min(1,Math.max(0,(l.work.t-.45)/.4));v.copy(cam.position).add(q3.set(0,-.62-dip,0));v.z-=.22;v.sub(p).normalize();bar.position.copy(p);bar.quaternion.setFromUnitVectors(X,v)}
    else{bar.position.copy(v.set(.12,-.34,-.95).applyMatrix4(cam.matrixWorld));bar.quaternion.setFromUnitVectors(X,v.set(.14,-.1,1).normalize().applyQuaternion(cam.quaternion))}
    return
   }
   if(tool.on){bar.position.copy(tool.p);bar.quaternion.copy(tool.q)}
  }
 }
}
const q3=new T.Vector3(),X=new T.Vector3(1,0,0)
