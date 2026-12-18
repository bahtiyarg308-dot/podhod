// Проверяем установку на телефон, расписание, таймеры и сохранность существующих данных.
const { chromium } = require('playwright'), assert = require('node:assert/strict');
const { start } = require('../lib/server');
(async () => {
  const server = start(8866, process.env.SITE), b = await chromium.launch();
  const base = 'http://127.0.0.1:8866/', errs = [];
  try {
    const ctx = await b.newContext({ viewport:{ width:360, height:800 }, isMobile:true, hasTouch:true, serviceWorkers:'block' });
    const page = await ctx.newPage();
    page.setDefaultTimeout(5000);
    page.on('pageerror', e => errs.push(String(e)));
    const tap = async sel => { await page.locator(sel).first().click(); await page.waitForTimeout(300); };
    const get = () => page.evaluate(() => window.__T.S.profile);
    const shot = async n => { if (process.env.PANSHOTS) await page.screenshot({path:require('path').join(process.env.PANSHOTS,n+'.png')}); };
    const fit = async () => assert.equal(await page.evaluate(() => [...document.querySelectorAll('html,.pan-body,.pan-list,.pan-foot,.pan-days,.pan-hint')].every(e => e.scrollWidth <= e.clientWidth+1)),true);
    await ctx.clock.setFixedTime(new Date(2026,11,18,11)); // Friday
    await page.goto(base);
    await page.waitForFunction(() => window.__T?.S.metaLoaded);
    await page.evaluate(async () => {
      const db = await new Promise(resolve => { const r = indexedDB.open('podhod',1); r.onsuccess = () => resolve(r.result); });
      const tx = db.transaction('kv','readwrite'), store = tx.objectStore('kv');
      store.put({ profiles:[{ id:'main', name:'Тест', char:'owl', color:'lime' }], cur:'main', mode:'solo', v2seen:true, v22seen:true, v23seen:true, v24seen:true, v25seen:true, v26seen:true, v27seen:true, v271seen:true, v28seen:true },'meta');
      store.put({profile:{templates:[{id:'old',name:'Верх А',items:[{ex:'row',sets:2,reps:8}]}],plan:{3:'old'}, rx:{'db-rdl':90},goal:3},workouts:[],active:null},'p:main');
      await new Promise(resolve => { tx.oncomplete = resolve; }); db.close();
    });
    await page.reload();
    await page.waitForSelector('.pan-news');
    await page.goto(base+'#pantera');
    await page.waitForSelector('.pan-days');
    assert.equal(await page.locator('.pan-days [aria-pressed=true]').getAttribute('data-d'),'5');
    await page.waitForTimeout(400); await shot('preview');
    for (const [d, count, sum] of [[1,7,16],[2,5,13],[4,7,17],[5,6,14]]) {
      await page.setViewportSize({width:({1:320,2:375,4:432,5:360})[d],height:740});
      await page.emulateMedia({colorScheme:d===2?'light':'dark'});
      await tap('[data-act=panDay][data-d="'+d+'"]');
      await fit();
      assert.equal(await page.locator('.pan-list li').count(),count);
      assert.match(await page.locator('.pan-summary span').textContent(), new RegExp('^'+sum+' '));
      assert.ok(!(await page.locator('.pan-list').innerText()).includes('Упражнение'));
      if (d===1 || d===2) await shot('day'+d);
    }
    await tap('[data-act=panSave][data-plan]');
    const profile = await get();
    assert.equal(profile.templates.length,5);
    assert.deepEqual(Object.keys(profile.plan),['1','2','3','4','5']);
    assert.equal(profile.plan[3],'old');
    assert.equal(profile.goal,3);
    assert.deepEqual(profile.rx,{'db-rdl':90});
    assert.deepEqual(profile.templates.slice(1).map(t => t.items.map(i => i.ex).join(',')),[
      'smith-bench,lat-pulldown,incline-db,cable-row,lateral,triceps-push,db-curl',
      'smith-squat,db-rdl,seated-leg-curl,smith-calf,dead-bug',
      'smith-incline,machine-row,lat-pulldown,lateral,reverse-pec-deck,hammer,cable-overhead',
      'leg-press,bulgarian,lying-leg-curl,machine-thrust,seated-calf,cable-crunch'
    ]);
    await page.reload(); await page.waitForSelector('.plan-today'); await page.waitForTimeout(450); await shot('today');
    assert.equal(await page.locator('.plan-today [data-act=startTpl]').getAttribute('data-id'),profile.plan[5]);
    await tap('.plan-today [data-act=startTpl]');
    await page.waitForSelector('.pan-hint'); await fit(); await shot('workout');
    assert.match(await page.locator('.pan-hint').first().textContent(),/3 × 10–12/);
    assert.match(await page.locator('.pan-hint').nth(1).textContent(),/каждую ногу/);
    assert.equal(await page.locator('.pan-hint').count(),6);
    await page.locator('.set-in[data-f=w]').first().fill('45');
    await page.locator('.set-in[data-f=r]').first().fill('11');
    await tap('[data-act=setDone]');
    assert.equal(await page.evaluate(() => window.__T.S.rest.total),180000);
    await page.reload(); await page.waitForSelector('.pan-hint');
    assert.equal(await page.evaluate(() => window.__T.S.active.exercises[0].sets[0].done),true);
    await tap('[data-act=discardOpen]'); await tap('[data-act=discardConfirm]');
    await page.evaluate(() => { const {S,saveProfile,render}=window.__T; S.profile.plan[1]='old'; S.profile.templates[1].items[0].sets=4; saveProfile();render(); });
    await tap('[data-act=presetsOpen]'); await tap('.pan-quick');
    await tap('[data-act=panSave][data-plan]');
    assert.equal((await get()).plan[1],'old');
    await tap('[data-act=panSave][data-plan]');
    const after = await get();
    assert.equal(after.templates.length,5);
    assert.equal(after.templates[1].items[0].sets,4);
    assert.deepEqual(after.plan,profile.plan);
    await tap('[data-act=startTpl][data-id="'+after.plan[2]+'"]');
    assert.match(await page.locator('.x-rest').nth(1).textContent(),/1:30/);
    assert.match(await page.locator('.pan-hint').last().textContent(),/каждую сторону/);
    console.log('ERRORS',JSON.stringify(errs)); assert.deepEqual(errs,[]);
  } finally { await b.close(); server.kill(); }
})().catch(err => {console.error(err); process.exitCode = 1;});
