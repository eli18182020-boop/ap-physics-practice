# sheets.py ID ... : one picture per lesson from the reviewer's whole-page shot, and every on-the-sheet tag
from PIL import Image
import os,json,re,sys
B='/tmp/claude-0/s/039514690110/scratchpad/'
for t in sys.argv[1:]:
    p=B+'t9/work/%s/review/shots/whole.png'%t
    if not os.path.exists(p): print('none',t)
    else:
        im=Image.open(p).convert('RGB'); W,H=im.size; n=4; seg=-(-H//n)
        s=Image.new('RGB',((W+12)*n,seg),(128,128,128))
        for i in range(n): s.paste(im.crop((0,i*seg,W,min(H,(i+1)*seg))),(i*(W+12),0))
        k=min(1,2000/s.width); s.resize((int(s.width*k),int(s.height*k))).save(B+'t9/eye/%s.png'%t); print(t,W,H)
    L=json.load(open(B+'phys/data/lessons/%s.json'%t))
    for sec in L['sections']:
        for b in sec['blocks']:
            for it in ([b] if b['kind']=='derive' else b.get('items',[]) if b['kind']=='equation' else []):
                print('  ','SHEET' if it.get('sheet') else 'beyond' if it.get('beyond') else '-----',re.sub(r'<[^>]+>','',it.get('result') or it.get('eq') or '')[:110])
