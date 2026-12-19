// Rectified layout of the supplied desk, in 1200 x 660 drawing units
// (desk.js converts them to millimetres): name, x, y, legend, 800T type,
// keyboard key and car position.
export const controls=[
 ['mode',92,107,'OPERATION MODE','key','O'],['parkKey',213,107,'PARK RIDE ENABLE','tag','K'],
 ['ack',88,409,'ACKNOWLEDGE','green','A'],['reset',212,409,'EMERGENCY RESET','green','F'],
 ['lockout',986,109,'E-STOP LOCKOUT','lock','L'],['estop',1116,109,'ESTOP','stop','X'],
 ['rideStart',986,260,'RIDE START','green','Z'],['rideStop',1116,260,'RIDE STOP','red','C'],
 ['stationStart',986,409,'STATION START','green','V'],['stationStop',1116,409,'STATION STOP','red','B'],
 ...[2,1,0].map((k,i)=>['dispatch',75+i*131,579,'DISPATCH CAR '+(k+1),'dome',String(k+1),k]),
 ['pv',600,579,'PANELVIEW ENABLE','black','P'],
 ...[2,1,0].map((k,i)=>['release',863+i*131,579,'CAR '+(k+1)+' RESTRAINT RELEASE','amber','EWQ'[i],k])
]
export const lampKey=([name,,,,,,k])=>name+(k??'')
