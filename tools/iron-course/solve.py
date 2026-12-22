# One smooth heartline for the course, from the 95 deg drop to the brake slope.
# Needs NumPy and SciPy. See README.md beside this file.
import numpy as np,sys,json
from scipy.interpolate import BSpline,make_lsq_spline
rng=np.random.default_rng(1);g=9.81;D=np.pi/180
HL=1.3                                  # heartline above the rails
# ---- Ends (rail): from track.js.
RAIL=1.65;crestY=161.67*.3048-.3;lipX=None
liftR,liftA,crestR,lipR=8,45*D,10,7
x=4.7+liftR*np.sin(liftA);y=RAIL+liftR*(1-np.cos(liftA));top=crestY-crestR*(1-np.cos(liftA))
Ls=(4.7+69.7) # placeholder, real numbers from node below
x+= (top-y);x+=crestR*np.sin(liftA);x+=7;lipX=x
a=-95*D
S0=np.array([lipX+lipR*np.sin(95*D),crestY-lipR*(1-np.cos(95*D)),0.]);T0=np.array([np.cos(a),np.sin(a),0]);U0=np.array([-np.sin(a),np.cos(a),0])
# brake slope start
startX=-69.7;dip=8.5*D;brakeY=RAIL+60*(1-np.cos(dip))+(-26.4-startX-60*np.sin(dip))*np.tan(dip)
S1=np.array([startX,brakeY,0.]);T1=np.array([np.cos(dip),-np.sin(dip),0]);U1=np.array([np.sin(dip),np.cos(dip),0])
Lfull=2169*.3048
Lrest=float(sys.argv[1])                # modelled length without the course (brake slope start .. end of lip curve)
Lc=Lfull-Lrest
# ---- Plan of the course (map; along, right of the station's rear wall).
P=np.array([(90.6,1.1),(107.7,1.4),(116.9,1.2),(99.7,-2.5),(89.4,-4.6),(84.3,-4.9),(79.8,-4.2),(68.8,-.9),(50.4,5.1),(45,6.5),(39.9,7.9),(32.6,9.3),(23.2,12.3),(14.7,16),(9.3,18.7),(3.1,20.3),(-2.1,21.3),(-8.3,22.1),(-14.4,21.8),(-19.4,20.8),(-25.1,18.2),(-30.3,14.9),(-33.2,11.5),(-32.8,7.8),(-31.1,5.4),(-27.3,4.4),(-23.1,5.8),(-20,9.2),(-19.3,13.1),(-20.1,16.4),(-22.5,20.1),(-25.3,22.2),(-28.9,23.7),(-32.9,24.7),(-37.4,24.8),(-41.3,23.9),(-47.2,20.9),(-52.2,16.7),(-55.9,12.5),(-58.7,8.3),(-60.4,3.9),(-61.7,-2.2),(-62.3,-8.7),(-64.4,-14.6),(-67.3,-19.2),(-72,-23),(-77.4,-24.8),(-82.4,-25.5),(-86,-25.5),(-90.1,-24.4),(-94.7,-21.8),(-97.8,-17.7),(-98.9,-12.4),(-97.9,-8.1),(-94.5,-4.3),(-90.2,-1.6),(-84.5,-.1),(-79.4,-.5),(-71.5,-.9)])
P=P-[5.7,0]
# ---- Horizon measurements: time, roll (sky toward the right +), elevation.
obs=np.loadtxt('obs.txt')
# ---- First guess: heartline way points (plan along, right; height).
W=[(78.7,0,33,44.35),(78.0,.1,24,44.75),(79.2,.3,15,45.1),(83.5,.6,8.6,45.42),(91,1,4.8,45.75),(99,1.2,4.2,46.05),(107,1.35,7.5,46.4),(114,1.3,14,46.75),(117,1.1,21.5,47.1),(114.5,.4,28.5,47.5),(109,-.8,32,47.9),(103,-1.9,32.5,48.3),(97.5,-3.2,30.5,48.7),(92,-4.3,26.5,49.1),(86.5,-4.8,21.5,49.5),(81,-4.4,16,49.9),(75.5,-3,11.2,50.3),(70,-1.3,7.6,50.7),(63,1,5,51.1),(56,3.3,4.6,51.5),(49,5.5,7,51.9),(43,7,12,52.3),(38.5,8.1,18,52.7),(34.5,9,23.5,53.1),(30.5,10,28,53.5),(26.5,11.2,30.3,53.9),(22.5,12.5,30.6,54.3),(18.5,14.2,28.5,54.7),(14.8,16,24.8,55.1),(11.5,17.6,20.5,55.5),(8,19,15.8,55.9),(4,20.2,11.2,56.3),(-1.5,21.2,7.2,56.8),(-8,22,5,57.3),(-14.5,21.8,5.6,57.65),(-20.5,20.4,9,58.0),(-26,17.7,13.5,58.3),(-30.5,14.4,18,58.6),(-32.5,10.6,21.5,58.9),(-31,6.6,23.3,59.2),(-26.5,4.8,23,59.5),(-22,6.8,20,59.8),(-19.7,10.4,15.5,60.1),(-19.6,14.6,10.8,60.45),(-22,19.3,6.8,60.85),(-27,23,4.8,61.2),(-33.5,24.8,4.7,61.6),(-40.5,24,6.8,62),(-46.5,21.2,10.5,62.4),(-51.5,17.3,14.4,62.8),(-55.5,12.8,17,63.15),(-58.5,8,17.8,63.5),(-60.5,3,16.8,63.85),(-61.7,-2.5,14.2,64.2),(-62.8,-8.5,11,64.55),(-65,-15.3,8.2,64.95),(-70,-21.7,6.8,65.4),(-77,-24.8,6.8,65.85),(-85,-25.5,7.6,66.35),(-92.5,-23,8.6,66.8),(-97.5,-17.5,9.4,67.25),(-98.4,-11,9.9,67.6),(-95.5,-5,10.1,68),(-89.5,-1.4,10,68.4),(-81.5,-.4,9.6,68.8),(-73,-.3,9.2,69.3)]
tw=np.array([43.7]+[w[3] for w in W]+[69.75])
W=np.array([(S0+HL*U0)]+[(u-5.7,h,v) for u,v,h,_ in W]+[S1+HL*U1])
d=5;K=int(sys.argv[2]) if len(sys.argv)>2 else 58
def basis(K,U,nu=0):
    k=np.r_[[0]*d,np.linspace(0,1,K+1),[1]*d];n=K+d
    return np.stack([BSpline(k,np.eye(n)[i],d)(U,nu) for i in range(n)],1),k
N=560;U=np.linspace(0,1,N)
B0,kk=basis(K,U);B1=basis(K,U,1)[0];B2=basis(K,U,2)[0];B4=basis(K,U,4)[0]
KR=44;R0=basis(KR,U)[0];R1_=basis(KR,U,1)[0];R3=basis(KR,U,3)[0]
nc=K+d;nr=KR+d
c=np.r_[0,np.cumsum(np.linalg.norm(np.diff(W,axis=0),axis=1))];uw=c/c[-1]
fine=np.linspace(0,1,400);Wf=np.stack([np.interp(fine,uw,W[:,k]) for k in range(3)],1)
Bf=basis(K,fine)[0];B3f=basis(K,fine,3)[0]
C0=np.linalg.lstsq(np.r_[Bf,B3f*2e-5],np.r_[Wf,np.zeros((400,3))],rcond=None)[0]
nx=3*nc+nr+7      # + t0, a0, a1, cam tilt, horizon, f scale, length
def unpack(X):
    C=X[:,:3*nc].reshape(-1,nc,3);R=X[:,3*nc:3*nc+nr];return C,R,X[:,3*nc+nr:]
ds=1/(N-1)
def geometry(X):
    C,R,q=unpack(X);Lk=Lc+0*q[:,6]
    H=np.einsum('ni,bik->bnk',B0,C);H1=np.einsum('ni,bik->bnk',B1,C);H2=np.einsum('ni,bik->bnk',B2,C)
    sp=np.linalg.norm(H1,axis=2);T=H1/sp[...,None]
    kap=(H2-T*np.sum(H2*T,2,keepdims=True))/sp[...,None]**2
    # rotation minimising frame, then the roll on top
    b=len(X);V=np.zeros((b,N,3));V[:,0]=U0-T[:,0]*(T[:,0]@U0)[:,None];V[:,0]/=np.linalg.norm(V[:,0],axis=1)[:,None]
    for i in range(N-1):
        v1=H[:,i+1]-H[:,i];c1=np.sum(v1*v1,1)[:,None];rL=V[:,i]-(2/c1)*np.sum(v1*V[:,i],1)[:,None]*v1;tL=T[:,i]-(2/c1)*np.sum(v1*T[:,i],1)[:,None]*v1
        v2=T[:,i+1]-tL;c2=np.sum(v2*v2,1)[:,None]+1e-18;V[:,i+1]=rL-(2/c2)*np.sum(v2*rL,1)[:,None]*v2
    ph=np.einsum('ni,bi->bn',R0,R)
    Q=np.cross(T,V);Up=np.cos(ph)[...,None]*V+np.sin(ph)[...,None]*Q
    return H,T,Up,kap,sp,ph,q
def motion(H,T,Up,sp,q):
    # train centre; heights averaged over the three cars
    s=np.concatenate([np.zeros((len(H),1)),np.cumsum((sp[:,1:]+sp[:,:-1])/2*ds,1)],1)
    y=H[...,1]-.3*Up[...,1]
    m=int(round(2.55/(Lc*ds)));yy=y.copy();yy[:,m:-m]=(y[:,m:-m]+y[:,2*m:]+y[:,:-2*m])/3
    a0,a1=np.exp(q[:,1])[:,None],np.exp(q[:,2])[:,None]
    v0=1.5**2+2*g*(crestY+HL-.3-y[:,:1])*.985
    E=np.exp(2*a1*s);dy=np.diff(yy,axis=1);dss=np.diff(s,axis=1);Em=(E[:,1:]+E[:,:-1])/2
    I=np.concatenate([np.zeros((len(H),1)),np.cumsum(Em*(-2*g*dy-2*a0*dss),1)],1)
    v2=np.maximum((v0+I)/E,9);v=np.sqrt(v2)
    t=np.concatenate([np.zeros((len(H),1)),np.cumsum(dss*2/(v[:,1:]+v[:,:-1]),1)],1)+q[:,:1]
    return s,v,t
assign=None;fixed=False
wsm=float(sys.argv[3]) if len(sys.argv)>3 else 1.
def residuals(X,full=False):
    H,T,Up,kap,sp,ph,q=geometry(X);s,v,t=motion(H,T,Up,sp,q);b=len(X);r=[]
    tp=t
    if fixed:t=np.repeat(np.interp(U,uw,tw)[None],b,0)
    r.append((tp-np.interp(U,uw,tw)[None])/(3. if fixed else 1.2))
    rail=H-HL*Up
    # plan
    pr=rail[:,assign[0]]*(1-assign[1])[None,:,None]+rail[:,assign[0]+1]*assign[1][None,:,None]
    tr=T[:,assign[0]];dx=pr[...,0]-P[:,0];dz=pr[...,2]-P[:,1];nn=np.hypot(tr[...,0],tr[...,2])+.25
    e=(-tr[...,2]*dx+tr[...,0]*dz)/nn;al=(tr[...,0]*dx+tr[...,2]*dz)/nn   # across and along
    lim=lambda e,w:np.sign(e)*np.sqrt(1+(e/w)**2)-np.sign(e) if False else (e/w)/np.sqrt(np.sqrt(1+(e/(3*w))**2))
    r.append(lim(e,1.0));r.append(lim(al,2.5))
    # view angles at the measured times: front row, ahead of the train centre
    to=obs[:,0]
    tilt,hor,fs=q[:,3],q[:,4],q[:,5]
    idx=np.stack([np.interp(to,t[j],np.arange(N)) for j in range(b)])
    shift=2.8/(sp.mean(1)*ds);idx=np.clip(idx+shift[:,None],0,N-1.001)
    i0=idx.astype(int);w=(idx-i0)[...,None];bi=np.arange(b)[:,None]
    Tt=T[bi,i0]*(1-w)+T[bi,i0+1]*w;Ut=Up[bi,i0]*(1-w)+Up[bi,i0+1]*w
    F=Tt*np.cos(tilt)[:,None,None]+Ut*np.sin(tilt)[:,None,None];Uc=Ut*np.cos(tilt)[:,None,None]-Tt*np.sin(tilt)[:,None,None];Rt=np.cross(F,Uc)
    el=np.arcsin(np.clip(F[...,1],-1,1))-hor[:,None]
    f=np.exp(fs)[:,None]
    mel=np.arctan(np.tan(obs[:,2]*D)[None]/f)
    r.append((el-mel)/D/3*obs[None,:,4])
    ro=obs[:,1]*D                       # world up in the picture: (right, up) = (sin a, cos a)
    ux,uy=Rt[...,1],Uc[...,1];n=np.hypot(ux,uy)+.05
    r.append((ux*np.cos(ro)-uy*np.sin(ro))/n/D/5*obs[None,:,3]);r.append((ux*np.sin(ro)+uy*np.cos(ro)-n)/n/D/12*obs[None,:,3])
    # forces on the heartline
    acc=v[...,None]**2*kap+np.array([0,g,0]);Lat=np.sum(acc*np.cross(T,Up),2)/g;Nor=np.sum(acc*Up,2)/g
    r.append(Lat/.13*.35);r.append(np.maximum(Nor-3.9,0)/.12*.35);r.append(np.maximum(-.35-Nor,0)/.1*.35)
    # room between the drop and the way down from the Immelmann beside it
    k_=slice(int(.24*N),int(.42*N));wx=np.exp(-((rail[:,k_,0]-77.)/4.5)**4);r.append(np.maximum(rail[:,k_,2]+4.75,0)*wx/.12)
    # ground, valleys
    r.append(np.maximum(1.75-rail[...,1],0)/.1)
    lo=rail[:,20:150,1].min(1)[:,None];r.append((lo-(crestY-152*.3048))/.15)
    # valleys: low over the grass in the videos (flat ground here)
    for a_,b_ in ((.27,.40),(.46,.60),(.62,.76),(.80,.93)):
        k_=slice(int(a_*N),int(b_*N));m_=rail[:,k_,1];lo_=-np.log(np.exp(-(m_-m_.min(1)[:,None])*4).mean(1))/4+m_.min(1);r.append(((lo_-3.6)/(1.2 if a_<.8 else 2.5))[:,None])
    # shape
    r.append((sp/sp.mean(1)[:,None]-1)/.02*.3)
    L4=np.einsum('ni,bik->bnk',B4,unpack(X)[0])/Lc**4;r.append(L4.reshape(b,-1)*Lc**0*wsm*60*4)
    p1_=np.einsum('ni,bi->bn',R1_,unpack(X)[1])/Lc;r.append(p1_[:,[0,1,2,3,-4,-3,-2,-1]]/2e-5)
    p3=np.einsum('ni,bi->bn',R3,unpack(X)[1])/Lc**3;r.append(p3*wsm*400)
    # ends
    for i,S,TT,UU in ((0,S0,T0,U0),(-1,S1,T1,U1)):
        r.append((H[:,i]-(S+HL*UU))/.0005);r.append((T[:,i]-TT)/.0001);r.append(kap[:,i]/.0001);r.append((Up[:,i]-UU)/.0005)
    rl=np.linalg.norm(np.diff(rail,axis=1),axis=2).sum(1)[:,None];r.append((rl-Lc)/.02)
    r.append(np.stack([(q[:,1]-np.log(.17))/.25,(q[:,2]-np.log(3.0e-4))/.4,(q[:,3]-7*D)/(1*D),(q[:,4]-1.5*D)/(.7*D),q[:,5]/.04,q[:,6]],1))
    r.append((v[:,-1:]-14.8)/.35);r.append((t[:,-1:]+17.5/v[:,-1:]-70.85)/.12)
    m_=8;r.append((Nor[:,2*m_:]-2*Nor[:,m_:-m_]+Nor[:,:-2*m_])/.45*.35);r.append((Lat[:,2*m_:]-2*Lat[:,m_:-m_]+Lat[:,:-2*m_])/.2*.35)
    if full:return dict(H=H[0],T=T[0],Up=Up[0],rail=rail[0],s=s[0],v=v[0],t=t[0],Nor=Nor[0],Lat=Lat[0],el=el[0]/D,mel=mel[0]/D,roll=np.arctan2(ux,uy)[0]/D,ph=ph[0],e=e[0],al=al[0],q=q[0],i0=idx[0])
    return np.concatenate(r,1)
def associate(X):
    global assign
    H,T,Up,*_=geometry(X[None]);R=(H-HL*Up)[0];i=5;I=[];Wt=[]
    # ordered nearest points, dynamic programming over the samples
    D2=((R[None,:,0]-P[:,None,0])**2+(R[None,:,2]-P[:,None,1])**2)
    seg=np.r_[0,np.linalg.norm(np.diff(P,axis=0),axis=1)]
    cost=np.full(D2.shape,1e18);frm=np.zeros(D2.shape,int);cost[0]=D2[0]
    for k in range(1,len(P)):
        m=np.minimum.accumulate(cost[k-1]);am=np.maximum.accumulate(np.where(cost[k-1]<=m,np.arange(N),0));cost[k]=D2[k]+m;frm[k]=am
    j=int(np.argmin(cost[-1]));out=[j]
    for k in range(len(P)-1,0,-1):j=frm[k][j];out.append(j)
    out=np.clip(out[::-1],0,N-2);w=np.zeros(len(P))
    assign=(np.array(out),w)
def run(X,its,log=True):
    lam=1e-2
    for it in range(its):
        if it%3==0:associate(X)
        r=residuals(X[None])[0];h=np.r_[np.full(3*nc,1e-4),np.full(nr,1e-5),np.full(7,1e-5)]
        J=np.empty((len(r),nx))
        for a in range(0,nx,90):
            b=min(nx,a+90);XX=np.repeat(X[None],b-a,0);XX[np.arange(b-a),np.arange(a,b)]+=h[a:b];J[:,a:b]=((residuals(XX)-r)/h[a:b,None]).T
        A=J.T@J;G=J.T@r;ok=False
        for _ in range(7):
            st=np.linalg.solve(A+lam*np.diag(np.diag(A)+1e-6),-G);n=X+st;rn=residuals(n[None])[0]
            if rn@rn<r@r:X=n;lam=max(lam/4,1e-9);ok=True;break
            lam*=5
        if log:print(it,'%.1f'%(r@r),'lam %.1e'%lam,flush=True)
        if not ok or (r@r-rn@rn)<1e-4*(r@r):
            if it%3!=0 or not ok:break
    return X
def start():
    X=np.zeros(nx);X[:3*nc]=C0.ravel()
    H,T,Up,kap,sp,ph,q=geometry(X[None])
    # first guess of the roll: up along what the rider would feel, then follow the measured rolls
    q=np.array([[43.9,np.log(.17),np.log(3e-4),7*D,1.5*D,0,0.]]);t=np.interp(U,uw,tw)[None]
    # target up from measured roll at the time each sample is passed
    a=np.unwrap(np.interp(t[0],roll_t,roll_v)*1.0)
    Yy=np.array([0,1,0.]);want=np.zeros(N);last=0
    for i in range(N):
        Tn=T[0,i];r_=np.cross(Tn,Yy)
        if np.linalg.norm(r_)<.25:want[i]=np.nan;continue
        r_/=np.linalg.norm(r_);u_=np.cross(r_,Tn);aa=a[i]        # up in picture = (sin a, cos a): car up = cos a*u_ - sin a*... 
        up=np.cos(aa)*u_+(-np.sin(aa))*r_
        V=Up[0,i];Q=np.cross(Tn,V);x=np.arctan2(up@Q,up@V);x+=2*np.pi*np.round((last-x)/(2*np.pi));want[i]=last=x
    ok=~np.isnan(want);want=np.interp(np.arange(N),np.arange(N)[ok],want[ok])
    X[3*nc:3*nc+nr]=np.linalg.lstsq(np.r_[R0,R3*1e-5],np.r_[want,np.zeros(N)],rcond=None)[0];X[3*nc+nr:]=q[0]
    return X
# keyframes of the roll for the first guess (continuous, sky right +)
rk=[(43,0),(46.4,0),(47.3,20),(47.8,150),(48.0,153),(49,127),(50,80),(50.8,30),(51.4,3),(52.2,0),(52.8,30),(53.3,85),(53.7,114),(54.3,173),(54.8,221),(55.4,274),(56.2,320),(57,338),(57.5,336),(58.2,300),(58.7,239),(59.3,235),(59.7,249),(60.6,318),(61.2,325),(61.8,318),(62.4,275),(63,230),(63.5,176),(64,132),(64.5,100),(65,70),(65.5,45),(66,63),(67,68),(67.7,70),(68.3,36),(69,3),(72,0)]
roll_t=np.array([a for a,b in rk]);roll_v=np.array([b for a,b in rk])*D
if __name__=='__main__':
    import time
    X=start();associate(X);t0=time.time();r=residuals(X[None]);print('residuals',r.shape,'%.2fs'%(time.time()-t0),float((r**2).sum()))
    full=residuals(X[None],True);print('t end',full['t'][-1],'len',full['s'][-1],Lc)
    fixed=True;X=run(X,14);np.save('Xa.npy',X);fixed=False
    X=run(X,int(sys.argv[4]) if len(sys.argv)>4 else 40);np.save('X.npy',X)
    full=residuals(X[None],True);np.savez('fit.npz',**full,P=P,obs=obs)
