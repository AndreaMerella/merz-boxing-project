import cv2,numpy as np
from scipy import ndimage as ni
def green(i,sat=70):
    h=cv2.cvtColor(np.clip(i,0,255).astype(np.uint8),cv2.COLOR_BGR2HSV);return (h[...,0]>33)&(h[...,0]<90)&(h[...,1]>sat)&(h[...,2]>35)
def head(i,a):
    i=i.copy();a=a.copy();src_i=i.copy();src_a=a.copy()
    poly=np.array([(880,625),(945,628),(985,592),(1025,592),(1082,625),(1084,668),(1066,684),(1048,699),(1030,699),(1016,682),(1009,673),(996,664),(992,676),(955,679),(915,702),(880,690)],np.int32)
    pm=np.zeros(a.shape,np.uint8);cv2.fillPoly(pm,[poly],255)
    for (ex,ey),rot,er in [((277,826),6,[(0,575),(410,575),(410,812),(352,850),(322,872),(296,872),(278,842),(262,830),(250,828),(228,825),(205,826),(185,838),(166,860),(0,900)]),
                          ((1839,271),5,[(1590,0),(2000,0),(2000,262),(1912,295),(1876,313),(1856,312),(1843,290),(1826,276),(1810,274),(1776,274),(1758,289),(1748,305),(1732,332),(1590,345)])]:
        em=np.zeros(a.shape,np.uint8);cv2.fillPoly(em,[np.array(er,np.int32)],1)
        # only the head block of this pose, keep the gloves
        a[em>0]=0
        M=cv2.getRotationMatrix2D((1008,660),-rot,1);M[:,2]+=(ex-1008,ey-660)
        H,W=a.shape;m=cv2.warpAffine(pm,M,(W,H),flags=cv2.INTER_LINEAR)/255.;pre=cv2.warpAffine(np.dstack([src_i*src_a[...,None],src_a]),M,(W,H),flags=cv2.INTER_CUBIC)
        pa=np.clip(pre[...,3],0,1)*m;pc=pre[...,:3]/np.maximum(pre[...,3:],.01)
        on=pa>0.003;i[on]=(pc*pa[...,None]+i*a[...,None]*(1-pa[...,None]))[on]/np.maximum(pa+a*(1-pa),.01)[on][:,None];a=np.where(on,pa+a*(1-pa),a)
        # neck: close the hairline gap with skin
    # anything of the ropes that is left
    return i,a
def fix(n,i,a):
    if n=='boxer': i,a=head(i,a)
    i=np.clip(i,0,255).astype(np.float32);a=a.copy();g=green(i)&(a>.05)
    def skinny(m):
        ring=(cv2.dilate(m.astype(np.uint8),np.ones((11,11)))>0)&~(cv2.dilate(m.astype(np.uint8),np.ones((5,5)))>0)&(a>.8)
        if ring.sum()<10: return False
        p=i[ring];q=p[p.max(1)>110]
        if len(q)<ring.sum()*.45: return False
        r=q[:,2];gg=q[:,1];bb=q[:,0];return np.mean((r>170)&(gg/r>.5)&(gg/r<.8)&(bb/r>.3))>.5
    u8=lambda x:np.clip(x,0,255).astype(np.uint8)
    edge=cv2.dilate((a<.5).astype(np.uint8),np.ones((7,7)))>0
    if n in('boxer','lawyer','harbour'):
        g=green(i,70 if n=='boxer' else 45)&(a>.05);lab,c=ni.label(g,np.ones((3,3)));sl=ni.find_objects(lab);red=np.zeros(a.shape,bool);skin=red.copy()
        ex=i[...,1]-np.maximum(i[...,0],i[...,2])
        for k in range(c):
            y,x=sl[k];y=slice(max(y.start-12,0),y.stop+12);x=slice(max(x.start-12,0),x.stop+12);m=lab[y,x]==k+1;ar=m.sum()
            full=np.zeros(a.shape,bool);full[y,x]=m;sk=ar<140 and skinny(full);st=np.percentile(ex[full],70)
            if sk: skin|=full
            elif n=='boxer' and ar>45 and st>55: red|=full
            if n=='boxer' and ar>45: print('   comp',ar,x.start,y.start,round(float(st)),'skin' if sk else 'red' if st>55 else 'dark')
        rest=g&~red&~skin
        if n=='boxer':
            red=cv2.dilate(red.astype(np.uint8),np.ones((3,3)))>0;red&=green(i,35)|(i[...,1]>i[...,2]*1.02)
            v=i[...,1];i[red]=np.dstack([v*.2,v*.13,np.clip(v*1.32+12,0,232)])[red];i[rest]=i[rest].min(1,keepdims=True)*.6
        else:
            v=i.max(2);k=np.array([1.0,.97,.93]);i[rest]=(v[...,None]*k)[rest]
        m=(cv2.dilate(skin.astype(np.uint8),np.ones((9,9)))>0)&~red&(i[...,2]>120);i=cv2.inpaint(u8(i),m.astype(np.uint8)*255,5,cv2.INPAINT_TELEA).astype(np.float32)
    if n=='ultras':
        ys,xs=np.mgrid[0:a.shape[0],0:a.shape[1]];z=(xs>780)&(xs<1010)&(ys>560)&(ys<800)
        g=green(i,60)&z&(a>.05);gg=cv2.GaussianBlur(g.astype(np.float32),(0,0),1.2);d=np.clip((i[...,1]-np.maximum(i[...,0],i[...,2]))/190,0,1)
        c=np.dstack([np.full(a.shape,58.),np.full(a.shape,92.),np.full(a.shape,240.)]);i=np.where(g[...,None],c,i);a=np.where(g,a*(1-d)*.75,a);o=z&(xs<960)&~g&(i[...,1]>i[...,2]*.8)&(i[...,1]>i[...,0]*1.35);i[o]=np.array([50,100,230.]);a[o]*=.6
    return i,a
