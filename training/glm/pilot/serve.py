"""Load only the promoted adapter, on serverless inference."""
from pathlib import Path
import os,requests
from training.examples.skill_to_weights.deploy_smi import _load_via_api
resource=Path('../../../.training/fw/kolmo-repair-64-4eb42faa/resource').read_text()
r=requests.get('https://api.fireworks.ai/v1/'+resource,headers={'Authorization':'Bearer '+os.environ['FIREWORKS_API_KEY']},timeout=30)
r.raise_for_status()
m=r.json()
print('Registry state',m.get('state'),m['peftDetails'].get('baseModel'),flush=True)
if m['state']!='READY' or m['name']!=resource:
    raise RuntimeError('Expected ready model')
if m['peftDetails']['baseModel']!='accounts/fireworks/models/glm-5p3-flash':
    raise RuntimeError('Wrong base model')
deployed=requests.get('https://api.fireworks.ai/v1/'+resource.split('/models/')[0]+'/deployedModels',
    headers={'Authorization':'Bearer '+os.environ['FIREWORKS_API_KEY']},timeout=30)
deployed.raise_for_status()
inventory=deployed.json()
if inventory.get('nextPageToken'): raise RuntimeError('Incomplete deployment inventory')
existing=[d for d in inventory.get('deployedModels',[]) if d.get('model')==resource]
if not existing:
    _load_via_api(resource,resource.split('/')[1],wait=True)
elif not any(d.get('state') in ('READY','DEPLOYED') and d.get('serverless') for d in existing):
    raise RuntimeError('Adapter deployment already exists. Check state before retrying.')
