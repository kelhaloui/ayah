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
    pace,pitch='-24%','+3Hz'
    cache=work.parent/'partial'/lg
    cache.mkdir(exist_ok=True,parents=True)
    fn=cache/(kind+'-'+key+'.mp3')
    if key!='stars' and fn.is_file():return fn.read_bytes()
    for attempt in range(4):
        try:
            audio=bytearray()
            speech=edge_tts.Communicate(text,voices[lg],rate=pace,pitch=pitch,connect_timeout=12,receive_timeout=24)
            async for event in speech.stream():
                if event['type']=='audio':audio+=event['data']
            blob=await asyncio.to_thread(inspect,bytes(audio))
            if key!='stars':fn.write_bytes(blob)
            return blob
        except Exception as err:
            print(lg,key,'attempt',attempt+1,type(err).__name__,getattr(err,'status',''),str(err)[:50] if type(err)==ValueError else '')
            if attempt==3: raise RuntimeError('Failed '+lg+' '+key) from None
            await asyncio.sleep((2**attempt)*2+random.random())



tests=["شَمْسٌ","شَجَرَةٌ","عَلِمَ","عَمِلَ","فِي","نَارٌ","قَالَ","قَمَرٌ","أَنْتَ","هِيَ","قَلَمٌ","جَاءَ"]
def vocal(s):
    if s.endswith('ةٌ'):return s[:-2]+'تُنْ'
    if s.endswith('ٌ'):return s[:-1]+'ُنْ'
    if s.endswith('َ'):return s+'ا'
    if s=='فِي':return 'فِيْ'
    return s
async def test(j):
    for i,s in enumerate(tests):
        a=vocal(s)
        probe=[s+' وَاحِدٌ.',a+' وَاحِدٌ.',s+'، وَاحِدٌ.',a+'.',s+' هَذَا.'][j]
        raw=await speak('ar','trial',str(j)+'-'+str(i),probe)
        (work.parent/f'trial{j}-{i}.mp3').write_bytes(raw)
        await asyncio.sleep(.25)
async def main():
    await asyncio.gather(*(test(j) for j in [0,1,2,3,4]))
    import shutil
    if (work.parent/'partial').is_dir():shutil.rmtree(work.parent/'partial')
asyncio.run(main())
