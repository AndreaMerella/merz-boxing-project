import cv2,json,numpy as np
M=json.load(open('tools/sprites/atlas.json'))['boxer']
S=cv2.imread('game/assets/sprites/boxer.webp',-1)
O=S.copy()
for k,f in enumerate(M):
    x,y,w,h=f['x'],f['y'],f['w'],f['h']
    q=S[y:y+h,x:x+w].astype(np.float32); a=q[...,3]>20
    hsv=cv2.cvtColor(q[...,:3].astype(np.uint8),cv2.COLOR_BGR2HSV).astype(np.float32);H,Sa,V=hsv[...,0],hsv[...,1],hsv[...,2]
    yy,xx=np.mgrid[0:h,0:w]
    if k==9:   # lying: head on the left
        u=xx/w; head=u<0.3; torso=(u>=0.25)&(u<0.55); legs=u>=0.45
    else:
        ys=np.where(a.any(1))[0]; top,bot=ys.min(),ys.max(); u=(yy-top)/max(1,bot-top)
        head=u<0.27; torso=(u>=0.17)&(u<0.56); legs=(u>=0.4)&(u<0.72)
    lum=q[...,:3].mean(2); hl=lum/255.0
    lab=cv2.cvtColor(q[...,:3].astype(np.uint8),cv2.COLOR_BGR2LAB).astype(np.float32); La,Aa,Bb=lab[...,0],lab[...,1],lab[...,2]
    out=q.copy()
    def tone(m,dark,light):
        d=np.array(dark,np.float32);l=np.array(light,np.float32);t=hl[...,None]
        out[m,:3]=(d+(l-d)*t)[m]
    red=(a&(Aa>165)&(Sa>110)).astype(np.uint8)
    red=cv2.morphologyEx(red,cv2.MORPH_CLOSE,np.ones((3,3)))
    n,lb,stt,_=cv2.connectedComponentsWithStats(red)
    for i in range(1,n):
        m=lb==i; bw,bh,ar=stt[i,2],stt[i,3],stt[i,4]
        if ar<15: continue
        ys0=np.where(a.any(1))[0]; band=k!=9 and (stt[i,1]+bh/2) < ys0.min()+(ys0.max()-ys0.min())*0.17
        round_=ar/(bw*bh)>0.45 and max(bw,bh)/max(1,min(bw,bh))<2.2 and ar>400 and not band
        if round_: tone(m&a,(10,50,10),(110,230,110))   # a glove: green
        else: tone(m&a,(0,40,120),(60,170,255))         # headband, ribbons: orange
    # hair: everything on the head that is not skin, not red, not eyes or teeth, joined to the top of the head
    ys_=np.where(a.any(1))[0]; topy=ys_.min(); hgt=ys_.max()-topy
    cand=a&head&~(red>0)&(H>=13)&(H<=31)&(Aa<147)&(Bb>=138)&((Sa>=150)|(V<170))&~((Sa<60)&(V>170))
    cand=cv2.morphologyEx(cand.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((3,3)))
    n,lb,stt,_=cv2.connectedComponentsWithStats(cand)
    hair=np.zeros_like(a)
    for i in range(1,n):
        if stt[i,4]<30: continue
        if k==9: ok=stt[i,0]<w*0.2
        else: ok=stt[i,1]<topy+hgt*0.12
        if ok: hair|=lb==i
    hair&=a&~(red>0)&(H<=32)
    # the light streaks inside the hair: same yellow family, inside the hair's own outline
    zone=cv2.morphologyEx(hair.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((9,9)))>0
    hair|=zone&a&~(red>0)&(H>=12)&(H<=32)&(Aa<146)&(Bb>=140)
    tone(hair,(8,8,10),(78,70,66))
    # shorts: white, the trim stays
    sh=a&legs&(H>=19)&(H<=38)&(Sa>90)&(V>100)
    tone(sh,(150,150,155),(255,255,255))
    # crop top: the one big dark area on the chest becomes green
    dk=(a&torso&(V<90)).astype(np.uint8)
    dk=cv2.morphologyEx(dk,cv2.MORPH_OPEN,np.ones((5,5)))
    n,lb,stt,_=cv2.connectedComponentsWithStats(dk)
    top_=np.zeros_like(a)
    for i in range(1,n):
        if stt[i,4]>torso.sum()*0.012: top_|=lb==i
    top_=cv2.dilate(top_.astype(np.uint8),np.ones((3,3)))>0
    top_&=a&(V<110)
    tone(top_,(15,45,15),(70,170,70))
    O[y:y+h,x:x+w]=out.astype(np.uint8)
cv2.imwrite('game/assets/sprites/boss.webp',O,[cv2.IMWRITE_WEBP_QUALITY,90])
# preview
bg=np.full((560,10*240,3),(90,60,60),np.uint8)
for k,f in enumerate(M):
    q=O[f['y']:f['y']+f['h'],f['x']:f['x']+f['w']];s=min(220/f['w'],520/f['h'],1);q=cv2.resize(q,None,fx=s,fy=s,interpolation=cv2.INTER_AREA)
    X=k*240+10;Y=540-q.shape[0];al=q[...,3:]/255;t=bg[Y:Y+q.shape[0],X:X+q.shape[1]];t[:]=t*(1-al)+q[...,:3]*al
cv2.imwrite('tools/sprites/boss_chk.jpg',bg)
