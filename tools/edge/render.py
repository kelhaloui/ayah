from pathlib import Path
import hashlib, base64, re, json, subprocess
out=Path('tools/edge-output')
site=out/'site'
site.mkdir(exist_ok=True)
ht=Path("index.html").read_text()
data=json.loads(Path("tools/edge/parts.json").read_text())
replacement=Path('tools/edge/app70.js').read_text()
p=ht.index('/* Classic ES5 entry point');end=ht.index('</script>',p)
ht=ht[:p]+replacement+ht[end:]
ht=ht.replace('1.5.0','1.8.0')
ht=ht.replace('</style>',data['css']+'</style>')
ht=re.sub(r'(<span id="tv-kind"[^>]*>[^<]*</span>)',lambda m:m.group(0)+data['btn'],ht,count=1)
ht=ht.replace('<span id="tv-built-count"></span>','<span id="tv-built-count"></span>'+data['builder'])
ht=re.sub(r'<button id="tv-listen".*?</p>',data['settings'],ht,count=1)
ht=re.sub(r'<section class="guide-section" tabindex="0"><h2>Optional device voice.*?</section>',data['guideEn'],ht,count=1)
ht=ht.replace("worker-src 'self';", "media-src 'self'; worker-src 'self';",1)
for tag,directive in (('style','style-src'),('script','script-src')):
    blocks=re.findall('<'+tag+'>([\\s\\S]*?)</'+tag+'>',ht)
    assert len(blocks)==(1 if tag=='style' else 4)
    digests=' '.join("'sha256-"+base64.b64encode(hashlib.sha256(x.encode('utf-8')).digest()).decode()+"'" for x in blocks)
    ht=re.sub(directive+" [^;\"]+",directive+' '+digests,ht,count=1)
assert 'id="tv-say-built"' in ht and 'id="tv-say"' in ht and 'id="tv-auto-label"' in ht
assert 'Optional device voice' not in ht and 'speechSynthesis' not in ht and '1.5.0' not in ht
(site/'index.html').write_text(ht)
hashes=json.loads((out/'hashes.json').read_text())
assert len(hashes)==270
for name,digest in hashes.items():assert subprocess.check_output(['git','hash-object',str(out/'edge'/name)],text=True).strip()==digest
(site/'index.hash').write_text(subprocess.check_output(['git','hash-object',str(site/'index.html')],text=True))
print('Verified MP3 inventory and both sets of speech controls')
