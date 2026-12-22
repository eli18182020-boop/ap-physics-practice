# live.py save : records the repository's files as what is live;  live.py list : files to publish, as JSON
import json,hashlib,subprocess,re,sys
R='/home/user/storage/ap-physics-quiz/'; P='/tmp/claude-0/s/039514690110/scratchpad/t8/live.json'
fs={f:hashlib.sha256(open(R+f,'rb').read()).hexdigest() for f in subprocess.check_output(['git','-C',R,'ls-files','.'],text=True).split() if not re.match(r'(tools/|docs/|examples/|data/guide/|data/(notes|formulas)-)',f) and not f.endswith('.md')}
if sys.argv[1]=='save': json.dump(fs,open(P,'w')); print(len(fs),'files recorded as live')
else:
    live=json.load(open(P)); print(json.dumps([{'as':f,'path':R+f} for f in fs if live.get(f)!=fs[f]]))
