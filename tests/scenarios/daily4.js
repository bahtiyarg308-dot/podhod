const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('../lib/server');
(async()=>{
  const browser=await chromium.launch();
  const server=http.start(8842,process.env.SITE);
  const errors=[];
  try {
    const page=await browser.newPage({viewport:{width:390,height:860},serviceWorkers:'block',timezoneId:'Europe/Moscow',colorScheme:'dark'});
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('https://**',r=>r.abort());
    await page.goto('http://127.0.0.1:8842/');
    await page.waitForFunction(()=>window.__T?.S.metaLoaded);
    await page.evaluate(()=>{
      const {S,saveProfile,saveMeta}=window.__T;
      S.meta={profiles:[{id:'main',name:'Тест',color:'mint'}],cur:'main',mode:'solo',v22seen:true,v23seen:true,v24seen:true,v25seen:true,v26seen:true,v27seen:true,v271seen:true,v28seen:true,v36seen:true};
      S.profile.settings4={aim:'Ровный темп',zone:'Europe/Moscow',measure:0};
      saveMeta();saveProfile();
    });
    await page.waitForTimeout(500);await page.reload();await page.waitForSelector('.daily4');
    const click=async selector=>{console.log('Tap',selector);await page.locator(selector).filter({visible:true}).first().click({timeout:5000});};
    const action=(a,v)=>click('[data-act="'+a+'"]'+(v?'[data-v="'+v+'"]':''));
    await action('task4','weigh');
    await page.fill('#d4-w','75,4');await action('checkSave4');
    await action('nav','nutrition');
    await action('open4','food');
    await page.fill('#d4-name','Обед');await page.fill('#d4-kcal','124');
    await page.fill('#d4-grams','200');await action('foodSave4');
    assert.match(await page.innerText('.d4summary'),/248/);
    await action('editFood4');await page.fill('#d4-grams','100');await action('foodSave4');
    assert.match(await page.innerText('.d4summary'),/124/);
    await page.context().setOffline(true);
    await action('task4','closed');
    assert.match(await page.innerText('.d4summary'),/закрыто/);
    await page.getByText('Дневник завершён',{exact:true}).waitFor({timeout:4000});
    await page.context().setOffline(false);
    await page.reload();await page.waitForSelector('.d4summary');
    assert.match(await page.innerText('.d4summary'),/закрыто/);
    await action('nav','today');await action('open4','mode');
    await page.selectOption('#d4-mode','sick');await action('modeSave4');
    assert.equal(await page.locator('[data-act=task4][data-v=train]').count(),0);
    await action('open4','mode');await page.selectOption('#d4-mode','normal');await action('modeSave4');
    fs.mkdirSync('tests/.tmp/preview',{recursive:true});
    for(const width of [320,360,390,412,430,768,1280]){
      await page.setViewportSize({width,height:860});
      await page.emulateMedia({colorScheme:width===412||width===768?'light':'dark',reducedMotion:'reduce'});
      for(const view of ['nutrition','insights','today']){
        await page.goto('http://127.0.0.1:8842/#'+view);
        await page.waitForFunction(v=>window.__T.S.view===v,view);
        await page.waitForTimeout(350);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,view+' '+width);
        if(width===390||width===412) await page.screenshot({path:'tests/.tmp/preview/'+view+'-'+width+'.png'});
      }
    }
    await action('open4','settings');await page.fill('#d4-kcal','2100');
    page.once('dialog',d=>d.dismiss());await action('configSave4');
    assert.equal(await page.evaluate(()=>window.__T.S.profile.settings4.kcal),undefined);
    assert.deepEqual(errors,[]);
  } catch(e) {
    const page=browser.contexts()[0]?.pages()[0];
    if(page) {
      fs.mkdirSync('tests/.tmp/preview',{recursive:true});
      await page.screenshot({path:'tests/.tmp/preview/failure.png'});
      console.error((await page.innerText('body')).slice(-500),errors);
    }
    throw e;
  } finally {console.log('ERRORS',JSON.stringify(errors));server.close();await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
