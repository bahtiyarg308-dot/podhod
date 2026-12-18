// Launch -> set -> rest -> undo -> save. Effects never gate an action or change the journal.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const {start} = require('../lib/server');
(async () => {
  const srv = start(8874,process.env.SITE), b = await chromium.launch();
  try {
    const p = await b.newPage({viewport:{width:360,height:780},isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'no-preference',colorScheme:'dark'});
    const errors = [];
    p.on('pageerror', e => errors.push(e.message));
    p.setDefaultTimeout(5000);
    const tap = async (q, ms=280) => { await p.locator(q).first().click(); await p.waitForTimeout(ms); };
    const fit = () => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && ![...document.querySelectorAll('.fx-stats b,.fx-start span,.fx-plan b')].some(e => e.scrollWidth > e.clientWidth+1));
    await p.goto('http://127.0.0.1:8874/');
    await p.waitForFunction(() => window.__T?.S.metaLoaded);
    await p.evaluate(async () => {
      const db = await new Promise(resolve => { const r = indexedDB.open('podhod',1); r.onsuccess = () => resolve(r.result); });
      const tx = db.transaction('kv','readwrite'), store = tx.objectStore('kv');
      store.put({profiles:[{id:'main',name:'Алекс',color:'lime',char:'cat'}], cur:'main', mode:'solo', v2seen:true, v22seen:true, v23seen:true, v24seen:true, v25seen:true, v26seen:true, v27seen:true, v271seen:true, v28seen:true, v36seen:true},'meta');
      store.put({profile:{templates:[],goal:4,rirAsk:false},workouts:[],active:null},'p:main');
      await new Promise(resolve => { tx.oncomplete = resolve; }); db.close();
    });
    await p.reload(); await p.waitForSelector('.fx-start'); await p.waitForTimeout(1000);
    for (const width of [320,375,432]) { await p.setViewportSize({width,height:780}); assert.ok(await fit()); }
    await tap('[data-act=presetsOpen]'); await tap('.pan-quick'); await tap('[data-act=panSave][data-plan]');
    const id = await p.evaluate(() => {
      const {S,saveProfile,render} = window.__T;
      const t = S.profile.templates[3];
      S.profile.plan[new Date().getDay()] = t.id; saveProfile(); render();return t.id;
    });
    await p.setViewportSize({width:320,height:740}); await p.waitForTimeout(500); assert.ok(await fit());
    await tap('.fx-plan [data-act=startTpl]',30);
    assert.ok(await p.evaluate(() => !!document.querySelector('.editor .set-in') && !!window.__T.S.active && !document.body.classList.contains('locked')));
    assert.equal(await p.locator('.fx-meter').getAttribute('aria-valuemax'),'14');
    const progress = () => p.locator('.fx-meter').getAttribute('aria-valuenow');
    await p.waitForTimeout(650);assert.ok(await fit());
    await p.locator('.set-in[data-f=w]').first().fill('45');
    await p.locator('.set-in[data-f=r]').first().fill('11');
    await tap('.set-check',60);
    assert.equal(await progress(),'1');
    assert.equal(await p.locator('#st-sets + span').textContent(),'подход');
    assert.equal(await p.locator('.fx-particles').count(),1);
    assert.equal(await p.evaluate(() => window.__T.S.rest.total),180000);
    await tap('.set-n[data-act=setWarm]');
    assert.equal(await progress(),'0');
    assert.equal(await p.locator('.fx-meter').getAttribute('aria-valuemax'),'13');
    await tap('.set-n[data-act=setWarm]');
    assert.equal(await progress(),'1');
    await tap('.set-check');
    assert.equal(await progress(),'0');
    await p.emulateMedia({reducedMotion:'reduce',colorScheme:'light'});
    await p.waitForFunction(() => !document.documentElement.hasAttribute('data-kinetic'));
    await tap('.set-check');assert.equal(await progress(),'1');
    assert.equal(await p.locator('.fx-particles').count(),0);
    await p.reload();await p.waitForSelector('.editor .fx-meter');
    assert.equal(await progress(),'1');assert.ok(await fit());
    await p.emulateMedia({reducedMotion:'no-preference'});
    await tap('[data-act=finishOpen]');await tap('[data-act=finishSave]');
    await p.waitForSelector('.done-hero .xp-chip');
    assert.deepEqual(await p.evaluate(() => {const {workouts,active}=window.__T.S;return [workouts.length,workouts[0].tpl,workouts[0].exercises[0].sets[0].r,active];}),[1,id,11,null]);
    await tap('.sheet-head [data-act=closeSheet]');await tap('.tab[data-v=today]');await tap('[data-act=settings]');
    await tap('[data-act=toggleMotion]');
    await p.reload(); await p.waitForSelector('.tab'); await p.waitForFunction(() => window.__T.S.metaLoaded && window.__T.S.meta?.gameFx === false);
    assert.equal(await p.locator('html[data-kinetic]').count(),0);
    console.log('ERRORS',JSON.stringify(errors));assert.deepEqual(errors,[]);
  } finally {await b.close();srv.kill();}
})().catch(err => {console.error(err);process.exitCode=1;});
