const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 try{
  for(const deck of [70,270]){
   const context=await browser.newContext({serviceWorkers:'block',viewport:{width:1280,height:720}});
   const p=await context.newPage();p.setDefaultTimeout(5000);
   const errors=[];
   p.on('pageerror',e=>{errors.push(e.message);console.log('pageerror',e.message.slice(0,160))});
   p.on('console',msg=>{if(msg.type()==='error'){console.log('console',msg.text().slice(0,160));if(/security policy/i.test(msg.text()))errors.push('CSP')}});
   await p.route('**/*',async route=>{
    let r=new URL(route.request().url());
    if(r.hostname!=='test.invalid')return route.abort();
    let f=r.pathname.replace(/^\/ayah\//,'');
    if(f==='')f='tools/edge-output/site/index.html';
    if(f==='270/')f='270/index.html';
    f=f.replace(/^words-180\//,'tools/edge-output/edge/');
    if(!f||!fs.existsSync(f))return route.fulfill({status:404,body:''});
    return route.fulfill({path:f});
   });
   await p.addInitScript(()=>{
    window.started=[];window.played=[];window.finished=[];
    const play=HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play=function(){
      window.started.push(this.src.split('/').pop());
      this.addEventListener('playing',()=>window.played.push(this.src.split('/').pop()));
      this.addEventListener('ended',()=>window.finished.push('done'));
      return play.call(this)
    }
   });
   await p.goto('https://test.invalid/ayah/'+(deck===270?'270/':''));
   let click=id=>p.locator('#tv-'+id).click(),key=k=>p.keyboard.press(k);
   let log=()=>p.evaluate(()=>window.started);
   let visible=id=>p.locator('#tv-'+id).isVisible();
   let waitPlay=async n=>{await p.waitForFunction(x=>window.played.length===x,n);return p.evaluate(()=>window.played.at(-1))};
   console.log('Initial card',deck,await log());
   assert.equal(await waitPlay(1),'000.mp3');
   await p.waitForFunction(()=>window.finished.length===1);
   assert(await visible('say'));await key('2');assert.equal(await waitPlay(2),'001.mp3');
   await key('5');assert.equal(await waitPlay(3),'001.mp3');
   await key('6');await key('2');assert.equal((await log()).length,3);
   await click('say');assert.equal(await waitPlay(4),'002.mp3');
   await click('say-auto');assert.equal(await waitPlay(5),'002.mp3');
   await click('hide-word');assert(!(await visible('say')));await key('5');await key('4');
   assert.equal((await log()).length,5);assert(await visible('word-cover'));
   await key('3');assert.equal(await waitPlay(6),'002.mp3');
   await key('4');assert(await visible('say-built'));await key('4');assert(!(await visible('say-built')));
   await key('2');await key('5');assert.equal((await log()).length,6);
   await key('2');await key('2');assert.equal(await waitPlay(7),'002.mp3');
   await key('1');await key('1');assert.equal(await waitPlay(8),'001.mp3');
   await click('settings-open');await click('listen');await click('settings-back');
   await key('1');assert.equal((await log()).length,8);
   await p.reload();assert.equal((await log()).length,0);
   await click('say');assert.equal(await waitPlay(1),'000.mp3');
   if(deck===270){await click('language');assert.equal((await p.locator('#tv-say span').textContent()).trim(),'Listen')}
   for(const [width,height] of [[1920,1080],[1024,576],[390,844]]){
     await p.setViewportSize({width,height});let rect=await p.locator('#tv-say-group').boundingBox();
     console.log('Listen box',deck,width,rect);
     assert(rect.width>50 && rect.x>=0 && rect.x+rect.width<=width+1);
   }
   assert.deepEqual(errors,[]);
   console.log('Validated controls and real speech in Chromium',deck);
   await context.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
