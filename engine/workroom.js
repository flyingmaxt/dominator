// What a workshop has in it, for any ride: racks with a labeled bin for every
// spare part, a workbench with its vise and the tools on the board over it, and
// the platform ladder somebody works from out on the ride. Sizes are the usual
// ones for such things.
import * as T from 'three'
import {cy} from './along.js'

const pi=Math.PI
// ---- The racks: blue steel from x0 to x1 (x0 the bigger one) at z, their
// fronts toward +z, cols bins to a row. stores: parts, partIds, binOf (repair.js).
export function partsRack({S,low,x0,x1,z,y,cols=9,stores:{parts,partIds,binOf}}){
 const {M,B,canvasTex}=S,rack=M(0x2f5788,.55,.25,null),bin=M(0x2d62b0,.55,.05,null)
 const W=x0-x1,rows=Math.ceil(partIds.length/cols),pitch=.31,h=rows*pitch+.24,cw=W/cols,mid=(x0+x1)/2,left=x1,at=i=>[Math.floor(i/cols),i%cols],posts=Math.max(2,Math.round(W/1.9))
 for(let i=0;i<=posts;i++)for(const k of [-.25,.25])B(low,rack,x1+W*i/posts,y+h/2,z+k,.045,h,.045)
 for(let r=0;r<=rows;r++)B(low,rack,mid,y+.09+r*pitch,z,W,.028,.55)
 partIds.forEach((id,i)=>{
  const [r,c]=at(i),x=left+(c+.5)*cw,b=y+.11+(rows-1-r)*pitch
  B(low,bin,x,b+.015,z,cw-.03,.03,.48);B(low,bin,x,b+.085,z+.245,cw-.03,.13,.015);for(const k of [-1,1])B(low,bin,x+k*(cw/2-.02),b+.1,z,.012,.17,.48)
 })
 // One sheet with every label.
 const u=1536/9,t=canvasTex(u*cols,rows*170,(g,W,H)=>{g.clearRect(0,0,W,H);partIds.forEach((id,i)=>{const [r,c]=at(i),x=c*u+6,y=r*170+8;g.fillStyle='#f6f4ee';g.fillRect(x,y,u-12,84);g.fillStyle='#111';g.font='900 38px Arial';g.fillText(binOf(id),x+8,y+36);g.font='600 17px Arial';const l=[''];for(const a of parts[id].split(/[ ,]+/)){if((l.at(-1)+' '+a).length>17)l.push(a);else l[l.length-1]=(l.at(-1)+' '+a).trim()}l.slice(0,2).forEach((a,k)=>g.fillText(a,x+8,y+56+k*18))})})
 const m=new T.MeshStandardMaterial({map:t,alphaTest:.5,roughness:.95,envMapIntensity:.4})
 for(let r=0;r<rows;r++){const g=new T.PlaneGeometry(W,.14),uv=g.attributes.uv,H=rows*170,a=1-(r*170+8+84)/H,b=1-(r*170+8)/H;for(let i=0;i<uv.count;i++)uv.setY(i,uv.getY(i)>.5?b:a);const o=new T.Mesh(g,m);o.position.set(mid,y+.11+(rows-1-r)*pitch+.085,z+.2545);o.userData.keep=true;low.add(o)}
 // What is in them.
 const heap=[M(0x8d9193,.4,.7,null),M(0x2a2c2e,.8,.1,null),M(0xb5803a,.4,.6,null),M(0xd6d8d6,.6,.1,null),M(0x9c2f22,.6,.2,null)]
 partIds.forEach((id,i)=>{const [r,c]=at(i),x=left+(c+.5)*cw,b=y+.15+(rows-1-r)*pitch,round=/wheel|tire|tube|belt/i.test(parts[id]);for(let k=0;k<3;k++){const q=heap[(i*3+k)%5],o=round?new T.Mesh(cy(.085,.05,'x',0,0,0,16),heap[1]):new T.Mesh(new T.BoxGeometry(.05+.03*(i%3),.05,.12),q);o.position.set(x+(k-1)*.055,b+.03+.02*k+(round?.03:0),z+.06-.09*(k%2));o.rotation.y=(i*7+k*11)%6*(round?.05:.2);o.castShadow=false;low.add(o)}})
 return h
}
// ---- The bench: a steel frame, a thick wooden top, a vise, drawers, a board of
// tools on the wall behind it. Its middle on the floor at the origin of g, l
// meters along z, its front toward +x.
export function workbench({S,g:low,l=3.3}){
 const {M,B,redS,redD,blueS,yellow,cable}=S,rack=M(0x2f5788,.55,.25,null),steel=M(0xaeb3b5,.35,.75,null),plastic=M(0x15171a,.6,.1,null),wood=M(0x9b7650,.8,.02,null),top=.92,end=l/2-.05,legs=Math.max(2,Math.round(l/1.9)+1)
 B(low,wood,0,top,0,.66,.06,l);for(let i=0;i<legs;i++)for(const a of [-.28,.28])B(low,rack,a,.44,-end+2*end*i/(legs-1),.06,.88,.06);B(low,rack,0,.2,0,.6,.03,l-.1)
 const d=-l/2+.75;B(low,redS,.02,.52,d,.6,.68,.9);for(let i=0;i<5;i++){B(low,redD,.325,.25+i*.135,d,.012,.12,.84,{shadow:false});B(low,steel,.336,.29+i*.135,d,.014,.014,.6,{shadow:false})}
 {const v=new T.Group();v.position.set(.18,top+.03,l/2-.55);low.add(v);B(v,blueS,0,.05,0,.2,.1,.14);B(v,blueS,-.05,.14,0,.08,.1,.16);B(v,blueS,.1,.14,0,.06,.1,.16);B(v,steel,-.008,.18,0,.012,.03,.15);B(v,steel,.066,.18,0,.012,.03,.15);v.add(new T.Mesh(cy(.014,.24,'x',.2,.1,0,10),steel),new T.Mesh(cy(.008,.24,'z',.29,.1,0,8),steel))}
 B(low,M(0xc9b48c,.9,0,null),-.34,1.62,0,.03,.86,l-.4);const hang=(z,h,f)=>{const g=new T.Group();g.position.set(-.31,h,z);low.add(g);f(g)}
 for(let i=0;i<9;i++)hang(-1.25+i*.13,1.92,g=>{const l=.14+.018*i;g.add(new T.Mesh(cy(.007+.0006*i,l,'y',0,-l/2,0,8),steel),new T.Mesh(new T.TorusGeometry(.013+.0012*i,.005,6,14).rotateY(pi/2),steel),new T.Mesh(cy(.015+.001*i,.012,'x',0,-l,0,6),steel))})
 hang(.2,1.9,g=>{B(g,wood,0,-.17,0,.025,.3,.03);B(g,steel,0,0,0,.035,.035,.12)});hang(.45,1.9,g=>{B(g,wood,0,-.2,0,.03,.36,.035);B(g,plastic,0,0,0,.06,.06,.13)})
 for(let i=0;i<5;i++)hang(.75+i*.11,1.9,g=>g.add(new T.Mesh(cy(.005,.2,'y',0,-.16,0,8),steel),new T.Mesh(cy(.015,.1,'y',0,-.01,0,12),i%2?redS:yellow)))
 hang(.1,1.45,g=>g.add(new T.Mesh(new T.TorusGeometry(.12,.012,7,26).rotateY(pi/2).translate(0,-.05,0),yellow)));hang(-.5,1.45,g=>g.add(new T.Mesh(new T.TorusGeometry(.14,.01,7,26).rotateY(pi/2).translate(0,-.05,0),cable)))
}
// ---- The platform ladder for what is higher than a person reaches: yellow
// glass fiber, a tread every 30 cm, a small platform with a rail in front. One
// for each height it comes in; its front toward the work (+z). show(climb) puts
// the one for climb = {x, y, z, a, h} there, or takes it away.
export function stepladder({world,S}){
 const {M,B,beam,batch,yellow}=S,cast=M(0xb9bec0,.45,.5,null),plastic=M(0x15171a,.6,.1,null),ladders=new Map()
 function ladder(n){
  if(ladders.has(n))return ladders.get(n)
  const g=new T.Group(),h=n*.3,s=.16+.07*n;g.userData.keep=true;g.visible=false;world.add(g);B(g,cast,0,h-.02,0,.5,.04,.4);B(g,plastic,0,h+.002,0,.48,.004,.38,{shadow:false})
  for(const k of [-1,1]){beam(g,yellow,[k*(.27+.03*n),0,-.2-s],[k*.24,h,-.19],.07,.03);beam(g,yellow,[k*(.27+.03*n),0,.2+s*.55],[k*.24,h,.19],.06,.03);beam(g,yellow,[k*.24,h,.19],[k*.24,h+.92,.21],.034,.034,{round:true});beam(g,cast,[k*(.25+.015*n),h*.42,-.2-s*.58],[k*(.25+.015*n),h*.42,.2+s*.32],.02,.02);for(const z of [-.2-s,.2+s*.55])B(g,plastic,k*(.27+.03*n),.015,z,.07,.03,.08)}
  beam(g,yellow,[-.24,h+.92,.21],[.24,h+.92,.21],.034,.034,{round:true});beam(g,yellow,[-.24,h+.46,.2],[.24,h+.46,.2],.026,.026,{round:true})
  for(let i=1;i<n;i++){const u=i/n;B(g,cast,0,h*u,-.2-s*(1-u),.5+.06*n*(1-u),.028,.09)}
  batch(g,{keep:true});ladders.set(n,g);return g
 }
 let up=null
 return c=>{const g=c?ladder(Math.max(1,Math.min(9,Math.round(c.h/.3)))):null;if(up&&up!==g)up.visible=false;up=g;if(g){g.visible=true;g.position.set(c.x-Math.sin(c.a)*.02,c.y,c.z-Math.cos(c.a)*.02);g.rotation.y=c.a}}
}
