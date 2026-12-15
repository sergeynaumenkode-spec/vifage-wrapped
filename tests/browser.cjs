// Optional: install Playwright separately, then run node tests/browser.cjs.
// The unit/integration suite and offline demo build require no npm dependencies.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {join,resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const {once}=require('node:events');
const {readFile,mkdir}=require('node:fs/promises');

// Local integration only. Intercept the SDK URL with a synthetic launch so no
// request goes to Telegram. Never use a real launch string in a test.
async function telegramCheck(browser) {
  const {createTelegramApp}=await import('../examples/telegram/server.js');
  const {createHmac}=require('node:crypto');
  const token='local-simulation-only';
  const calls=[];
  const server=createTelegramApp({
    botToken:token,
    loadRecap:async user=>{
      calls.push(user);
      return {version:1,period:{start:'2026-03-01',end:'2026-03-31'},activeDays:3,name:'private'};
    }
  });
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  const base='http://127.0.0.1:'+server.address().port;
  const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
  page.setDefaultTimeout(5000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  let launch='';
  await page.route('**/*',route=>{
    const url=route.request().url();
    if(url.startsWith(base+'/')) return route.continue();
    if(url.startsWith('https://telegram.org/js/telegram-web-app.js')) {
      const body='window.Telegram={WebApp:{ready(){},close(){},initData:'+JSON.stringify(launch)+'}};';
      return route.fulfill({contentType:'text/javascript',body});
    }
    return route.abort();
  });
  try {
    await page.goto(base);
    assert.ok((await page.locator('#viewer p').textContent()).includes('ботом'));
    launch='malformed';
    await page.reload();
    await page.locator('[role=alert]').waitFor();
    assert.deepEqual(calls,[]);
    const query=new URLSearchParams({auth_date:String(Math.floor(Date.now()/1000)),user:'{"id":321}'});
    const message=[...query].map(pair=>pair.join('=')).sort().join('\n');
    const key=createHmac('sha256','WebAppData').update(token).digest();
    query.set('hash',createHmac('sha256',key).update(message).digest('hex'));
    launch=query.toString();
    await page.reload();
    await page.locator('.wrap').waitFor();
    assert.deepEqual(calls,['321']);
    assert.equal(await page.locator('.made').textContent(),'Твой год');
    await page.locator('.primary').click();
    assert.equal(await page.locator('.wrap').getAttribute('data-page'),'calendar');
    assert.deepEqual(errors,[]);
    console.log('Telegram client simulation passed: outside Telegram, invalid launch and signed test owner.');
  } finally {await page.close();server.close();}
}

async function run(browser, screenshotDirectory) {
  const {previewServer}=await import('../tools/server.js');
  const server=previewServer();
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  const base='http://127.0.0.1:'+server.address().port;
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'});
  page.setDefaultTimeout(5000);
  const errors=[], external=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',req=>{
    if(![base+'/', 'file:', 'blob:'].some(prefix=>req.url().startsWith(prefix))) external.push(req.url());
  });
  const get=selector=>page.locator(selector);
  const scene=()=>get('.wrap').getAttribute('data-page');
  const snap=async name=>{
    if(screenshotDirectory) {
      await mkdir(screenshotDirectory,{recursive:true});
      await page.screenshot({path:join(screenshotDirectory,name+'.png')});
    }
  };
  try {
    await page.goto(base+'/');
    await get('.wrap').waitFor();
    assert.equal(await get('.wrap').getAttribute('data-reduced'),'true');
    assert.equal(await get('.progress span').count(),9);
    await get('.art').first().click();
    assert.equal(await get('.art canvas').first().evaluate(e=>e.style.getPropertyValue('--turn')),'60deg');
    await page.reload();
    await get('.wrap').waitFor();
    for (const [width,height] of [[320,568],[375,667],[390,844],[768,1024],[1366,840]]) {
      await page.setViewportSize({width,height});
      for(let n=0;n<9;n++) {
        const measured=await get('main').evaluate(el=>({x:el.scrollWidth-el.clientWidth,y:el.scrollHeight-el.clientHeight}));
        assert.ok(measured.x<=1,'Horizontal overflow: '+width+' chapter '+n+' Δ'+measured.x);
        if(width===390) {
          assert.equal(measured.y,0,'Unexpected scroll: '+n);
          await snap('phone-'+n);
          if(n===4 || n===5) {
            const initial=await get('.card').getAttribute('data-side');
            await get('.card').click();
            assert.notEqual(await get('.card').getAttribute('data-side'),initial);
            await snap('phone-'+n+'-flip');
            if(n===4) {
              await get('.subnav .round').last().click();
              assert.match(await get('.cardNote').textContent(),/2 \/ 3/);
            }
          }
        }
        if(width===1366 && n===0) await snap('desktop');
        await get('.primary').click();
      }
      assert.equal(await scene(),'cover');
    }
    await page.setViewportSize({width:390,height:844});
    await get('.tools button').first().click();
    assert.equal(await get('.menu button').count(),11);
    await get('.menu [aria-label="Открыть: Активность"]').click();
    assert.equal(await scene(),'calendar');
    await get('.bar').first().click();
    assert.match(await get('.monthName').textContent(),/январь/i);
    assert.equal(await get('.daysGrid .yes').count(),8);
    await page.keyboard.press('ArrowRight');
    assert.equal(await scene(),'streak');
    await page.keyboard.press('End');
    assert.equal(await scene(),'final');
    const pending=page.waitForEvent('download');
    await get('.save').click();
    const download=await pending;
    const png=await readFile(await download.path());
    assert.equal(png.readUInt32BE(16),1080);
    assert.equal(png.readUInt32BE(20),1350);
    if(screenshotDirectory) await download.saveAs(join(screenshotDirectory,'poster.png'));
    await get('.primary').focus();
    await page.keyboard.press('Home');
    assert.equal(await scene(),'cover');
    await page.mouse.move(307,186);
    await page.mouse.down();
    await page.mouse.move(60,186,{steps:10});
    await page.mouse.up();
    assert.equal(await scene(),'first');
    await get('#language').click();
    assert.equal(await get('.primary').textContent(),'Play recap');
    await get('#sample').selectOption('compact');
    assert.equal(await get('.progress span').count(),5);
    await get('#sample').selectOption('empty');
    await get('.primary').click();
    assert.equal(await scene(),'empty');
    await get('.primary').click();
    assert.equal(await get('.save').count(),0);
    // Exercise the real public API in a hostile host document.
    const result=await page.evaluate(async () => {
      const {mountWrapped}=await import('/src/player.js');
      const target=document.getElementById('viewer');
      const changes=[];
      let exportSize=0;
      const base={version:1,period:{start:'2026-03-01',end:'2026-03-31'},activeDays:3,
        name:'<img src=x onerror=alert(1)>',privacy:{name:true,images:true,export:true},
        cards:{items:[{title:'Aurora',image:'//elsewhere.invalid/a'}]}};
      const h=mountWrapped(target,base,{onChange:s=>changes.push(s.id),onExport:blob=>{exportSize=blob.size;}});
      const shadow=target.firstChild.shadowRoot;
      const text=shadow.querySelector('.made').textContent;
      h.go('album');
      const images=shadow.querySelectorAll('img').length;
      h.go('final');
      shadow.querySelector('.save').click();
      await new Promise(resolve=>{
        const timer=setTimeout(()=>{observer.disconnect();resolve();},2500);
        const observer=new MutationObserver(()=>{clearTimeout(timer);observer.disconnect();resolve();});
        observer.observe(shadow.querySelector('.smallPrint'),{childList:true});
      });
      const second=mountWrapped(target,base);
      const old=h.go('album');
      second.destroy();
      return {changes,text,images,exportSize,old,elements:target.children.length};
    });
    assert.deepEqual(result.changes,['cover','album','final']);
    assert.ok(result.text.includes('<img src=x'));
    assert.equal(result.images,0);
    assert.ok(result.exportSize>1000);
    assert.equal(result.elements,0);
    assert.equal(result.old,false);
    await page.goto(pathToFileURL(resolve(__dirname,'../dist/vifage-wrapped.html')).href);
    await get('.wrap').waitFor();
    await get('.primary').click();
    assert.equal(await scene(),'first');
    assert.deepEqual(errors,[]);
    assert.deepEqual(external,[]);
    console.log('Browser smoke passed: 5 viewports, 9 scenes, cards, month, keyboard, swipe, PNG, privacy, offline.');
  } finally {await page.close();server.close();}
  await telegramCheck(browser);
}

module.exports={run};
if(require.main===module) {
  (async()=>{
    const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
    try {await run(browser,process.env.WRAPPED_SCREENSHOTS);}
    finally {await browser.close();}
  })().catch(e=>{console.error(e);process.exitCode=1;});
}
