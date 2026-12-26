"""Katy Tailor: Merz's ten poses repainted in her own look.
Dark brown hair tied back, no headband, no ribbons, no face paint, paler skin,
green kit with white trim, black gloves.
Areas are marked by hand per pose (atlas pixels), because colour alone cannot tell blonde hair from skin on this art.
Run from the repo root: python3 tools/sprites/boss.py   (needs opencv-python-headless, numpy)
"""
import cv2, json, numpy as np
M = json.load(open('tools/sprites/atlas.json'))['boxer']
S = cv2.imread('game/assets/sprites/boxer.webp', -1)
O = S.copy()
mv = lambda P, dx, dy: [(x+dx, y+dy) for x, y in P]
GLOVES = [[(193,125),(262,122)], [(533,125),(690,112)], [(895,132),(1065,98)], [(1216,175),(1300,25)], [(1533,127),(1607,125)],
          [(1870,130),(1955,125)], [(205,600),(245,595)], [(428,615),(550,632)], [(690,680),(848,665)], [(1117,617),(1105,547)]]
# most poses share one head, moved
hair0 = [(116,46),(128,8),(175,-6),(204,-6),(212,22),(236,28),(245,38),(256,48),(262,72),(252,90),(238,84),(200,84),(182,84),(176,64),(170,86),(148,98),(126,90)]
face0 = [(187,62),(192,58),(200,60),(202,66),(208,65),(221,60),(227,50),(241,50),(243,60),(239,70),(241,80),(236,95),(225,106),(200,92),(196,81),(190,78),(187,72)]
rib0  = [(56,56),(137,49),(146,60),(141,78),(127,85),(108,136),(56,136)]
short0 = [(133,205),(118,225),(105,245),(95,261),(110,257),(122,243),(120,262),(135,265),(150,273),(163,287),(168,268),(183,287),(192,268),(215,252),(239,246),(222,238),(210,220),(205,207),(180,222),(140,212)]
SH = [(0,0),(337,0),(717,0),None,(1362,4),(1713,4),(-17,497),(266,499),None,None]
def tied(low, nape):   # same hair, but the ponytail stops above the shoulder in the crouches
    return [p for p in hair0 if p[1] < 80 or p[0] > 236] [:12] + [(200, nape), (180, nape), (176, 64), (171, low), (148, low), (126, low)]
low = {2: (88, 80), 4: (74, 75), 5: (74, 75), 7: (83, 78)}
HAIR = [mv(tied(*low[i]) if i in low else hair0,*s) if s else None for i, s in enumerate(SH)]; FACE = [mv(face0,*s) if s else None for s in SH]
HAIR[3] = [(1144,94),(1150,60),(1180,38),(1212,50),(1240,33),(1285,60),(1278,98),(1264,88),(1240,90),(1218,104),(1212,113),(1200,115),(1180,135),(1163,132),(1158,105)]
FACE[3] = [(1207,86),(1216,83),(1223,86),(1232,73),(1238,60),(1261,60),(1263,72),(1265,85),(1264,122),(1225,117),(1218,103),(1209,99)]
HAIR[8] = [(603,595),(610,545),(640,534),(660,508),(685,496),(716,503),(722,530),(738,560),(710,548),(690,560),(678,592),(667,580),(661,576),(666,600),(652,612),(638,626),(628,612),(618,602)]
FACE[8] = [(661,564),(671,560),(670,546),(668,535),(667,525),(690,521),(697,524),(700,533),(705,543),(712,556),(715,577),(690,582),(680,579),(668,578)]
HAIR[9] = [(916,616),(922,578),(942,570),(946,528),(975,520),(992,535),(985,560),(1000,575),(1008,600),(1014,612),(990,634),(960,626)]
FACE[9] = [(974,545),(985,537),(1000,536),(1020,552),(1010,575),(998,574),(985,568),(976,558)]
RIB = [rib0, mv(rib0,337,0), [(778,45),(848,50),(852,64),(864,72),(857,84),(830,95),(812,122),(778,122)],
       [(1100,112),(1160,106),(1168,116),(1172,130),(1160,150),(1152,187),(1100,187)],
       [(1428,28),(1475,31),(1496,50),(1508,62),(1500,74),(1478,77),(1455,102),(1428,102)], None,
       [(46,545),(120,541),(128,558),(122,578),(110,583),(95,627),(46,627)],
       [(336,533),(378,535),(398,552),(410,562),(411,581),(392,584),(372,581),(358,607),(332,607)],
       [(572,600),(616,596),(634,602),(637,611),(624,625),(622,667),(572,668)], None]
RIB[5] = mv(RIB[4], 351, 0)
SHORTS = [short0, mv(short0,337,0), mv(short0,715,-4), mv(short0,1073,20),
       [(1440,148),(1418,180),(1412,205),(1412,218),(1432,211),(1439,197),(1442,215),(1465,216),(1488,226),(1487,212),(1512,224),(1515,200),(1528,180),(1545,169),(1512,164),(1500,175),(1465,168)],
       [(1776,136),(1756,150),(1742,178),(1738,200),(1760,193),(1766,180),(1768,196),(1790,200),(1808,216),(1810,205),(1833,220),(1842,195),(1855,180),(1878,169),(1845,159),(1835,166),(1800,158)],
       mv(short0,-19,493),
       [(416,703),(401,715),(393,735),(380,754),(395,752),(405,742),(403,760),(425,765),(446,779),(455,758),(480,772),(484,748),(498,727),(522,716),(495,709),(482,700),(455,714),(425,708)],
       [(705,693),(698,710),(694,735),(688,758),(701,745),(705,735),(708,747),(735,745),(758,760),(760,748),(768,764),(782,742),(800,725),(818,716),(795,702),(775,683),(745,692),(715,695)],
       [(1105,549),(1130,536),(1145,523),(1147,545),(1160,562),(1150,567),(1148,597),(1120,599),(1098,597),(1100,575)]]
K3 = np.ones((3, 3), np.uint8)
grow = lambda m, n=1: cv2.dilate(m.astype(np.uint8), K3, iterations=n).astype(bool)
def big(m, least):
    n, lb, st, _ = cv2.connectedComponentsWithStats(m.astype(np.uint8), connectivity=8)
    return np.isin(lb, [i for i in range(1, n) if st[i, 4] >= least])

for k, f in enumerate(M):
    X, Y, w, h = f['x'], f['y'], f['w'], f['h']
    q = S[Y:Y+h, X:X+w]; a = q[..., 3] > 8
    bgr = q[..., :3].copy()
    hsv = cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV); H, Sa, V = [hsv[..., i].astype(int) for i in range(3)]
    A = cv2.cvtColor(bgr, cv2.COLOR_BGR2LAB)[..., 1].astype(int)
    yy, xx = np.mgrid[0:h, 0:w]
    lum = (bgr @ np.array([.114, .587, .299])) / 255.0
    rows = np.where(a.any(1))[0]; top, hgt = rows.min(), rows.max() - rows.min()
    def area(P):
        m = np.zeros((h, w), np.uint8)
        if P: cv2.fillPoly(m, [np.array([(x-X, y-Y) for x, y in P], np.int32)], 1)
        return m.astype(bool)
    out = bgr.astype(np.float32); alpha = q[..., 3].copy()
    def tone(m, stops, t=lum):
        xs = [s[0] for s in stops]
        for c in range(3): out[..., c][m] = np.interp(t, xs, [s[1][c] for s in stops])[m]

    face = area(FACE[k]) & a; headp = area(HAIR[k]) & a & ~face
    if k == 9: face |= (((xx+X-988)/9.)**2 + ((yy+Y-578)/6.)**2 < 1) & a; headp &= ~face
    red = a & ((H < 8) | (H > 168)) & (Sa > 120) & (A > 146)
    glove = np.zeros_like(a)
    for gx, gy in GLOVES[k]:
        near = (xx-(gx-X))**2 + (yy-(gy-Y))**2 < 44**2
        glove |= big(red & near & ~((face | headp) & (k != 6)), 60)
    glove = cv2.morphologyEx(glove.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)).astype(bool) & a & ~((Sa < 60) & (V > 150)) & ~(face & (k != 6))
    headp &= ~grow(glove, 1); face &= ~glove
    body_skin = (H < 16) & (V > 165) & (A > 142)
    yellow = big(a & (H >= 14) & (H < 40) & (Sa > 60) & (V > 60), 40)

    # ribbons: gone, except where the hair and its outline sit
    rib = area(RIB[k])
    gone = rib & ~grow(yellow, 2)
    alpha[gone] = 0; headp &= ~gone

    # headband on the forehead and the face paint: healed from the skin around them
    fz = grow(face, 2) & a & ~headp
    bad = fz & (((H > 23) & (H < 95) & (Sa > 40) & (V > 45)) | (red & (V > 70) & (yy+Y < min(p[1] for p in FACE[k]) + 14) & (k != 9)))
    bad = grow(bad, 2) & fz & ~((V < 55) & ~red) & ~((Sa < 45) & (V > 150)) & ~glove
    chin = a & ~headp & ~bad & (H > 33) & (H < 95) & (Sa > 60) & (V > 45) & (yy < top + hgt*.45)
    if bad.any():
        flat = fz & (H < 17) & (V > 215) & (Sa > 90) & (Sa < 165)
        base = np.median(bgr[flat], 0) if flat.sum() > 20 else np.array([112, 172, 238])
        soft = cv2.GaussianBlur(bad.astype(np.float32), (0, 0), .8)[..., None]
        soft = np.maximum(soft, bad[..., None]) * (fz & ~headp & ~((V < 55) & ~red))[..., None]
        shade = np.ones((h, w, 1), np.float32)
        out[:] = out * (1 - soft) + base * shade * soft
        # the fringe throws a thin shadow on the forehead
        under = bad & grow(headp, 2) & red; out[under] = base * np.array([.66, .74, .86])
    out[grow(chin, 1) & a & ~headp & (V > 40)] = (62, 104, 168)

    # paler skin
    sk = (a & (H < 22) & (Sa > 40) & (V > 90) & ~headp & ~red & ~glove) | bad | chin
    pale = np.clip(out * np.array([1.20, 1.07, 1.0], np.float32) + np.array([14, 8, 2], np.float32), 0, 252)
    # hair, headband and hair tie folded in. Stops are BGR.
    t = lum.copy(); t[red] = np.clip(t[red] * 1.1, .12, .5)
    dull = (Sa < 95) & (V < 80); inside = cv2.erode((headp | face).astype(np.uint8), K3, iterations=3).astype(bool)
    t[dull & inside & headp] += .13
    shorts = area(SHORTS[k]) & a & (Sa > 95) & ~glove
    sk &= ~shorts
    out[sk] = pale[sk]
    tone(headp, [(0, (6, 7, 11)), (.2, (15, 21, 34)), (.5, (28, 44, 74)), (.78, (46, 74, 118)), (1, (88, 124, 170))], t)
    # gloves: black leather, clean highlight
    piping = a & red & ~headp & ~face & ~gone & ~glove
    tone(glove | piping, [(0, (8, 8, 10)), (.18, (20, 19, 22)), (.34, (46, 43, 46)), (.48, (112, 106, 106)), (.7, (205, 200, 198)), (1, (255, 255, 255))])
    # kit: green shorts and top, white trim stays
    tone(shorts, [(0, (8, 18, 4)), (.25, (26, 56, 6)), (.5, (44, 98, 10)), (.72, (62, 134, 20)), (.85, (84, 160, 40)), (1, (150, 214, 110))])
    torso = (xx > w*0.19) & (xx < w*0.46) if k == 9 else (yy > top + hgt*0.14) & (yy < top + hgt*0.5)
    dk = a & torso & (V < 105) & (Sa < 125) & ~headp & ~face & ~glove & ~shorts & ~gone
    core = big(cv2.morphologyEx(dk.astype(np.uint8), cv2.MORPH_OPEN, np.ones((4, 4), np.uint8)).astype(bool), 40)
    tp = grow(core, 1) & a & (V < 115) & ~headp & ~glove & ~shorts
    tp = cv2.morphologyEx(tp.astype(np.uint8), cv2.MORPH_CLOSE, K3).astype(bool) & a & (V < 120)
    tone(tp, [(0, (8, 18, 4)), (.1, (22, 48, 6)), (.2, (38, 84, 10)), (.4, (74, 142, 34)), (1, (150, 214, 110))])
    n, lb, st, _ = cv2.connectedComponentsWithStats((alpha > 20).astype(np.uint8))
    for i in range(1, n):
        if st[i, 4] < 250: alpha[lb == i] = 0
    O[Y:Y+h, X:X+w, :3] = np.clip(out, 0, 255).astype(np.uint8); O[Y:Y+h, X:X+w, 3] = alpha
cv2.imwrite('game/assets/sprites/boss.webp', O, [cv2.IMWRITE_WEBP_QUALITY, 92])
