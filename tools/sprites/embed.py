# Writes tools/sprites/atlas.json into game/js/sprites.js (the ATLAS table). Run from the repo root.
import json,re
M=json.load(open('tools/sprites/atlas.json'))
atlas=json.dumps({k:[[f['x'],f['y'],f['w'],f['h'],f['ax'],f['ay']] for f in v] for k,v in M.items()},separators=(',',':'))
p='game/js/sprites.js';s=open(p).read()
s,n=re.subn(r'const ATLAS = \{.*?\};','const ATLAS = '+atlas+';',s,count=1,flags=re.S)
assert n==1; open(p,'w').write(s); print('atlas embedded')
