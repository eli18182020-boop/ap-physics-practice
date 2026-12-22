# prints practice questions as plain text so the physics can be checked by eye
# python3 t8/readq.py 3.1 3.2 ...      or      python3 t8/readq.py frq-u3
import json, re, sys

T = '/tmp/claude-0/s/039514690110/scratchpad/t6/'


def f(s):
    s = re.sub(r'<sup>(.*?)</sup>', r'^\1', str(s))
    s = re.sub(r'<sub>(.*?)</sub>', r'_\1', s)
    s = re.sub(r'</li>|<br>|</p>', ' / ', s)
    return re.sub(r'<[^>]+>', '', s).strip()


def fig(g):
    t = g.get('type')
    if t == 'table':
        return 'TABLE ' + f(json.dumps(g.get('rows') or g, ensure_ascii=False))[:400]
    if t == 'xy':
        return 'GRAPH ' + json.dumps({k: g.get(k) for k in ('title', 'xl', 'yl', 'x', 'y', 'lines', 'series', 'points') if g.get(k) is not None}, ensure_ascii=False)[:420]
    return t.upper() + ' ' + f(g.get('caption') or g.get('alt') or '')[:260]


for a in sys.argv[1:]:
    if a.startswith('frq'):
        for q in json.load(open(T + a + '.json')):
            print('=====', q['id'], q['type'], f(q['title']), q['points'], 'points | topics', q['topics'])
            print(f(q['intro']))
            for g in q.get('figures', []):
                print('   [fig]', fig(g))
            for p in q['parts']:
                print('---', p['label'], '(%s, %s pts)' % (p['topic'], p['points']), f(p['prompt']))
                for g in p.get('figures', []):
                    print('   [fig]', fig(g))
                for r in p['rubric']:
                    print('    1pt:', f(r['criterion']))
                print('    MODEL:', f(p['model']))
                for g in p.get('modelFigures', []):
                    print('   [model fig]', fig(g))
        continue
    for q in json.load(open(T + a + '/mcq.json')):
        print('=====', q['id'], q['skill'], 'level', q['difficulty'], 'trap' if q.get('trap') else '')
        print(f(q['stem']))
        for g in q.get('figures', []):
            print('   [fig]', fig(g))
        for i, c in enumerate(q['choices']):
            print('  %s %s — %s' % ('*' if i == q['answer'] else ' ', f(c), f(q['rationales'][i])))
        print('  WHY', f(q['why']))
        print('  SOLUTION', f(q['solution']))
        print('  REMEMBER', f(q['takeaway']))
        for g in q.get('explainFigures', []):
            print('   [picture]', fig(g))
