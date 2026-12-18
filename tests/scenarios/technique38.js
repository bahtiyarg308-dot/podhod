// Mobile technique player, controls, offline playback and coverage of the entire catalogue.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const {start} = require('../lib/server');
(async () => {
  const srv = start(8978,process.env.SITE), b = await chromium.launch();
  try {
    const p = await b.newPage({viewport:{width:360,height:780},isMobile:true,hasTouch:true,serviceWorkers:'allow',reducedMotion:'no-preference',colorScheme:'dark'});
    const errors = [];
    p.on('pageerror', e => errors.push(e.message));
    p.setDefaultTimeout(15000);
    const tap = async (q, ms=280) => { await p.locator(q).first().click(); await p.waitForTimeout(ms); };
    const fit = () => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && ![...document.querySelectorAll('.fx-stats b,.fx-start span,.fx-plan b')].some(e => e.scrollWidth > e.clientWidth+1));
    await p.goto('http://127.0.0.1:8978/');
    await p.waitForFunction(() => window.__T?.S.metaLoaded);
    await p.evaluate(async () => {
      const db = await new Promise(resolve => { const r = indexedDB.open('podhod',1); r.onsuccess = () => resolve(r.result); });
      const tx = db.transaction('kv','readwrite'), store = tx.objectStore('kv');
      store.put({profiles:[{id:'main',name:'Алекс',color:'lime',char:'cat'}], cur:'main', mode:'solo', v2seen:true, v22seen:true, v23seen:true, v24seen:true, v25seen:true, v26seen:true, v27seen:true, v271seen:true, v28seen:true, v36seen:true},'meta');
      store.put({profile:{templates:[],goal:4,rirAsk:false},workouts:[],active:null},'p:main');
      await new Promise(resolve => { tx.oncomplete = resolve; }); db.close();
    });
    await p.reload(); await p.waitForSelector('.fx-start'); await p.waitForTimeout(1000);
    await p.evaluate(()=>navigator.serviceWorker.ready);
    await p.reload();await p.waitForSelector('.fx-start');
    await p.context().setOffline(true);
    await p.goto('http://127.0.0.1:8978/#pantera');
    await tap('[data-act=panDay][data-d="1"]');
    await tap('.pan-list .gym-open[data-id="smith-bench"]');
    const control=k=>'[data-gctrl="'+k+'"]', image=()=>p.locator('.gym-stage canvas').evaluate(c=>{
      const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
      return Array.from({length:4000},(_,i)=>data[(i*7919%(data.length/4))*4]);
    });
    const diff=(a,b)=>a.reduce((n,x,i)=>n+Math.abs(x-b[i]),0)/a.length;
    await p.waitForSelector('.gym-stage canvas');
    await tap(control('play'));
    assert.equal(await p.locator(control('play')).getAttribute('aria-label'),'Воспроизвести');
    const first=await image(),box=await p.locator('.gym-stage canvas').boundingBox();
    await p.mouse.move(box.x+50,box.y+94);await p.mouse.down();
    await p.mouse.move(box.x+240,box.y+123,{steps:10});await p.mouse.up();
    await p.waitForFunction(()=>Number(document.querySelector('[data-gym]').dataset.az)!==-68);await p.waitForTimeout(150);
    console.log('drag',diff(first,await image()));assert.ok(diff(first,await image())>2);
    await tap(control('reset')); console.log('reset',diff(first,await image()));assert.ok(diff(first,await image())<1);
    const shot=async n=>{if(process.env.GYM_SHOTS)await p.screenshot({path:require('path').join(process.env.GYM_SHOTS,n+'.png')})};
    await shot('gym-main');
    const touch=await p.context().newCDPSession(p);
    for(let i=0;i<=7;i++)await touch.send('Input.dispatchTouchEvent',{
      type:i===0?'touchStart':i===7?'touchEnd':'touchMove',
      touchPoints:i===7?[]:[{x:box.x+55+i*26,y:box.y+106}]
    });
    await p.waitForTimeout(200);assert.ok(diff(first,await image())>2);
    await tap(control('reset'));assert.ok(diff(first,await image())<1);
    await tap(control('joints'));assert.ok(diff(first,await image())>2);
    await p.locator('.gym-controls input').fill('500');await p.waitForTimeout(200);
    assert.equal(await p.locator('.gym-title span').textContent(),'Опускание');
    await shot('gym-detail');
    await tap(control('speed'));assert.equal(await p.locator(control('speed')).textContent(),'0,5×');
    await tap(control('speed'));assert.equal(await p.locator(control('speed')).textContent(),'0,25×');
    await tap(control('expand'));
    await p.setViewportSize({width:780,height:360});await p.waitForTimeout(300);
    assert.ok((await p.locator('.gym-stage canvas').boundingBox()).height>160);
    await shot('gym-wide');
    await tap(control('expand'));
    await tap(control('home'));
    for(const width of [320,375,432]){
      await p.setViewportSize({width,height:770});
      await p.emulateMedia({colorScheme:width===375?'light':'dark'});await p.waitForTimeout(200);
      assert.ok(await fit());assert.ok(await p.evaluate(()=>[...document.querySelectorAll('.gym,.gym-body,.gym-tabs,.gym-controls,.gym-steps')].every(e=>e.scrollWidth<=e.clientWidth+1)));
    }
    await tap('.sheet-head [data-act=closeSheet]');await p.waitForSelector('.pan-list');
    // Skip only the sheet entrance transition when stepping through hundreds of sheets.
    await p.addStyleTag({content:'#sheet-root .sheet {animation:none!important;transition:none!important}'});
    const stats=await p.evaluate(async()=>{
      const {S,allExercises,render}=window.__T, prior=S.sheets.slice(),start=JSON.stringify([S.active,S.workouts]);
      let n=0,holds=0;const bad=[];
      for(const ex of allExercises()){
        S.sheets=[{type:'tech',id:ex.id,key:'gym-check-'+ex.id}];render();
        const c=document.querySelector('[data-gym] canvas');
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        if(!c||!c.width||!c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(x=>x))bad.push(ex.id);
        if(document.querySelector('[data-gym]').dataset.hold==='true')holds++;if(document.querySelector('[data-gctrl=play]').hidden)bad.push(ex.id+' missing controls');
        if(document.querySelectorAll('.gym-steps li').length!==3)bad.push(ex.id+' missing tips');
        n++;
      }
      S.sheets=prior;render();return {n,holds,bad,unchanged:start===JSON.stringify([S.active,S.workouts])};
    });
    console.log(stats);
    assert.ok(stats.unchanged);assert.ok(stats.n>=211);assert.equal(stats.holds,14);assert.deepEqual(stats.bad,[]);
    await tap('[data-act=panSave][data-plan]');
    await p.goto('http://127.0.0.1:8978/#pantera');await tap('[data-act=panDay][data-d="2"]');
    await tap('.pan-foot [data-act=startTpl]');await p.waitForSelector('.xcard .gym-open');
    const snapshot=()=>p.evaluate(()=>JSON.stringify(window.__T.S.active.exercises));
    const original=await snapshot();await tap('.xcard .gym-open');
    await p.waitForSelector('.gym-stage canvas');await shot('gym-squat');
    await tap('.sheet-head [data-act=closeSheet]');assert.equal(await snapshot(),original);
    assert.equal(await p.locator('.gym').count(),0);
    console.log('ERRORS',JSON.stringify(errors));assert.deepEqual(errors,[]);
  } finally {await b.close();srv.kill()}
})().catch(err=>{console.error(err);process.exitCode=1});
