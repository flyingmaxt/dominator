// The ground around Superman from above, in the ride's coordinates (track.js):
// where people walk and what stands there. Traced from New Jersey's 2025
// orthophotos (public domain); heights of roofs, tunnels, walls and the tent
// from the laser scan. No three.js: the queue and the exit walk along it too.
//
// From the entrance the line follows the long wall, comes back under the last
// turn, zigzags through the second shelter, goes under the course twice to the
// first shelter and up the stairs to the platform. The way out is the ramp
// along the exit side, under the transfer track and back to the entrance.
export const entrance=[-92,50.5]
export const queuePath=[[-92,50.6],[-86,50],[-73,53.2],[-78,58.6],[-76,60.6],[-49.2,78.4],[-30.2,90.9],[-27.4,93.2],[-25.4,95.3],[-20.6,90],[-17.5,87.7],[-10,85],[.6,71.2],[-1.4,67.4],[.2,59.5],[2.6,51],[6.2,43.4],[9.2,35.2],[8.9,32.6]]
export const exitPath=[[3,-13.4],[-8,-13.4],[-24.6,-13.8],[-24.8,-6],[-24.8,2],[-25.5,11.4],[-35,17.6],[-40.2,23],[-47,31.2],[-48.6,33.4],[-45.8,48],[-50.2,54.6],[-57,54.4],[-64.2,52.6],[-73,53.2]]
// From the way out to the foot of the stairs, the one from the emergency
// stairs back to the first shelter, and from the foot of the ramp to the way
// out (where the guests of both cameras walk; its paving is an estimate).
export const sidePaths=[[[-24.8,5.6],[-11,5.6],[-11,16.6],[-6.5,16.6]],[[3.4,11],[3.4,18.5]],[[-18.75,-8.72],[-24.75,-8.72]]]
export const width={queue:1.7,exit:1.9,side:1.5}
// Half pipes of blue sheet over the walks where the train passes: middle,
// direction, length. Radius 1.5 m, 3.95 m high in the scan.
export const tunnels=[{x:7.8,z:39,a:-1.18,l:8},{x:-.8,z:62.2,a:-1.33,l:8},{x:-23.3,z:93,a:-.86,l:8.4},{x:-25.4,z:7,a:-1.52,l:8.4},{x:-60.6,z:53.5,a:.15,l:8}]
// The two shelters: middle, turn, size, eaves and ridge.
export const shelters=[{x:-.3,z:25.2,a:0,w:15.4,d:13.6,lo:3.65,hi:4.2,pad:[-9,10.2,18.2,32.2]},{x:-10.7,z:73.7,a:.71,w:10.2,d:13.2,lo:3.7,hi:4.45}]
// The wall along the outer edge, from the laser scan 2.7 m high.
export const wall=[[-77.4,61.6],[-23.2,97.4]]
export const plot=[[-104,14],[-90,2],[-76,-9],[-66,-15.5],[-56,-18.4],[-37,-20],[-17,-20.3],[3,-18.8],[13,-16.6],[21,-11.8],[26.6,-2],[29.2,10],[29.4,28],[31.6,44],[34.6,58],[32,78],[24,94],[12,103],[-4,105.4],[-22,100],[-31,94.4],[-77,63.6],[-100,46],[-108,44]]
const hedgeLine=[[-104,2],[-88,-10],[-73,-19.4],[-64,-23.6],[-42,-26.8],[-18,-29.2],[2,-27],[19.4,-22],[32.4,-17],[42.4,-10],[52.4,1],[62.4,9],[72.4,18],[80.4,28],[81.4,35],[79.4,50],[76.4,65],[72.4,80],[69.4,90],[66.4,100],[64,112]]
export const hedge=hedgeLine
export const curb=[[-118,-10],[-96,-14],[-84,-25],[-63,-35],[-38,-39],[-13,-40],[7,-37.5],[27,-31],[47,-20],[64,-5],[80,12],[90,28],[92,45],[90,70],[86,112]]
export const dirt=[[[34,12],[48,14],[65,24],[73,37],[69,60],[64,82],[57,112],[20,112],[31,88],[38,62],[35,34]]]
// Beds of red mulch.
export const beds=[[[-58,-17.8],[-37,-19.4],[-17,-19.7],[3,-18.2],[12,-16],[20,-11],[25,-2],[27.4,10],[22,9],[20,-4],[14,-12],[-8,-15.6],[-25,-15.6],[-34,-15.4],[-56,-14.6]],[[-5,8.4],[2.6,8.4],[2.6,17.6],[-5,17.6]],[[4.4,11.4],[13,10.6],[13.4,18],[4.4,17.6]],[[-90,51.6],[-75,55],[-81,61],[-88,57]]]
export const gravel=[[[-72,40],[-66,36],[-60,37],[-55,45],[-57,48],[-63,47],[-70,43]]]
export const pad=[[-108,44],[-100,45.5],[-93,49],[-88.4,50.4],[-90,56],[-98,60],[-110,58]]
// The white tent next door: along its ridge from [x, z], and its two edges.
export const tent={a:[-108,64],u:[.836,.549],l:58,near:-13,far:8.6,ridge:-2.6,top:8.4,eave:3.4}
export const hut={x:-93.4,z:51.6,a:.62,w:5,d:4,h:3.3}
// Lamp posts on the lawn.
export const lamps=[[-18.6,-15],[-8.5,-12],[2.2,-12],[14.6,-12],[-11,6.4],[1.6,9.6],[-10.6,29],[-10.4,21.4],[10,21.6],[9.6,28.8],[23.6,31.4],[25,50],[-86.6,48.2],[-70.4,53.9],[-50.6,46.2],[-44.4,49.4],[-55,74.6],[-36,84.4],[-24,79.6],[1.4,50.4],[1.4,68.4],[-10.2,80.4],[22.6,70.8],[22.4,17.4]]
export const crew={box:[-12.2,-26.2]}
