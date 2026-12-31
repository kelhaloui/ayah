import urllib.request as req
import hashlib,json,concurrent.futures
from pathlib import Path
base='https://kelhaloui.github.io/ayah/'
import time
for attempt in range(20):
    try:
        if b'1.8.0' in req.urlopen(base+'270/?check-release='+str(attempt),timeout=8).read():break
    except OSError:pass
    time.sleep(6)
def download(relative):
    with req.urlopen(base+relative+'?v=1.8.0',timeout=15) as response:
        assert response.status==200
        return response.read()
for name,file in (('','tools/edge-output/site/index.html'),('270/','270/index.html'),('270/app.js','270/app.js'),('270/guide.html','270/guide.html')):
    data=download(name)
    assert data==Path(file).read_bytes(),name
    print('Verified',base+name,len(data))
hashes=json.loads(Path('tools/edge-output/hashes.json').read_text())
def check(name):
    data=download('words-180/'+name)
    assert hashlib.sha1(b'blob '+str(len(data)).encode()+b'\x00'+data).hexdigest()==hashes[name]
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:list(pool.map(check,['000.mp3','069.mp3','170.mp3','252.mp3','269.mp3']))
print('Verified five published MP3s including card 253')
