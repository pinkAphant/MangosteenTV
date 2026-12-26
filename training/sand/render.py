"""Isolate each untrusted candidate on macOS. Never give the renderer credentials."""
import ast, json, re, shutil, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
root=Path.cwd()
run=root/'.training/sand-run'
python=root/'.training/sand/bin/python'
cw=root.parent/'CubicWave'
label=sys.argv[1]
assert label in ['base','tuned','control']
source=(cw/'tools/hf_train_sand3d_v6_rlvr.py').read_text()
worker=next(ast.literal_eval(n.value) for n in ast.parse(source).body if isinstance(n,ast.Assign) and getattr(n.targets[0],'id','')=='_BPY_REWARD_SUBPROCESS')
worker=worker.replace('s3d.export(obj, str(glb_p))','raise RuntimeError("missing KHR exporter")').replace('glb_p.unlink(missing_ok=True)','if glb_p.exists(): Path("out.glb").write_bytes(glb_p.read_bytes())')
worker=worker.replace('HAS_KHR = False','raise')
def rows(path):return [json.loads(x) for x in path.read_text().splitlines()]
data=root/'.training/sand-data'
cases=rows(data/'test.prompts.jsonl')
manifest=rows(data/'test.manifest.jsonl')
if label=='control':
    predictions=[dict(i=i,content=r['messages'][-1]['content'],finish='stop',**cases[i]) for i,r in enumerate(rows(data/'test.jsonl'))]
else: predictions=rows(run/(label+'.jsonl'))
def render(row):
    i=row['i']
    c=cases[i]
    assert row['id']==c['id'] and row['task']==c['task']
    target=run/label/c['task']/(c['id']+'.glb')
    target.parent.mkdir(exist_ok=True,parents=True)
    target.unlink(missing_ok=True)
    def fail(error):return dict(i=i,error=error)
    match=re.search(r'```(?:py(?:thon)?)?\s*\n(.*?)```',row['content'],re.S|re.I)
    code=match.group(1) if match else row['content']
    try: tree=ast.parse(code.strip())
    except SyntaxError:return fail('syntax')
    math_imports = {n.func for n in ast.walk(tree) if isinstance(n,ast.Call) and isinstance(n.func,ast.Name) and n.func.id=='__import__' and len(n.args)==1 and isinstance(n.args[0],ast.Constant) and n.args[0].value=='math' and not n.keywords}
    for n in ast.walk(tree):
        if n in math_imports:continue
        if isinstance(n,(ast.Import,ast.ImportFrom)):
            libs=[a.name for a in n.names] if isinstance(n,ast.Import) else [n.module or '']
            if any(lib.split('.')[0] not in {'sand3d','math','typing','itertools','functools','dataclasses','__future__','random','collections','bpy','mathutils'} for lib in libs):return fail('unsupported import')
        if isinstance(n,ast.Name) and n.id in {'open','exec','eval','compile','__import__','globals','locals','input','breakpoint'}:return fail('unsupported operation')
    with tempfile.TemporaryDirectory(dir='/private/tmp') as tmp:
        d=Path(tmp)
        libs=d/'tools'
        libs.mkdir()
        (d/'sand3d').mkdir()
        for name in ['verify_kit.py','anim.py','kitlib.py']:shutil.copyfile(cw/'tools'/name,libs/name)
        shutil.copyfile(cw/'sand3d/export_khr.py',d/'sand3d/export_khr.py')
        paths=[str(d),str(python.parents[1]),str(python.resolve().parents[1]),'/System','/usr/lib','/usr/share','/Library/Apple','/private/var/db/timezone','/dev']
        allow=' '.join('(subpath '+json.dumps(p)+')' for p in paths)
        profile=f'''(version 1)(deny default)(import "system.sb")
(allow process-exec (literal "{python.resolve()}"))
(allow iokit-open)(allow iokit-get-properties)(allow file-map-executable)(allow process-info*)(allow signal (target self))(allow mach-lookup)(allow sysctl-read)(allow mach-lookup)(allow file-read-metadata)
(allow file-read* {allow} (subpath "/private/preboot")(subpath "/private/var/db/dyld") (subpath "/usr/libexec") (subpath "/Library/Preferences"))(allow file-write* (subpath "{tmp}") (literal "/dev/null"))'''
        (d/'input').write_text(json.dumps([dict(code=code,dims_mm=manifest[i]['geometry']['dims_mm'],joints=manifest[i]['geometry']['joints'],prompt=c['messages'][-1]['content'].split('Repair this failed draft')[0])]))
        try:
            p=subprocess.run(['/usr/bin/sandbox-exec','-p',profile,str(python),'-IB','-c',worker,str(d/'sand3d'),'input','metrics'],cwd=d,env={'HOME':tmp,'TMPDIR':tmp,'PATH':'/usr/bin:/bin','OPENBLAS_NUM_THREADS':'1','OMP_NUM_THREADS':'1'},timeout=35,capture_output=True,text=True)
        except subprocess.TimeoutExpired:return fail('timeout')
        if not (d/'metrics').exists():return fail('worker '+str(p.returncode)+' '+p.stderr[-450:])
        m=json.loads((d/'metrics').read_text())[0]
        if m['exec_ok'] and (d/'out.glb').is_file():shutil.copyfile(d/'out.glb',target)
        return dict(i=i,**m)
if len(sys.argv)>2:predictions=predictions[:int(sys.argv[2])]
with ThreadPoolExecutor(max_workers=3) as pool:
    results=list(pool.map(render,predictions))
print(len(results),sum(bool(r.get('exec_ok')) for r in results))
print(str(results[0])[:500])
if len(results)==44:
    assert sorted(r['i'] for r in results)==list(range(44))
    (run/(label+'.metrics.json')).write_text(json.dumps(results,indent=2))
