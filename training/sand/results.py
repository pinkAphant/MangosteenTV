"""Pair by immutable test index. Compute both geometric and diagnostic results."""
import csv, hashlib, json, random, statistics as stats
from pathlib import Path
root=Path('.training/sand-run')
data=Path('.training/sand-data')
def lines(f):return [json.loads(x) for x in f.read_text().splitlines()]
cases=lines(data/'test.prompts.jsonl')
manifest=lines(data/'test.manifest.jsonl')
digest=hashlib.sha256((data/'test.prompts.jsonl').read_bytes()).hexdigest()
paired=[dict(id=c['id'],task=c['task'],category=m['category']) for c,m in zip(cases,manifest,strict=True)]
settings=None
report={}
def money(row):
    u=row['usage']
    cached=(u.get('prompt_tokens_details') or {}).get('cached_tokens',0)
    return ((u['prompt_tokens']-cached)*.15+cached*.03+u['completion_tokens']*.50)/1e6
def describe(rows,label):
    return dict(n=len(rows),exported=sum(p[label+'_exported'] for p in rows),passed=sum(p[label+'_pass'] for p in rows),clean=sum(p[label+'_clean'] for p in rows),mean=stats.mean(p[label+'_dice'] for p in rows),median_ms=stats.median(p[label+'_ms'] for p in rows),estimated_usd=sum(p[label+'_usd'] for p in rows))
groups={'all':paired,**{task:[r for r in paired if r['task']==task] for task in ['build','repair']}}
for label in ['base','tuned']:
    if not (root/(label+'.scores')).exists():continue
    calls=sorted(lines(root/(label+'.jsonl')),key=lambda x:x['i'])
    metrics=sorted(json.loads((root/(label+'.metrics.json')).read_text()),key=lambda x:x['i'])
    scores=lines(root/(label+'.scores'))
    for i,(row,call,metric,score) in enumerate(zip(paired,calls,metrics,scores,strict=True)):
        assert i==call['i']==metric['i'] and call['hash']==digest
        assert call['id']==row['id']==score['id'] and call['task']==row['task']==score['task']
        if settings is None:settings=call['settings']
        assert call['settings']==settings
        issues=metric.get('problems',[])
        passed='error' not in score
        values=dict(exported=bool(metric.get('exec_ok')),dice=score['score'],clean=passed and not issues and metric['island_count']==1 and metric['stated_opening_clear'] is not False and sorted(metric['joints'])==sorted(manifest[i]['geometry']['joints']),ms=call['ms'],usd=money(call),input=call['usage']['prompt_tokens'],output=call['usage']['completion_tokens'],finish=call['finish'],reason=metric.get('error') or (' | '.join(issues) if issues else score.get('error','')))
        values['pass']=passed
        row.update({label+'_'+k:v for k,v in values.items()})
    report[label]={name:describe(group,label) for name,group in groups.items()}
    report[label]['model']=calls[0]['model']
    for field in ['input','output']:report[label][field]=sum(p[label+'_'+field] for p in paired)
if 'tuned' in report:
    report['paired']={}
    for name,rows in groups.items():
        by_id={}
        for r in rows:
            r['delta']=r['tuned_dice']-r['base_dice']
            by_id.setdefault(r['id'],[]).append(r['delta'])
        rng=random.Random(47)
        clusters=list(by_id.values())
        means=sorted(sum(map(sum,draw))/sum(map(len,draw)) for draw in (rng.choices(clusters,k=len(clusters)) for _ in range(10000)))
        report['paired'][name]=dict(higher=sum(r['delta']>0 for r in rows),lower=sum(r['delta']<0 for r in rows),tied=sum(r['delta']==0 for r in rows),delta=stats.mean(r['delta'] for r in rows),cluster_interval=[means[249],means[9749]])
report['settings']=settings
print(json.dumps(report,indent=2))
(root/'summary.json').write_text(json.dumps(report,indent=2)+'\n')
with (root/'paired.csv').open('w',newline='') as f:
    w=csv.DictWriter(f,fieldnames=paired[0].keys())
    w.writeheader()
    w.writerows(paired)
