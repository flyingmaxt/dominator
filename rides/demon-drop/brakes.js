// Illustrative passive fin brakes. All dimensions / forces are game estimates.
// The cabin floor origin advances along +X on its back. Both fins run from
// 135 to 2185 mm behind that origin. Each station has jaws on both fins.
export const fin={near:.135,far:2.185,offset:.45,thickness:.025,depth:.467}
const half=.55
export function brakeRun(geo){
 const pairs=[]
 for(let x=geo.brakeFrom+half-fin.near;x<geo.stopAt;x+=1.6){
  pairs.push({x,heat:0,work:0,contact:0})
 }
 return pairs
}
export function overlap(x,pad){
 return Math.max(0,Math.min(x-fin.near,pad.x+half)-Math.max(x-fin.far,pad.x-half))/(2*half)
}
// Integrate local work over short steps so crossing a jaw edge at high speed
// is insensitive to the 60 Hz tick. No stopping position enters this equation.
export function slow(c,pairs,x,h,wet){
 const start=x
 let work=0
 for(const p of pairs)p.contact=0
 const dt=h/6
 for(let j=0;j<6&&c.v>0;j++){
  const mid=x+c.v*dt*.5
  const active=[]
  let force=0
  for(const p of pairs){
   const n=overlap(mid,p)
   if(!n)continue
   // Approximate load compensation with small residual sensitivity to
   // rider mass. Pressure is fixed for this pass, independent of speed.
   const f=n*9775*(c.mass/1450)**.999*c.clamp*(wet?.998:1)*(1-.003*Math.min(p.heat,1))
   force+=f;active.push([p,f])
  }
  const a=force/c.mass+.034+.79*c.v*c.v/c.mass
  const dtMove=Math.min(dt,c.v/a)
  const ds=(c.v-.5*a*dtMove)*dtMove
  for(const [pad,f] of active){
   const joules=f*ds
   pad.work+=joules;pad.heat+=joules/190000
   work+=joules
  }
  x+=ds;c.v=Math.max(0,c.v-a*dtMove)
  if(c.v<1e-6)c.v=0
 }
 for(const p of pairs)p.contact=overlap(x,p)
 c.brakeWork+=work;c.d+=x-start
 return x
}
