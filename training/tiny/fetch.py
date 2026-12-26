import hashlib,sys,json,subprocess
from pathlib import Path
pins={
 '0.5':('HuggingFaceTB/SmolVLM-500M-Instruct','753c1752602b5e739af7a7fa6947a635051897a3'),
 '0.8':('onnx-community/Qwen3.5-0.8B-ONNX','8fe9dbe3fb39fe902e18df9be84b6a0ac77ae0f6'),
 '2':('onnx-community/Qwen3.5-2B-ONNX','315216e893038beefcc6eba41ac168913dd0d879')}
for size in sys.argv[1:]:
 name,sha=pins[size]
 items=json.loads(subprocess.check_output(['curl','-fsSL',f'https://huggingface.co/api/models/{name}/revision/{sha}?blobs=true']))['siblings']
 for item in items:
  key=item['rfilename']
  if not (key.endswith(('.json','.jinja')) or '_q4f16.onnx' in key):continue
  target=Path('.training/webtiny/models')/name/key
  target.parent.mkdir(parents=True,exist_ok=True)
  if not target.is_file():
   temp=target.with_suffix('.part')
   subprocess.run(['curl','--retry','3','-fsSL',f'https://huggingface.co/{name}/resolve/{sha}/{key}','-o',str(temp)],check=True)
   assert temp.stat().st_size==item['size']
   if 'lfs' in item:
    with temp.open('rb') as f:assert hashlib.file_digest(f,'sha256').hexdigest()==item['lfs']['sha256']
   temp.rename(target)
 print(size,'ready',flush=True)
