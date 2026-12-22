# waitdone.py RUN N : exits when N reviews or guides have finished in that run (or it goes quiet for 40 min), listing them
import json,sys,time,os
run,n=sys.argv[1],int(sys.argv[2])
D='/root/.claude/projects/-home-user-storage/6bef8d80-ddef-58a9-b7da-2a5947ccf051/subagents/workflows/'+run
def done():
    lab={}; out=[]
    for l in open(D+'/journal.jsonl'):
        try: e=json.loads(l)
        except ValueError: continue
        if e.get('type')=='started': lab[e['agentId']]=e.get('label','')
        elif e.get('type')=='result' and e.get('result') and lab.get(e['agentId'],'').startswith(('review','guide')): out.append(lab[e['agentId']])
    return out
while True:
    d=done()
    if len(d)>=n: print('finished:', ', '.join(d)); break
    newest=max(os.path.getmtime(os.path.join(D,f)) for f in os.listdir(D))
    if time.time()-newest>2400: print('quiet for 40 minutes; finished so far:', ', '.join(d) or 'none'); break
    time.sleep(20)
