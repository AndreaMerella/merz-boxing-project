import cv2,numpy as np
from scipy import ndimage as ni
S='game/assets/sprites/sheets/'
def key(n):
    i=cv2.imread(S+n+'_raw.jpg');b,g,r=[i[...,k].astype(np.float32) for k in range(3)]
    k=g-np.maximum(r,b);a=1-np.clip((k-95)/(190-95),0,1)
    bg=a<.5;near=cv2.dilate(bg.astype(np.uint8),np.ones((7,7)))>0
    lim=np.maximum(r,b);g2=np.where(near&(g>lim),lim,g);i=np.dstack([b,g2,r])
    a=np.where(near,np.clip((a-.25)/.6,0,1),1.0);a[bg&(a<.4)]=0
    return i,a
def parts(n):
    i,a=key(n);H,W=a.shape;lab,c=ni.label(a>.35);sl=ni.find_objects(lab);ar=ni.sum(a>.35,lab,range(1,c+1));return i,a,lab,sl,ar
if __name__=='__main__':
    for n in['boxer','baker','maranza','lawyer','ultras','harbour']:
        i,a,lab,sl,ar=parts(n);big=[(k+1,int(ar[k]),sl[k][1].start,sl[k][0].start,sl[k][1].stop,sl[k][0].stop) for k in range(len(sl)) if ar[k]>250];print(n,len(big));[print('  ',b) for b in big]
    i,a=key('boxer');o=(i*a[...,None]+np.array([120,60,60])*(1-a[...,None])).astype(np.uint8)
    z=np.hstack([cv2.resize(o[130:560,1590:2000],None,fx=1.7,fy=1.7),cv2.resize(o[690:1110,0:410],None,fx=1.7,fy=1.7)[:731]]) if 0 else np.hstack([cv2.resize(o[130:550,1590:2000],None,fx=1.7,fy=1.7),cv2.resize(o[690:1110,0:410],None,fx=1.7,fy=1.7)]);cv2.imwrite('rope.png',z)
