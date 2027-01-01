const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('../lib/server');
(async()=>{
  const browser=await chromium.launch();
  const server=http.start(8842,process.env.SITE);
  const errors=[];
  try {
    const page=await browser.newPage({viewport:{width:390,height:860},locale:'ru-RU',serviceWorkers:'block',timezoneId:'Europe/Moscow',colorScheme:'dark'});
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
    await action('open4','settings');
    await page.setInputFiles('[data-ch=prefill4]',{name:'sample.json',mimeType:'application/json',
      buffer:Buffer.from(JSON.stringify({format:'podhod-settings-v1',aim:'Не заменять',height:170,reference:75,ul:true}))});
    await page.waitForFunction(()=>document.querySelector('#d4-height')?.value==='170',null,{timeout:5000});
    assert.equal(await page.inputValue('#d4-aim'),'Ровный темп');
    await action('configSave4');
    assert.deepEqual(await page.evaluate(()=>Object.keys(window.__T.S.profile.plan)),['1','2','4','5']);
    assert.equal(await page.evaluate(()=>window.__T.S.profile.body.length),0);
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
    await page.evaluate(()=>{
      const {S,saveProfile,render,dayKey}=window.__T;
      const p=S.profile, now=Date.now();
      p.settings4={...p.settings4,aim:'Пример · поддержание веса',start:dayKey(now-17*86400000),protein:130,fat:80,carbs:250,kcal:2300};
      p.templates=[{id:'sample',name:'Верх А',items:[]}];p.plan={[new Date().getDay()]:'sample'};
      for(let i=1;i<=17;i++)p.body.push({id:'s'+i,d:now-i*86400000,w:75.5+i*.025+Math.sin(i)*.16});
      const today=p.days4[dayKey(now)];
      today.closed=false;
      today.food={a:{at:1,id:'a',source:'Рецепт',meal:'Завтрак',grams:310,name:'Каша с ягодами',kcal:454,protein:24,fat:14,carbs:58},b:{id:'b',at:2,meal:'Обед',name:'Рис с курицей',source:'Вручную',grams:420,kcal:656,protein:50,fat:20,carbs:69}};
      saveProfile();render();
    });
    await page.locator('.toast').waitFor({state:'hidden',timeout:6500});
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
    assert.equal(await page.evaluate(()=>window.__T.S.profile.settings4.kcal),2300);
    page.once('dialog',d=>d.accept());await action('configSave4');
    assert.equal(await page.evaluate(()=>window.__T.S.profile.settings4.kcal),2100);
    await action('open4','quick');await action('shortcut4','measure');
    await page.fill('#d4-chest','93');await action('measureStep','1');await page.fill('#d4-waist','82');
    await action('measureDone4');
    assert.equal(await page.evaluate(()=>window.__T.S.profile.meas[0].waist),82);
    assert.ok(!JSON.stringify(await page.evaluate(()=>window.__T.payload('main'))).includes('days4'));
    await action('nav','nutrition');await action('open4','food');
    await page.fill('#d4-name','Творог');await page.fill('#d4-kcal','125');
    await action('storeOnly4');await action('recipe4');
    await page.fill('#d4-name','Блюдо');await page.fill('#d4-yield','180');
    await page.fill('input[id^=d4-ing]','200');await action('recipeSave4');
    assert.ok(await page.evaluate(()=>Object.values(window.__T.S.profile.products4).some(x=>x.recipe&&x.kcal===250)));
    await action('nav','today');await action('task4','sleep');await page.fill('#d4-sleep','7,5');await action('checkSave4');
    assert.equal(await page.evaluate(()=>Object.values(window.__T.S.profile.days4)[0].sleep),7.5);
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
