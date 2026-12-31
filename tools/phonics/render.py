"""Make the shared Flashcards letter sounds. Only fixed pronunciation examples go to Edge TTS."""
import asyncio, edge_tts, json, io, subprocess, hashlib, random
import imageio_ffmpeg
from mutagen.mp3 import MP3
from pathlib import Path
from array import array

work=Path('sounds-190')
work.mkdir(exist_ok=True,parents=True)
import urllib.request,base64,re,concurrent.futures
items=json.loads(Path('tools/phonics/clips.json').read_text())
origin='https://raw.githubusercontent.com/kelhaloui/kelhaloui.github.io/af862e88a6be64cb3a44fcb5030197a150995d0b/read/audio/'
def read(p):
    with urllib.request.urlopen(origin+p,timeout=40) as f:return f.read()
embedded={}
if any(x['src']=='embedded' and not (work/f'{i:03}.mp3').exists() for i,x in enumerate(items)):
    for key in ['names','short','long']:
        js=read(key+'.js').decode()
        embedded.update(json.loads(js[js.index('{},')+3:js.rindex('}')+1]))
def copy(pair):
    i,row=pair
    out=work/f'{i:03}.mp3'
    if out.exists():return
    if row['src']=='embedded':out.write_bytes(base64.b64decode(embedded[row['key']]))
    elif row['src']=='edge':out.write_bytes(read('edge/'+row['srcId']+'.mp3'))
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:list(pool.map(copy,enumerate(items)))
src={f'{i:03}':dict(kind=x['src'],redo='speech' in x,slow=x.get('slow'),text=x.get('speech',x['key'])+(' أَوَّلًا.' if x['src']=='sound' else '.')) for i,x in enumerate(items) if x['src'] not in ('embedded','edge')}
voices={'ar':'ar-SA-HamedNeural','en':'en-GB-SoniaNeural','fr':'fr-FR-DeniseNeural'}
ff=imageio_ffmpeg.get_ffmpeg_exe()
def inspect(raw):
    # Edge produces mono 24 kHz MP3. Trim only complete trailing silent frames.
    info=MP3(io.BytesIO(raw)).info
    assert info.channels==1 and info.sample_rate==24000 and info.bitrate==48000
    pcm=subprocess.run([ff,'-hide_banner','-v','error','-f','mp3','-i','pipe:0','-f','s16le','-ac','1','pipe:1'],input=raw,stdout=subprocess.PIPE,check=True).stdout
    samples=array('h',pcm)
    blocks=[max(map(abs,samples[i:i+576])) for i in range(0,len(samples),576)]
    active=[i for i,v in enumerate(blocks) if v>=125]
    if len(active)<3 or max(blocks)<370: raise ValueError('quiet recording')
    if len(raw)%144==0 and len(blocks)*144==len(raw):
        raw=raw[:(active[-1]+7)*144]
    if not 0.18<len(raw)/6000<26: raise ValueError('out of range duration '+str(len(raw)/6000))
    return raw


async def render(key,line):
    raw=line['text']
    kind=line['kind']
    out=work/(key+'.mp3')
    if out.exists() and not line.get('redo'):return True
    for attempt in range(4):
        try:
            data=bytearray()
            marks=[]
            stream=edge_tts.Communicate(raw,'ar-SA-HamedNeural',rate='-39%' if line['slow'] else '-20%' if kind=='sound' else '-14%',pitch='+2Hz',boundary='WordBoundary',connect_timeout=14,receive_timeout=25)
            async for event in stream.stream():
                if event['type']=='audio':data+=event['data']
                else:marks.append(event)
            audio=await asyncio.to_thread(inspect,bytes(data))
            if kind!='sound':
                out.write_bytes(audio)
                return True
            if len(marks)!=2:
                print('Boundary issue',key,len(marks))
                return False
            cutoff=marks[1]['offset']/1e7
            if not 0.2<cutoff<len(audio)/6000: return False
            at=cutoff+.052
            af='atrim=end=%.6f,afade=t=out:st=%.6f:d=.023,apad=pad_dur=.146' % (at,at-.023)
            af=af.replace('=.','=0.')
            ret=subprocess.run([ff,'-hide_banner','-v','error','-f','mp3','-i','pipe:0','-af',af,'-c:a','libmp3lame','-b:a','48k','-write_xing','0','-id3v2_version','0','-f','mp3','pipe:1'],input=audio,stdout=subprocess.PIPE,check=True)
            revised=inspect(ret.stdout)
            out.write_bytes(revised)
            return True
        except subprocess.CalledProcessError:raise
        except Exception as err:
            print(key,'attempt',attempt+1,type(err).__name__,getattr(err,'status',''),str(err)[:45] if type(err)==ValueError else '')
            if attempt<3:await asyncio.sleep(3*(2**attempt)+random.random())
    return False

async def main():
    queue=asyncio.Queue()
    for label,row in src.items():queue.put_nowait((label,row))
    failures=[]
    async def worker():
        while not queue.empty():
            key,line=queue.get_nowait()
            if not await render(key,line):failures.append(key)
            if int(key)%50==0:print('Reached',key,flush=True)
            await asyncio.sleep(.25+random.random()*.14)
    await asyncio.gather(*(worker() for _ in range(4)))
    print('Total',len(src),'failed',failures)
    if failures:raise RuntimeError('Inspect failed prompts')
asyncio.run(main())

for i,row in enumerate(items):
    path=work/f'{i:03}.mp3'
    data=path.read_bytes()
    proc=subprocess.run([ff,'-v','error','-i',str(path),'-f','s16le','-ac','1','-ar','24000','pipe:1'],stdout=subprocess.PIPE,check=True)
    samples=array('h',proc.stdout)
    assert len(samples)>3600 and max(map(abs,samples))>=360,(i,row)
print('Decoded',len(items),'individual sounds, names and marks')
