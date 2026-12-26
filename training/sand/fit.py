"""One free serverless GLM run. No paid fallback or dedicated capacity."""
import os, hashlib, json
from pathlib import Path
os.environ.update(FIREWORKS_TRAINING_TIER='free', WANDB_MODE='disabled', TOKENIZERS_PARALLELISM='false',HF_HUB_OFFLINE='1')
import requests
from training.examples.skill_to_weights import common
from training.recipes import sft_loop
root=Path(__file__).resolve().parents[2]
run=root/'.training/sand-run'
for line in Path(__file__).with_name('frozen.sha256').read_text().splitlines():
    digest,name=line.split()
    assert hashlib.sha256((root/'.training/sand-data'/name).read_bytes()).hexdigest()==digest
data=root/'.training/sand-data/train.jsonl'
assert len(data.read_text().splitlines())==275
assert len((run/'base.scores').read_text().splitlines())==44
assert common.BASE_MODEL=='accounts/fireworks/models/glm-5p3-flash'
headers={'Authorization':'Bearer '+os.environ['FIREWORKS_API_KEY']}
api=common.API_ROOT+'/v1/'
def fetch(path):
    response=requests.get(api+path,headers=headers,timeout=30)
    response.raise_for_status()
    return response.json()
acct,=fetch('accounts')['accounts']
os.environ['FIREWORKS_ACCOUNT_ID']=acct['name'].split('/')[-1]
model='sand3d-275-'+hashlib.sha256(data.read_bytes()).hexdigest()[:10]
resource=acct['name']+'/models/'+model
r=requests.get(api+resource,headers=headers,timeout=30)
if r.status_code!=404: raise RuntimeError(f'Model check returned {r.status_code}')
common.load_tokenizer_and_renderer()
log=run/'fit'
log.mkdir()
(run/'resource').write_text(resource)
cfg=sft_loop.Config(serverless=True,training_tier='free',log_path=str(log),base_model=common.BASE_MODEL,
    tokenizer_model=common.TOKENIZER_MODEL,renderer_name=common.RENDERER_NAME,dataset=str(data),
    lora_rank=16,max_seq_len=4096,epochs=1,batch_size=5,learning_rate=1e-4,
    dcp_save_interval=5,weight_decay=0.,render_workers=1,output_model_id=model)
print('Submitting',model,cfg.training_tier,flush=True)
runtime=common.SkillRuntime()
result=sft_loop.main(cfg,runtime=runtime)
print('Completed',result,flush=True)
assert result['steps']==55
registered=fetch(resource)
assert registered['peftDetails']['baseModel']==common.BASE_MODEL
print('Registered',registered['state'],flush=True)
runtime.close()
