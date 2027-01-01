// Production bundle and bot share an in-memory Firestore double. No live credentials.
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';
import bot from '../worker/telegram.mjs';

const root='projects/podhod-5d27f/databases/default/documents';
const bundle=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const env={FIREBASE_PROJECT:'podhod-5d27f',FIREBASE_UID:'owner',TG_USER_ID:'101',HOOK_SECRET:'test',BOT_TOKEN:'test',WORKER_URL:'https://example.test'};
function firestore() {
  const docs=new Map();
  let rev=0;
  async function fetch(url,opts){
    if(url.includes('securetoken.googleapis.com'))return Response.json({user_id:'owner',id_token:'mock'});
    if(url.includes('api.telegram.org'))return Response.json({ok:true});
    const path=url.split('/v1/')[1], req=opts.body?JSON.parse(opts.body):null;
    if(path.endsWith(':batchGet'))return Response.json(req.documents.map(n=>docs.has(n)?{found:docs.get(n)}:{missing:n}));
    if(path.endsWith(':commit')){
      for(const {update:u,currentDocument:guard} of req.writes) {
        if(!guard)continue;
        if(guard.exists===false?docs.has(u.name):guard.updateTime!==docs.get(u.name)?.updateTime)return new Response('Conflict',{status:409});
      }
      for(const {update:u,delete:n} of req.writes) {
        if(n)docs.delete(n);else docs.set(u.name,{...u,updateTime:'v'+(++rev)});
      }
      return Response.json({});
    }
    if(opts.method!=='GET'||!path?.startsWith(root+'/users/'))throw Error('Unexpected request');
    return docs.has(path)?Response.json(docs.get(path)):new Response(null,{status:404});
  }
  return {docs,fetch};
}
function phone(fetch,uid='owner'){
  const noop=()=>{}, matcher=()=>({matches:false,addEventListener:noop});
  const context={window:{addEventListener:noop,matchMedia:matcher},document:{addEventListener:noop,documentElement:{style:{setProperty:noop},getAttribute:noop,setAttribute:noop},querySelector:noop,querySelectorAll:()=>[]},
    matchMedia:matcher,navigator:{onLine:true},location:{hash:''},console,setInterval:noop,clearTimeout:noop,clearInterval:noop,setTimeout:noop,requestAnimationFrame:noop,URL,URLSearchParams,performance,TextEncoder,crypto,fetch,account:uid};
  vm.runInNewContext(bundle.replace('\nboot();',`
    const account4={uid:account,ver:1,it:'mock',exp:Date.now()+3600000};
    S.meta={profiles:[{id:'main',name:'Test',color:'mint'}],accs:{main:account4}};
    KV.set=async()=>true;KV.get=async()=>null;
    S.mode='local';S.metaLoaded=true;loadProfileData();
    window.api={S,Daily,DayUI,saveProfile,fullBackup,mergeInto,loadProfileData,payload,gateOk,
      sync:()=>cloudSyncAcc('main',account4,{}),signOut};
  `),context);
  return context.window.api;
}
const send=async (text,id)=>bot.fetch(new Request('https://example.test/hook',{method:'POST',
  headers:{'X-Telegram-Bot-Api-Secret-Token':'test'},
  body:JSON.stringify({update_id:id,message:{text,chat:{type:'private',id:101},from:{id:101}}})}),env);
test('real PWA sync code: bot → two phones, concurrent meal, privacy, JSON restore',async t=>{
  const db=firestore();
  t.mock.method(globalThis,'fetch',db.fetch);
  const a=phone(db.fetch),b=phone(db.fetch),d=a.DayUI.date();
  a.S.profile.settings4={zone:'Europe/Moscow',at:10,kcal:2000};
  a.S.profile.habits=[{name:'Дневник',id:'h',d:0}];
  a.saveProfile();await a.sync();await b.sync();
  assert.equal(b.S.profile.settings4.kcal,2000);
  assert.equal((await send('Вес 72,5',1)).status,200);
  await a.sync();assert.match(a.DayUI.today(),/72,5 кг/);
  b.Daily.putFood(b.S.profile,d,'b',{name:'Обед',kcal:420});
  b.saveProfile();await b.sync();
  assert.equal(b.S.profile.body[0].w,72.5);
  assert.equal((await send('Добавь 100 ккал',2)).status,200);
  await a.sync();await b.sync();
  for(const client of [a,b])assert.match(client.DayUI.nutrition(),/520/);
  const pub=db.docs.get(root+'/users/owner/pb/main');
  assert.doesNotMatch(JSON.stringify(pub),/Обед|days4|settings4|72\.5|Дневник/);
  const backup=a.fullBackup(), c=phone(db.fetch,'other');
  await c.sync();assert.equal(c.S.profile.body.length,0);
  const restore=phone(db.fetch);restore.mergeInto('main',backup.data.main);restore.loadProfileData();
  assert.match(restore.DayUI.nutrition(),/520/);assert.equal(restore.S.profile.habits.length,1);
  a.signOut();assert.equal(a.gateOk(),false);
});
test('offline concurrent change survives a stale head and new retry',async t=>{
  const db=firestore();t.mock.method(globalThis,'fetch',db.fetch);
  let hold=false;
  const a=phone(async(url,opts)=>{
    const res=await db.fetch(url,opts);
    if(hold&&url.endsWith('pb/main')){hold=false;await send('Вес 76',5);}
    return res;
  });
  await a.sync();const d=a.DayUI.date();
  a.Daily.stamp(a.S.profile,d,'steps',8000);a.saveProfile();hold=true;
  await assert.rejects(a.sync(),e=>e.status===409);
  await a.sync();
  const b=phone(db.fetch);await b.sync();
  assert.equal(b.S.profile.body[0].w,76);assert.equal(b.Daily.read(b.S.profile,d).steps,8000);
});
