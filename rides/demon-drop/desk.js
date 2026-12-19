// The Demon Drop operator desk in 3D, after the photograph of the real panel:
// the printed green sheet with its red and yellow blocks, a raised Allen-Bradley
// PanelView Plus 1000 between two velcro strips, and Allen-Bradley 800T
// hardware at every control. Units are the sheet's artwork units (1200 by 660),
// X to the right, Y up, Z out of the sheet, origin at the sheet's centre.
// The station view and the panel beside it draw this same object.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {operator,setLamp,setPressed,setTurn} from '../../engine/ab800t.js'
import {controls,lampKey,plateCanvas} from './hardware.js'

const pi=Math.PI
// Artwork units per millimetre: the hardware spacing on the sheet.
const MM=1.6
const at=(x,y)=>[x-600,330-y]
// Where each kind of hardware sits under its legend.
const drop={dome:9,black:10,key:12,tag:12,lock:4,stop:10,green:12,red:12,amber:12}
const size={dome:1,lock:.92}

export function createDesk(){
 const frame=new T.Group()
 const plate=plateCanvas()
 const map=new T.CanvasTexture(plate);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 const flat=m=>new T.MeshBasicMaterial({map:m,toneMapped:false})
 const sheet=new T.Mesh(new T.PlaneGeometry(1200,660),flat(map));frame.add(sheet)
 const box=(mat,x,y,z,w,h,d,r)=>{const m=new T.Mesh(new RoundedBoxGeometry(w,h,d,2,r),mat);m.position.set(x,y,z);frame.add(m);return m}
 const shade=(c)=>new T.MeshBasicMaterial({color:c,toneMapped:false})
 // Black velcro strips either side of the terminal.
 for(const x of [294,879]){const [px,py]=at(x+15,261.5);box(shade(0x15171d),px,py,1.5,30,353,3,1.2)}
 // PanelView Plus 1000: a moulded housing standing proud of the sheet. Its
 // front carries the same artwork as the sheet below it.
 {
  const x0=330,y0=61,w=544,h=377,[cx,cy]=at(x0+w/2,y0+h/2),depth=26
  box(shade(0x8e96a4),cx,cy,depth/2,w+6,h+6,depth,9)
  const crop=document.createElement('canvas');crop.width=w*2;crop.height=h*2
  crop.getContext('2d').drawImage(plate,x0*2,y0*2,w*2,h*2,0,0,w*2,h*2)
  const t=new T.CanvasTexture(crop);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8
  const front=new T.Mesh(new T.PlaneGeometry(w,h),flat(t));front.position.set(cx,cy,depth+.2);frame.add(front)
  // A thin glass sheet over the display catches the light.
  const glare=new T.Mesh(new T.PlaneGeometry(376,283),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.06,depthWrite:false}))
  const [gx,gy]=at(414+188,108+141.5);glare.position.set(gx,gy,depth+.6);frame.add(glare)
 }
 const ops=controls.map(c=>{
  const [name,x,y,,type,,k]=c
  const [px,py]=at(x,y-drop[type])
  const op=operator(frame,{type,x:px,y:py,scale:MM*(size[type]??1)})
  return {name,key:lampKey(c),op}
 })
 frame.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=false})
 let last=-1,stamp=''
 // lights: lamp states by key; keyed: mode, parkKey, lockout, estop; pressed:
 // keys of buttons held down. Returns true when anything visible changed.
 function update(lights,keyed,pressed,t){
  const dt=last<0?1:Math.max(0,Math.min(.1,t-last));last=t
  const mix=1-Math.exp(-dt*22),blink=t%1<.5
  let sig=''
  for(const {name,key,op} of ops){
   if(op.sel){
    const goal=name==='mode'?(keyed.mode?-.55:.55):name==='parkKey'?(keyed.parkKey?-.55:.55):keyed.lockout?-pi/2:0
    setTurn(op,goal,mix);sig+=goal>0?'r':'l'
   }else{
    const st=lights[key],lit=!!(st?.on||st?.flash&&blink)
    setLamp(op,lit)
    const down=name==='estop'?!!keyed.estop:pressed.has(key)
    setPressed(op,down,Math.min(1,2*mix))
    sig+=(lit?1:0)+(down?2:0)
   }
  }
  const changed=sig!==stamp;stamp=sig
  return changed
 }
 return {frame,update}
}
