# Prepara los bailes de moves/ a partir de los BVH de https://github.com/una-dinosauria/cmu-mocap (Universidad Carnegie Mellon, uso libre).
# Uso: python3 tools/mocap.py carpeta_con_los_bvh moves
import sys,numpy as np
def load(f):
    L=open(f).read().split('\n');N=[];st=[];i=0
    while 'MOTION' not in L[i]:
        w=L[i].split()
        if w and w[0] in('ROOT','JOINT'):N.append(dict(n=w[1],p=st[-1] if st else -1));
        elif w and w[0]=='End':N.append(dict(n=N[-1]['n']+'_e',p=st[-1],c=[]))
        elif w and w[0]=='{':st.append(len(N)-1)
        elif w and w[0]=='}':st.pop()
        elif w and w[0]=='OFFSET':N[-1]['o']=np.array([float(x) for x in w[1:4]])
        elif w and w[0]=='CHANNELS':N[-1]['c']=w[2:]
        i+=1
    n=int(L[i+1].split()[1]);D=np.array([[float(x) for x in l.split()] for l in L[i+3:i+3+n] if l.strip()])
    return N,D[1::4]   # 30 fps, sin la pose T
def rot(a,ax):
    a=np.radians(a);c,s=np.cos(a),np.sin(a);z=np.zeros_like(a);o=z+1
    m={'X':[o,z,z,z,c,-s,z,s,c],'Y':[c,z,s,z,o,z,-s,z,c],'Z':[c,-s,z,s,c,z,z,z,o]}[ax]
    return np.stack(m,-1).reshape(-1,3,3)
def fk(N,D):
    k=0;W={};P={};out={}
    for i,j in enumerate(N):
        T=np.tile(j['o'],(len(D),1)).astype(float);M=np.tile(np.eye(3),(len(D),1,1))
        for c in j['c']:
            v=D[:,k];k+=1
            if 'position' in c:T[:,'XYZ'.index(c[0])]=v if j['p']<0 else T[:,'XYZ'.index(c[0])]
            else:M=M@rot(v,c[0])
        if j['p']<0:P[i]=T;W[i]=M
        else:P[i]=P[j['p']]+(W[j['p']]@T[...,None])[...,0];W[i]=W[j['p']]@M
        out[j['n']]=P[i]
    return out
src,out=sys.argv[1:3]
# BVH -> puntos del juego (espejo), con el cuerpo de frente, tramos encadenados y el pulso ajustado al ritmo de la música
J=['nose','earL','earR','shL','shR','elL','elR','wrL','wrR','haL','haR','hipL','hipR','knL','knR','anL','anR','heL','heR','toL','toR']
K=.0254/.45  # unidades de CMU a metros
cache={}
def pts(f):
    if f in cache:return cache[f]
    N,D=load(f'{src}/{f}.bvh');q=fk(N,D);u=lambda v:v/np.maximum(1e-6,np.linalg.norm(v,axis=-1,keepdims=True));P={}
    for S,B in(('L','Left'),('R','Right')):
        P['sh'+S]=q[B+'Arm'];P['el'+S]=q[B+'ForeArm'];P['wr'+S]=q[B+'Hand'];P['ha'+S]=q[B+'Hand']+u(q[B+'HandIndex1_e']-q[B+'Hand'])*1.4;P['hip'+S]=q[B+'UpLeg'];P['kn'+S]=q[B+'Leg'];P['an'+S]=q[B+'Foot'];t=q[B+'ToeBase']-q[B+'Foot'];h=q[B+'Foot'].copy();h[:,1]-=.9;P['he'+S]=h;w=t.copy();w[:,1]+=.9;P['to'+S]=h+w*1.2
    hd=q['Head'];up=u(q['Head_e']-hd);sd=u(q['LeftArm']-q['RightArm']);fw=u(np.cross(sd,up));c=hd+up*1.6;P['earL']=c+sd*1.4;P['earR']=c-sd*1.4;P['nose']=c+fw*1.8-up*.5
    A=np.stack([P[j] for j in J],1)*K;H=(A[:,11]+A[:,12])/2;cache[f]=(A,H);return A,H
def yawfix(A,H):
    s=A[:,11]-A[:,12];y=np.unwrap(np.arctan2(-s[:,2],s[:,0]));c=np.median(y);k=np.exp(-.5*(np.arange(-90,91)/30.)**2);k/=k.sum();sl=np.convolve(np.pad(y,90,'edge'),k,'valid');y0=c+(sl-c)*.75  # deja los giros cortos y quita los lentos
    ca,sa=np.cos(-y0),np.sin(-y0)
    def R(v):o=v.copy();a=ca.reshape(-1,*[1]*(v.ndim-2));b=sa.reshape(a.shape);o[...,0]=a*v[...,0]+b*v[...,2];o[...,2]=-b*v[...,0]+a*v[...,2];return o
    C=np.median(H,0);ca2,sa2=np.cos(-c),np.sin(-c);h=H-C;h2=h.copy();h2[:,0]=ca2*h[:,0]+sa2*h[:,2];h2[:,2]=-sa2*h[:,0]+ca2*h[:,2]
    return R(A-H[:,None]),h2,np.degrees(y-y0)
def build(name,segs,bpm,limx=.55):
    X=60/bpm;AA=[];HH=[];fl=None;marks=[]
    for f,a,b,rep in segs:
        A,H=pts(f);A=A[int(a*30):int(b*30)];H=H[int(a*30):int(b*30)];ankle=np.minimum(A[:,15,1],A[:,16,1]);fl=np.percentile(ankle,8);B,h,y=yawfix(A,H);h[:,1]=ankle-fl
        sp=np.linalg.norm(np.diff(B,axis=0),axis=2).mean(1)*30;sp=np.convolve(sp,np.ones(5)/5,'same');z=sp-sp.mean();ac=np.correlate(z,z,'full')[len(z)-1:];ac/=ac[0];lo,hi=9,min(len(ac)-1,45);L=lo+np.argmax(ac[lo:hi]);per=L/30
        # el periodo del movimiento se estira hasta medio, uno o dos tiempos de la música, lo que quede más cerca de ir un 12 % más despacio
        c=[(abs(np.log(X*m/per/1.12)),X*m/per) for m in(.5,1,1.5,2,3,4) if .98<=X*m/per<=1.36];sc=min(c)[1] if c else 1.14
        n=round(len(B)/30*sc/(X*4))*X*4 if rep==1 else None
        if n:sc=n/(len(B)/30)
        m=int(round(len(B)*sc));ix=np.linspace(0,len(B)-1,m);i0=np.floor(ix).astype(int);i1=np.minimum(i0+1,len(B)-1);u=(ix-i0)
        B=B[i0]*(1-u)[:,None,None]+B[i1]*u[:,None,None];h=h[i0]*(1-u)[:,None]+h[i1]*u[:,None]
        print(name,f,'%.1f-%.1f'%(a,b),'periodo %.2f'%per,'ac %.2f'%ac[L],'estira x%.2f'%sc,'dura %.1f'%(m/30),'yaw resto %.0f'%np.abs(y).max(),'x',h[:,0].min().round(2),h[:,0].max().round(2),'z',h[:,2].min().round(2),h[:,2].max().round(2))
        for r in range(rep):AA.append(B.copy());HH.append(h.copy())
    A,H=AA[0],HH[0];F=10
    for B,h in zip(AA[1:],HH[1:]):
        h=h.copy();h[:,[0,2]]+=(H[-1]-h[0])[[0,2]];w=(np.arange(F)+1.)/(F+1);w=w*w*(3-2*w);tail=A[-1];e=(1-w)[:,None,None]*(tail-B[0]);B=B.copy();B[:F]+=e;A=np.concatenate([A,B]);H=np.concatenate([H,h])
    # vuelve al centro poco a poco y no se sale
    k=np.exp(-.5*(np.arange(-150,151)/60.)**2);k/=k.sum()
    for c in(0,2):v=H[:,c];H[:,c]=v-np.convolve(np.pad(v,150,'edge'),k,'valid')*.85
    H[:,0]=limx*np.tanh(H[:,0]/limx);H[:,2]=.6*np.tanh(H[:,2]/.6)
    A=A.copy();A[...,0]*=-1;x=-H[:,0]  # espejo: la izquierda de quien baila, a la izquierda de la pantalla
    air=np.clip(H[:,1]-.05,0,.5);g=1+H[:,2]*.24;n=len(A)
    buf=np.concatenate([np.round(np.clip(A,-1.3,1.3).reshape(n,-1)*1000*25).astype('<i2').ravel(),np.round(x*10000).astype('<i2'),np.round(air*10000).astype('<i2'),np.round(g*10000).astype('<i2')]);open(f'{out}/{name}.bin','wb').write(np.array([n],'<i4').tobytes()+buf.tobytes());print(name,'%.1f s'%(n/30),len(buf)*2//1024,'KB','| pierna %.2f m'%np.linalg.norm(A[:,13]-A[:,11],axis=1).mean(),'salto max',air.max().round(2))
build('india',[('94_10',.5,25.8,1),('94_03',5.6,25.2,1)],100)
build('charleston',[('93_03',.55,3.6,2),('93_05',.3,4.1,2),('93_08',.3,3.9,2),('93_03',.55,3.6,2),('93_08',.3,3.9,1)],124)
build('sesenta',[('15_04',98.8,103,1),('15_04',116.3,122.4,1),('15_04',132.4,138.8,1),('15_04',146,157.6,1),('15_04',98.8,103,1),('15_04',132.4,138.8,1),('15_04',168,173,1)],126)
build('festival',[('94_12',1.3,23.6,1),('94_01',4,21,1)],112)
build('rusa',[('90_30',4.3,9.5,1),('90_31',2.3,7.6,1),('90_30',4.3,9.5,1),('90_31',2.3,7.6,1),('90_30',4.3,9.5,1)],132)
