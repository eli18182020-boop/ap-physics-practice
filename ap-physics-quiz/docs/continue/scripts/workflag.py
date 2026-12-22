# workflag.py : marks derivation results that are special cases ("work": true) so the site says "work it out", not "know it"
import json,re,sys
W={'1.3':['plot d against t2'],'1.5':['t = √(2h/g),','ttop = vy0/g'],'2.2':['slanted pull up'],'2.3':['|aA|/|aB|','Fc = m2F'],'2.5':['a = g sin θ','FN = m(g + a)','a = (m2 − m1)g'],
 '2.6':['FN = m(g + a)'],'2.7':['μs = tan θmax'],'2.8':['Δx = mg/k'],'2.9':['v = √(gr)'],'3.4':['v = √(2gh)'],'4.4':['K/K0'],'5.6':['a = mg/(m + I/r2)']}
f=lambda s:re.sub(r'<[^>]+>','',str(s))
D='phys/data/lessons/'
for id,keys in W.items():
    raw=open(D+id+'.json',encoding='utf-8').read(); L=json.loads(raw); hit=[]
    for s in L['sections']:
        for b in s['blocks']:
            if b.get('result') and b.get('sheet') is False and not b.get('beyond') and not b.get('more') and any(k in f(b['result']) for k in keys):
                b['work']=True; hit.append(f(b['result'])[:50])
    forms=[dict(indent=i,ensure_ascii=False,separators=sp) for i in (None,1,2) for sp in ((',',':'),(', ',': '),(',',': '))]
    fm=[k for k in forms if json.dumps(json.loads(raw),**k)==raw.rstrip('\n')]
    assert len(hit)==len(keys),(id,hit)
    print(id,hit,'same formatting' if fm else 'REFORMATS')
    if fm or '--force' in sys.argv: open(D+id+'.json','w',encoding='utf-8').write(json.dumps(L,**(fm[0] if fm else dict(indent=1,ensure_ascii=False)))+('\n' if raw.endswith('\n') else ''))
