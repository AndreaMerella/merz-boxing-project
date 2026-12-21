import cv2,numpy as np,json,os
from scipy import ndimage as ni
from cut import parts
A='game/assets/sprites/';META={}
CH=['boxer','baker','maranza','lawyer','ultras','harbour']
from fixups import fix
for n in CH:
    i,a,lab,sl,ar=parts(n)
    i,a=fix(n,i,a);lab,c=ni.label(a>(.2 if n=='ultras' else .35));sl=ni.find_objects(lab);ar=ni.sum(a>.2,lab,range(1,c+1))
    big=sorted([k for k in range(len(sl)) if ar[k]>12000],key=lambda k:-ar[k])
    seeds={}
    for k in big:
        s=sl[k];cx=(s[1].start+s[1].stop)/2;cy=(s[0].start+s[0].stop)/2;cell=int(cx//400)+(5 if cy>575 else 0)
        if cell not in seeds: seeds[cell]=k
    assert len(seeds)==10,(n,sorted(seeds))
    own={c:[k] for c,k in seeds.items()}
    for k in range(len(sl)):
        if ar[k]<14 or k in seeds.values(): continue
        s=sl[k]
        if n=='boxer' and (s[1].stop-s[1].start)>150: continue
        best=None
        for c,q in seeds.items():
            t=sl[q];dx=max(t[1].start-s[1].stop,s[1].start-t[1].stop,0);dy=max(t[0].start-s[0].stop,s[0].start-t[0].stop,0);d=np.hypot(dx,dy)
            if best is None or d<best[0]: best=(d,c)
        if best[0]<70: own[best[1]].append(k)
    fr=[]
    for c in range(10):
        m=np.isin(lab,[k+1 for k in own[c]]);m2=cv2.dilate(m.astype(np.uint8),np.ones((3,3)))>0;al=np.where(m2,a,0)
        ys,xs=np.where(al>.2);x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1
        # feet line of the main body
        s=sl[seeds[c]];mb=(lab==seeds[c]+1);base=s[0].stop;feet=np.where(mb[base-int((base-s[0].start)*.10):base].any(0))[0]
        fx=(feet.min()+feet.max())/2
        fr.append(dict(c=c,x0=x0,y0=y0,x1=x1,y1=y1,al=al,fx=fx,base=base,cell=(c%5)*400+200,mb=mb,top=s[0].start))
    # kicks and lying poses keep the body over the cell centre, standing poses are centred on the feet
    for f in fr:
        one={'maranza':[3,4,5],'lawyer':[4,5],'ultras':[3,4,5],'boxer':[3,7],'baker':[6],'harbour':[3,5,4]}[n]
        f['ax']=f['cell'] if f['c'] in one+[9] else f['fx']
        if f['c']==8: f['ax']=f['fx']
    # legs of the stance: where they part, and the middle of the gap on every line
    def legs(f):
        mb=f['mb'];b=f['base'];gap={};cro=None;lo,hi=int(f['ax']-120),int(f['ax']+120)
        for y in range(b-14,f['top']+80,-1):
            row=mb[y,lo:hi];xs=np.where(row)[0]
            if len(xs)<2: continue
            g=np.where(np.diff(xs)>6)[0]
            if len(g)==0: cro=y;break
            j=max(g,key=lambda q:xs[q+1]-xs[q]);gap[y]=lo+(xs[j]+xs[j+1])/2
        return cro,gap
    for f in fr:
        cro,gap=legs(f) if f['c'] in(0,1,2,6,7,8) else (None,{})
        f['cro']=cro;f['gap']=gap
    # pack
    W=2000;x=y=rh=0;pos=[]
    for f in fr:
        w,h=f['x1']-f['x0']+4,f['y1']-f['y0']+4
        if x+w>W: x=0;y+=rh;rh=0
        pos.append((x,y));x+=w;rh=max(rh,h)
    S=np.zeros((y+rh,W,4),np.uint8);m=[]
    for f,(px,py) in zip(fr,pos):
        w,h=f['x1']-f['x0'],f['y1']-f['y0'];S[py+2:py+2+h,px+2:px+2+w,:3]=np.clip(i[f['y0']:f['y1'],f['x0']:f['x1']],0,255);S[py+2:py+2+h,px+2:px+2+w,3]=(f['al'][f['y0']:f['y1'],f['x0']:f['x1']]*255)
        d=dict(x=px+2,y=py+2,w=int(w),h=int(h),ax=round(float(f['ax']-f['x0']),1),ay=int(f['base']-f['y0']))
        if f['cro'] and f['base']-f['cro']>60:
            ks=sorted(f['gap']);d['hip']=int(f['cro']-f['y0']);d['gap']=[int(f['gap'][min(ks,key=lambda q:abs(q-yy))]-f['x0']) for yy in range(f['cro'],f['base'],12)]
        m.append(d)
    bg=S[...,3]==0;S[bg,:3]=0
    cv2.imwrite(A+n+'.webp',S,[cv2.IMWRITE_WEBP_QUALITY,90]);META[n]=m;print(n,S.shape,os.path.getsize(A+n+'.webp')//1024,'KB',[('hip' in q) for q in m])
json.dump(META,open('tools/sprites/atlas.json','w'),separators=(',',':'),default=lambda v:v.item())
