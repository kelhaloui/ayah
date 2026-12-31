const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 try {
  const context=await browser.newContext({serviceWorkers:'block',viewport:{width:1280,height:720}});
  const p=await context.newPage();p.setDefaultTimeout(7000);
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.log('pageerror',e.message.slice(0,180))});
  p.on('console',msg=>{if(msg.type()==='error'){console.log('console',msg.text().slice(0,180));if(/security policy/i.test(msg.text()))errors.push('CSP')}});
  const real=fs.existsSync('sounds-190');
  assert(real, 'Published sound files required for the full test');
  await p.route('**/*',async route=>{
   let r=new URL(route.request().url());
   if(r.hostname!=='test.invalid')return route.abort();
   let f=r.pathname.replace(/^\/ayah\//,'');
   if(f==='')f='tools/legacy-190/output/index.html';

   if(!f||!fs.existsSync(f))return route.fulfill({status:404,body:''});
   return route.fulfill({path:f});
  });
  await p.addInitScript(()=>{
   window.started=[];window.done=[];window.played=[];
   const play=HTMLMediaElement.prototype.play;
   HTMLMediaElement.prototype.play=function(){
    const file=this.src.split('/ayah/')[1];
    window.started.push(file);
    this.addEventListener('playing',()=>window.played.push(file));
    this.addEventListener('ended',()=>window.done.push(file));
    return play.call(this)
   }
  });
  await p.goto('https://test.invalid/ayah/');
  let click=id=>p.locator('#tv-'+id).click(),key=k=>p.keyboard.press(k);
  let log=()=>p.evaluate(()=>window.started),reset=()=>p.evaluate(()=>{window.started=[];window.done=[];window.played=[]});
  let visible=id=>p.locator('#tv-'+id).isVisible();
  let waitPlay=async n=>{await p.waitForFunction(x=>window.played.length>=x,n);return p.evaluate(()=>window.played.at(-1))};
  let waitEnd=async n=>{await p.waitForFunction(x=>window.done.length>=x,n,{timeout:18000});return p.evaluate(()=>window.done)};
  let inventory=await p.evaluate(()=>window.LITTLE_AYAH_TV_DATA.words.map(w=>w.letters.map((l,i)=>[window.AyahSounds.sound(w,i),window.AyahSounds.name(w,i),window.AyahSounds.mark(w,i)])));
  assert.equal(inventory.length,70);
  assert.equal(inventory.flat().length,247);
  for(const f of inventory.flat(2)){assert.match(f,/^sounds-190\/[0-9]+\.mp3$/);if(real)assert(fs.existsSync(f),'Missing '+f)}
  const labels=await p.evaluate(()=>window.LITTLE_AYAH_TV_DATA.words.flatMap(w=>w.letters.map((l,i)=>window.AyahSounds.label(w,i))));
  assert(labels.every(label=>label.length>0));
  assert.deepEqual(labels.slice(0,3),['شَ','شَمْ','سٌ']);
  console.log('Verified 247 positions, three modes, real phonics assets',real);
  let [[a,n,e],[b,m,d],[c,o,j]]=inventory[0];
  const word='words-180/000.mp3';
  assert.equal(await waitPlay(1),word);
  await key('4');assert.equal(await waitPlay(2),a);assert(await visible('sound'));assert(await visible('name'));
  await key('8');assert.equal(await waitPlay(3),n);await key('7');assert.equal(await waitPlay(4),a);
  await key('5');assert.equal(await waitPlay(5),word);
  assert.equal(await p.locator('#tv-unit').textContent(),'شَ');
  await key('4');await reset();
  await key('9');assert.deepEqual(await waitEnd(3),[n,e,a]);assert.deepEqual(await log(),[n,e,a]);
  await reset();await key('9');await waitPlay(1);await key('8');assert.deepEqual(await waitEnd(1),[n]);assert.deepEqual(await log(),[n,n]);
  await reset();
  await key('2');assert.equal(await waitPlay(1),a);await key('5');assert.deepEqual(await log(),[a]);
  await key('2');assert.equal(await waitPlay(2),b);
  await key('2');assert.equal(await waitPlay(3),c);
  assert.deepEqual(await waitEnd(2),[c,word]);assert.deepEqual(await log(),[a,b,c,word]);
  await reset();await key('3');assert.deepEqual(await waitEnd(4),[a,b,c,word]);assert.deepEqual(await log(),[a,b,c,word]);
  await reset();await key('3');await waitPlay(1);await key('4');await p.waitForTimeout(1600);assert.deepEqual(await log(),[a]);assert(!(await visible('say-built')));
  await reset();await key('3');await waitPlay(1);await key('6');await p.waitForTimeout(3200);assert.deepEqual(await log(),[a]);assert(await visible('say-built'));
  await reset();await key('2');await key('2');await key('2');assert.deepEqual(await log(),[]);
  await p.locator('[data-letter-tile="1"]').click();assert.equal(await waitPlay(1),b);
  await click('name');assert.equal(await waitPlay(2),m);
  await click('sound');assert.equal(await waitPlay(3),b);
  await reset();assert.equal(await p.locator('#tv-unit').textContent(),'شَمْ');
  await click('mark');assert.deepEqual(await waitEnd(3),[m,d,b]);assert.deepEqual(await log(),[m,d,b]);
  await reset();await key('9');await waitPlay(1);await key('1');await p.waitForTimeout(1300);assert.deepEqual(await log(),[m]);
  await click('hide-word');await reset();await key('7');await key('8');await key('9');await key('5');await key('4');assert.deepEqual(await log(),[]);assert(await visible('word-cover'));
  await key('3');await key('4');assert.deepEqual(await log(),[]);
  await key('6');assert.equal(await waitPlay(1),a);
  await key('3');await waitPlay(2);await key('1');await p.waitForTimeout(2200);assert.deepEqual(await log(),[a,a]);
  await key('4');
  for(const [width,height] of [[1920,1080],[1280,720],[1024,576],[961,540],[850,480],[768,432],[390,844]]){
    await p.setViewportSize({width,height});let rect=await p.locator('#tv-name').boundingBox();
    let other=await p.locator('#tv-sound').boundingBox();
    const explain=await p.locator('#tv-mark').boundingBox();
    const overflow=await p.evaluate(()=>Array.from(document.querySelectorAll('.letter-tools button')).filter(b=>b.scrollWidth>b.clientWidth+1).map(b=>b.id));
    console.log('Controls box',width,rect,explain.x+explain.width,overflow);
    assert(explain.x+explain.width<=width+1);
    assert.deepEqual(overflow,[]);
    assert(rect.width>42 && rect.x>=0 && rect.x+rect.width<=width+1);
    assert(other.x+other.width<=rect.x);
  }
  assert.deepEqual(errors,[]);
  console.log('Validated controls and real MP3 audio events in Chromium, legacy 70');
  await context.close();
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
