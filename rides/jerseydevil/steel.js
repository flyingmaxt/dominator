// The paints and textures Jersey Devil Coaster's steel, walkways and station
// share, in three.js; the shapes come from engine/along.js. Colors are read
// off the player's two videos in the sun.
import * as T from 'three'
import {along} from '../../engine/along.js'
import {frame} from './track.js'

export function steel(st){
 const {M,canvasTex,diamond,link,weather,rnd}=st
 const paint=(color,o={},w={})=>weather(new T.MeshStandardMaterial({color,roughness:.42,metalness:.12,...o}),{scale:.6,amount:.05,streak:.12,rough:.1,grime:[.3,.27,.22],seed:7,...w})
 // The rail: orange, polished to a paler stripe where the wheels run.
 const orangeM=paint(0xf0690a,{roughness:.36,envMapIntensity:.9}),orangeD=M(0xe2600c,.42,.1,null),orangeL=M(0xf79a2c,.34,.1,null)
 const columnM=paint(0x41474f,{roughness:.4,metalness:.25},{seed:4}),columnS=M(0x41474f,.42,.25,null)
 const blackM=M(0x1b1e23,.5,.35,null),steelM=paint(0x2b333f,{roughness:.45,metalness:.25},{seed:9}),steelS=M(0x2b333f,.45,.25,null)
 const chrome=M(0xd4d8da,.2,.95,null),zinc=M(0xaeb3b5,.4,.7,null),grey=M(0x9ba1a4,.45,.35,null),alu=M(0xb9bdbf,.38,.75,null),rubber=M(0x141516,.9,.02,null),dark=M(0x202326,.55,.4,null),cable=M(0x15171a,.6,.1,null),concrete=M(0xbab6ac,.92,0),white=M(0xe8eae9,.45,.1,null),yellow=M(0xf2c50c,.45,.03,null),red=M(0xb3161b,.4,.08,null),gold=M(0xc9a13b,.4,.6,null)
 // Walkways along the ride: smooth black sheets, a joint down their middle
 // and across every 2.4 m, four screws at each corner. One tile is one sheet.
 const sheetTex=canvasTex(256,512,(g,w,h)=>{
  g.fillStyle='#2d3035';g.fillRect(0,0,w,h)
  for(let i=0;i<900;i++){const v=rnd();g.fillStyle=v<.5?`rgba(12,13,15,${rnd()*.14})`:`rgba(150,158,168,${rnd()*.07})`;g.fillRect(rnd()*w,rnd()*h,1+rnd()*2,6+rnd()*40)}
  g.fillStyle='#0b0c0e';g.fillRect(0,0,w,2.5);g.fillRect(w/2-1.2,0,2.4,h)
  for(const y of [12,h-12,h/2])for(const x of [14,34,w/2-22,w/2-10,w/2+10,w/2+22,w-34,w-14]){g.fillStyle='#0a0b0c';g.beginPath();g.ellipse(x,y,5,3,0,0,7);g.fill();g.fillStyle='#5b626a';g.fillRect(x-1.5,y-1,3,1.4)}
 },true)
 const sheetM=new T.MeshStandardMaterial({map:sheetTex,roughness:.34,metalness:.35,envMapIntensity:.9})
 const plateS=new T.MeshStandardMaterial({map:diamond('#8b8e90','#5f6264','#c4c8ca'),roughness:.4,metalness:.55,envMapIntensity:.8})
 // The nets beside the lift and the brakes: zinc wire, seen through.
 const netM=link('#9aa1a4','#3a3e42',.8)
 const meshM=link('#575c5e','#1d2021')
 return {...along(st,frame),paint,orangeM,orangeD,orangeL,columnM,columnS,blackM,steelM,steelS,chrome,zinc,grey,alu,rubber,dark,cable,concrete,white,yellow,red,gold,sheetM,plateS,netM,meshM}
}
