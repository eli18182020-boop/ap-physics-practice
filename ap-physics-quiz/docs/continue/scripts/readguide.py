# readguide.py UNIT : prints a unit's study guide, formula entries and one review card as plain text, to read before release
import json,re,sys
u=sys.argv[1]
f=lambda s:re.sub(r'<[^>]+>','',re.sub(r'<sub>([^<]*)</sub>',r'_\1',re.sub(r'<sup>([^<]*)</sup>',r'^\1',s)))
G=json.load(open('phys/data/guide/u%s.json'%u)); print(G['weight'],f(G['overview']))
for T in G['topics']:
    print('##',T['id'],T['name']); [print(' -',f(p)) for p in T['points']]
print('TYPES'); [print(' -',f(p)) for p in G['examTypes']]
print('TRAPS'); [print(' -',f(p)) for p in G['traps']]
print('FORMULAS')
for x in json.load(open('phys/data/formulas-u%s.json'%u)): print(x['t'],'SHEET' if x['sheet'] else '-----',x['name'],'|',f(x['f']),'|',f(x['sym'])[:120],'|',f(x['trap'])[:170])
N=json.load(open('phys/data/notes-u%s.json'%u)); print('CARDS',[n.get('topic') for n in N])
for n in N: print(n['topic'],'|',f(' // '.join(m for m in n['mustKnow'] if 'xample' in m))[:900])
