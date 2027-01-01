// Personal worker. One pinned pair per deployment, no admin permissions.
import {Daily as N, Journal4} from '../src/js/53-daily.mjs';

const utf=s=>new TextEncoder().encode(s);
const hmacKey=(raw,op)=>crypto.subtle.importKey('raw',raw,{name:'HMAC',hash:'SHA-256'},false,[op]);
export async function validateInit(raw,env,now=Date.now()) {
  try {
    const params=new URLSearchParams(raw);
    if(!env.BOT_TOKEN||new Set(params.keys()).size!==params.size) return false;
    const hash=params.get('hash'), age=now/1000-Number(params.get('auth_date'));
    if(!/^[a-f0-9]{64}$/.test(hash)||!(age>=-30&&age<=300))return false;
    params.delete('hash');params.sort();
    const text=[...params].map(([k,v])=>k+'='+v).join('\n');
    const key=await crypto.subtle.sign('HMAC',await hmacKey(utf('WebAppData'),'sign'),utf(env.BOT_TOKEN));
    const valid=await crypto.subtle.verify('HMAC',await hmacKey(key,'verify'),Uint8Array.from(hash.match(/../g),s=>parseInt(s,16)),utf(text));
    return valid&&String(JSON.parse(params.get('user')).id)===env.TG_USER_ID;
  }catch{return false;}
}
const json=JSON.stringify;
const url=(env,view='today')=>new URL('/app?view='+view,env.WORKER_URL).href;
const btn=(text,callback_data)=>({text,callback_data});
const keyboard=(env,more=[])=>({inline_keyboard:[...more,[btn('Записать вес','weight'),btn('Сон','sleep')],[btn('План','plan'),btn('Замеры','measure'),btn('Неделя','week')],[{text:'Открыть приложение',web_app:{url:url(env)}},{text:'Питание',web_app:{url:url(env,'nutrition')}}]]});
const shown=(p,day,ws,time)=>N.plan(p,day,ws,time).filter(t=>!t.done);
export function reminder(p,ws,state,instant){
  const c=N.cfg(p),{day,time}=N.clock(p,instant);
  if(!c.notify||!(c.limit>0)||!c.am||!c.pm)return null;
  const quiet=c.quiet>c.wake?time>=c.quiet||time<c.wake:time>=c.quiet&&time<c.wake;
  if(quiet)return null;
  const sent=state.day===day?(state.sent||[]):[];
  if(sent.length>=Math.min(c.limit,3))return null;
  const minute=s=>Number(s.slice(0,2))*60+Number(s.slice(-2));
  const recent=t=>minute(time)>=minute(t)&&minute(time)-minute(t)<45;
  const tasks=shown(p,day,ws,time).filter(t=>t.notify&&!c.muted?.includes(t.id));
  const weekly=c.weekly&&tasks.some(t=>t.id==='review'&&t.ready)&&recent(c.pm);
  const slot=weekly?'week':recent(c.am)?'am':c.evening&&recent(c.pm)?'pm':'extra';
  const eveningPending=(c.evening||c.weekly&&tasks.some(t=>t.id==='review'))&&time<c.pm;
  if(slot==='extra'&&eveningPending&&sent.length+1>=c.limit)return null;
  const due=tasks.filter(t=>t.ready&&(slot!=='extra'||recent(t.at))&&!sent.some(s=>s.ids.includes(t.id)));
  if(sent.some(s=>s.slot===slot)||(!weekly&&!due.length))return null;
  const n=c.start?N.diff(day,c.start)+1:0;
  const text=weekly?N.report(p,day,ws).lines.join('\n'):
    (slot==='am'?'Доброе утро!'+(n>0?' День '+n:''):slot==='pm'?'Вечерняя отметка':'По плану')+'\n'+due.map(t=>'○ '+t.label).join('\n')+(c.kcal?'\nЦель · '+c.kcal+' ккал':'');
  return {day,slot,text,sent:[...sent,{slot,ids:weekly?['review']:due.map(t=>t.id)}]};
}
export function processUpdate(p,ws,state,update,env,instant=Date.now()){
  const id=update.update_id;
  if(!Number.isSafeInteger(id)||state.seen?.includes(id))return null;
  state.seen=[...(state.seen||[]).slice(-499),id];
  const {day,time}=N.clock(p,instant),r=N.read(p,day), c=N.cfg(p), cb=update.callback_query?.data;
  const raw=(cb||update.message?.text||'').trim().slice(0,500), s=raw.toLowerCase();
  const reply=(text,extra=[],changed=false)=>({text,reply_markup:keyboard(env,extra),changed});
  if(state.awaiting?.day!==day||instant-state.awaiting.at>900000) delete state.awaiting;
  const prompt=i=>{
    const [key,l]=N.measures[i];
    state.awaiting={key,i,day,at:instant};
    const last=(p.meas||[]).filter(x=>x[key]).sort((a,b)=>b.d-a.d)[0];
    return reply(l+' в см · прошлый результат '+N.num(last?.[key]),[[btn('Пропустить','next:'+i),btn('Закончить','plan')]]);
  };
  if(s==='/food'||s==='сколько я съел сегодня?'){
    const a=N.foods(r), t=N.total(a);
    return reply(a.length?'Записано '+N.num(t.kcal)+' ккал · Б '+N.num(t.protein)+' · Ж '+N.num(t.fat)+' · У '+N.num(t.carbs)+(c.kcal?' · остаток '+N.num(c.kcal-t.kcal)+' ккал':''):'Пока нет записей.');
  }
  if(s==='/help')return reply('/plan · /measure · /week · /food · /undo\nВес 80,7 · Спал 7 ч 30 мин · Талия 81 см · 8500 шагов · 205 ккал Б16 Ж7 У19 · Закрой дневник · Сегодня заболел · Перенеси тренировку на завтра');
  if(s==='weight'||s==='sleep'){
    state.awaiting={day,at:instant,key:s==='weight'?'w':'sleep'};
    return reply(s==='weight'?'Сколько килограммов?':'Сколько часов? Например 7,5 или «Спал 7 ч 30 мин».');
  }
  if(s==='measure'||s==='/measure')return prompt(0);
  if(s.startsWith('next:')&&Number(s.slice(5))===state.awaiting?.i){
    if(state.awaiting.i+1<N.measures.length)return prompt(state.awaiting.i+1);
    delete state.awaiting;return reply('Замеры завершены.');
  }
  if(['plan','/start','/plan','мой план','план','/habits'].includes(s)){
    delete state.awaiting;
    const a=shown(p,day,ws,time), buttons=a.filter(t=>t.id.startsWith('h')&&t.id.length<=36).slice(0,12).map(t=>[btn('✓ '+t.label.slice(0,40),'tick:'+day+':'+t.id.slice(1))]);
    const n=c.start?N.diff(day,c.start)+1:0;
    return reply((n>0?'День '+n+' · ':'')+day+'\n'+(a.map(t=>'○ '+t.label+' · '+t.at).join('\n')||'План выполнен')+
      (c.kcal?'\nЦель · '+c.kcal+' ккал':'')+'\n'+N.recovery(r),buttons);
  }
  if(s==='week'||s==='/week'||s.includes('за неделю')) return reply(N.report(p,day,ws).lines.join('\n'));
  if(s==='отменить'||s==='/undo'||s.startsWith('undo:')){
    const u=state.undo;
    if(!u||u.day!==day||s.includes(':')&&s!=='undo:'+u.id)return reply('Эту запись уже нельзя отменить здесь.');
    for(const part of u.parts) if(json(p[part.k]?.[part.key])!==part.after)return reply('Запись уже изменена. Проверьте её в приложении.');
    if(u.arrays.some(a=>json(N.onDay(p,a.k,day))!==a.after))return reply('Замер изменён. Проверьте приложение.');
    // An undo is a new revision. Silent deletion would resurrect values on offline clients.
    for(const part of u.parts){
      const o=p[part.k]??={}, current=o[part.key]||{}, before=part.before||{};
      if(part.k!=='days4'){
        if(!part.before)delete o[part.key];else o[part.key]=before;
        continue;
      }
      for(const [key,at] of Object.entries(current.updated||{})){
        if(before.updated?.[key]===at&&before[key]===current[key])continue;
        N.stamp(p,part.key,key,before[key]??(key.startsWith('tick_')?false:null),Math.max(instant,at+1));
      }
      for(const [key,item] of Object.entries(current.food||{})){
        if(!before.food?.[key])current.food[key]={id:key,at:Math.max(instant,item.at+1),deleted:true};
      }
    }
    for(const {k,before,after} of u.arrays){
      const row=JSON.parse(after);
      if(!before){
        p[k]=p[k].filter(x=>x.id!==row.id);
        N.stamp(p,day,'deleted_'+k+'_'+row.id,true,instant);
      }else{
        const entry=N.onDay(p,k,day);
        for(const [field,at] of Object.entries(row.changed4||{})){
          if(before.changed4?.[field]===at&&before[field]===row[field])continue;
          entry[field]=before[field]??null;
          entry.changed4[field]=Math.max(instant,at+1);
        }
      }
    }
    delete state.undo;delete state.awaiting;
    return reply('Отменено. Можно прислать исправленную запись.',[],true);
  }
  const i=state.awaiting?.i;
  const measured=state.awaiting&&/^\d+(?:[.,]\d+)?$/.test(s);
  const parsed=measured?{key:state.awaiting.key,value:Number(s.replace(',','.'))}:N.parse(raw,p,day);
  const tick=cb?.startsWith('tick:')&&cb.split(':')[1]===day?cb.split(':')[2]:null;
  if(parsed.error&&!tick)return reply(parsed.error);
  const {key,value,item}=parsed;
  const parts=[], arrays=[];
  function track(k,key){parts.push({k,key,before:structuredClone(p[k]?.[key])});}
  const stamp=(k,v)=>N.stamp(p,day,k,v,instant);
  const label={w:'Вес, кг',sleep:'Сон, ч',steps:'Шаги',mode:'Режим болезни',skip_train:'Отдых',closed:'Дневник завершён',move:'Перенос на завтра'};
  let text=label[key]||'';
  if(tick){
    const h=p.habits?.find(h=>h.id===tick&&!h.auto&&N.dueHabit(p,h,day));
    if(!h||!shown(p,day,ws,time).some(t=>t.id==='h'+tick))return reply('План уже изменился.');
    track('hlog',day);track('days4',day);
    const xp=[5,10,15][h.d]||5;
    ((p.hlog??={})[day]??={})[tick]=xp;stamp('tick_'+tick,xp);stamp('time_h'+tick,time);
    text=h.name;
  }else if(key==='move'){
    track('days4',day);track('days4',N.shift(day,1));
    try{N.move(p,day,'train',N.shift(day,1));}catch(e){return reply(e.message);}
  }else if(key==='food'&&N.validate(key,item)){
    track('days4',day);N.putFood(p,day,'tg'+id,item,instant);
    text=item.name+' · '+(item.approx?'≈':'')+N.num(item.kcal)+' ккал. Всего '+N.num(N.total(N.foods(N.read(p,day))).kcal);
  }else if(key==='mode'||key==='skip_train'||key==='closed'&&N.foods(r).length){
    track('days4',day);stamp(key,value);
  }else if(N.validate(key,value)){
    if(key==='sleep'||key==='steps'){track('days4',day);stamp(key,value);}
    else {
      const k=key==='w'?'body':'meas';
      arrays.push({k,before:structuredClone(N.onDay(p,k,day))});
      N.measure(p,day,key,value,instant);track('days4',day);stamp('removed_'+k,false);
      text=text||N.measures.find(m=>m[0]===key)?.[1]+' · см';
    }
    text+=' · '+N.num(value);
  }else return reply('Проверьте значение и единицы. Запись не добавлена.');
  for(const part of parts)part.after=json(p[part.k]?.[part.key]);
  for(const part of arrays)part.after=json(N.onDay(p,part.k,day));
  state.undo={day,id,parts,arrays};delete state.awaiting;
  const undo=[btn('Отменить','undo:'+id)];
  if(measured&&i!=null&&i+1<N.measures.length){
    const next=prompt(i+1);next.text='Записано · '+text+'\n'+next.text;next.changed=true;next.reply_markup.inline_keyboard.unshift(undo);return next;
  }
  return reply('Записано · '+text,[undo],true);
}

// The refresh credential belongs to the owner, so existing Firebase rules still apply.
let session;
async function token(env){
  if(session?.uid===env.FIREBASE_UID&&session.until>Date.now())return session.token;
  const res=await fetch('https://securetoken.googleapis.com/v1/token?key='+encodeURIComponent(env.FIREBASE_API_KEY),{
    method:'POST',body:new URLSearchParams({grant_type:'refresh_token',refresh_token:env.FIREBASE_REFRESH_TOKEN})});
  if(!res.ok)throw Error('Authentication unavailable');
  const data=await res.json();
  if(!data.id_token||data.user_id!==env.FIREBASE_UID)throw Error('Incorrect binding');
  session={uid:data.user_id,token:data.id_token,until:Date.now()+3000000};return session.token;
}
function store(env,auth){
  const base='projects/'+env.FIREBASE_PROJECT+'/databases/default/documents', path=base+'/users/'+env.FIREBASE_UID+'/';
  async function post(route,body){
    const res=await fetch('https://firestore.googleapis.com/v1/'+base+route,{method:'POST',headers:{Authorization:'Bearer '+auth,'Content-Type':'application/json'},body:json(body)});
    if(!res.ok)throw Error(res.status===409||res.status===400?'Conflict':'Firestore unavailable');return res.json();
  }
  async function read(names) {
    const docs=await post(':batchGet',{documents:names.map(n=>path+n)});
    return Object.fromEntries(docs.filter(x=>x.found).map(({found:x})=>[x.name.slice(path.length),x]));
  }
  const write=(name,doc,fields)=>({update:{name:path+name,fields:{...doc?.fields,...fields}},currentDocument:doc?{updateTime:doc.updateTime}:{exists:false}});
  const field=obj=>({j:{stringValue:json(obj)}});
  const decode=doc=>JSON.parse(doc.fields.j.stringValue);
  return async fn=>{
    const docs=await read(['pv/profile','pb/main','pv/telegram']);
    const pv=docs['pv/profile'],head=docs['pb/main'],bot=docs['pv/telegram'];
    if(!pv||!head)return null;
    const p=decode(pv),state=bot?decode(bot):{},d=N.clock(p).day;
    if(state.undo?.day!==d)delete state.undo;
    const months=p.months4||[], recent=months.filter(m=>m>=N.shift(d,-90).slice(0,7)&&m<=N.shift(d,1).slice(0,7));
    const work=Object.keys(JSON.parse(head.fields.wm?.stringValue||'{}')).filter(m=>m>=N.shift(d,-31).slice(0,7).replace('-',''));
    if(!recent.every(m=>/^\d{4}-\d\d$/.test(m))||!work.every(m=>/^\d{6}$/.test(m)))throw Error('Bad index');
    const names=[...recent.map(m=>'pv/d'+m),...work.map(m=>'w/'+m)];
    const more=names.length?await read(names):{};
    p.months4=recent;
    Journal4.hydrate(p,Object.fromEntries(recent.map(m=>[m,decode(more['pv/d'+m])])));
    const result=fn(p,work.flatMap(m=>decode(more['w/'+m])),state);
    if(!result)return null;
    const writes=[write('pv/telegram',bot,field(state))];
    if(result.slot) {
      // Only dispatch against the observed profile revision.
      writes.push(write('pb/main',head,{}));
    }
    if(result.changed) {
      const {profile,chunks}=Journal4.split(p);
      profile.months4=[...new Set([...months,...Object.keys(chunks)])].sort();
      const pt={integerValue:String(Math.max(Date.now(),Number(head.fields.pt?.integerValue||0)+1))};
      writes.push(write('pv/profile',pv,{...field(profile),t:pt}),write('pb/main',head,{pt,h:{stringValue:crypto.randomUUID()}}));
      // Undoing a day's only entry must also clear the old month document.
      for(const m of recent) chunks[m]??={};
      for(const [m,r] of Object.entries(chunks)){
        const key='pv/d'+m;
        if(json(r)!==more[key]?.fields.j.stringValue)writes.push(write(key,more[key],field(r)));
      }
    }
    await post(':commit',{writes});return result;
  };
}
async function run(env,fn){
  const apply=store(env,await token(env));
  for(let i=0;i<3;i++)try{return await apply(fn);}catch(e){if(i===2||e.message!=='Conflict')throw e;}
}
async function telegram(env,method,data){
  for(let i=0;i<3;i++){
    const res=await fetch('https://api.telegram.org/bot'+env.BOT_TOKEN+'/'+method,{method:'POST',headers:{'Content-Type':'application/json'},body:json(data)});
    if(res.ok)return;
    // Retry an explicit rejection only. A timeout may already have delivered the message.
    const wait=(await res.json().catch(()=>({}))).parameters?.retry_after;
    if(res.status!==429||!(wait>=0&&wait<=8)||i===2)throw Error('Telegram unavailable');
    await new Promise(resolve=>setTimeout(resolve,wait*1000));
  }
}
async function send(env,result){
  if(result)await telegram(env,'sendMessage',{chat_id:env.TG_USER_ID,text:result.text.slice(0,4000),reply_markup:result.reply_markup||keyboard(env)});
}
export default {
  async fetch(req,env){
    const u=new URL(req.url);
    const deny=()=>new Response('Forbidden',{status:403});
    if(!env.TG_USER_ID||!env.BOT_TOKEN||!env.FIREBASE_UID)return deny();
    if(u.pathname==='/app'&&req.method==='GET'){
      const view=['nutrition','insights'].includes(u.searchParams.get('view'))?u.searchParams.get('view'):'today';
      const target=new URL(env.APP_URL);target.hash=view;
      // The Telegram signature gates the launch, never a substitute for Firebase sign-in.
      const script=`const data=new URLSearchParams(location.hash.slice(1)).get('tgWebAppData');history.replaceState(null,'',location.pathname);fetch('/init',{method:'POST',body:data}).then(r=>{if(r.ok)location.replace(${json(target.href)});else document.body.textContent='Откройте приложение заново из бота.'}).catch(()=>document.body.textContent='Проверьте подключение и откройте приложение снова.');`;
      return new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body>Открываю Подход…<script>'+script+'</script>',{headers:{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer'}});
    }
    if(req.method!=='POST'||Number(req.headers.get('content-length'))>65536)return deny();
    if(u.pathname==='/init')return await validateInit(await req.text(),env)?new Response(null,{status:204}):deny();
    if(u.pathname!=='/hook'||!env.HOOK_SECRET||req.headers.get('X-Telegram-Bot-Api-Secret-Token')!==env.HOOK_SECRET)return deny();
    try {
      const event=await req.json(), cb=event.callback_query, msg=cb?.message||event.message;
      if(!msg||msg.chat?.type!=='private'||String(msg.chat.id)!==env.TG_USER_ID||String((cb||msg).from?.id)!==env.TG_USER_ID)return deny();
      if(cb)await telegram(env,'answerCallbackQuery',{callback_query_id:cb.id}).catch(()=>{});
      const result=await run(env,(p,ws,state)=>processUpdate(p,ws,state,event,env));
      await send(env,result);return new Response('ok');
    }catch{return new Response('Unavailable',{status:503});}
  },
  async scheduled(e,env){
    const result=await run(env,(p,ws,state)=>{
      const due=reminder(p,ws,state,e.scheduledTime);
      if(!due)return null;
      state.day=due.day;state.sent=due.sent;
      return due;
    });
    await send(env,result);
  }
};
