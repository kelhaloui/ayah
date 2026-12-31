"""Build the Little Ayah MP3 packs. Only public game lines are submitted."""
import asyncio, edge_tts, json, io, subprocess, hashlib, random
import imageio_ffmpeg
from mutagen.mp3 import MP3
from pathlib import Path
from array import array

work=Path('tools/edge-output/edge')
work.mkdir(exist_ok=True,parents=True)
src=json.loads(Path('tools/edge/text.json').read_text())
voices={'ar':'ar-SA-HamedNeural'}
ff=imageio_ffmpeg.get_ffmpeg_exe()
def inspect(raw):
    # Edge produces mono 24 kHz MP3. Trim only complete trailing silent frames.
    info=MP3(io.BytesIO(raw)).info
    assert info.channels==1 and info.sample_rate==24000 and info.bitrate==48000
    pcm=subprocess.run([ff,'-hide_banner','-v','error','-f','mp3','-i','pipe:0','-f','s16le','-ac','1','pipe:1'],input=raw,stdout=subprocess.PIPE,check=True).stdout
    samples=array('h',pcm)
    blocks=[max(map(abs,samples[i:i+576])) for i in range(0,len(samples),576)]
    active=[i for i,v in enumerate(blocks) if v>=125]
    if len(active)<5 or max(blocks)<640: raise ValueError('quiet recording')
    if len(raw)%144==0 and len(blocks)*144==len(raw):
        raw=raw[:(active[-1]+7)*144]
    if not 0.18<len(raw)/6000<13.7: raise ValueError('out of range duration '+str(len(raw)/6000))
    return raw

def settings(kind,key):
    if kind=='number':return '-15%','+4Hz'
    if kind=='coach' and key in ('yes','again','total','left','share','found','counted','got','try'):return '+1%','+14Hz'
    if kind=='coach':return '-10%','+6Hz'
    if kind=='maths':return '-12%','+5Hz'
    return '-8%','+8Hz'

async def speak(lg,kind,key,text):
    pace,pitch='-24%','+2Hz'
    cache=work.parent/'partial'/lg
    cache.mkdir(exist_ok=True,parents=True)
    fn=cache/(kind+'-'+key+'.mp3')
    if key!='stars' and fn.is_file():return fn.read_bytes()
    for attempt in range(4):
        try:
            audio=bytearray(); bounds=[]
            speech=edge_tts.Communicate(text,voices[lg],rate=pace,pitch=pitch,boundary='WordBoundary',connect_timeout=12,receive_timeout=24)
            async for event in speech.stream():
                if event['type']=='audio':audio+=event['data']
                if event['type']=='WordBoundary':bounds.append((event['text'],event['offset']/1e7,event['duration']/1e7))
            blob=await asyncio.to_thread(inspect,bytes(audio))
            if key!='stars':
                fn.write_bytes(blob)
                fn.with_suffix('.json').write_text(json.dumps(bounds))
            return blob
        except Exception as err:
            print(lg,key,'attempt',attempt+1,type(err).__name__,getattr(err,'status',''),str(err)[:50] if type(err)==ValueError else '')
            if attempt==3: raise RuntimeError('Failed '+lg+' '+key) from None
            await asyncio.sleep((2**attempt)*2+random.random())



async def runner(orders):
    for i,(word_id,spelling) in orders:
        await speak('ar','context',str(i),spelling+' كِتَابٌ.')
        if i%25==0:print('Rendered',i,word_id)
        await asyncio.sleep(.3)
async def main():
    assert len(src)==270
    todo=list(enumerate(src))
    await asyncio.gather(*(runner(todo[i::3]) for i in range(3)))
    observations={}
    for i,_ in todo:
        from_path=work.parent/'partial'/'ar'/f'context-{i}.json'
        observations[i]=json.loads(from_path.read_text())
    (work.parent/'timing.json').write_text(json.dumps(observations))
    print('Timing count',len(observations))
asyncio.run(main())
