# prints the physics of lessons so it can be checked by eye: python3 t8/readlesson.py 8.1 8.2
import json, re, sys


def f(s):
    s = re.sub(r'<sup>(.*?)</sup>', r'^\1', str(s))
    s = re.sub(r'<sub>(.*?)</sub>', r'_\1', s)
    return re.sub(r'<[^>]+>', '', s)


def first(b, *keys):
    for k in keys:
        if b.get(k):
            return f(b[k])
    return ''


for t in sys.argv[1:]:
    L = json.load(open('/tmp/claude-0/s/039514690110/scratchpad/phys/data/lessons/%s.json' % t))
    print('=====', t, f(L.get('title')))
    for i, s in enumerate(L['sections']):
        print('--- section', i + 1, f(s.get('title') or s.get('h')))
        for b in s['blocks']:
            more = ' [go deeper]' if b.get('more') else ''
            k = b['kind']
            if k == 'derive':
                print('DERIVE' + more, f(b.get('title')), '| given:', first(b, 'text', 'start', 'intro')[:240])
                for st in b['steps']:
                    print('   -', first(st, 'eq', 'math'), '|', first(st, 'why', 'text')[:260])
                print('   =>', f(b.get('result')), '| sheet', b.get('sheet'), 'work', b.get('work'), 'beyond', b.get('beyond'))
            elif k == 'equation':
                for it in b['items']:
                    print('EQUATION' + more, first(it, 'eq', 'formula'), '| sheet', it.get('sheet'), 'work', it.get('work'), '|', first(it, 'text', 'note', 'why')[:200])
            elif k == 'check':
                print('CHECK' + more, first(b, 'q', 'question', 'stem')[:300])
                print('   ', [f(c.get('text') if isinstance(c, dict) else c)[:100] for c in b.get('choices', [])], 'ans', b.get('answer', b.get('correct')))
            elif k == 'example':
                print('EXAMPLE' + more, first(b, 'q', 'problem', 'text')[:420])
                for st in b.get('steps', b.get('solution', [])):
                    print('    *', (f(st) if isinstance(st, str) else first(st, 'text', 'why') + ' ' + first(st, 'eq', 'math'))[:300])
                if b.get('answer'):
                    print('    = ', f(b['answer'])[:200])
            elif k == 'setups':
                for it in b.get('items', []):
                    print('SETUP' + more, first(it, 'q', 'text', 'problem')[:240], '=>', f(it.get('setup') or it.get('answer') or it.get('steps') or '')[:300])
            elif k in ('text', 'key', 'detail', 'watch', 'exam', 'callout', 'note', 'mistake'):
                print(k.upper() + more, (first(b, 'title') + ': ' + first(b, 'text', 'html', 'body') + ' ' + ' / '.join(f(x) for x in b.get('items', []) if isinstance(x, str)))[:700])
            elif k == 'demo':
                print('DEMO' + more, f(b.get('title')), '|', f(b.get('intro'))[:200], '| notice:', ' / '.join(f(x) for x in b.get('notice', []))[:400])
            else:
                print(k.upper() + more)
