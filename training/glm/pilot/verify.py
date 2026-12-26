"""Independent interval enumeration using integer centimeters."""
import json, itertools, hashlib
from pathlib import Path

def read(name):
    return json.loads(Path(name+'.json').read_text())
def allowed(s, rows):
    rectangles=[]
    for _, x,z,w,d in rows:
        rect=[(round(200*p-100*r),round(200*p+100*r)) for p,r in [(x,w),(z,d)]]
        if any(lo < -limit*100 or hi > limit*100 for (lo,hi),limit in zip(rect,[s['width'],s['depth']])):
            return False
        a=s['aisle']
        left,right=rect['XZ'.index(a['axis'])]
        if left<200*a['center']+100*a['width'] and right>200*a['center']-100*a['width']:
            return False
        rectangles.append(rect)
    return all(any(b+100<=c or d+100<=a for (a,b),(c,d) in zip(p,q))
               for p,q in itertools.combinations(rectangles,2))
train,test=read('train'),read('holdout')
assert len(train)==64 and len(test)==16
assert [json.loads(line)['messages'] for line in Path('train.jsonl').read_text().splitlines()]==[t['messages'] for t in train]
assert len({tuple(sorted(t['specs'])) for t in train+test})==80
assets=set().union(*(t['specs'] for t in train))
assert all(t['scene']['move'] not in assets for t in test)
for case in train+test:
    s=case['scene']
    expected=json.loads(case['messages'][1]['content'])['rows']
    i=next(i for i,r in enumerate(s['rows']) if r[0]==s['move'])
    j=1+'XZ'.index(s['axis'])
    rows=[r.copy() for r in s['rows']]
    assert allowed(s,rows)==(case['kind']=='unchanged')
    start=rows[i][j]
    for v in sorted(range(-60,61),key=lambda v:(abs(v/2-start),v)):
        rows[i][j]=v/2
        if allowed(s,rows):
            assert rows==expected
            break
    else: raise ValueError('no solution')
for name in ['train.jsonl','holdout.json','catalog.json']:
    print(hashlib.sha256(Path(name).read_bytes()).hexdigest(),name)
