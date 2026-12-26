"""Read-only continuation audit. Never submit a job or send an inference request."""
import hashlib, json, os
from pathlib import Path
import requests

fw = Path('../../../.training/fw')
for line in Path('frozen.sha256').read_text().splitlines():
    expected, name = line.split()
    assert hashlib.sha256(Path(name).read_bytes()).hexdigest() == expected
root = fw / ('kolmo-repair-64-' + hashlib.sha256(Path('train.jsonl').read_bytes()).hexdigest()[:8])
resource = (root/'resource').read_text().strip()
account = resource.split('/models/')[0]
session = requests.Session()
session.headers['Authorization'] = 'Bearer ' + os.environ['FIREWORKS_API_KEY']

def get(name, optional=False):
    response = session.get('https://api.fireworks.ai/v1/'+name,timeout=30)
    if optional and response.status_code == 404:
        return None
    response.raise_for_status()
    return response.json()

def metrics(name):
    rows = [json.loads(s) for s in (fw/name).read_text().splitlines() if s.startswith('{"type": "metrics"')]
    assert [r['step'] for r in rows] == list(range(rows[0]['step'], rows[-1]['step']+1))
    return {r['step']:r for r in rows}

old, new = metrics('run.log'), metrics('continuation.log')
assert list(old)==list(range(1,32)) and min(new)==17
common = sorted(old.keys() & new.keys())
assert all(old[i]['total_tokens']==new[i]['total_tokens'] and old[i]['batch_examples']==new[i]['batch_examples']==4 for i in common)
registry = get(resource, True)
runs = get(account+'/trainingRuns')
assert not runs.get('nextPageToken')
cursors = json.loads((root/'resume-step-16/dataloader.json').read_text())['checkpoints']
info = []
for ref, state in cursors.items():
    owner, uid, label = ref.split('/')
    assert 'accounts/'+owner==account
    run, = [r for r in runs['trainingRuns'] if r['name']==account+'/trainingRuns/'+uid]
    assert run['trainingTier']=='free' and run['loraRank']==16 and run['baseModel']=='accounts/fireworks/models/glm-5p3-flash'
    checkpoints = get(account+'/trainingSessions/'+run['sourceTrainingSessionId']+'/checkpoints')
    matching = [c for c in checkpoints['trainingSessionCheckpoints'] if c['checkpointName']==uid+'-'+label]
    assert state['cursor_state']['data_consumed']==4*state['step']
    info.append(dict(step=state['step'],rows=4*state['step'],tier=run['trainingTier'],state=run['state'],
        durable=any(a['availabilityClass']=='MANAGED_DURABLE' for c in matching for a in c['availability'])))
ready = bool(registry and registry['name']==resource and registry['state']=='READY'
    and registry['peftDetails']['baseModel']=='accounts/fireworks/models/glm-5p3-flash')
print(json.dumps(dict(originalSteps=len(old),resumedSteps=[min(new),max(new)],replayed=len(common),
    maxLossDifference=max(abs(old[i]['ce_loss']-new[i]['ce_loss']) for i in common),
    checkpoints=info,modelReady=ready),indent=2))
if not ready or max(new)!=48:
    raise SystemExit(1)
