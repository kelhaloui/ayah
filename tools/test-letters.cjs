const {chromium}=require('playwright-core'), assert=require('node:assert/strict'), fs=require('fs');
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 try{
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,95))});
 await page.route('https://game.test/**',route=>{
    let path=new URL(route.request().url()).pathname.slice(1);
    if(path.endsWith('/'))path+='index.html';
    if(!fs.existsSync(path)){errors.push(path);return route.fulfill({status:404})}
    return route.fulfill({path});
 });
 await page.addInitScript(()=>{
    window.events=[];window.tracked=new Set();window.bad=[];
    const play=HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play=function(){
      tracked.add(this);
      this.addEventListener('playing',()=>{
        if([...tracked].filter(a=>!a.paused&&!a.ended).length>1)bad.push('overlap');
        events.push(new URL(this.currentSrc).pathname.slice(1))
      });
      if(window.rejectPlay)return Promise.reject(Error('TV playback blocked'));
      return play.call(this);
    };
    window.fallback=0;
    let start=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args){fallback++;return start.apply(this,args)};
 });
 const tap=key=>page.keyboard.press(String(key)),click=id=>page.locator('#'+id).click({timeout:2500}),log=()=>page.evaluate(()=>events.slice()),clear=()=>page.evaluate(()=>{events.length=0});
 const heard=n=>page.waitForFunction(n=>events.length>=n,n,{timeout:12000});
 await page.goto('https://game.test/270/');await page.evaluate(()=>document.fonts.ready);
 await heard(1);assert.deepEqual(await log(),['words-190/000.mp3']);
 await clear();await tap(4);await heard(1);
 const paths=await page.evaluate(()=>{let w=LITTLE_AYAH_TV_DATA.words[0];return w.letters.map((l,i)=>['name','mark','sound'].map(k=>AyahSounds[k](w,i)))});
 assert.deepEqual(await log(),[paths[0][2]]);
 const tile=i=>page.locator('[data-letter-tile="'+i+'"]').click({timeout:2500});
 await clear();await tile(1);await heard(1);assert.equal(await page.locator('#tv-unit').textContent(),'شَمْ');assert.deepEqual(await log(),[paths[1][2]]);
 await clear();await tap(9);await heard(3);assert.deepEqual(await log(),paths[1]);
 await clear();await tap(8);await heard(1);await tap(7);await heard(2);assert.deepEqual(await log(),[paths[1][0],paths[1][2]]);
 await clear();await tap(3);await heard(4);assert.deepEqual(await log(),[...paths.map(p=>p[2]),'words-190/000.mp3']);
 await clear();await tap(2);await heard(1);await tap(2);await heard(2);await tap(2);await heard(4);assert.deepEqual(await log(),[...paths.map(p=>p[2]),'words-190/000.mp3']);
 await tap(6);await clear();await tap(3);await page.waitForTimeout(3200);assert.deepEqual(await log(),[]);
 await tile(2);await heard(1);assert.deepEqual(await log(),[paths[2][2]]);
 await clear();await tap(9);await heard(1);await tap(1);await page.waitForTimeout(1800);assert.equal((await log()).length,1);
 await clear();await click('tv-hide-word');for(let k of [4,5,7,8,9])await tap(k);await page.waitForTimeout(160);assert.deepEqual(await log(),[]);
 await tap(3);await tap(4);await page.evaluate(()=>{rejectPlay=true});await tap(9);
 await page.waitForFunction(()=>fallback===3,null,{timeout:7500});await page.evaluate(()=>{rejectPlay=false});
 console.log('PASS real audio on select, 7/8/9, autoplay sequence, hidden words, mute, word after final letter, no stale audio, Web Audio recovery');
 const decoded=await page.evaluate(async()=>{
    const ctx=new AudioContext(), seen=new Set(),clips=[],words=LITTLE_AYAH_TV_DATA.words;
    for(let w of words)w.letters.forEach((l,i)=>['sound','name','mark'].forEach(k=>seen.add(AyahSounds[k](w,i))));
    const a=Array.from(seen);
    async function worker(){
     while(a.length){
       const path=a.pop();let buf=await (await fetch('../'+path)).arrayBuffer();
       const r=await ctx.decodeAudioData(buf);
       if(r.duration<.14||!r.getChannelData(0).some(v=>Math.abs(v)>.01))throw Error(path);
       clips.push(path)
     }
    }
    await Promise.all([worker(),worker(),worker(),worker()]);return clips.length
 });
 console.log('Chrome decoded',decoded);assert.equal(decoded,304);
 for(let width of [1280,1920,900,390]){
   await page.setViewportSize({width,height:width===390?844:Math.round(width*9/16)});
   for(let lang of ['ar','en']){
    if(await page.locator('html').getAttribute('lang')!==lang)await click('tv-language');
    const result=await page.evaluate(()=>{
      const ids=['tv-phon-name','tv-phon-sound','tv-phon-explain','tv-unit'];
      let bad=ids.filter(id=>{let r=document.getElementById(id).getBoundingClientRect();return !r.width||r.x<-1||r.right>innerWidth+1||(innerWidth>=1200&&r.bottom>innerHeight)});
      return [bad,document.documentElement.scrollWidth,Math.round(document.getElementById('tv-phon-sound').getBoundingClientRect().bottom)]
    });
    console.log('layout',width,lang,result);assert.equal(result[0].length,0);assert.ok(result[1]<=width+1)
   }
 }
 assert.deepEqual(await page.evaluate(()=>bad),[]);assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
