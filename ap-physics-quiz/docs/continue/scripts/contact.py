# one picture of all drawings of a topic's questions: python3 t8/contact.py 3.1 ...   ->  t9/eye/q3.1.png
import sys, glob
from PIL import Image
S = '/tmp/claude-0/s/039514690110/scratchpad/'
for t in sys.argv[1:]:
    ims = [Image.open(p).convert('RGB') for p in sorted(glob.glob(S + 't6/%s/view/*.png' % t)) if 'dark' not in p and 'sheet' not in p]
    cols = 3; w = max(i.width for i in ims); sc = min(1, 660 / w)
    ims = [i.resize((int(i.width * sc), int(i.height * sc))) for i in ims]
    h = [0] * cols; pos = []
    for i in ims:
        c = h.index(min(h)); pos.append((c, h[c])); h[c] += i.height + 8
    W = int(w * sc) + 8
    out = Image.new('RGB', (W * cols, max(h)), (120, 120, 120))
    for i, (c, y) in zip(ims, pos): out.paste(i, (c * W, y))
    out.save(S + 't9/eye/q%s.png' % t); print(t, len(ims), out.size)
