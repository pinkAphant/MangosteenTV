import os, json, hashlib
from pathlib import Path
os.environ.update(FIREWORKS_TRAINING_TIER='free',WANDB_MODE='disabled',TOKENIZERS_PARALLELISM='false')
import requests
from training.examples.skill_to_weights import common
from training.recipes import sft_loop
for line in Path('frozen.sha256').read_text().splitlines():
    digest,name=line.split()
    assert hashlib.sha256(Path(name).read_bytes()).hexdigest()==digest
data=Path('train.jsonl').resolve()
assert len(data.read_text().splitlines())==64
headers={'Authorization':'Bearer '+os.environ['FIREWORKS_API_KEY']}
acct,=requests.get(common.API_ROOT+'/v1/accounts',headers=headers,timeout=30).json()['accounts']
os.environ['FIREWORKS_ACCOUNT_ID']=acct['name'].split('/')[-1]
model='kolmo-repair-64-'+hashlib.sha256(data.read_bytes()).hexdigest()[:8]
resource=acct['name']+'/models/'+model
run=Path('../../../.training/fw')/model
import sys, shutil
resume = sys.argv[1:] == ['--resume']
if not resume and (run.exists() or sys.argv[1:]):
    raise SystemExit("Existing pilot or unknown arguments. Refusing a fresh submission.")
r=requests.get(common.API_ROOT+'/v1/'+resource,headers=headers,timeout=30)
if r.status_code!=404: raise RuntimeError(f'Model check returned {r.status_code}, stopping before training')
checkpoint=None
if resume:
    if (run/'resource').read_text()!=resource: raise RuntimeError('Account mismatch')
    cursor=json.loads((run/'dataloader.json').read_text())['checkpoints']
    checkpoint=max(cursor,key=lambda k:cursor[k]['step'])
    account,source,label=checkpoint.split('/')
    state=cursor[checkpoint]
    if account!=os.environ['FIREWORKS_ACCOUNT_ID'] or state['cursor_state']['data_consumed']!=4*state['step']:
        raise RuntimeError('Invalid recovery cursor')
    def fetch(path):
        result=requests.get(common.API_ROOT+'/v1/'+acct['name']+'/'+path,headers=headers,timeout=30)
        result.raise_for_status()
        return result.json()
    runs=fetch('trainingRuns')
    if runs.get('nextPageToken'): raise RuntimeError('Incomplete inventory')
    original,=[x for x in runs['trainingRuns'] if x['name'].endswith('/'+source)]
    if original['trainingTier']!='free' or original['baseModel']!=common.BASE_MODEL or original['loraRank']!=16:
        raise RuntimeError('Mismatched training configuration')
    if any(x['baseModel']==common.BASE_MODEL and x['createTime']>original['createTime'] for x in runs['trainingRuns']):
        raise RuntimeError('Newer run exists. Reconcile before retrying.')
    checks=fetch('trainingSessions/'+original['sourceTrainingSessionId']+'/checkpoints')['trainingSessionCheckpoints']
    if not any(x['checkpointName']==source+'-'+label and x['checkpointType']=='CHECKPOINT_TYPE_TRAINING_LORA'
               and any(a['availabilityClass']=='MANAGED_DURABLE' for a in x['availability']) for x in checks):
        raise RuntimeError('Missing durable optimizer checkpoint')
    parent=run
    run=parent/('resume-'+label)
    run.mkdir()
    shutil.copy2(parent/'dataloader.json',run)
else:
    run.mkdir()
(run/'resource').write_text(resource)
common.load_tokenizer_and_renderer()
cfg=sft_loop.Config(serverless=True,strict_resume=resume,init_from_checkpoint=checkpoint,training_tier='free',log_path=str(run.resolve()),
    base_model=common.BASE_MODEL, tokenizer_model=common.TOKENIZER_MODEL,
    renderer_name=common.RENDERER_NAME,dataset=str(data),lora_rank=16,
    max_seq_len=2048,epochs=3,batch_size=4,learning_rate=1e-4,
    weight_decay=0.,render_workers=1,output_model_id=model)
print('Submitting',model,cfg.training_tier,flush=True)
runtime=common.SkillRuntime()
try:
    print(sft_loop.main(cfg,runtime=runtime))
finally:
    runtime.close()
