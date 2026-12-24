// The open steel shed over Jersey Devil Coaster's platform in three.js, from
// the player's videos and their 360 degree photograph of the station: six
// frames of black wide-flange steel, each a tie on two columns with a post up
// to the ridge and a rafter down either side, two purlins on every slope and a
// pair at the ridge; ribbed sheet, gray-beige inside and gray-brown on top;
// three rows of round lamps on rods, two in every bay; a big slow fan in the
// first and in the last bay; twin emergency lights, speakers and EXIT signs.
// Heights are over the deck, measured against the columns to about 5 cm.
import * as T from 'three'
import {P} from './track.js'
import {station} from './platform.js'
import {room} from './power.js'
import {prep,bx,cy} from '../../engine/along.js'
import {V} from '../../engine/stage.js'

const pi=Math.PI
export const lampZ=[-3.65,-.72,2.25],lampUp=3.35
export function makeShed(root,S,{black,blackS}){
 const {M,B,beam,canvasTex,rnd,many,grey,white}=S,{columns,columnZ,roof}=station
 const rz=roof.ridgeZ,R=P+roof.ridge,H=P+roof.eaves,fall=k=>(R-H)/Math.abs((k<0?roof.z0:roof.z1)-rz),sheet=z=>R-Math.abs(z-rz)*fall(z<rz?-1:1)
 const flange=(w,d,l,t=.022)=>prep([bx(w,l,t,0,0,d/2-t/2),bx(w,l,t,0,0,-d/2+t/2),bx(t*.8,l,d-2*t)]),lay=(m,list,g)=>many(g,m,list,{parent:root,tile:200})
 const put=(g,m,o={})=>{const q=new T.Mesh(g,m);q.castShadow=o.shadow!==false;q.receiveShadow=true;root.add(q);return q},len=roof.x1-roof.x0,mx=(roof.x0+roof.x1)/2
 const tie={y:P+3.655,d:.29}
 {
  const h=P+3.51,posts=[],feet=[];for(const x of columns)for(const z of columnZ){posts.push(new T.Matrix4().makeTranslation(x,h/2,z));feet.push(new T.Matrix4().makeTranslation(x,P,z))}
  lay(black,posts,flange(.24,.3,h));lay(blackS,feet,prep([bx(.4,.025,.46,0,.012,0),...[-.14,.14].flatMap(a=>[-.18,.18].map(b=>cy(.016,.06,'y',a,.04,b,6)))]));lay(S.concrete,feet.map(m=>{const x=m.elements[12],z=m.elements[14],inside=x>room.wall&&x<room.x1&&z>room.z0&&z<room.z1;return m.clone().setPosition(x,inside?room.floor-.249:0,z)}),bx(.9,.5,.9,0,0,0))
 }
 for(const x of columns){
  // The tie runs out past the columns to a plate at either end, where the
  // rafter comes down on it.
  const zs=[-5.5,4],t=put(flange(.2,tie.d,zs[1]-zs[0]).rotateX(pi/2),black);t.position.set(x,tie.y,(zs[0]+zs[1])/2)
  for(const [k,z] of [[-1,zs[0]],[1,zs[1]]]){
   B(root,blackS,x,tie.y+.02,z,.24,.42,.025)
   const a=V(x,sheet(z)-.23,z-k*.06),b=V(x,R-.23,rz),d=b.clone().sub(a),l=d.length(),o=put(flange(.2,.26,l),black);o.position.copy(a).add(b).multiplyScalar(.5);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize())
  }
  beam(root,black,[x,tie.y+tie.d/2,rz],[x,R-.36,rz],.13,.13);B(root,blackS,x,R-.3,rz,.026,.4,.7);B(root,blackS,x,tie.y+tie.d/2+.06,rz,.026,.2,.34)
  for(const z of columnZ)B(root,blackS,x,tie.y-.14,z,.26,.03,.42)
 }
 // Along the shed: beams from column to column, the purlins, the ridge pair.
 for(const z of columnZ)beam(root,black,[columns[0],tie.y,z],[columns.at(-1),tie.y,z],.16,.24)
 for(const k of [-1,1]){
  for(const d of [1.37,2.73,4.36]){const z=rz+k*d,o=B(root,black,mx,sheet(z)-.075,z,len-.1,.12,d>4?.1:.18);o.rotation.x=k*Math.atan(fall(k))}
  B(root,black,mx,R-.12,rz+k*.17,len-.1,.16,.1)
 }
 // The sheet: ribs down the slope, a gutter along the eaves, a cap on top.
 const ribs=(base,lo,hi)=>canvasTex(256,64,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);for(let i=0;i<8;i++){const x=i*32;g.fillStyle=lo;g.fillRect(x,0,5,h);g.fillStyle=hi;g.fillRect(x+5,0,4,h);g.fillStyle=lo;g.globalAlpha=.4;g.fillRect(x+14,0,2,h);g.globalAlpha=1}},true)
 const inside=new T.MeshStandardMaterial({map:ribs('#bfb8b3','#8a8480','#dcd6d1'),roughness:.66,envMapIntensity:.75}),seams=canvasTex(256,64,(g,w,h)=>{g.fillStyle='#8d867d';g.fillRect(0,0,w,h);for(let i=0;i<240;i++){g.fillStyle=`rgba(${rnd()<.5?'60,56,52':'190,186,178'},${rnd()*.07})`;g.fillRect(rnd()*w,0,1+rnd()*5,h)}for(const x of [0,128]){g.fillStyle='#4f4a44';g.fillRect(x,0,5,h);g.fillStyle='#c9c4ba';g.fillRect(x+5,0,5,h)}},true),outer=new T.MeshStandardMaterial({map:seams,roughness:.45,metalness:.45})
 for(const k of [-1,1]){
  const e=k<0?roof.z0:roof.z1,w=Math.hypot(e-rz,R-H),cy0=(R+H)/2,cz=(e+rz)/2,tilt=k*Math.atan(fall(k))
  for(const [m,dy,flip] of [[outer,.035,0],[inside,0,pi]]){const g=new T.PlaneGeometry(len,w).rotateX(flip?pi/2:-pi/2),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*len/(flip?2.4:.92),uv.getY(i));const o=new T.Mesh(g,m);o.position.set(mx,cy0+dy,cz);o.rotation.x=tilt;o.castShadow=!!flip;o.receiveShadow=true;root.add(o)}   // the shadow map draws back faces
  B(root,blackS,mx,H-.03,e+k*.02,len+.06,.2,.05);B(root,blackS,mx,H-.07,e+k*.09,len,.13,.12)
  for(const x of [roof.x0,roof.x1]){const o=B(root,blackS,x,cy0-.1,cz,.05,.26,w+.04);o.rotation.x=tilt}
 }
 B(root,M(0x6f6a62,.5,.4,null),mx,R+.05,rz,len+.08,.05,.42)
 for(const [x,z] of [[columns[0]-.5,roof.z1+.12],[columns[5]+.5,roof.z1+.12],[columns[0]-.5,roof.z0-.12]])beam(root,blackS,[x,H-.1,z],[x,P-.5,z],.09,.09)
 // ---- Lamps: a black ring round a flat bright disc, a rod up to the sheet.
 const glow=new T.MeshStandardMaterial({color:0xf2f4f6,roughness:.4,emissive:0xf4f6ff,emissiveIntensity:1.1}),spots=[]
 for(const c of columns.slice(0,-1))for(const d of [1.49,4.46])for(const z of lampZ)spots.push([c+d,z])
 const y=P+lampUp;many(prep([cy(.2,.065,'y',0,.045,0,28,.212),cy(.11,.07,'y',0,.11,0,18),cy(.03,.05,'y',0,.165,0,10)]),blackS,spots.map(([x,z])=>new T.Matrix4().makeTranslation(x,y,z)),{parent:root,shadow:false});many(cy(.172,.012,'y',0,.008,0,28),glow,spots.map(([x,z])=>new T.Matrix4().makeTranslation(x,y,z)),{parent:root,shadow:false})
 for(const [x,z] of spots)beam(root,grey,[x,y+.17,z],[x,sheet(z)-.02,z],.018,.018,{round:true,shadow:false})
 // ---- Two fans, eight narrow blades each, below the ridge.
 const fans=[],blade=M(0xb9bdbf,.42,.55,null);for(const x of [(columns[0]+columns[1])/2,(columns[4]+columns[5])/2]){
  const g=new T.Group();g.position.set(x,P+4.22,rz);g.userData.keep=true;root.add(g);const o=new T.Mesh(prep([cy(.12,.1,'y',0,0,0,20),cy(.2,.025,'y',0,-.045,0,24),...Array.from({length:8},(_,i)=>bx(1.42,.012,.105,.86,-.03,0).rotateX(.14).rotateY(i*pi/4))]),blade);o.castShadow=true;g.add(o)
  put(prep([cy(.105,.3,'y',x,P+4.45,rz,18),cy(.035,R-P-4.7,'y',x,(R+P+4.5)/2,rz,12)]),blackS);fans.push(g)
 }
 // ---- What hangs on the steel.
 const cream=M(0xd8d2c0,.55,.05,null),dark=M(0x0c0d0e,.9,.1,null)
 // Twin-headed emergency lights on the frames.
 const lens=M(0xeef1f2,.2,.05,null);for(const x of [columns[1],columns[4],columns[5]])for(const z of [-3.5,2.1]){
  const g=new T.Group(),q=x===columns[1]?1:-1;g.position.set(x+q*.13,P+4,z);root.add(g);B(g,white,0,0,0,.07,.13,.3)
  for(const k of [-1,1]){const o=new T.Mesh(prep([cy(.05,.09,'x',0,0,0,16,.036)]),white);o.position.set(q*.06,.1,k*.09);o.rotation.set(0,k*.5*q,-q*.35);g.add(o);const l=new T.Mesh(cy(.043,.006,'x',q*.045,0,0,16),lens);o.add(l)}
 }
 // Cream speaker boxes on the eave beams, turned in and down.
 for(const [x,z,a] of [[columns[5]-.3,columnZ[0]-.28,pi-.5],[columns[5]-.3,columnZ[1]+.28,-.5],[1.02,columnZ[0]-.26,pi],[-10.4,columnZ[0]-.26,pi],[-10.4,columnZ[1]+.28,0],[1.02,columnZ[1]+.28,0]]){const g=new T.Group();g.position.set(x,P+3.46,z);g.rotation.set(.32,a,0,'YXZ');root.add(g);B(g,cream,0,0,0,.24,.36,.2);B(g,M(0xb9b3a2,.7,.05,null),0,0,.102,.2,.32,.006,{shadow:false});B(g,blackS,0,.2,-.04,.05,.09,.05)}
 // EXIT signs under the frames on the unload side.
 {
  const t=canvasTex(256,128,(g,w,h)=>{g.fillStyle='#f2f0ea';g.fillRect(0,0,w,h);g.fillStyle='#c4161c';g.font='900 92px Arial';g.textAlign='center';g.fillText('EXIT',w/2,97)}),face=new T.MeshStandardMaterial({map:t,roughness:.5,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.35})
  for(const [x,z] of [[-7.6,2.75],[4.4,2.75]]){B(root,white,x,P+3.06,z,.05,.21,.36);for(const k of [-1,1]){const o=new T.Mesh(new T.PlaneGeometry(.34,.18),face);o.position.set(x+k*.0265,P+3.06,z);o.rotation.y=k*pi/2;root.add(o)}beam(root,blackS,[x,P+3.16,z],[x,sheet(z)-.02,z],.018,.018,{round:true,shadow:false})}
 }
 void dark
 return {glow,fans}
}
