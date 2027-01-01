import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {Daily as N, Journal4 as J} from '../src/js/53-daily.mjs';
import bot,{processUpdate,reminder,validateInit} from '../worker/telegram.mjs';

const day='2027-01-04', instant=Date.parse(day+'T05:10Z');
const profile=()=>({body:[],meas:[],habits:[],settings4:{start:'2026-12-01',notify:true,limit:2},templates:[{id:'a',name:'Верх'}],plan:{1:'a'}});
const env={BOT_TOKEN:'test',TG_USER_ID:'101',WORKER_URL:'https://example.test',HOOK_SECRET:'test',FIREBASE_UID:'abc',FIREBASE_PROJECT:'test'};
const ev=(text,id=1)=>({update_id:id,message:{text,chat:{type:'private',id:101},from:{id:101}}});
const handle=(p,state,s,id=1)=>processUpdate(p,[],state,ev(s,id),env,instant);
test('new profile has no fabricated meals or observations',()=>{
  assert.equal(N.total([]).kcal,null);
  assert.equal(N.report({},day).avg[0],null);
  assert.ok(N.plan({},day).some(x=>x.id==='weigh'));
});
test('date rollover uses the profile zone including DST',()=>{
  assert.equal(N.clock({},Date.parse('2027-01-01T21:00Z')).day,'2027-01-02');
  const p={settings4:{zone:'America/New_York'}};
  assert.equal(N.clock(p,N.noon(p,'2027-03-14')).day,'2027-03-14');
  assert.equal(N.shift('2028-02-28',1),'2028-02-29');
});
test('bot weight appears in web model, no second task or duplicate after restart',()=>{
  const p=profile(),s={};
  handle(p,s,'Вес 75,7');
  assert.equal(handle(p,JSON.parse(JSON.stringify(s)),'Вес 75,7'),null);
  const {profile:q,chunks}=J.split(p);
  assert.equal(N.series(J.hydrate(q,chunks))[0].w,75.7);
  assert.ok(N.plan(q,day).find(x=>x.id==='weigh').done);
  assert.equal(q.body.length,1);
  assert.ok(!reminder(q,[],s,instant).text.includes('вес'));
});
test('next message updates a measurement and undo restores its previous value',()=>{
  const p=profile(),s={};handle(p,s,'Талия 83 см');handle(p,s,'Талия 815 мм',2);
  assert.equal(p.meas[0].waist,81.5);
  handle(p,s,'/undo',3);assert.equal(p.meas[0].waist,83);
});
test('units, ambiguity, incomplete macros and correction',()=>{
  const p=profile(),s={};
  handle(p,s,'Спал 7 часов 30 минут');handle(p,s,'Прошёл 8500 шагов',2);
  assert.equal(N.read(p,day).sleep,7.5);assert.equal(N.read(p,day).steps,8500);
  assert.ok(!handle(p,s,'Съел 200 грамм творога',3).changed);
  p.products4={t:{name:'Творог',grams:100,kcal:120,protein:16,carbs:3,fat:5}};
  handle(p,s,'Съел 200 грамм творога',4);handle(p,s,'Добавь 205 ккал',5);
  assert.deepEqual(N.total(N.foods(N.read(p,day))),{kcal:445,protein:null,carbs:null,fat:null});
  handle(p,s,'/undo',6);
  assert.equal(N.total(N.foods(N.read(p,day))).protein,32);
  N.putFood(p,day,'tg4',N.portion(N.read(p,day).food.tg4,75));
  assert.equal(N.total(N.foods(N.read(p,day))).kcal,90);
  assert.ok(!handle(p,s,'Вес 820',7).changed);
  assert.ok(!handle(p,s,'Спал 7 ч 90 мин',8).changed);
});
test('closed day only, meals copied and edited do not silently stay complete',()=>{
  const p=profile(),s={};handle(p,s,'200 ккал');assert.equal(N.report(p,day).full,0);
  handle(p,s,'Закрой дневник',2);assert.equal(N.report(p,day).full,1);
  handle(p,s,'100 ккал',3);assert.equal(N.report(p,day).full,0);
});
test('illness, recovery, travel and no debt after a break',()=>{
  const p=profile();handle(p,{},'Сегодня заболел');
  assert.ok(!N.plan(p,day).some(t=>['steps','train','weigh'].includes(t.id)));
  N.stamp(p,day,'mode','scales');assert.ok(!N.plan(p,day).some(t=>t.id==='weigh'));
  assert.equal(N.plan(p,N.shift(day,21)).filter(t=>t.id==='train').length,1);
  N.stamp(p,day,'pain',true);assert.ok(!N.plan(p,day).some(t=>t.id==='train'));
});
test('schedule preserves the template when moving, no overwrite',()=>{
  const p=profile();p.plan[2]='a';
  assert.throws(()=>N.move(p,day,'train',N.shift(day,1)));
  delete p.plan[2];handle(p,{},'Перенеси тренировку на завтра');
  assert.equal(N.template(p,N.shift(day,1)).id,'a');assert.ok(!N.plan(p,day).some(t=>t.id==='train'));
});
test('reminders respect pause, cap, quiet hours, dedup and reschedule',()=>{
  const p=profile();p.settings4.muted=['feel','sleep','measure'];
  N.stamp(p,day,'later_weigh','09:00');
  assert.equal(reminder(p,[],{},instant),null);
  const a=reminder(p,[],{},instant+3600000);
  assert.ok(a.text.includes('вес'));assert.equal(reminder(p,[],a,instant+3600000),null);
  assert.equal(reminder(p,[],{},instant-3600000),null);
  p.settings4.limit=0;assert.equal(reminder(p,[],{},instant+3600000),null);
});
test('no trend from sparse data or a temporary jump',()=>{
  const p=profile();N.measure(p,day,'w',80);
  assert.equal(N.report(p,day).delta,null);
  for (const k of N.range(day,14))N.measure(p,k,'w',75);
  N.measure(p,day,'w',77);
  assert.match(N.report(p,day).advice,/водой/);
  assert.equal(p.settings4.kcal,undefined);
});
test('two weeks, four weeks, fatigue, possible plateau, no automatic changes',()=>{
  const p=profile();p.settings4.kcal=2100;
  N.range(day,28).forEach((d,i)=>{
    N.measure(p,d,'w',i<=20?78:76);
    N.putFood(p,d,'1',{kcal:2100});N.stamp(p,d,'closed',true);N.stamp(p,d,'steps',6500);
  });
  assert.equal(N.report(p,day).delta,-2);assert.match(N.report(p,day).advice,/Быстрое/);
  for(const x of p.body)x.w=78;
  N.measure(p,day,'waist',80);N.measure(p,N.shift(day,-15),'waist',80);
  assert.doesNotMatch(N.report(p,day).advice,/Возможно плато/);
  const ws=N.range(day,14).map(d=>{
    N.stamp(p,d,'feel',4);N.stamp(p,d,'sleep',8);
    return {start:N.noon(p,d),exercises:[{sets:[{w:30,r:10}]}]};
  });
  assert.match(N.report(p,day,ws).advice,/Возможно плато/);
  N.stamp(p,day,'energy',1);
  assert.match(N.report(p,day).advice,/восстановление/);assert.equal(p.settings4.kcal,2100);
});
test('habit percentages count scheduled days, including zero XP',()=>{
  const p=profile(),h={id:'a',days:[1],ts:N.noon(p,N.shift(day,-8))};p.hlog={[day]:{a:0}};
  const a=N.habit(p,h,day);assert.deepEqual(a.rates,[100,50,50]);assert.equal(a.run,1);
});
test('two devices, independent fields, deletion tombstones, missing month fails safely',()=>{
  const a=profile(),b=profile();N.putFood(a,day,'a',{kcal:100},5);N.putFood(b,day,'b',{kcal:200},5);
  N.stamp(a,day,'sleep',8,7);N.stamp(b,day,'sleep',9,6);N.stamp(b,day,'energy',3,4);
  N.measure(a,day,'w',71,10);N.measure(b,day,'w',74,20);
  J.merge(a,b);assert.equal(N.total(N.foods(N.read(a,day))).kcal,300);assert.equal(N.read(a,day).sleep,8);
  assert.equal(N.read(a,day).energy,3);assert.equal(a.body[0].w,74);
  N.putFood(b,day,'b',{deleted:true},9);J.merge(a,b);assert.equal(N.foods(N.read(a,day)).length,1);
  assert.throws(()=>J.hydrate(J.split(a).profile,{}));
});
test('Telegram signatures expire, private chat only, fail closed without credentials',async()=>{
  const p=new URLSearchParams({auth_date:String(instant/1000),user:json({id:101})});
  const secret=createHmac('sha256','WebAppData').update('test').digest();
  p.set('hash',createHmac('sha256',secret).update([...p].map(x=>x.join('=')).join('\n')).digest('hex'));
  assert.ok(await validateInit(p.toString(),env,instant));
  assert.ok(!await validateInit(p.toString(),env,instant+310000));
  assert.ok(!await validateInit(p.toString()+'&user=0',env,instant));
  const e=ev('/plan');e.message.from.id=42;
  assert.equal((await bot.fetch(req(e),env)).status,403);
  assert.equal((await bot.fetch(req(ev('/plan')),{})).status,403);
});
const json=JSON.stringify;
const req=e=>new Request('https://example.test/hook',{method:'POST',headers:{'X-Telegram-Bot-Api-Secret-Token':'test'},body:json(e)});
test('mocked REST write, retry after conflict, reload from web, redelivery and API outage',async t=>{
  const root='projects/test/databases/default/documents/users/abc/';
  const doc=(k,j)=>({name:root+k,fields:{j:{stringValue:json(j)}},updateTime:'v1'});
  const data={'pv/profile':doc('pv/profile',profile()),'pb/main':doc('pb/main',{})};
  let conflict=true, sent=0, down=false;
  t.mock.method(globalThis,'fetch',async(url,o)=>{
    if(url.includes('securetoken'))return Response.json({user_id:'abc',id_token:'mock'});
    if(url.includes('telegram.org')){sent++;return Response.json({ok:true});}
    if(down)throw Error('offline');
    const body=JSON.parse(o.body);
    if(url.endsWith(':batchGet'))return Response.json(body.documents.map(k=>({found:data[k.slice(root.length)]})));
    if(conflict){conflict=false;return new Response('',{status:409});}
    for(const w of body.writes){
      const k=w.update.name.slice(root.length);
      assert.deepEqual(w.currentDocument,data[k]?{updateTime:data[k].updateTime}:{exists:false});
      data[k]={...w.update,updateTime:'v2'};
    }
    return Response.json({});
  });
  for (let i=0;i<2;i++)assert.equal((await bot.fetch(req(ev('Вес 78')),env)).status,200);
  assert.equal(sent,1);
  const p=JSON.parse(data['pv/profile'].fields.j.stringValue);
  J.hydrate(p,Object.fromEntries(p.months4.map(m=>[m,JSON.parse(data['pv/d'+m].fields.j.stringValue)])));
  assert.equal(N.series(p)[0].w,78);
  assert.ok(!json(data['pb/main']).includes('body'));
  down=true;assert.equal((await bot.fetch(req(ev('100 ккал',2)),env)).status,503);
});
test('rescheduling a periodic task hides it until the selected day',()=>{
  const p=profile(), next=N.shift(day,4);
  N.move(p,day,'measure',next);
  assert.ok(!N.plan(p,N.shift(day,2)).some(t=>t.id==='measure'));
  assert.ok(N.plan(p,next).some(t=>t.id==='measure'));
});
test('a configured evening summary keeps its slot even on a busy day',()=>{
  const p=profile();p.settings4.evening=true;
  const am=reminder(p,[],{},instant);
  assert.ok(am);
  assert.equal(reminder(p,[],am,instant+2*3600000),null);
  assert.equal(reminder(p,[],am,instant+13*3600000).slot,'pm');
});
test('undo survives offline merges and preserves other legacy readings on the same day',()=>{
  for(const entry of ['100 ккал','Вес 79','Спал 7 ч','Талия 84 см']){
    const p=profile(), state={};
    handle(p,state,entry);
    const offline=structuredClone(p);
    handle(p,state,'/undo',2);
    J.merge(offline,p);
    const r=N.read(offline,day);
    assert.ok(!r.sleep&&!N.foods(r).length&&!offline.body.length&&!offline.meas.length,entry);
  }
  const p=profile(), s={};
  p.body=[{id:'one',d:instant,w:71},{id:'two',d:instant+5,w:72}];
  handle(p,s,'Вес 70');
  const copy=structuredClone(p);
  handle(p,s,'/undo',2);
  J.merge(copy,p);
  assert.deepEqual(copy.body.map(x=>x.w),[71,72]);
  N.stamp(p,day,'deleted_body_one',true);
  assert.deepEqual(J.merge(copy,p).body.map(x=>x.w),[72]);
});
