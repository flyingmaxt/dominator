// How a camera moves that somebody carries: a rider's head, which the forces
// of the ride push about on a neck and the track shakes, and one beside the
// track that trembles as a train goes past. DOM-free.
const limit=(x,a)=>Math.max(-a,Math.min(a,x))
// Shaking between 6 and 19 Hz that never repeats; about -1 to 1.
export const tremble=(t,k)=>(Math.sin(t*41.3+k*1.7)+.7*Math.sin(t*67.9+k*4.1)+.55*Math.sin(t*97.3+k*2.3)+.45*Math.sin(t*118.7+k*5.9))/1.9
export function riderHead(){
 // Forward, up, right (m), then nodding and leaning (rad): each a weight on a
 // spring with a little too little damping, as necks are.
 const at=[0,0,0,0,0],go=[0,0,0,0,0],stiff=(2*Math.PI*1.9)**2,damp=2*.42*2*Math.PI*1.9
 return {
  // felt: what the seat pushes with, in g, forward, up and right of the car
  // (at rest 0,1,0); shake: 0 to 1.
  step(dt,felt,shake,t){
   const [f,u,r]=felt,to=[limit(-.034*f,.07),limit(-.022*(u-1),.055),limit(-.03*r,.05),limit(.026*f-.012*(u-1),.075),limit(.045*r,.09)]
   for(let left=Math.min(dt,.2);left>1e-6;left-=.008){const h=Math.min(.008,left);for(let i=0;i<5;i++){go[i]+=((to[i]-at[i])*stiff-go[i]*damp)*h;at[i]+=go[i]*h}}
   return {p:[at[0]+.0015*shake*tremble(t,1),at[1]+.0055*shake*tremble(t,2),at[2]+.0035*shake*tremble(t,3)],nod:at[3]+.0052*shake*tremble(t,4),turn:.003*shake*tremble(t,5),lean:at[4]+.0062*shake*tremble(t,6)}
  },
  rest(){at.fill(0);go.fill(0)}
 }
}
