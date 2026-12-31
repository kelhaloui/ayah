from pathlib import Path
import hashlib, base64, re, json, subprocess
ht=Path('index.html').read_text()
script=Path('tools/legacy-190/app.js').read_text()
def patch(start,end,text):
    global ht
    p=ht.index(start);q=ht.index(end,p)
    ht=ht[:p]+text+ht[q:]
patch('/* Classic ES5 entry point','</script>',script)
ht=ht.replace('1.8.0','1.9.0')
ht=ht.replace('<script>/* Classic ES5 entry point','<script src="./phonics-190.js"></script>\n<script>/* Classic ES5 entry point',1)
ht=ht.replace('Start on the right. Choose a letter with OK.', 'Start on the right. Press OK on a letter to hear its sound.')
ht=ht.replace('<h2 id="tv-letter-name"></h2>','''<div class="sound-row"><h2 id="tv-letter-name"></h2><div class="listen-tools"><button type="button" id="tv-sound" aria-keyshortcuts="7" aria-label="Play the selected letter sound, 7"><b>7</b><span>Sound</span></button><button type="button" id="tv-name" aria-keyshortcuts="8" aria-label="Hear the letter name, 8"><b>8</b><span>Name</span></button></div></div>''')
ht=ht.replace('</style>','''
.sound-row{display:flex;gap:.35rem;justify-content:space-between;align-items:center;margin-bottom:.35rem;flex-wrap:wrap}
.sound-row h2{font-size:1rem;margin:0}
.sound-row .listen-tools button{font-size:.78rem;min-height:2rem;padding:.28rem .46rem;gap:.28rem}
.letter-tile[aria-pressed=true]{border-color:#238570}
</style>''',1)
patch('<h2>Hear the word</h2>','</section>', '''<h2>Hear each letter</h2><p>Choose <b>Help me read</b>, then press OK on any letter to hear its sound with the marks shown. Press <b>7</b> to repeat the sound or <b>8</b> to hear the letter’s name. In <b>Watch it grow</b> and step-by-step practice, automatic reading plays the letters in order and then the word.</p><p>Press <b>5</b> to hear the complete visible word. Press <b>6</b> to turn automatic reading on or off. You can still choose a sound yourself. A hidden word stays silent. These prerecorded Arabic examples use the Hamed voice from Edge TTS. Check pronunciation with a teacher.</p>''')
for tag,directive in (('style','style-src'),('script','script-src')):
    blocks=re.findall('<'+tag+'>([\\s\\S]*?)</'+tag+'>',ht)
    assert len(blocks)==(1 if tag=='style' else 4)
    digests=' '.join("'sha256-"+base64.b64encode(hashlib.sha256(x.encode('utf-8')).digest()).decode()+"'" for x in blocks)
    if tag=='script':digests="'self' "+digests
    ht=re.sub(directive+" [^;\"]+",directive+' '+digests,ht,count=1)
assert ht.count('id="tv-sound"')==1 and ht.count('id="tv-name"')==1 and ht.count('src="./phonics-190.js"')==1
assert '1.8.0' not in ht
Path('tools/legacy-190/output').mkdir(exist_ok=True)
Path('tools/legacy-190/output/index.html').write_text(ht)
print('Verified CSP and markup')
