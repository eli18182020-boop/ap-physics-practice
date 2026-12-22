# reviews.py RUN : every finished review of a workflow run, and what is still running
import json,sys
D='/root/.claude/projects/-home-user-storage/6bef8d80-ddef-58a9-b7da-2a5947ccf051/subagents/workflows/%s/journal.jsonl'%sys.argv[1]
lab={}
for l in open(D):
    e=json.loads(l)
    if e.get('type')=='started': lab[e['agentId']]=e['label']
    elif e.get('type')=='result':
        r=e.get('result'); n=lab.pop(e['agentId'],'?')
        if not r: print(n,'STOPPED'); continue
        if n.startswith('review'): print('==',n,'core',r.get('coreWords'),'| found',len(r['found']),'| open:',json.dumps(r['remaining'],ensure_ascii=False)[:1100]); print('   ',r['understandable'][:450])
        else: print('--',n,json.dumps(r,ensure_ascii=False)[:500])
print('running:',list(lab.values()))
