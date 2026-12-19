// The deployed technique UI no longer mounts the historical 3D player.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {start}=require('../lib/server');
const ids='smith-bench lat-pulldown incline-db cable-row lateral triceps-push db-curl smith-squat db-rdl seated-leg-curl smith-calf dead-bug smith-incline machine-row reverse-pec-deck hammer cable-overhead leg-press bulgarian lying-leg-curl machine-thrust seated-calf cable-crunch'.split(' ');
(async()=>{
 const port=8984,origin='http://127.0.0.1:'+port, srv=start(port,process.env.SITE);
 let b;
 try{
  b=await chromium.launch();
  const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce'});
  const pg=await c.newPage(), requests=[],errors=[];
  pg.on('pageerror',e=>errors.push(e.message));pg.on('request',e=>requests.push(e.url()));
  await pg.route('**/*',r=>!r.request().url().startsWith(origin+'/')?r.abort():r.continue());
  await pg.goto(origin+'/');await pg.waitForFunction(()=>window.__T?.S.metaLoaded);
  await pg.evaluate(async()=>{
   const db=await new Promise(ok=>{const r=indexedDB.open('podhod',1);r.onsuccess=()=>ok(r.result)});
   const tx=db.transaction('kv','readwrite'),st=tx.objectStore('kv');
   st.put({profiles:[{id:'main',name:'Тест',color:'lime',char:'cat'}],cur:'main',mode:'solo',v2seen:true,v22seen:true,
    v23seen:true,v24seen:true,v25seen:true,v26seen:true,v27seen:true,v271seen:true,v28seen:true},'meta');
   st.put({profile:{templates:[],goal:4,rirAsk:false},workouts:[],active:null},'p:main');
   await new Promise(ok=>{tx.oncomplete=ok});db.close()
  });
  await pg.reload();await pg.waitForFunction(()=>window.__T?.S.metaLoaded);
  async function show(id){
   await pg.evaluate(id=>{const {S,render}=window.__T;S.sheets=[{type:'tech',id,key:'tech-check-'+id}];render()},id);
   return pg.locator('[data-quick='+id+']')
  }
  for(const id of ids){
   const el=await show(id); await el.waitFor();
   assert.equal(await el.locator('.gym-steps li').count(),2,id);
   assert.equal(await el.locator('.gym-error').count(),1,id);
   assert.equal(await el.locator('svg.anat').count(),1,id);
   assert.equal(await el.locator('video,canvas').count(),0,id)
  }
  const pull=await show('pullup');await pull.waitFor();
  await pg.waitForFunction(()=>document.querySelector('[data-pullup-video]')?.readyState>=2);
  assert.deepEqual(await pull.locator('video').evaluate(v=>[v.muted,v.loop,v.playsInline,v.duration,v.autoplay]),[true,true,true,6,false]);
  assert.equal(await pull.locator('.gym-steps li').count(),2);
  assert.equal(await pull.locator('.gym-error').count(),1);
  assert.equal(await pull.locator('svg.anat').count(),1);
  await pg.route(/\/media\/pullups\.(webm|mp4)$/,r=>r.abort());
  await pg.evaluate(()=>{const {S,render}=window.__T;S.sheets=[{type:'tech',id:'pullup',key:'tech-video-missing'}];render()});
  await pull.locator('.pullup-unavailable').waitFor();
  assert.equal(await pull.locator('.gym-steps li').count(),2);
  assert.equal(await pull.locator('svg.anat').count(),1);
  assert.equal(requests.some(n=>/\/models\/|\/vendor\/coach\.js/.test(n)),false);
  console.log('Technique cards:',ids.length+1);console.log('ERRORS',JSON.stringify(errors));assert.deepEqual(errors,[]);
 }finally{if(b)await b.close();srv.kill()}
})().catch(err=>{console.error(err);process.exitCode=1});
