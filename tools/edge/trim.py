from pathlib import Path
import hashlib, base64, re, json, subprocess, imageio_ffmpeg
from array import array
out=Path('tools/edge-output')
edges=out/'edge'
words=json.loads(Path('tools/edge/text.json').read_text())
timing=json.loads((out/'timing.json').read_text())
ff=imageio_ffmpeg.get_ffmpeg_exe()
def ffmpeg(raw,args):
    return subprocess.run([ff,'-hide_banner','-v','error']+args,input=raw,stdout=subprocess.PIPE,check=True).stdout
def decode(raw):
    return array('h',ffmpeg(raw,['-f','mp3','-i','pipe:0','-f','s16le','-ac','1','pipe:1']))
def encode(pcm):
    return ffmpeg(pcm.tobytes(),['-f','s16le','-ar','24000','-ac','1','-i','pipe:0','-c:a','libmp3lame','-b:a','72k','-write_xing','0','-id3v2_version','0','-f','mp3','pipe:1'])
def extract(i):
    raw=(out/'partial'/'ar'/f'context-{i}.mp3').read_bytes()
    bounds=timing[str(i)]
    assert ' '.join(b[0] for b in bounds[:-1])==words[i][1]
    assert bounds[-1][0]=='كِتَابٌ'
    goal=bounds[-1][1]
    pcm=decode(raw)
    # Pick the quietest segment in the closure of the next consonant.
    begin=int((goal+.019)*24000)
    end=int((goal+.059)*24000)
    cut=min(range(begin,end,24),key=lambda j:sum(abs(v) for v in pcm[j-90:j+90]))
    cropped=pcm[:cut]
    for j in range(1,180):cropped[-j]=int(cropped[-j]*j/180)
    cropped.extend([0]*2400)
    clip=encode(cropped)
    assert 0.2<len(clip)/9000<4 and max(map(abs,decode(clip)))>400
    (edges/f'{i:03}.mp3').write_bytes(clip)
for i in range(270):extract(i)
print('Validated 270 cropped clips')

(out/'hashes.json').write_text(json.dumps({p.name:subprocess.check_output(['git','hash-object',str(p)],text=True).strip() for p in edges.glob('*.mp3')}))
