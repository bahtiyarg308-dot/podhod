// Load a single Blender export at a time and verify playback in the actual exercise sheet.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const {start} = require('../lib/server');
(async () => {
  const srv = start(process.env.QA==='desktop'?8981:8979,process.env.SITE), b = await chromium.launch({args:['--enable-unsafe-swiftshader','--disable-background-networking','--disable-component-update','--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']});
  try {
    const p = await b.newPage({viewport:{width:360,height:780},isMobile:process.env.QA!=='desktop',hasTouch:process.env.QA!=='desktop',serviceWorkers:'allow',reducedMotion:'no-preference',colorScheme:'dark'});
    await p.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
    const errors = [];
    p.on('pageerror', e => errors.push(e.message));
    p.setDefaultTimeout(15000);
    const tap = async (q, ms=280) => { await p.locator(q).first().click(); await p.waitForTimeout(ms); };
    const fit = () => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && ![...document.querySelectorAll('.fx-stats b,.fx-start span,.fx-plan b')].some(e => e.scrollWidth > e.clientWidth+1));
    await p.goto('http://127.0.0.1:'+(process.env.QA==='desktop'?8981:8979)+'/');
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

    const fs=require('fs'),out=process.env.REPO+'/checks/';
    const requested=[];
    p.on('request',req=>{if(req.url().endsWith('.glb'))requested.push(req.url().split('/').pop())});
    p.on('console',m=>{if(/error|warn/.test(m.type())&&!/Failed to load|willReadFrequently|stall/.test(m.text()))console.log(m.text().slice(0,200))});
    await p.addStyleTag({content:'#sheet-root .sheet {animation:none!important;transition:none!important}'});
    const ids=await p.evaluate(()=>window.__T.allExercises().map(e=>e.id));
    const show=async id=>{
     await p.evaluate(id=>{const {S,render}=window.__T;S.sheets=[{type:'tech',id,key:'c-'+id}];render()},id);
     await p.waitForSelector('[data-clip],[data-load-error]');
     const info=await p.locator('[data-gym]').evaluate(el=>({...el.dataset}));
     if(info.clip!=='rep_'+id)throw Error(JSON.stringify(info));
    };
    const prefix=process.env.QA||'phone';
    const desktop=prefix==='desktop';
    if(desktop)await p.setViewportSize({width:1400,height:940});
    const result=[];
    assert.equal(requested.length,0);
    if(!process.env.PICKS)assert.equal(ids.length,211);
    fs.mkdirSync(out,{recursive:true});
    const first=Number(process.env.FIRST||0);
    const select=process.env.PICKS?process.env.PICKS.split(' '):ids.slice(first,Number(process.env.LAST||ids.length));
    assert.equal(first%8,0);
    if(first){
     const prior=JSON.parse(fs.readFileSync(out+prefix+'.json','utf8')).slice(0,first);
     assert.deepEqual(prior.map(row=>row.id),ids.slice(0,first));
     result.push(...prior);
    }
    for(let i=0;i<select.length;i++){
      const id=select[i];await show(id);
      if(['bench','curl','squat','pullup','plank','hspu'].includes(id)){
       await p.locator('.gym-controls input').fill('500');await p.waitForTimeout(140);
       await p.screenshot({path:out+prefix+'-'+id+'.png'});
      }
      if(i===0){
        const c=p.locator('.gym-stage canvas'),box=await c.boundingBox(),x=box.x+box.width*.5,y=box.y+box.height*.52;
        if(desktop){await p.mouse.move(x,y);await p.mouse.wheel(0,-190)}
        else{
          const cdp=await p.context().newCDPSession(p);
          const event=(type,d)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:d?[{x:x-d,y,id:1},{x:x+d,y,id:2}]:[]});
          await event('touchStart',26);await event('touchMove',45);await event('touchMove',56);await event('touchEnd',0);
        }
        await p.waitForFunction(()=>+document.querySelector('[data-gym]').dataset.zoom>1.1);
        await tap('[data-gctrl=reset]');
        await tap('[data-gctrl=speed]');assert.equal(await p.locator('[data-gctrl=speed]').textContent(),'0,5×');
        await tap('[data-gctrl=speed]');assert.equal(await p.locator('[data-gctrl=speed]').textContent(),'0,25×');
        await tap('[data-gctrl=speed]');await tap('[data-gctrl=joints]');await tap('[data-gctrl=home]');
      }
      const record=await p.evaluate(async ({id,i,desktop})=>{
        const el=document.querySelector('[data-gym]'),c=el.querySelector('canvas'),btn=k=>el.querySelector('[data-gctrl='+k+']'),slider=el.querySelector('input');
        const raf=()=>new Promise(r=>requestAnimationFrame(r));
        const play=btn('play');if(play.getAttribute('aria-label')==='Воспроизвести')play.click();
        await raf();const start=el.dataset.frame;await raf();
        for(let attempt=0;attempt<10&&el.dataset.frame===start;attempt++)await raf();const run=el.dataset.frame!==start;play.click();await raf();const f=el.dataset.frame;await raf();
        const pause=f===el.dataset.frame&&play.getAttribute('aria-label')==='Воспроизвести';
        btn('in').click();await raf();const zoom=+el.dataset.zoom>1;btn('reset').click();await raf();
        const turn=async az=>{const delta=(+el.dataset.az-az)*c.clientWidth/320;
          for(const [type,dx] of [['pointerdown',0],['pointermove',delta],['pointerup',delta]])c.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerId:1,button:0,clientX:80+dx,clientY:75,pointerType:desktop?'mouse':'touch'}));
          await raf();return Math.abs(+el.dataset.az-az)<2};
        const line=i%8,w=157,h=133;
        if(!line){window.sheet=document.createElement('canvas');sheet.width=w*6;sheet.height=8*(h+17);const ctx=sheet.getContext('2d');ctx.fillStyle='#414855';ctx.fillRect(0,0,sheet.width,sheet.height)}
        const ctx=sheet.getContext('2d'),y=line*(h+17);
        ctx.fillStyle='#e2f5ff';ctx.font='13px monospace';ctx.fillText(id,4,y+12);
        let rotate=await turn(360),seek=true,images=[];
        for(const [a,dir] of [0,-90].entries()){
          if(!await turn(dir))rotate=false;
          for(const [k,v] of (desktop?[150,620,825]:[0,300,520]).entries()){
            slider.value=v;slider.dispatchEvent(new Event('input',{bubbles:true}));await raf();
            if(Math.abs(+el.dataset.frame-v)>1)seek=false;
            const size=Math.min(w/c.width,h/c.height),ww=c.width*size,hh=c.height*size;
            ctx.drawImage(c,(a*3+k)*w+(w-ww)*.5,y+16+(h-hh)*.5,ww,hh);
            const arr=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
            let n=0;for(let j=0;j<arr.length;j+=109)n=(Math.imul(n,31)+arr[j])|0;images.push(n);
          }
        }
        const ok=run&&pause&&rotate&&seek&&zoom&&new Set(images).size>=4&&el.dataset.clip==='rep_'+id;
        return {id,run,pause,rotate,seek,zoom,frames:new Set(images).size,clip:el.dataset.clip,ok};
      },{id,i,desktop});
      result.push(record);if(!record.ok)console.log('FAIL',JSON.stringify(record));
      if(i%8===7||i===select.length-1){
        const uri=await p.evaluate(()=>sheet.toDataURL('image/jpeg',.91));
        fs.writeFileSync(out+prefix+Math.floor((i+first)/8)+'.jpg',Buffer.from(uri.split(',')[1],'base64'));
        fs.writeFileSync(out+prefix+'.json',JSON.stringify(result,null,1))
      }
    }
    assert.deepEqual(requested,select.map(id=>id+'.glb'));
    await p.context().setOffline(true);await show(select[0]);
    assert.equal(await p.locator('[data-gym]').getAttribute('data-clip'),'rep_'+select[0]);
    assert.ok(result.every(x=>x.ok));
    console.log('requests',requested.length);
    console.log('ERRORS',JSON.stringify(errors));assert.deepEqual(errors,[]);
  } finally {await b.close();srv.kill()}
})().catch(err=>{console.error(err);process.exitCode=1});
