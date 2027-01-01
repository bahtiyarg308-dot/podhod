/* Shared by the PWA and Telegram. All calendar keys are civil dates in the profile zone. */
export const Daily = (() => {
  const formatters = new Map(), dayMs = 86400000;
  const cfg = p => ({ zone:'Europe/Moscow', am:'08:00', pm:'21:00', quiet:'22:00', wake:'08:00',
    limit:1, weigh:1, measure:14, photo:0, review:7, ...p.settings4 });
  const modes = { normal:'Обычный', train:'Тренировка', rest:'Отдых', sick:'Болезнь', easy:'Восстановление',
    trip:'Поездка', holiday:'Праздники', scales:'Без весов', gym:'Без зала', min:'Минимум', maintain:'Поддержание' };
  const measures = [['chest','Грудь'],['waist','Талия'],['hips','Ягодицы'],['neck','Шея'],['belly','Живот'],
    ...[['arm','Бицепс'],['fore','Предплечье'],['thigh','Бедро'],['calf','Икра']].flatMap(([k,l])=>[['L','лев.'],['R','прав.']].map(([s,t])=>[k+s,l+' '+t]))];
  function clock(p, at=Date.now()) {
    let z = p.settings4?.zone || 'Europe/Moscow';
    if (!formatters.has(z)) {
      try { formatters.set(z,new Intl.DateTimeFormat('sv-SE',{timeZone:z,dateStyle:'short',timeStyle:'short',hourCycle:'h23'})); }
      catch { return clock({},at); }
    }
    const [day,time] = formatters.get(z).format(at).split(' ');
    return {day,time};
  }
  const shift = (d,n) => new Date(Date.parse(d)+n*dayMs).toISOString().slice(0,10);
  const diff = (a,b) => Math.round((Date.parse(a)-Date.parse(b))/dayMs);
  const validDate = d => /^\d{4}-\d\d-\d\d$/.test(d) && Number.isFinite(Date.parse(d)) && shift(d,0)===d;
  const dow = d => new Date(d).getUTCDay();
  function noon(p,d) {
    const t=Date.parse(d+'T12:00Z'), local=clock(p,t);
    return 2*t-Date.parse(local.day+'T'+local.time+'Z');
  }
  const range = (d,n) => Array.from({length:n},(_,i)=>shift(d,i+1-n));
  const read = (p,d) => p.days4?.[d] || {};
  const write = (p,d) => (p.days4 ??= {})[d] ??= {};
  const stamp = (p,d,key,value,at=Date.now()) => {
    const r=write(p,d);
    r[key]=value;
    (r.updated ??= {})[key]=at;
  };
  const entryDate = (p,x) => x.date4 || clock(p,x.d).day;
  const onDay = (p,k,d) => (p[k]||[]).find(x=>entryDate(p,x)===d);
  function measure(p,d,key,value,at=Date.now()) {
    const k=key==='w'?'body':'meas', list=p[k]??=[];
    let x=onDay(p,k,d);
    if (!x) { x={id:k+d,d:noon(p,d),date4:d}; list.push(x); }
    const flag='deleted_'+k+'_'+x.id;
    if(read(p,d)[flag])stamp(p,d,flag,false,at);
    x[key]=value; (x.changed4??={})[key]=at;
    return x;
  }
  const mean = values => {
    const v=values.filter(Number.isFinite);
    return v.length?v.reduce((a,b)=>a+b,0)/v.length:null;
  };
  const round = x => Math.round(x*10)/10;
  const num = v => Number.isFinite(v)?String(round(v)).replace('.',','):'—';
  const macros=['kcal','protein','fat','carbs'];
  const foods = r => Object.values(r.food||{}).filter(x=>x && !x.deleted).sort((a,b)=>a.at-b.at);
  const total = list => Object.fromEntries(macros.map(k=>[k,list.length&&list.every(x=>Number.isFinite(x[k]))?round(list.reduce((s,x)=>s+x[k],0)):null]));
  function portion(x,grams) {
    if (!(grams>0 && grams<=50000 && x.grams>0)) throw Error('Проверьте массу порции');
    const base=x.base||Object.fromEntries(macros.map(k=>[k,Number.isFinite(x[k])?x[k]/x.grams:null]));
    return {...x,base,grams,...Object.fromEntries(macros.map(k=>[k,base[k]==null?null:round(base[k]*grams)]))};
  }
  function putFood(p,d,id,item,at=Date.now()) {
    const r=write(p,d);
    (r.food??={})[id]={...item,id,at};
    if (r.closed) stamp(p,d,'closed',false,at);
  }
  function parse(raw,p,d) {
    const s=raw.trim().toLowerCase().replace(/ё/g,'е').replace(/,/g,'.').replace(/\s+/g,' ').replace(/^(сегодня |добавь |съел |запиши )/,'');
    let m;
    if ((m=s.match(/^вес (\d+(?:\.\d+)?)\s*(кг|г)?$/))) return {key:'w',value:+m[1]/(m[2]==='г'?1000:1)};
    if ((m=s.match(/^(?:сон|спал) (\d+(?:\.\d+)?)\s*(?:час(?:а|ов)?|ч)?(?:\s*(\d{1,2})\s*(?:мин(?:ут[ыа]?)?|м))?$/)) && !(+m[2]>=60))
      return {key:'sleep',value:+m[1]+(Number(m[2])||0)/60};
    if ((m=s.match(/^(?:прошел )?(\d+) шаг(?:ов|а|и)?$/))) return {key:'steps',value:+m[1]};
    if ((m=s.match(/^талия (\d+(?:\.\d+)?)\s*(см|мм|м)?$/))) return {key:'waist',value:+m[1]*(m[2]==='м'?100:m[2]==='мм'?.1:1)};
    if (/^заболел[а]?$/.test(s)) return {key:'mode',value:'sick'};
    if (/^не тренировался$/.test(s)) return {key:'skip_train',value:'Отдых'};
    if (/^перенеси тренировку на завтра$/.test(s)) return {key:'move'};
    if (/^(завершить|закрой) (дневник|день)$/.test(s)) return {key:'closed',value:true};
    if ((m=s.match(/^(\d+(?:\.\d+)?)\s*(?:ккал|калорий)(?: б(\d+(?:\.\d+)?) ж(\d+(?:\.\d+)?) у(\d+(?:\.\d+)?))?$/)))
      return {key:'food',item:{name:'Быстрая запись',kcal:+m[1],protein:m[2]?+m[2]:null,fat:m[3]?+m[3]:null,carbs:m[4]?+m[4]:null,source:'Вручную'}};
    if ((m=s.match(/^(\d+(?:\.\d+)?)\s*(грамм(?:ов|а)?|г|кг) (.+)$/))) {
      const match=Object.values(p.products4||{}).filter(x=>!x.deleted&&x.name.toLowerCase().replace(/ё/g,'е').replace(/а$/,'')===m[3].replace(/а$/,''));
      const g=+m[1]*(m[2]==='кг'?1000:1);
      if (match.length===1 && g>0 && g<=50000) return {key:'food',item:portion(match[0],g)};
      return {error:'Уточните продукт и КБЖУ в «Питании» или укажите итог порции, например «205 ккал Б16 Ж7 У19».'};
    }
    return {error:'Что записать? Например «Вес 80,7», «Спал 7 ч 30 мин», «205 ккал» или «8500 шагов».'};
  }
  function validate(key,v) {
    if (key==='food') return !!v && Number.isFinite(v.kcal) && v.kcal>0 && v.kcal<=50000 && macros.slice(1).every(k=>v[k]==null||Number.isFinite(v[k])&&v[k]>=0&&v[k]<=5000);
    const [lo,hi]=({w:[20,400],sleep:[0,24],steps:[0,200000]})[key]||[10,300];
    return Number.isFinite(v)&&v>=lo&&v<=hi&&(key!=='steps'||Number.isInteger(v));
  }
  const dueHabit = (p,h,d) => !h.off&&!h.ar&&(!h.ts||clock(p,h.ts).day<=d)&&(!h.days?.length||h.days.includes(dow(d)));
  function habit(p,h,d) {
    const history=range(d,90).filter(k=>dueHabit(p,h,k)), done=k=>p.hlog?.[k]?.[h.id]!=null;
    const rate=(n,offset=0)=>{
      const a=history.filter(k=>diff(d,k)>=offset&&diff(d,k)<n+offset);
      return a.length?Math.round(a.filter(done).length*100/a.length):null;
    };
    let run=0,best=0;
    const reasons=new Map(), times=[];
    for (const k of history) {
      const r=read(p,k), reason=r['skip_h'+h.id], time=r['time_h'+h.id];
      if (done(k)) { best=Math.max(best,++run); if(time) times.push(time); }
      else { if(k!==d) run=0; if(reason) reasons.set(reason,(reasons.get(reason)||0)+1); }
    }
    const missed=history.filter(k=>k!==d).slice(-3).filter(k=>!done(k)).length;
    return {history,run,best,rates:[rate(7),rate(30),rate(90)],prev:rate(7,7),reason:[...reasons].sort((a,b)=>b[1]-a[1])[0],
      usual:times.length>=3?times.sort()[Math.floor(times.length/2)]:null,
      tip:missed>=2?'Вернитесь с минимума. Попробуйте другое время.':run>=7?'Можно убрать напоминание или попробовать следующий уровень.':'Сохраните привычный ритм.'};
  }
  const template = (p,d) => (p.templates||[]).find(t=>t.id===(read(p,d).moved||p.plan?.[dow(d)]));
  const protectedDay = r => r.pain||['sick','easy','rest','gym','min'].includes(r.mode);
  function recovery(r) {
    if (r.pain||r.mode==='sick') return 'Отложите нагрузку. При выраженной боли или ухудшении самочувствия обратитесь за медицинской помощью.';
    if (protectedDay(r)) return 'Сегодня без зала. Оставьте время на восстановление.';
    if ((r.energy??5)<=2||(r.feel??5)<=2||r.fatigue>=4||Number.isFinite(r.sleep)&&r.sleep<6) return 'Если устали, облегчите занятие или отдохните. Не увеличивайте нагрузку.';
    if (['trip','holiday','scales'].includes(r.mode)) return 'Можно отмечать порции примерно. Не нужно компенсировать пропуски.';
    return 'Держитесь своего плана. Одна цифра на весах не определяет результат.';
  }
  function plan(p,d,ws=[],time='23:59') {
    const c=cfg(p), r=read(p,d), prev=read(p,shift(d,-1)), t=template(p,d), out=[];
    const simple=['sick','min'].includes(r.mode), away=['trip','scales','holiday'].includes(r.mode);
    const add=(id,label,done,when,enabled=true,notify=true)=>{
      if (!enabled||c.disabled?.includes(id)||c.paused?.[id]>=d||r['skip_'+id]&&!done) return;
      const at=r['later_'+id]||when;
      out.push({id,label,done:!!done,at,ready:at<=time,notify});
    };
    const due=(type,key)=>{
      if (!+c[type]) return false;
      if(type==='weigh'&&onDay(p,'body',d)||type==='measure'&&onDay(p,'meas',d)||r[type])return true;
      if(r['force_'+type]) return true;
      if(Object.entries(p.days4||{}).some(([k,a])=>k<d&&a['defer_'+type]>d))return false;
      if (type==='weigh' && c.weekdays?.length) return c.weekdays.includes(dow(d));
      const last=key?(p[key]||[]).map(x=>entryDate(p,x)).filter(k=>k<d).sort().at(-1):
        Object.keys(p.days4||{}).filter(k=>k<d&&read(p,k)[type]).sort().at(-1);
      const anchor=last||c.start;
      if(!anchor) return true;
      return last?diff(d,anchor)>=+c[type]:diff(d,anchor)>=0;
    };
    add('weigh','Записать вес',onDay(p,'body',d),c.am,!simple&&!away&&due('weigh','body'));
    add('sleep','Отметить сон',r.sleep!=null,c.am);
    add('feel','Как самочувствие?',r.feel,c.am);
    add('measure','Снять замеры',onDay(p,'meas',d),c.am,!simple&&due('measure','meas'));
    add('photo','Сделать фото',r.photo,c.am,!simple&&due('photo'));
    add('food',away?'Оценить порцию':'Записать питание',foods(r).length,'10:00',!simple);
    add('train',t?.name||'Тренировка',ws.some(w=>clock(p,w.start).day===d),'12:00',!protectedDay(r)&&(!!t||r.mode==='train'));
    add('steps','Шаги · '+c.steps,r.steps>=c.steps,'17:00',!!c.steps&&!simple&&!r.pain&&r.mode!=='easy');
    for (const h of p.habits||[]) {
      if(!dueHabit(p,h,d)||h.auto||((simple||r.pain)&&['s','v'].includes(h.cat))) continue;
      const stats=habit(p,h,d), small=simple||(r.energy??5)<=2||stats.tip.startsWith('Вернитесь');
      add('h'+h.id,h.name+(small&&h.minimum?' · '+h.minimum:''),p.hlog?.[d]?.[h.id]!=null,h.time||stats.usual||'12:00',true,!h.silent);
    }
    add('closed','Завершить дневник',r.closed,c.pm,!!foods(r).length);
    add('energy','Итоги дня',r.energy,c.pm,!simple);
    add('catch','Вчерашний дневник',r.catch,c.am,!simple&&foods(prev).length&&!prev.closed);
    add('review','Разбор недели',r.review,c.pm,!simple&&c.review>0&&(r.force_review||c.review===7&&dow(d)===0||c.review!==7&&due('review')));
    add('goal','Проверить цели',r.goal,c.pm,!simple&&(r.force_goal||d===c.end||d.endsWith('-01')));
    return out.sort((a,b)=>Number(a.done)-Number(b.done)||a.at.localeCompare(b.at));
  }
  function move(p,d,id,to) {
    if(!validDate(to)||to<=d) throw Error('Выберите будущую дату');
    if(id==='train') {
      const t=template(p,d);
      if(!t||template(p,to)||protectedDay(read(p,to))) throw Error('Проверьте программу и выберите свободный день');
      stamp(p,to,'moved',t.id);
    } else if (['measure','weigh','review','photo','goal'].includes(id)) {stamp(p,to,'force_'+id,true);stamp(p,d,'defer_'+id,to);}
    else throw Error('Для ежедневного действия выберите время');
    stamp(p,d,'skip_'+id,'Перенос');
  }
  function series(p,ws=[]) {
    const rows=new Map(), row=d=>{if(!rows.has(d)) rows.set(d,{day:d}); return rows.get(d);};
    for(const [d,r] of Object.entries(p.days4||{})) {
      const list=foods(r);
      Object.assign(row(d),{sleep:r.sleep,steps:r.steps,energy:r.energy,feel:r.feel,mode:r.mode,closed:r.closed,approx:list.some(x=>x.approx)},total(list));
    }
    for (const x of p.body||[]) row(entryDate(p,x)).w=x.w;
    for (const x of p.meas||[]) row(entryDate(p,x)).waist=x.waist;
    for (const w of ws) {
      const a=row(clock(p,w.start).day);
      a.sessions=(a.sessions||0)+1;
      for(const x of w.exercises||[]) for(const s of x.sets||[]) if(!s.warm&&s.w>0&&s.r>0) a.volume=(a.volume||0)+s.w*s.r;
    }
    for(const [d,v] of Object.entries(p.hlog||{})) row(d).habits=Object.keys(v).length;
    return [...rows.values()].sort((a,b)=>a.day.localeCompare(b.day));
  }
  function report(p,d,ws=[]) {
    const all=series(p,ws).filter(r=>r.day<=d), c=cfg(p);
    const window=(n,offset=0)=>all.filter(r=>diff(d,r.day)>=offset&&diff(d,r.day)<n+offset);
    const weeks=[0,7,14,21].map(i=>window(7,i)), [a,b]=weeks, recent=window(14);
    const weights=l=>l.map(r=>r.w).filter(Number.isFinite);
    const avg=weeks.map(l=>mean(weights(l))), counts=weeks.map(l=>weights(l).length);
    const delta=counts[0]>=3&&counts[1]>=3?avg[0]-avg[1]:null;
    const full=l=>l.filter(r=>r.closed&&r.kcal>0), fed=full(recent);
    const waist=window(28).filter(r=>r.waist>0), wc=waist.length>=2?waist.at(-1).waist-waist[0].waist:null;
    const activity=weeks.map(l=>mean(l.map(r=>r.steps))), sleep=mean(a.map(r=>r.sleep));
    const sessions=a.reduce((n,r)=>n+(r.sessions||0),0), volume=weeks.map(l=>l.reduce((n,r)=>n+(r.volume||0),0));
    const recoveryData=recent.filter(r=>Number.isFinite(r.sleep)&&Number.isFinite(r.feel)).length;
    const ill=recent.some(r=>['sick','easy','trip','holiday','maintain'].includes(r.mode)||(r.feel??5)<=2||(r.energy??5)<=2||read(p,r.day).pain);
    const enough=counts.every(n=>n>=3), change=enough?avg[0]-avg[3]:null;
    const intake=mean(fed.map(r=>r.kcal)), rate=delta==null?null:delta/avg[1]*100;
    const last=weights(recent).slice(-2), jump=last.length===2&&Math.abs(last[1]-last[0])>=.7;
    let advice='Соберите хотя бы по три взвешивания в каждой неделе. Пересмотр пока преждевременен.';
    if(delta!=null) {
      if(rate<=-1) advice='Быстрое снижение. Не сокращайте питание. Обсудите темп и восстановление со специалистом.';
      else if(ill||sleep!=null&&sleep<6) advice='На динамику мог повлиять режим или самочувствие. Сначала восстановление.';
      else if(jump) advice='Резкое колебание может быть связано с водой. По одному скачку причина неизвестна.';
      else if(rate<-.2||wc!=null&&wc<-.5) advice='Вес или талия снижаются. Оснований дополнительно сокращать питание нет.';
      else if(!enough||fed.length<10||fed.some(r=>r.approx)||!c.kcal||Math.abs(intake-c.kcal)>c.kcal*.1) advice='Сверьте полноту дневника и цель. Для оценки плато нужны четыре недели наблюдений.';
      else if([a,b].some(l=>l.filter(r=>r.steps!=null).length<4)||activity[0]<activity[1]*.8||volume[0]<volume[1]*.8) advice='Проверьте регулярность активности и тренировок до пересмотра питания.';
      else if(recoveryData<7||!volume[0]||!volume[1]) advice='Проверьте сон, самочувствие и журнал нагрузки. Пока мало данных о восстановлении.';
      else if(Math.abs(change)<avg[3]*.005&&wc!=null&&Math.abs(wc)<=.5) advice='Возможно плато. Проверьте порции, движение и восстановление. Цель остаётся прежней.';
      else advice='Понаблюдайте ещё неделю. Устойчивое плато не подтверждено.';
    }
    const confidence=delta==null?'низкая':enough&&fed.length>=10&&recoveryData>=7&&!ill&&!jump&&!fed.some(r=>r.approx)?'выше средней':'ограниченная';
    const due=range(d,7).flatMap(k=>(p.habits||[]).filter(h=>dueHabit(p,h,k)).map(h=>p.hlog?.[k]?.[h.id]!=null));
    const lastReview=Object.keys(p.days4||{}).filter(k=>k<=d&&read(p,k).review).sort().at(-1);
    const next=c.review===7?shift(d,7-dow(d)):shift(lastReview&&diff(d,lastReview)<c.review?lastReview:d,c.review||7);
    const lines=[
      'Вес за неделю '+num(avg[0])+' кг ('+counts[0]+'/7) · ранее '+num(avg[1])+' кг ('+counts[1]+'/7)',
      'Δ средних за 14 дней '+num(delta)+' кг · '+num(rate)+'% за неделю. За 28 дней '+num(change)+' кг. Талия за 28 дней '+num(wc)+' см.',
      'Питание '+num(mean(full(a).map(r=>r.kcal)))+' ккал · закрыто '+full(a).length+'/7. Сон '+num(sleep)+' ч. Шаги '+num(activity[0])+'.',
      'Тренировок в журнале '+sessions+' · цель '+(p.goal||'—')+'. Объём с весом '+(volume[0]||'—')+' кг. Привычки '+num(due.length?100*due.filter(Boolean).length/due.length:null)+'%.',
      'За 14 дней закрыто '+fed.length+'/14, из них приблизительно '+fed.filter(r=>r.approx).length+'. Среднее '+num(intake)+' ккал. Шаги неделей ранее '+num(activity[1])+'.',
      advice,'Надёжность вывода '+confidence+'. '+(c.review?'Следующий обзор '+next:'Обзоры отключены')+'.'
    ];
    return {lines,avg,delta,counts,change,rate,advice,confidence,next,full:full(a).length};
  }
  return {cfg,modes,measures,clock,shift,diff,validDate,dow,noon,range,read,write,stamp,entryDate,onDay,measure,mean,round,num,macros,foods,total,portion,putFood,parse,validate,dueHabit,habit,template,protectedDay,recovery,plan,move,series,report};
})();

/* Only the month index travels with the private profile. Never put diary data in pb/main. */
export const Journal4 = (() => {
  function split(p) {
    const {days4,...profile}=p, chunks={};
    for (const [d,r] of Object.entries(days4||{})) {
      if(!Daily.validDate(d)) throw Error('Invalid diary date');
      (chunks[d.slice(0,7)]??={})[d]=r;
    }
    const months=Object.keys(chunks).sort();
    if(months.length) profile.months4=months;
    return {profile,chunks};
  }
  function hydrate(p,docs) {
    for(const m of p.months4||[]) {
      if(!/^\d{4}-\d\d$/.test(m)||!docs[m]) throw Error('Missing private month');
      Object.assign(p.days4??={},docs[m]);
    }
    delete p.months4;
    return p;
  }
  function merge(l,r) {
    if (r.settings4&&(!l.settings4||(r.settings4.at||0)>(l.settings4.at||0))) l.settings4=r.settings4;
    const newer=(a,b)=>{for(const [id,x] of Object.entries(b||{})) if(!a[id]||a[id].at<x.at) a[id]=x;};
    if(r.products4) newer(l.products4??={},r.products4);
    for(const [d,b] of Object.entries(r.days4||{})) {
      const a=Daily.write(l,d);
      if(b.food) newer(a.food??={},b.food);
      for(const [key,at] of Object.entries(b.updated||{})) {
        if((a.updated?.[key]||0)<at) Daily.stamp(l,d,key,b[key],at);
      }
    }
    for (const [d,a] of Object.entries(l.days4||{})) {
      for(const h of l.habits||[]) if(a['tick_'+h.id]!=null) {
        const log=(l.hlog??={})[d]??={};
        if(a['tick_'+h.id]===false) delete log[h.id]; else log[h.id]=a['tick_'+h.id];
      }
    }
    for (const key of ['body','meas']) {
      const map=new Map();
      for(const x of [...(l[key]||[]),...(r[key]||[])]) {
        const day=Daily.entryDate(l,x);
        // Keep distinct legacy entries (including repeated measurements) even on the same day.
        const d=x.id===key+day?day:day+'/'+x.id, old=map.get(d);
        if(!old) {map.set(d,x);continue;}
        for(const k of Object.keys(x)) {
          if(['d','id','date4','changed4'].includes(k)) continue;
          if(old[k]==null&&!old.changed4?.[k]||(old.changed4?.[k]||0)<(x.changed4?.[k]||0)) {
            old[k]=x[k]; (old.changed4??={})[k]=x.changed4?.[k]||0;
          }
        }
      }
      l[key]=[...map.values()].filter(x=>{
        const day=Daily.read(l,Daily.entryDate(l,x));
        return !day['removed_'+key]&&!day['deleted_'+key+'_'+x.id];
      });
    }
    return l;
  }
  return {split,hydrate,merge};
})();
