import os,requests,json
from pathlib import Path
run=Path('.training/sand-run')
resource=(run/'resource').read_text()
base=resource.split('/models/')[0]
def get(s):
 r=requests.get('https://api.fireworks.ai/v1/'+s,headers={'Authorization':'Bearer '+os.environ['FIREWORKS_API_KEY']},timeout=30)
 if r.status_code==404:return {}
 r.raise_for_status()
 return r.json()
runs=get(base+'/trainingRuns')['trainingRuns']
latest=max([r for r in runs if r['baseModel'].endswith('/glm-5p3-flash')],key=lambda r:r['createTime'])
print({k:latest.get(k) for k in ['trainingTier','state','createTime','updateTime','loraRank']},latest.get('status',{}).get('code'))
print('model',get(resource).get('state'))
metrics=[json.loads(l) for l in (run/'train.log').read_text().splitlines() if l.startswith('{"type": "metrics"')]
if metrics:
 print({k:metrics[-1][k] for k in ['step','ce_loss','tokens_per_sec']},sum(m['batch_examples'] for m in metrics),'examples')
