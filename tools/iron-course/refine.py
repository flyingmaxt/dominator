# Carries the fit on from a saved solution and prints how good it is.
#   python3 refine.py out.npy solution.npy 20
import os,sys,numpy as np
os.chdir(os.path.dirname(os.path.abspath(__file__)))
args=sys.argv[:];out=args[1];src=args[2];its=int(args[3]);K=args[4] if len(args)>4 else '58';sm=args[5] if len(args)>5 else '1'
sys.argv=['solve.py','167.0332846787864',K,sm]
exec(open('solve.py').read().split("if __name__=='__main__':")[0])
X=np.load(src)
import time;t0=time.time()
associate(X);X=run(X,its,log=False);np.save(out,X)
r=residuals(X[None])[0];f=residuals(X[None],True)
print('cost %.1f'%(r@r),'time %.0f'%(time.time()-t0))
print('len %.2f of %.2f'%(f['s'][-1],Lc),'t %.2f..%.2f'%(f['t'][0],f['t'][-1]),'v end %.2f max %.2f'%(f['v'][-1],f['v'].max()),'a0 %.3f a1 %.2e'%tuple(np.exp(f['q'][1:3])),'tilt %.1f hor %.1f f %.3f'%(f['q'][3]/D,f['q'][4]/D,np.exp(f['q'][5])))
print('rail length %.3f'%np.linalg.norm(np.diff(f['rail'],axis=0),axis=1).sum(),'ends',np.linalg.norm(f['H'][-1]-(S1+HL*U1)),np.linalg.norm(f['T'][-1]-T1),np.linalg.norm(f['Up'][-1]-U1),np.linalg.norm(f['Up'][0]-U0))
print('normal %.2f..%.2f lateral %.2f..%.2f'%(f['Nor'].min(),f['Nor'].max(),f['Lat'].min(),f['Lat'].max()))
print('plan across rms %.2f max %.2f  along rms %.2f'%(np.sqrt((f['e']**2).mean()),abs(f['e']).max(),np.sqrt((f['al']**2).mean())))
y=f['rail'][:,1];
for i in range(1,N-1):
    if (y[i]-y[i-1])*(y[i+1]-y[i])<0:print('  %s y %.1f at x %.1f z %.1f t %.2f v %.1f N %.2f'%('top' if y[i]>y[i-1] else 'low',y[i],f['rail'][i,0],f['rail'][i,2],f['t'][i],f['v'][i],f['Nor'][i]))
print('elev misfit by obs:',' '.join('%.1f:%.0f/%.0f'%(o[0],a-b,(c-o[1]+180)%360-180) for o,a,b,c in list(zip(obs,f['el'],f['mel'],f['roll']))[::4]))
np.savez(out.replace('.npy','.npz'),**f,P=P,obs=obs)
