// The inside of a control cabinet in 3D: a white back plate with breakers and
// supplies, racks of Allen-Bradley ControlLogix modules, safety relays,
// contactors and terminals between slotted wire ducts, behind a glazed door. Sizes are the parts' own (1756 modules 35 x 145 mm in a 13-slot
// chassis, 22.5 mm relays, 17.5 mm breakers, 35 mm rail). What is plugged in
// where, what each lamp follows and every tag come from the ride (its io.js).
//
// Coordinates: meters from the opening's lower left corner on the back plate,
// x to the right, y up, z out toward whoever stands in front.
import * as T from 'three'

const mm=.001,pi=Math.PI
// Everything solid in two meshes, colored by its vertices.
function builder(){
 const pos=[],nor=[],col=[],idx=[],c=new T.Color(),a=new T.Vector3(),b=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3(),d=new T.Vector3(),q=new T.Vector3()
 const quad=(p,n,color)=>{const i=pos.length/3;c.set(color);for(const k of p){pos.push(k.x,k.y,k.z);nor.push(n.x,n.y,n.z);col.push(c.r,c.g,c.b)}idx.push(i,i+1,i+2,i,i+2,i+3)}
 const P=(o,s,t,r)=>o.clone().addScaledVector(u,s).addScaledVector(v,t).addScaledVector(d,r)
 const block=(o,w,h,l,color,caps=true)=>{
  const e=[P(o,-w,-h,0),P(o,w,-h,0),P(o,w,h,0),P(o,-w,h,0),P(o,-w,-h,l),P(o,w,-h,l),P(o,w,h,l),P(o,-w,h,l)],n=(k,s)=>q.copy(k).multiplyScalar(s).clone()
  quad([e[0],e[1],e[5],e[4]],n(v,-1),color);quad([e[1],e[2],e[6],e[5]],n(u,1),color);quad([e[2],e[3],e[7],e[6]],n(v,1),color);quad([e[3],e[0],e[4],e[7]],n(u,-1),color)
  if(caps){quad([e[4],e[5],e[6],e[7]],n(d,1),color);quad([e[3],e[2],e[1],e[0]],n(d,-1),color)}
 }
 return {
  // Centered at x, y; from z back by its depth.
  box(x,y,z,w,h,l,color){u.set(1,0,0);v.set(0,1,0);d.set(0,0,1);block(new T.Vector3(x,y,z-l),w/2,h/2,l,color)},
  // A wire or cable through its points.
  wire(pts,r,color){
   for(let i=1;i<pts.length;i++){
    a.fromArray(pts[i-1]);b.fromArray(pts[i]);d.subVectors(b,a);const l=d.length();if(l<1e-5)continue
    d.divideScalar(l);u.set(d.y,-d.x,0);if(u.lengthSq()<.01)u.set(1,0,0);u.normalize();v.crossVectors(d,u)
    if(r<.0024){block(a.clone(),r,r,l,color,false);continue}
    // A cable: round, and running into its bends.
    const from=pos.length/3,n=9;c.set(color)
    for(let k=0;k<=n;k++){const w=k/n*2*pi,s=Math.cos(w),t=Math.sin(w);q.copy(u).multiplyScalar(s).addScaledVector(v,t);for(const e of [i>1?-r*.35:0,i<pts.length-1?l+r*.35:l]){const o=P(a,s*r,t*r,e);pos.push(o.x,o.y,o.z);nor.push(q.x,q.y,q.z);col.push(c.r,c.g,c.b)}}
    for(let k=0;k<n;k++){const o=from+k*2;idx.push(o,o+2,o+1,o+2,o+3,o+1)}
   }
  },
  mesh(material){
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx)
   const m=new T.Mesh(g,material);m.receiveShadow=true;m.userData.keep=true;return m
  }
 }
}
// Printed fronts, all on one picture.
function sheet(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h
 const g=c.getContext('2d'),pos=[],uv=[],idx=[];let x=2,y=2,row=0
 return {
  face(cx,cy,z,fw,fh,px,draw){
   const W=Math.round(fw/mm*px),H=Math.round(fh/mm*px)
   if(x+W+2>w){x=2;y+=row+3;row=0}
   if(y+H+2>h)throw Error('Cabinet picture full')
   g.save();g.translate(x,y);g.beginPath();g.rect(0,0,W,H);g.clip();g.textBaseline='middle';draw(g,W,H,px);g.restore()
   const i=pos.length/3,u0=(x+.5)/w,u1=(x+W-.5)/w,v0=1-(y+H-.5)/h,v1=1-(y+.5)/h
   pos.push(cx-fw/2,cy-fh/2,z,cx+fw/2,cy-fh/2,z,cx+fw/2,cy+fh/2,z,cx-fw/2,cy+fh/2,z);uv.push(u0,v0,u1,v0,u1,v1,u0,v1);idx.push(i,i+1,i+2,i,i+2,i+3)
   x+=W+3;row=Math.max(row,H)
  },
  mesh(){
   const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(pos,3));o.setAttribute('uv',new T.Float32BufferAttribute(uv,2));o.setIndex(idx);o.computeVertexNormals()
   const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8
   const m=new T.Mesh(o,new T.MeshStandardMaterial({map:t,roughness:.6}));m.receiveShadow=true;m.userData.keep=true;return m
  }
 }
}
const text=(g,t,x,y,size,color='#e8eaea',align='center',weight='bold')=>{g.fillStyle=color;g.font=weight+' '+size+'px Arial';g.textAlign=align;g.fillText(t,x,y)}
const fit=(g,t,x,y,size,max,color,align,weight='bold')=>{g.font=weight+' '+size+'px Arial';while(size>5&&g.measureText(t).width>max)g.font=weight+' '+(--size)+'px Arial';text(g,t,x,y,size,color,align,weight)}

const charcoal=0x2a2d30,ivory='#efece0'
const colors={st:0xffc62e,ok:0x35e06a,red:0xff3a28,off:0x1d2321,blue:0x4aa0ff}
export const moduleW=35*mm,moduleH=145*mm
// The sixteen lamps of a digital module: two rows of eight over its door.
const stAt=i=>[(-13.6+3.05*(i%8))*mm,(moduleH/2-(i<8?11.5:17)*mm)]
// Its printed points: where each stands on the door, from the middle.
const rowAt=i=>moduleH/2-(35+i*5.7)*mm

// bare: without its own glazed door, for a cabinet that brings one.
export function plcCabinet({width,height,depth,racks,relays,cubes,contactors,analog,breakers,feed,running,bare=false}){
 const root=new T.Group(),solid=builder(),metal=builder(),print=sheet(4096,2560),leds=[],regions=[]
 const lamp=(x,y,z,get,color=colors.ok,size=1.9)=>leds.push({x,y,z,get,color,size})
 const region=(x,y,w,h,label)=>regions.push({x0:x-w/2,x1:x+w/2,y0:y-h/2,y1:y+h/2,label})
 const left=.052,right=width-.052,mid=(left+right)/2,span=right-left
 // ---- Back plate, ducts, rails.
 solid.box(width/2,height/2,0,width,height,.004,0xe9ebe8)
 const duct=(y,h,name)=>{
  solid.box(mid,y,.062,span,h,.062,0xb4b9b9);solid.box(mid,y,.0655,span,h+.003,.0035,0xc3c8c7)
  for(let x=left+.012;x<right-.008;x+=.0165)for(const k of [-1,1])solid.box(x,y+k*(h/2+.0006),.056,.006,.0012,.044,0x6e7474)
  if(name)print.face(left+.13,y,.0672,.19,.02,3.4,(g,W,H)=>{g.fillStyle='#17191b';g.fillRect(0,0,W,H);fit(g,name,W/2,H/2+1,H*.62,W-14,'#f1f1ec')})
 }
 for(const x of [left/2,width-left/2]){solid.box(x,height/2,.062,left-.004,height-.03,.062,0xb4b9b9);solid.box(x,height/2,.0655,left-.001,height-.03,.0035,0xc3c8c7)}
 const rail=(y,x0=left+.006,x1=right-.006)=>{metal.box((x0+x1)/2,y,.0075,x1-x0,.035,.0075,0xb9bdc0);for(const k of [-1,1])metal.box((x0+x1)/2,y+k*.0155,.009,x1-x0,.004,.0015,0xc9cdd0)}
 const yA=height-.165,y0=height-.4,y1=height-.675,yR=height-.925,yC=height-1.115,yT=[height-1.295,height-1.375]
 duct(height-.052,.045);duct(height-.273,.045,racks[0].name);duct(height-.543,.052,racks[1].name);duct(height-.818,.05,'SAFETY RELAYS');duct(height-1.022,.044,'RELAYS, CONTACTORS');duct(height-1.208,.04,'FIELD TERMINALS')
 const pulse=(x,from,to,z0,color,r=.0008)=>solid.wire([[x,from,z0],[x,from+(to-from)*.45,z0-.004],[x,to,.05]],r,color)
 const blues=[0x1f4f9c,0x2a5caa,0x19468c]
 // ---- Breakers and supplies.
 rail(yA)
 let x=left+.012
 for(const [tag,name,amps] of breakers){
  const w=17.5*mm,h=85*mm,cx=x+w/2
  solid.box(cx,yA,.068,w-.0006,h,.06,0xd5d7d3);solid.box(cx,yA,.0745,w-.001,.045,.0065,0xd5d7d3)
  print.face(cx,yA,.0751,w-.0014,.044,5,(g,W,H)=>{g.fillStyle='#d9dbd7';g.fillRect(0,0,W,H);text(g,'C'+amps,W/2,H*.86,H*.1,'#222');g.fillStyle='#17181a';g.fillRect(W*.28,H*.2,W*.44,H*.5);text(g,'I',W/2,H*.12,H*.09,'#222')})
  solid.box(cx,yA+.006,.083,.0068,.011,.009,0x17181a)
  print.face(cx,yA-h/2+.009,.0686,w-.001,.015,5,(g,W,H)=>{g.fillStyle='#fbfbf6';g.fillRect(0,0,W,H);text(g,tag,W/2,H*.5,H*.48,'#111')})
  for(const k of [-1,1])pulse(cx+k*.002,yA+k*h/2,k>0?height-.077:height-.252,.05,tag==='CB1'?0x15171a:0xb3221c,.0011)
  region(cx,yA,w,h,tag+' · '+name+', '+amps+' A');x+=w
 }
 x+=.014
 for(const [tag,name] of [['PS1','24 V DC, 10 A'],['PS2','24 V DC, 10 A'],['PS3','Harness release, 24 V DC, 40 A']]){
  const w=(tag==='PS3'?.1:.062),h=.118,cx=x+w/2
  solid.box(cx,yA,.112,w-.002,h,.104,0xc3c7c8)
  print.face(cx,yA,.1126,w-.003,h-.002,3.4,(g,W,H)=>{
   g.fillStyle='#c6cacb';g.fillRect(0,0,W,H);g.fillStyle='#2a2d30';g.fillRect(0,0,W,H*.16);g.fillRect(0,H*.84,W,H*.16)
   for(let k=0;k<5;k++)for(const y of [.08,.92]){g.fillStyle='#8f9698';g.beginPath();g.arc(W*(.14+k*.18),H*y,H*.032,0,2*pi);g.fill()}
   text(g,'Allen-Bradley',W/2,H*.25,Math.min(H*.065,W*.12),'#a5161b');fit(g,'POWER SUPPLY',W/2,H*.35,H*.055,W*.9,'#222');fit(g,name.split(', ').slice(-2).join('  '),W/2,H*.44,H*.055,W*.9,'#222')
   text(g,'DC OK',W*.36,H*.62,H*.05,'#222');text(g,tag,W/2,H*.76,H*.07,'#111')
  })
  lamp(cx+w*.17,yA-.0145,.1128,(s,f)=>f,colors.ok,2.6)
  for(let k=0;k<4;k++){pulse(cx+(k-1.5)*.011,yA-h/2,height-.252,.09,k<2?0x1f4f9c:0xe6e8ee,.0013);if(k<3)pulse(cx+(k-1)*.011,yA+h/2,height-.077,.09,[0x15171a,0xe6e8ee,0x2e8b3a][k],.0012)}
  region(cx,yA,w,h,tag+' · '+name);x+=w+.004
 }
 // ---- The racks.
 const displays=[]
 racks.forEach((rack,r)=>{
  const y=r?y1:y0,psW=112*mm,from=left+.02,all=psW+13*moduleW+.012,cx=from+all/2
  metal.box(cx,y,.006,all+.02,.169,.006,0x8d9294);for(const k of [-1,1]){metal.box(cx,y+k*.079,.13,all,.01,.124,0x9ba0a2);for(let q=from+.006;q<from+all-.004;q+=.012)solid.box(q,y+k*.0842,.12,.006,.0006,.1,0x3a3f41)}
  // Its power supply.
  const px=from+psW/2
  solid.box(px,y,.138,psW-.002,moduleH,.13,charcoal)
  print.face(px,y,.1386,psW-.003,moduleH-.001,2.6,(g,W,H)=>{
   g.fillStyle='#2a2d30';g.fillRect(0,0,W,H);g.strokeStyle='#17191b';g.lineWidth=3;g.strokeRect(6,H*.2,W-12,H*.76);text(g,'Allen-Bradley',W*.05,H*.06,H*.05,'#dfe2e2','left');text(g,'POWER',W*.8,H*.06,H*.035)
   g.fillStyle=ivory;g.fillRect(W*.1,H*.27,W*.8,H*.24);text(g,'1756-PA75',W/2,H*.33,H*.055,'#111');text(g,'ControlLogix  120/240 V AC',W/2,H*.4,H*.034,'#111');text(g,rack.name,W/2,H*.465,H*.034,'#111')
   g.fillStyle='#101214';g.fillRect(W*.66,H*.68,W*.16,H*.13);text(g,'ON',W*.74,H*.65,H*.03);text(g,'OFF',W*.74,H*.845,H*.03)
  })
  solid.box(px+psW*.24,y-.0325,.1445,.011,.009,.006,0x0c0d0e);lamp(px+psW*.42,y+moduleH*.44,.139,(s,f)=>f,colors.ok,3)
  for(let k=0;k<3;k++)pulse(px-.03+k*.008,y-moduleH/2,y-.119,.11,[0x15171a,0xe6e8ee,0x2e8b3a][k],.0012)
  region(px,y,psW,moduleH,rack.name+' · 1756-PA75 power supply')
  rack.slots.forEach((m,n)=>{
   const mx=from+psW+.008+(n+.5)*moduleW,points=m.points
   if(m.kind==='blank'){solid.box(mx,y,.02,moduleW-.0012,moduleH,.014,charcoal);region(mx,y,moduleW,moduleH,'Slot '+n+' · empty, filler plate');return}
   solid.box(mx,y,.13,moduleW-.0014,moduleH,.124,charcoal);const z=.1386
   print.face(mx,y,z,moduleW-.0016,moduleH-.0008,5.5,(g,W,H,k)=>{
    const X=v=>W/2+v*k,Y=v=>v*k                                  // mm from the middle, mm from the top
    g.fillStyle='#2b2e31';g.fillRect(0,0,W,H);g.fillStyle='#0f1112';g.fillRect(X(-15.4),Y(2.4),30.8*k,Y(19))
    if(m.kind==='cpu'){
     text(g,'Logix5563',W/2,Y(5),3.2*k)
     for(const [t,cx,ty] of [['RUN',-7.4,10],['I/O',-7.4,14.5],['FORCE',-7.4,19],['RS232',7.2,10],['BAT',7.2,14.5],['OK',7.2,19]])text(g,t,X(cx),Y(ty),2*k,'#dfe2e2',cx<0?'left':'right','normal')
     g.fillStyle='#1b1d1f';g.fillRect(X(-14),Y(26),28*k,30*k);text(g,'RUN',X(-9),Y(29),2.4*k);text(g,'REM',X(0),Y(29),2.4*k);text(g,'PROG',X(8.5),Y(29),2.4*k)
     g.fillStyle='#0d0e0f';g.fillRect(X(-8),Y(66),16*k,34*k);g.fillStyle='#b9bcbd';g.fillRect(X(-5.5),Y(69),11*k,28*k);g.fillStyle='#17191b';g.fillRect(X(-3.6),Y(72),7.2*k,22*k);for(let i=0;i<9;i++){g.fillStyle='#d9b64a';g.fillRect(X(i<5?-2:.9),Y(74+(i<5?i*4:2+(i-5)*4)),k,k)}
     g.fillStyle=ivory;g.fillRect(X(-13),Y(106),26*k,30*k);fit(g,rack.name.split(' ')[0],W/2,Y(112),3.6*k,24*k,'#111');text(g,'1756-L63',W/2,Y(119),3.4*k,'#111');text(g,'BATTERY '+(r?'03/05':'04/05'),W/2,Y(126),2.4*k,'#111');text(g,'SLOT 0',W/2,Y(132),2.4*k,'#111')
    }else if(m.kind==='net'){
     text(g,m.type==='1756-DNB'?'DeviceNet':'EtherNet/IP',W/2,Y(4.6),2.7*k)
     for(const [t,cx] of m.type==='1756-DNB'?[['MOD',-9],['I/O',0],['OK',9]]:[['LINK',-9],['NET',0],['OK',9]])text(g,t,X(cx),Y(19.5),2*k,'#dfe2e2','center','normal')
     g.fillStyle='#0d0e0f';g.fillRect(X(-10),Y(60),20*k,m.type==='1756-DNB'?34*k:18*k)
     if(m.type==='1756-DNB')['#111','#2a5caa','#cfd2d2','#f4f4f0','#c4261d'].forEach((c,i)=>{g.fillStyle='#2f8f46';g.fillRect(X(-6),Y(63+i*6),12*k,5*k);g.fillStyle=c;g.fillRect(X(-3),Y(64+i*6),6*k,3*k)})
     g.fillStyle=ivory;g.fillRect(X(-13),Y(106),26*k,30*k);text(g,m.type,W/2,Y(112),3.4*k,'#111');fit(g,m.name,W/2,Y(119),3.4*k,24*k,'#111');text(g,'SLOT '+n,W/2,Y(130),2.4*k,'#111')
    }else if(points){
     text(g,m.kind==='in'?'DC INPUT':'DC OUTPUT',X(-13),Y(5.6),2.5*k,'#e8eaea','left');text(g,'ST',X(-15),Y(8.8),1.7*k,'#cfd2d2','left','normal');text(g,'OK',X(12.6),Y(8.8),1.9*k,'#cfd2d2','center','normal')
     for(let i=0;i<16;i++){const [lx,ly]=stAt(i);g.fillStyle='#2a2519';g.fillRect(X(lx/mm)-1.15*k,Y(72.5-ly/mm)-1.15*k,2.3*k,2.3*k);text(g,String(i),X(lx/mm),Y(72.5-ly/mm+2.7),1.55*k,'#aeb2b2','center','normal')}
     g.fillStyle='#1c1e20';g.fillRect(X(-16.4),Y(24.5),32.8*k,1.2*k)
     g.fillStyle=ivory;g.fillRect(X(-15.6),Y(27.5),31.2*k,4.6*k);fit(g,m.name,W/2,Y(29.9),2.9*k,29*k,'#111')
     points.forEach(([t,f],i)=>{const ty=72.5-rowAt(i)/mm;g.fillStyle=i%2?'#e4e1d4':ivory;g.fillRect(X(-15.6),Y(ty-2.75),31.2*k,5.5*k);text(g,String(i),X(-12.6),Y(ty),2.2*k,'#444','right','normal');fit(g,t,X(-11.6),Y(ty+.05),2.5*k,26.5*k,f?'#111':'#9a978b','left',f?'bold':'normal')})
     text(g,m.type+'   SLOT '+n,W/2,Y(130),2.6*k,'#cfd2d2')
    }else{
     text(g,'ANALOG INPUT',W/2,Y(6),2.5*k);text(g,'CAL',X(-6),Y(18),2*k,'#cfd2d2','center','normal');text(g,'OK',X(6),Y(18),2*k,'#cfd2d2','center','normal')
     g.fillStyle=ivory;g.fillRect(X(-15.6),Y(27.5),31.2*k,92*k);fit(g,m.name,W/2,Y(31),2.9*k,29*k,'#111');analog.forEach(([t],i)=>{text(g,String(i),X(-12.6),Y(42+i*9),2.4*k,'#444','right','normal');text(g,t,X(-11),Y(42+i*9),2.7*k,'#111','left')})
     text(g,m.type+'   SLOT '+n,W/2,Y(130),2.6*k,'#cfd2d2')
    }
    g.strokeStyle='#141617';g.lineWidth=2;g.strokeRect(1,1,W-2,H-2)
   })
   const zl=z+.0003,ok=(ox,oy,get,c=colors.ok)=>lamp(mx+ox*mm,y+moduleH/2-oy*mm,zl,get,c,1.9),beat=s=>Math.floor(s.time*2)%2===0
   const okay=(s,f,run)=>f&&(run||beat(s))
   if(m.kind==='cpu'){
    ok(-13.6,10,(s,f,run)=>run);ok(-13.6,14.5,(s,f,run)=>run||f&&beat(s));ok(-13.6,19,()=>false,colors.st);ok(13.4,10,(s,f,run)=>run&&(s.time*7+r*.37)%1<.35);ok(13.4,14.5,()=>false,colors.red);ok(13.4,19,okay)
    metal.box(mx,y+moduleH/2-.042,.145,.012,.012,.007,0xb7bbbd);solid.box(mx,y+moduleH/2-.042,.1475,.0018,.009,.0026,0x222426)
    region(mx,y,moduleW,moduleH,s=>'Slot '+n+' · 1756-L63 processor, '+rack.name.toLowerCase()+': '+(running(s)?'RUN':feed(s)?'starting':'no power'))
   }else if(m.kind==='net'){
    ok(-9,15.8,(s,f,run)=>f&&(run?(s.time*9+n*.31)%1<.6:beat(s)));ok(0,15.8,(s,f,run)=>run);ok(9,15.8,okay)
    const c=document.createElement('canvas');c.width=88;c.height=24;const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace
    const o=new T.Mesh(new T.PlaneGeometry(.022,.006),new T.MeshBasicMaterial({map:t}));o.position.set(mx,y+moduleH/2-.0102,zl);o.userData.keep=true;root.add(o)
    displays.push({g:c.getContext('2d'),t,key:null,words:m.type==='1756-DNB'?'#00 RUN  ':'192.168.1.'+(20+r)+' OK   '})
    // Its cable, down into the duct.
    const e=y+moduleH/2-(m.type==='1756-DNB'?.077:.069);solid.box(mx,e,.15,.012,.014,.012,m.type==='1756-DNB'?0x2f8f46:0xc9ced0);solid.wire([[mx,e-.006,.147],[mx,e-.02,.156],[mx+.003,y-moduleH/2,.15],[mx+.004,y-.119,.055]],.0028,m.type==='1756-DNB'?0x8b9093:0x2a5caa)
    region(mx,y,moduleW,moduleH,'Slot '+n+' · '+m.type+' '+(m.type==='1756-DNB'?'DeviceNet to the drives':m.name==='PANELVIEW'?'Ethernet to the PanelView':'Ethernet between the controllers'))
   }else if(points){
    points.forEach(([t,f],i)=>{
     const [lx,ly]=stAt(i);if(f)lamp(mx+lx,y+ly,zl,(s,p,run)=>p&&(m.kind==='in'||run)&&!!f(s),colors.st,2.1)
     const label=s=>'Slot '+n+' · '+m.type+' · '+(m.kind==='in'?'input ':'output ')+i+': '+(f?t+' · '+(feed(s)&&(m.kind==='in'||running(s))&&f(s)?'ON':'OFF'):'spare')
     region(mx,y+rowAt(i),moduleW,.0057,label);region(mx+lx,y+ly,.003,.0054,label)
    })
    ok(12.6,11.8,okay)
    // Sixteen wires and the commons out of its terminal block.
    for(let i=0;i<18;i++)if(i>15||points[i][1])pulse(mx+(-13+(i>>1)*2.6)*mm+(i%2)*.0011,y-moduleH/2+.002,y-.119,.118-(i%2)*.007,i>15?0xdfe3ee:blues[i%3],.00075)
    region(mx,y,moduleW,moduleH,'Slot '+n+' · '+m.type+' · '+m.name.toLowerCase())
   }else{
    ok(-6,14.6,()=>false);ok(6,14.6,okay)
    analog.forEach(([t,f],i)=>region(mx,y+moduleH/2-(42+i*9)*mm,moduleW,.009,s=>'Slot '+n+' · '+m.type+' · '+t.toLowerCase()+': '+(feed(s)?f(s):'no power')))
    for(let i=0;i<6;i++)solid.wire([[mx+(-7+i*2.6)*mm,y-moduleH/2+.002,.115],[mx+(-7+i*2.6)*mm,y-.119,.05]],.0012,0x9aa0a2)
    region(mx,y,moduleW,moduleH,'Slot '+n+' · '+m.type+' · analog inputs')
   }
  })
  // What fills the rest of the row: the network switch; the drives' network supply.
  const ex=from+all+.012,ew=right-ex-.008,ecx=ex+ew/2;rail(y,ex-.004,right-.004)
  solid.box(ecx,y,.118,Math.min(ew,.075),.128,.11,r?0xc3c7c8:0x2f3438)
  print.face(ecx,y,.1186,Math.min(ew,.075)-.001,.127,3.4,(g,W,H)=>{
   g.fillStyle=r?'#c6cacb':'#30353a';g.fillRect(0,0,W,H)
   if(r){text(g,'DeviceNet',W/2,H*.12,H*.07,'#111');text(g,'24 V DC',W/2,H*.22,H*.06,'#111');text(g,'PS4',W/2,H*.8,H*.07,'#111');text(g,'DC OK',W*.4,H*.5,H*.05,'#222')}
   else{text(g,'ETHERNET',W/2,H*.08,H*.06);text(g,'SWITCH',W/2,H*.15,H*.06);for(let i=0;i<5;i++){g.fillStyle='#0c0d0e';g.fillRect(W*.2,H*(.24+i*.14),W*.34,H*.105);text(g,String(i+1),W*.11,H*(.29+i*.14),H*.045)}}
  })
  if(r)lamp(ecx+.014,y-.0005,.119,(s,f)=>f,colors.ok,2.6);else for(let i=0;i<5;i++){lamp(ecx+.0125,y+.0265-i*.0178,.119,(s,f)=>f&&i<4,colors.ok);lamp(ecx+.0185,y+.0265-i*.0178,.119,(s,f,run)=>run&&i<4&&(s.time*(5+i)+i*.3)%1<.5,colors.st);if(i<4){const e=y+.0265-i*.0178;solid.box(ecx-.0095,e,.128,.011,.0085,.01,0xd8dcde);solid.wire([[ecx-.0095,e-.002,.126],[ecx-.0095-.002*i,e-.018,.138],[ecx-.012-.003*i,y-.119,.055]],.0026,[0x2a5caa,0x2a5caa,0xb9bdbf,0xe0a21c][i])}}
  region(ecx,y,Math.min(ew,.075),.128,r?'PS4 · DeviceNet supply':'Ethernet switch · controllers, PanelView, spare for a laptop')
 })
 // ---- Safety relays.
 rail(yR);x=left+.02
 for(const q of relays){
  const w=22.5*mm*1.55,h=99*mm,cx=x+w/2
  solid.box(cx,yR,.112,w-.0012,h,.104,0x33373a);solid.box(cx,yR,.114,w-.0012,.052,.002,0x8f1d20)
  print.face(cx,yR,.1146,w-.0018,.05,5.5,(g,W,H)=>{g.fillStyle='#a3222a';g.fillRect(0,0,W,H);text(g,q.tag,W/2,H*.12,H*.13);g.fillStyle='#fbfbf6';g.fillRect(W*.05,H*.22,W*.9,H*.17);fit(g,q.name,W/2,H*.31,H*.11,W*.84,'#111');['POWER','CH 1','CH 2','OUT'].forEach((t,i)=>text(g,t,W*.36,H*(.49+i*.135),H*.085,'#fff','left','normal'))})
  for(const k of [-1,1]){print.face(cx,yR+k*.0375,.1126,w-.0018,.022,3,(g,W,H)=>{g.fillStyle='#2b2f32';g.fillRect(0,0,W,H);for(let i=0;i<4;i++){g.fillStyle='#9da3a5';g.beginPath();g.arc(W*(.17+i*.22),H*.5,H*.2,0,2*pi);g.fill();g.fillStyle='#4a4f51';g.fillRect(W*(.17+i*.22)-H*.15,H*.47,H*.3,H*.06)}});for(let i=0;i<4;i++)pulse(cx+(i-1.5)*w*.22,yR+k*h/2,yR+k*(k>0?.082:.075),.095,[0xb3221c,0x1f4f9c,0x1f4f9c,0xe0a21c][i],.0009)}
  const at=i=>[cx-w*.29,yR+.0005-i*.00675,.1149]
  lamp(...at(0),(s,f)=>f,colors.ok,2.4);for(const i of [1,2])lamp(...at(i),(s,f)=>f&&!!q.in(s),colors.ok,2.4);lamp(...at(3),(s,f)=>f&&!!q.in(s)&&!!(q.out??q.in)(s),colors.ok,2.4)
  region(cx,yR,w,h,s=>q.tag+' · safety relay, '+q.name.toLowerCase()+': '+(!feed(s)?'no power':q.in(s)?(q.out??q.in)(s)?'closed':'both channels in, waiting for its reset':'dropped out'));x+=w+.004
 }
 // Interface relays beside them.
 const spare=right-.012-x;for(let i=0;i<Math.floor(spare/.0125);i++){const cx=x+.01+i*.0125;solid.box(cx,yR,.086,.0118,.088,.078,i%6===5?0x3f8f4c:0xd8dad6);solid.box(cx,yR+.012,.092,.0085,.03,.006,0x2b2f32);for(const k of [-1,1])pulse(cx,yR+k*.044,yR+k*(k>0?.082:.075),.07,blues[i%3],.0008)}
 // ---- Plug-in relays and the lift drive's contactors.
 rail(yC);x=left+.016
 for(const [tag,name,on] of cubes){
  const w=.031,cx=x+w/2
  solid.box(cx,yC,.032,w-.001,.076,.024,0x1d2023);solid.box(cx,yC+.002,.078,w-.005,.034,.046,0xb98f56);metal.box(cx,yC+.002,.0785,w-.009,.012,.0006,0xc98a4a)
  print.face(cx,yC-.029,.0326,w-.002,.014,4.5,(g,W,H)=>{g.fillStyle='#fbfbf6';g.fillRect(0,0,W,H);text(g,tag,W/2,H*.28,H*.36,'#111');fit(g,name,W/2,H*.72,H*.32,W*.94,'#111')})
  lamp(cx,yC+.0135,.079,(s,f)=>f&&!!on(s),colors.red,3);for(const k of [-1,1])for(const e of [-1,1])pulse(cx+e*.007,yC+k*.038,yC+k*(k>0?.071:.073),.03,k>0?0xb3221c:0x1f4f9c,.0009)
  region(cx,yC,w,.076,s=>tag+' · relay, '+name.toLowerCase()+': '+(feed(s)&&on(s)?'in':'out'));x+=w+.002
 }
 const pulls=[];x+=.02
 for(const [tag,name,on] of contactors){
  const w=.062,cx=x+w/2
  solid.box(cx,yC,.086,w-.002,.084,.078,0x2a2d30);solid.box(cx,yC,.094,w-.014,.044,.008,0xcfd2cf)
  print.face(cx,yC,.0946,w-.016,.042,4.5,(g,W,H)=>{g.fillStyle='#d3d6d2';g.fillRect(0,0,W,H);text(g,'Allen-Bradley',W/2,H*.14,H*.11,'#a5161b');text(g,'100-C',W/2,H*.84,H*.12,'#222');text(g,tag+' '+name,W*.5,H*.32,H*.13,'#111');g.fillStyle='#17191b';g.fillRect(W*.36,H*.44,W*.28,H*.26)})
  const o=new T.Mesh(new T.BoxGeometry(.011,.0085,.006),new T.MeshStandardMaterial({color:0xe9e9e2,roughness:.5}));o.position.set(cx,yC-.003,.0955);o.userData.keep=true;root.add(o);pulls.push([o,on])
  for(let i=0;i<3;i++)for(const k of [-1,1])solid.wire([[cx+(i-1)*.017,yC+k*.042,.075],[cx+(i-1)*.017,yC+k*(k>0?.071:.073),.05]],.0026,0x15171a)
  region(cx,yC,w,.084,s=>tag+' · lift drive contactor: '+(feed(s)&&on(s)?'in':'out'));x+=w+.012
 }
 // The terminals of the lift drive's overload and the receptacle for a laptop.
 {const cx=(x+right)/2+.004,w=Math.min(.085,right-x-.02);solid.box(cx,yC,.05,w,.076,.042,0xd9dbd7);print.face(cx,yC,.0506,w-.002,.074,3,(g,W,H)=>{g.fillStyle='#d9dbd7';g.fillRect(0,0,W,H);for(const k of [.32,.68]){g.fillStyle='#efefe9';g.beginPath();g.arc(W*k,H*.45,H*.22,0,2*pi);g.fill();g.fillStyle='#222';g.fillRect(W*k-H*.09,H*.34,H*.035,H*.13);g.fillRect(W*k+H*.055,H*.34,H*.035,H*.13);g.beginPath();g.arc(W*k,H*.56,H*.03,0,2*pi);g.fill()}fit(g,'LAPTOP ONLY · 5 A',W/2,H*.86,H*.12,W*.94,'#a5161b')});region(cx,yC,w,.076,'Receptacle for a laptop, 5 A')}
 // ---- Field terminals, the cables up from the floor and the ground bar.
 yT.forEach((y,r)=>{
  rail(y);const w=span-.02,n=Math.floor(w/.0062),h=.052
  solid.box(mid,y,.045,w,h,.037,0xbdc1be)
  print.face(mid,y,.0456,w,h,2.6,(g,W,H)=>{
   g.fillStyle='#bfc3c0';g.fillRect(0,0,W,H)
   for(let i=0;i<n;i++){const a=i*W/n,c=(i%20)===19?'#3f9a3f':i%20===18?'#5a86c9':'#c2c6c3';g.fillStyle=c;g.fillRect(a+.7,0,W/n-1.4,H);for(const e of [.2,.8]){g.fillStyle='#7d8385';g.beginPath();g.arc(a+W/n/2,H*e,W/n*.31,0,2*pi);g.fill();g.fillStyle='#33383a';g.fillRect(a+W/n*.22,H*e-.8,W/n*.56,1.6)}
    g.fillStyle='#fbfbf6';g.fillRect(a+1.4,H*.37,W/n-2.8,H*.26);if(!(i%5)){g.save();g.translate(a+W/n/2,H*.5);g.rotate(-pi/2);text(g,String(r*200+i+1),0,.5,W/n*.62,'#111');g.restore()}}
  })
  for(let i=1;i<n;i++)if(i%7){const a=mid-w/2+(i+.5)*w/n;pulse(a,y+(r?-1:1)*h/2,y+(r?-.045:.062),.036,i%20===19?0x2e8b3a:i%20===18?0xdfe3ee:blues[i%3],.0009)}
  region(mid,y,w,h,'Field terminals '+(r*200+1)+' to '+(r*200+n))
 })
 metal.box(mid,.022,.02,span*.6,.016,.006,0xb87333);for(let i=0;i<22;i++){const a=mid-span*.28+i*span*.56/21;metal.box(a,.022,.025,.006,.006,.005,0xc9cdd0);solid.wire([[a,.024,.024],[a,.05,.034],[a+.006,yT[1]-.05,.03]],.0012,0x2e8b3a)}
 region(mid,.022,span*.6,.02,'Ground bar')
 for(let i=0;i<13;i++){const a=left+.03+i*(span-.06)/12;solid.wire([[a,-.02,.085],[a,.03,.085],[a+.004,yT[1]-.032,.05]],.0052,i%4===1?0x17191b:i%4===3?0xd9822b:0x8f9698)}
 // The light over it all.
 solid.box(width/2,height-.012,.2,width*.62,.02,.05,0xe9ebe8)
 const tube=new T.Mesh(new T.BoxGeometry(width*.56,.004,.03),new T.MeshBasicMaterial({color:0xf6f9ff}));tube.position.set(width/2,height-.024,.176);tube.userData.keep=true;root.add(tube)
 const plain=new T.MeshStandardMaterial({vertexColors:true,roughness:.6}),shiny=new T.MeshStandardMaterial({vertexColors:true,roughness:.38,metalness:.75}),front=print.mesh()
 root.add(solid.mesh(plain),metal.mesh(shiny),front)
 // The lamps.
 const dots=new T.InstancedMesh(new T.BoxGeometry(1,1,.3),new T.MeshBasicMaterial({color:0xffffff}),leds.length),m4=new T.Matrix4(),c3=new T.Color()
 leds.forEach((q,i)=>{m4.makeScale(q.size*mm,q.size*mm,mm).setPosition(q.x,q.y,q.z);dots.setMatrixAt(i,m4);dots.setColorAt(i,c3.set(colors.off));q.on=false})
 dots.userData.keep=true;dots.frustumCulled=false;root.add(dots)
 // ---- The door: glass in a steel frame, hinged on the left.
 const frame=new T.MeshStandardMaterial({color:0xa9aeac,roughness:.5,metalness:.15}),glass=new T.MeshStandardMaterial({color:0xdfe9ea,roughness:.08,metalness:0,transparent:true,opacity:.07,depthWrite:false})
 const door=new T.Group();door.position.set(0,0,depth);door.userData.keep=true;if(!bare)root.add(door)
 {
  const b=.034,bar=(x,y,bw,bh)=>{const o=new T.Mesh(new T.BoxGeometry(bw,bh,.024),frame);o.position.set(x,y,0);o.castShadow=o.receiveShadow=true;door.add(o)}
  bar(b/2,height/2,b,height);bar(width-b/2,height/2,b,height);bar(width/2,b/2,width-2*b,b);bar(width/2,height-b/2,width-2*b,b)
  const pane=new T.Mesh(new T.PlaneGeometry(width-2*b,height-2*b),glass);pane.position.set(width/2,height/2,.003);door.add(pane)
  for(const y of [.16,height/2,height-.16]){const o=new T.Mesh(new T.CylinderGeometry(.006,.006,.05,10),shiny);o.position.set(0,y,.012);door.add(o)}
  const o=new T.Mesh(new T.BoxGeometry(.022,.13,.02),new T.MeshStandardMaterial({color:0x17191b,roughness:.5}));o.position.set(width-b/2,height*.52,.02);door.add(o)
 }
 let open=0,since=1e9
 const local=new T.Ray(),back=new T.Matrix4(),plane=new T.Plane(new T.Vector3(0,0,1),-.139),hit=new T.Vector3()
 return {
  root,leds,regions,
  // ms: since the last picture. ajar: whether somebody has its door open.
  update(s,ms,ajar){
   if(Math.abs((ajar?1:0)-open)>.001){open+=((ajar?1:0)-open)*(1-Math.exp(-ms/260));door.rotation.y=-2.05*open;door.updateMatrixWorld(true)}
   since+=ms;if(since<70)return
   since=0;const f=feed(s),run=running(s);let any=false
   leds.forEach((q,i)=>{const on=!!q.get(s,f,run);if(on!==q.on){q.on=on;dots.setColorAt(i,c3.set(on?q.color:colors.off));any=true}})
   if(any)dots.instanceColor.needsUpdate=true
   for(const d of displays){const w=f?run?d.words:'BOOT':'',n=run?Math.floor(s.time*3)%d.words.length:0,t=(w+w).slice(n,n+4);if(t===d.key)continue;d.key=t;d.g.fillStyle='#1a0504';d.g.fillRect(0,0,88,24);d.g.fillStyle='#ff4a2e';d.g.font='bold 21px monospace';d.g.textBaseline='middle';for(let i=0;i<4;i++)d.g.fillText(t[i]??'',5+i*21,13);d.t.needsUpdate=true}
   for(const [o,on] of pulls)o.position.z=f&&on(s)?.0925:.0965
  },
  // What a ray from the eye meets inside, in words; null off everything.
  label(ray,s){
   local.copy(ray).applyMatrix4(back.copy(root.matrixWorld).invert());if(!local.intersectPlane(plane,hit)||hit.x<0||hit.x>width||hit.y<0||hit.y>height)return null
   const q=regions.find(q=>hit.x>=q.x0&&hit.x<=q.x1&&hit.y>=q.y0&&hit.y<=q.y1);return q?typeof q.label==='function'?q.label(s):q.label:''
  }
 }
}
