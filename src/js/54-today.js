/* Daily views share the existing sheet, action, storage and history machinery. */
MEAS.push(...Daily.measures.slice(3));
const DayUI = (() => {
  IN.photoCompare=x=>x.previousElementSibling.style.setProperty('--at',x.value+'%');
  const N=Daily, now=()=>N.clock(S.profile), date=()=>S.day4||now().day;
  const rec=()=>N.read(S.profile,date()), settings=()=>N.cfg(S.profile);
  const stamp=(key,value,d=date())=>N.stamp(S.profile,d,key,value);
  const save=(msg,close=true)=>{ if(close) S.sheets.pop(); saveProfile(); const pid=S.pid, stored=flush(); render(); if(msg) stored?.then(ok=>{if(ok&&S.pid===pid) toast(msg);}); };
  const button=(act,label,v='',cls='btn')=>`<button type="button" class="${cls}" data-act="${act}" ${act==='later4'?'aria-label="Изменить задание"':act==='date4'?'aria-label="Сменить дату"':''} data-v="${esc(v)}">${label}</button>`;
  const field=(k,l,v='',type='text',attrs='')=>`<label class="lbl">${l}<input class="field" id="d4-${esc(k)}" data-in="dailyDraft" data-f="${esc(k)}" type="${type}" value="${esc(v)}" ${attrs}></label>`;
  const dec=(k,l,v='',attrs='')=>field(k,l,v??'','text','inputmode="decimal" maxlength="10" '+attrs);
  const select=(k,l,opts,v)=>`<label class="lbl">${l}<select class="field" id="d4-${k}" data-in="dailyDraft" data-f="${k}">${Object.entries(opts).map(([id,t])=>`<option value="${esc(id)}" ${String(v)===id?'selected':''}>${esc(t)}</option>`).join('')}</select></label>`;
  const check=(k,l,on)=>`<label class="d4check"><input type="checkbox" id="d4-${k}" data-in="dailyDraft" data-f="${k}" ${on?'checked':''}>${l}</label>`;
  const el=k=>document.getElementById('d4-'+k), val=k=>el(k)?.value.trim()||'';
  const number=k=>!val(k)?null:/^\d+([.,]\d+)?$/.test(val(k))?Number(val(k).replace(',','.')):NaN;
  const grid=s=>'<div class="d4grid">'+s+'</div>';
  const sheet=(title,body,act,label='Сохранить',extra='')=>sheetHead(title)+`<div class="sheet-body d4form">${body}</div>${act?`<footer class="sheet-foot">${extra}${button(act,label,'','btn btn-primary')}</footer>`:''}`;
  function open(type,data={},opts={}){
    openSheet({type,d:clone(data),date:date(),...opts});
    if(type==='check4'||type==='quick4'||type==='measure4'){
      const input=$('#sheet-root .d4form input');
      if(input){input.focus({preventScroll:true});input.select();}
    }
  }
  IN.dailyDraft=x=>{if(top()?.d) top().d[x.dataset.f]=x.type==='checkbox'?x.checked:x.value;};
  const names={kcal:'Ккал',protein:'Белки',fat:'Жиры',carbs:'Углеводы',sleep:'Сон, ч',steps:'Шаги',energy:'Энергия',mood:'Настроение',feel:'Самочувствие',appetite:'Аппетит',fatigue:'Усталость мышц',w:'Вес, кг',volume:'Объём, кг',waist:'Талия, см',habits:'Привычки'};
  const tasks={weigh:'Вес',sleep:'Сон',feel:'Самочувствие',food:'Питание',closed:'Закрытие дневника',steps:'Шаги',train:'Зал',measure:'Замеры',photo:'Фото',review:'Обзор',energy:'Итоги дня',goal:'Цели',catch:'Вчерашняя запись'};
  const setDay=d=>{S.period4=null;S.day4=d===now().day?null:d; render();};
  const picker=()=>`<div class="d4date">${button('date4',icon('back'),'-1','icon-btn')}<label>${date()===now().day?'Сегодня':date().split('-').reverse().join('.')}<input type="date" data-ch="date4" value="${date()}" max="${now().day}" aria-label="Дата дневника"></label>${date()<now().day?button('date4',icon('chevron'),'1','icon-btn'):''}${button('open4',esc(N.modes[rec().mode||'normal']||'Режим')+' '+icon('chevron'),'mode','chip')}</div>`;
  CHG.date4=x=>{if(N.validDate(x.value)&&x.value<=now().day)setDay(x.value);};
  const list=()=>N.plan(S.profile,date(),S.workouts,date()===now().day?now().time:'23:59');
  const progress=(a,b)=>`<span class="d4bar"><i style="width:${b&&a?Math.min(100,a/b*100):0}%"></i></span>`;
  function summary() {
    const r=rec(), rows=N.foods(r), t=N.total(rows), c=settings(), n=t.kcal;
    const sub=n==null?'Пока нет записей':!c.kcal?'Записано':n<=c.kcal?'Осталось '+N.num(c.kcal-n):'Сверх цели '+N.num(n-c.kcal);
    return `<div class="d4summary"><div><strong>${rows.some(x=>x.approx)?'≈ ':''}${N.num(n)}</strong> ${c.kcal?'/ '+N.num(c.kcal):''} ккал<small>${sub}${r.closed?' · закрыто':''}</small></div>
      ${button('open4',icon('plus')+' Еда','food','btn btn-sm')}
      <div class="d4mac">${N.macros.slice(1).map(k=>`<div>${names[k]}${progress(t[k],c[k])}<b>${N.num(t[k])}</b>${c[k]?' / '+N.num(c[k]):''} г</div>`).join('')}</div></div>`;
  }
  function today() {
    const p=S.profile, c=settings(), r=rec(), d=date(), a=list(), done=a.filter(x=>x.done).length, next=a.find(x=>!x.done);
    const weights=p.body.filter(x=>N.entryDate(p,x)<=d).sort((a,b)=>b.d-a.d), last=weights[0];
    const rep=N.report(p,d,S.workouts), day=c.start?N.diff(d,c.start)+1:0;
    const title=day>0?'День '+day:'Сегодня', dateLabel=WD_FULL[N.dow(d)]+', '+dayMonth(new Date(d+'T12:00'));
    const nextTitle=next?esc(next.label):'На сегодня всё';
    const row=x=>`<div class="d4row ${x.done?'complete':''}" data-key="task${esc(x.id)}">
      ${button('task4',`<i>${x.done?icon('check'):''}</i><span>${esc(x.label)}</span><small>${esc(x.at)}</small>`,x.id,'d4task')}
      ${!x.done?button('later4','•••',x.id,'d4more'):''}</div>`;
    const groups=['Утро','День','Вечер'].map((l,i)=>{
      const rows=a.filter(x=>!x.done&&(x.at<'12:00'?0:x.at<'18:00'?1:2)===i);
      return rows.length?`<h3>${l}</h3>${rows.map(row).join('')}`:'';
    }).join('');
    return `<div class="daily4">${headHTML(title,LOGO+dateLabel)}${picker()}
      <section class="d4hero"><div><small>${esc(c.aim||'План на день')}</small><h2>${nextTitle}</h2>
      ${next?button('task4',(next.ready?'Начать':'В '+esc(next.at))+' '+icon('chevron'),next.id,'btn btn-primary'):button('nav','Посмотреть итоги','insights')}</div>
      <div class="d4ring"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44"/><circle cx="50" cy="50" r="44" pathLength="100" stroke-dasharray="${a.length?100*done/a.length:0} 100"/></svg><b>${done}<small> / ${a.length}</small></b></div></section>
      <div class="d4links">${button('nav','Питание','nutrition','chip')}${button('nav','Динамика','insights','chip')}${button('open4','Мой план','settings','chip')}${button('open4','+ Запись','quick','chip')}</div>
      ${!p.settings4?button('open4','Настроить цель и расписание '+icon('chevron'),'settings','btn btn-block'):''}
      ${summary()}<div class="d4weight">${button('task4',`Вес <b>${last?N.num(last.w)+' кг':'—'}</b>`,'weigh','chip')}
      ${button('nav',rep.delta==null?'История веса':N.num(rep.delta)+' кг / нед.','body','chip')}</div>
      <p class="d4hint">${esc(N.recovery(r))}${!navigator.onLine?' Нет сети. Записи останутся на устройстве.':''}</p>
      ${N.template(p,d)&&!N.protectedDay(r)&&!r.skip_train&&!c.disabled?.includes('train')?`<div class="d4work">${icon('log')} ${esc(N.template(p,d).name)} · ${a.some(x=>x.id==='train'&&x.done)?'записано':'по плану'}</div>`:''}
      ${groups}${done?`<details><summary>Готово · ${done}</summary>${a.filter(x=>x.done).map(row).join('')}</details>`:''}
      ${Object.keys(r).some(k=>k.startsWith('skip_')&&r[k]&&r[k]!=='Перенос')?button('restore4','Вернуть пропуски','','chip'):''}
      ${button('open4','Помощник по дневнику','ask','btn btn-block')}</div>`;
  }
  function task(id) {
    const p=S.profile, r=rec(), d=date(), t=N.template(p,d);
    if(id==='train') {
      if(N.protectedDay(r)) return toast(N.recovery(r));
      if(d!==now().day||list().find(x=>x.id===id)?.done) return go('log');
      return t?startWorkout(t):A.startEmpty();
    }
    if(id==='food') return go('nutrition');
    if(id==='closed'){ const was=r.closed;stamp('closed',!was);return save(was?'Дневник открыт':'Дневник завершён',false); }
    if(id==='catch'){setDay(N.shift(d,-1));return go('nutrition');}
    if(id==='review'){S.period4=null;stamp('review',true);save('',false);return go('insights');}
    if(id==='goal') return open('settings4',settings());
    if(id==='photo'){S.bodyTab='p';return go('body');}
    if(id==='measure') return open('measure4',N.onDay(p,'meas',d)||{},{i:0});
    if(id.startsWith('h')) {
      const h=p.habits.find(h=>'h'+h.id===id);
      if(h) return open('habit4',{level:r['level_'+h.id]||((r.mode==='sick'||r.mode==='min'||r.energy<=2||N.habit(p,h,d).tip.startsWith('Вернитесь'))?'minimum':'standard')},{h});
    }
    return open('check4',{...r,w:N.onDay(p,'body',d)?.w},{id});
  }
  SHEETS.mode4=sh=>sheet('Режим дня',select('mode','На выбранную дату',N.modes,sh.d.mode||'normal')+field('until','По дату включительно',sh.d.until||sh.date,'date')+'<p class="fine">Режим меняет задания и напоминания. Цели питания остаются прежними.</p>','modeSave4');
  SHEETS.check4=sh=>{
    const d=sh.d, keys=sh.id==='weigh'?['w']:sh.id==='steps'?['steps']:sh.id==='energy'?['energy','mood','appetite','fatigue','feel']:['sleep','feel','energy','mood','appetite','fatigue'];
    const scale={'':'Не отмечено',1:'1 · Очень низко',2:'2 · Низко',3:'3 · Средне',4:'4 · Высоко',5:'5 · Очень высоко'};
    return sheet(tasks[sh.id]||'Отметка',keys.map(k=>['w','steps','sleep'].includes(k)?dec(k,names[k],d[k]):select(k,names[k],scale,d[k]??'')).join('')+(keys.includes('feel')?check('pain','Есть боль или дискомфорт',d.pain):''),'checkSave4');
  };
  SHEETS.later4=sh=>sheet('Изменить задание',
    field('later','Напомнить после',sh.d.later||'18:00','time')+button('delay4','Отложить','later')+
    (['measure','weigh','photo','train','review','goal'].includes(sh.id)?field('to','Перенести на',sh.d.to||N.shift(sh.date,1),'date')+button('delay4','Перенести','move'):'')+
    field('note','Причина пропуска, если хотите',sh.d.note||'','text','maxlength="80"')+button('delay4','Пропустить сегодня','skip')+
    button('delay4','Пауза на неделю','pause')+button('delay4','Отключить','off'));
  const configFields={age:'Возраст',height:'Рост, см',reference:'Ориентир веса, кг',years:'Силовые, лет',basket:'Баскетбол, лет',kcal:'Ккал',protein:'Белки, г',fat:'Жиры, г',carbs:'Углеводы, г',steps:'Шагов в день',budget:'Бюджет блюда, ₽',weigh:'Вес, раз в N дней',measure:'Замеры, дней',photo:'Фото, дней',review:'Обзор, дней',limit:'Сообщений, 0–3'};
  const times={am:'Утро',pm:'Вечер',quiet:'Тишина с',wake:'Тишина до'};
  SHEETS.settings4=sh=>{
    const c=sh.d;
    return sheet('Мой план',
      '<label class="lbl">Заполнить пустые поля из личного JSON<input type="file" accept=".json,application/json" data-ch="prefill4"></label>'+
      field('aim','Цель',c.aim,'text','maxlength="80"')+grid(field('start','Начало',c.start,'date')+field('end','Контроль',c.end,'date'))+
      field('zone','Часовой пояс',c.zone)+grid(Object.entries(configFields).map(([k,l])=>dec(k,l,c[k])).join(''))+
      '<p class="fine">Ноль отключает периодическое задание. Обзор раз в 7 дней проходит по воскресеньям. Ориентир веса не попадает в историю.</p>'+
      field('weekdays','Взвешивания по дням (1–7 через пробел)',c.weekdays?.map?.(x=>x||7).join(' ')||c.weekdays||'')+
      field('avoid','Исключить из блюд, через запятую',c.avoid)+
      (!Object.keys(S.profile.plan||{}).length?check('ul','Добавить Верх / Низ A и Б · пн, вт, чт, пт',c.ul):button('planOpen','Изменить неделю'))+
      '<h3>Сводки Telegram</h3>'+grid(Object.entries(times).map(([k,l])=>field(k,l,c[k],'time')).join(''))+
      check('notify','Получать после подключения бота',c.notify)+check('evening','Вечерняя сводка',c.evening)+check('weekly','Обзор недели',c.weekly)+
      '<details><summary>Задания и уведомления</summary>'+Object.entries(tasks).map(([k,l])=>check('on'+k,l,!c.disabled?.includes(k))+check('msg'+k,'Упоминать в сводке',!c.muted?.includes(k))).join('')+'</details>'+
      (Object.keys(c.paused||{}).length||c.disabled?.some(id=>id.startsWith('h'))?check('reset','Снять паузы и вернуть отключённые привычки',false):''),
      'configSave4','Сохранить');
  };
  CHG.prefill4=async x=>{
    const f=x.files?.[0], sh=top(); if(!f||f.size>8192) return toast('Проверьте файл');
    try {
      const j=JSON.parse(await f.text()); if(top()!==sh||j.format!=='podhod-settings-v1') throw Error();
      for(const k of [...Object.keys(configFields),'zone','aim','start','end','ul']) {
        if(j[k]!=null && S.profile.settings4?.[k]==null && (typeof j[k]==='string'||typeof j[k]==='number'||k==='ul')) sh.d[k]=j[k];
      }
      sh.key=uid(); render(); toast('Проверьте и сохраните настройки');
    } catch {toast('Нужен файл настроек Подхода');}
  };
  function configSave() {
    const p=S.profile,c=settings(), old=c.kcal;
    for(const k of Object.keys(configFields)){
      const n=number(k);
      if(n!=null&&(!Number.isFinite(n)||n<0||n>({limit:3,steps:200000,budget:100000,age:120,height:260,reference:400,kcal:20000}[k]||1500)||!['reference','height','years','basket'].includes(k)&&!Number.isInteger(n))) return toast('Проверьте поле «'+configFields[k]+'»');
      c[k]=n;
    }
    for(const k of ['aim','zone','start','end','avoid',...Object.keys(times)]) c[k]=val(k);
    if(Object.keys(times).some(k=>!c[k])||c.start&&c.end&&c.start>c.end) return toast('Проверьте даты и время');
    try {new Intl.DateTimeFormat('ru',{timeZone:c.zone});} catch {return toast('Укажите пояс, например Europe/Moscow');}
    c.weekdays=val('weekdays')?val('weekdays').split(/[ ,]+/).map(Number):[];
    if(c.weekdays.some(x=>!Number.isInteger(x)||x<1||x>7)) return toast('Дни недели от 1 до 7');
    c.weekdays=c.weekdays.map(x=>x%7);
    if(el('reset')?.checked) c.paused={};
    c.disabled=Object.keys(tasks).filter(k=>!el('on'+k).checked).concat(el('reset')?.checked?[]:(c.disabled||[]).filter(k=>k.startsWith('h')));
    c.muted=Object.keys(tasks).filter(k=>!el('msg'+k).checked);
    for(const k of ['notify','evening','weekly']) c[k]=el(k).checked;
    if((c.kcal||null)!==(old||null)&&!confirm('Подтвердить цель '+(c.kcal?c.kcal+' ккал':'без калорий')+'?')) return;
    if(el('ul')?.checked&&!Object.keys(p.plan).length) {
      PRESETS.find(x=>x.id==='ul').days.forEach(([name,items],i)=>{
        let tpl=p.templates.find(x=>x.name===name);
        if(!tpl){tpl={id:uid(),name,items:items.map(([ex,sets,reps])=>({ex,sets,reps}))};p.templates.push(tpl);}
        p.plan[[1,2,4,5][i]]=tpl.id;
      });
      p.goal=4;
    }
    p.settings4={...c,at:Date.now()}; stamp('goal',true);save('План обновлён');
  }
  Object.assign(A,{
    date4:x=>setDay(N.shift(date(),+x.dataset.v)),
    task4:x=>task(x.dataset.v),
    open4:x=>{
      const k=x.dataset.v;
      if(k==='food') return foodOpen();
      open(k+'4',k==='settings'?settings():k==='mode'?{mode:rec().mode}:{});
    },
    later4:x=>open('later4',{},{id:x.dataset.v}),
    restore4:()=>{for(const [k,v] of Object.entries(rec())) if(k.startsWith('skip_')&&v!=='Перенос') stamp(k,null);save('Пропуски возвращены',false);},
    delay4:x=>{
      const id=top().id,k=x.dataset.v,c=settings();
      if(k==='later'){if(!val('later')||val('later')<=now().time) return toast('Выберите более позднее время');stamp('later_'+id,val('later'));}
      if(k==='skip') stamp('skip_'+id,val('note')||'Без причины');
      if(k==='move') {try {N.move(S.profile,date(),id,val('to'));}catch(e){return toast(e.message);}}
      if(k==='off'||k==='pause'){
        if(k==='off') c.disabled=[...(c.disabled||[]),id]; else (c.paused??={})[id]=N.shift(date(),6);
        S.profile.settings4={...c,at:Date.now()};
      }
      save('План изменён');
    },
    modeSave4:()=>{
      const n=N.diff(val('until'),date());
      if(!Number.isInteger(n)||n<0||n>90) return toast('Период от 1 до 91 дня');
      for(let i=0;i<=n;i++) stamp('mode',val('mode'),N.shift(date(),i));
      save('Режим сохранён');
    },
    pain4:()=>{const d=now().day;stamp('pain',!N.read(S.profile,d).pain,d);save(N.recovery(N.read(S.profile,d)),false);},
    configSave4:configSave,
    checkSave4:()=>{
      const d=top().date, data={};
      for(const k of ['w','steps','sleep','feel','energy','mood','appetite','fatigue']){
        if(!el(k)||!val(k)) continue;
        const v=number(k);
        if(['w','steps','sleep'].includes(k)?!N.validate(k,v):!(v>=1&&v<=5)) return toast('Проверьте '+names[k]);
        data[k]=v;
      }
      if(!Object.keys(data).length&&!el('pain')?.checked&&!rec().pain) return toast('Заполните хотя бы одно поле');
      if(el('pain')) data.pain=el('pain').checked;
      for(const [k,v] of Object.entries(data)) {
        if(k==='w') {N.measure(S.profile,d,k,v);stamp('removed_body',false,d);}
        else stamp(k,v,d);
      }
      save('Записано');
    }
  });

  const products=()=>Object.values(S.profile.products4||{}).filter(x=>!x.deleted).sort((a,b)=>Number(!!b.star)-Number(!!a.star)||b.at-a.at);
  const recent=()=>[...new Map(Object.entries(S.profile.days4||{}).sort(([a],[b])=>a.localeCompare(b)).flatMap(([,r])=>N.foods(r)).map(x=>[x.name,x])).values()].sort((a,b)=>b.at-a.at).slice(0,10);
  const foodOpen=(item={},editing=false)=>{
    const away=['trip','holiday','scales'].includes(rec().mode);
    open('food4',{grams:100,meal:'Перекус',source:'Вручную',...item,approx:!!item.approx||away},{editing});
  };
  const foodLine=x=>`${esc(x.name)}${x.grams?' · '+N.num(x.grams)+' г':''} · ${x.approx?'≈':''}${N.num(x.kcal)} ккал`;
  function suggest() {
    const c=settings(),t=N.total(N.foods(rec()));
    if(!c.kcal||!t.kcal) return 'Укажите цель и добавьте съеденное, чтобы оценить остаток.';
    const left=c.kcal-t.kcal;
    if(left<=0) return 'Цель достигнута. Ориентируйтесь на голод и самочувствие, без компенсаций завтра.';
    const skip=(c.avoid||'').toLowerCase().split(',').map(s=>s.trim()).filter(Boolean);
    const stock=products().filter(x=>x.stock&&x.grams&&x.kcal&&!skip.some(s=>(x.name+' '+(x.recipe||'')).toLowerCase().includes(s))&&(!c.budget||x.cost!=null));
    const options=[];
    for(const x of stock.slice(0,30)) for(const g of [50,100,150,200,250,300,350,400,x.grams]) {
      const item=N.portion(x,g),price=x.cost==null?null:x.cost*g/x.grams;
      if(item.kcal>left||c.budget&&price>c.budget) continue;
      const score=N.macros.reduce((s,k)=>s+(!c[k]||t[k]==null?0:item[k]==null?1:Math.abs(c[k]-t[k]-item[k])/c[k]),0);
      options.push({score,label:foodLine(item)+(price!=null?' · '+N.num(price)+' ₽':'')+(x.parts?' · '+x.parts.map(z=>esc(z.name)+' '+N.num(z.grams*g/x.grams)+' г').join(', '):x.recipe?' · '+esc(x.recipe):''),name:x.name});
    }
    const seen=new Set();
    return options.sort((a,b)=>a.score-b.score).filter(x=>!seen.has(x.name)&&seen.add(x.name)).slice(0,3).map(x=>x.label).join('<br>')||'Отметьте продукты или рецепты «Есть дома», укажите массу и при необходимости цену. Подходящей порции пока нет.';
  }
  function nutrition(){
    const a=N.foods(rec()), prev=N.foods(N.read(S.profile,N.shift(date(),-1))), rep=N.report(S.profile,date(),S.workouts);
    return `<div class="daily4">${headHTML('Питание','Дневник')}${picker()}${summary()}
      <div class="d4links">${button('open4','Ввести текстом','quick','chip')}${button('recipe4','Рецепт','','chip')}${button('open4','Цели','settings','chip')}${button('nav','Сегодня','today','chip')}</div>
      ${a.length?['Завтрак','Обед','Ужин','Перекус'].map(m=>{
        const items=a.filter(x=>(x.meal||'Перекус')===m);
        return items.length?`<h3>${m}</h3>${items.map(x=>button('editFood4',foodLine(x)+'<small>'+esc(x.source)+' · '+esc(x.state||'порция')+'</small>',x.id,'d4item')).join('')}`:'';
      }).join('')+button('task4',rec().closed?'Снова открыть дневник':'Завершить дневник','closed','btn btn-block'):'<p class="fine">Нет записей. Этот день не входит в среднее.</p>'}
      <p class="fine">${esc(rep.lines[2].split(' Сон')[0])} Прочерк означает, что данных нет или состав указан частично.</p>
      <details><summary>Что можно съесть?</summary><p>${suggest()}</p><small>Порции подбираются по известным остаткам КБЖУ. Для рецепта показаны исходные ингредиенты порции.</small></details>
      ${prev.length?button('copyFood4','Повторить вчерашний день','all','btn btn-block')+button('copyFood4','Повторить последний приём','meal','btn btn-block'):''}
      <h3>Недавно</h3><div class="d4links">${recent().map((x,i)=>button('recent4',esc(x.name)+' +',i,'chip')).join('')||'Добавьте первый продукт'}</div>
      <h3>Мои продукты и блюда</h3>${products().map(x=>`<div class="d4row">${button('product4',(x.star?'★ ':'')+foodLine(x),x.id,'d4item')}${button('star4',x.star?'★':'☆',x.id,'d4more')}</div>`).join('')||'<p class="fine">При записи отметьте «Сохранить продукт».</p>'}</div>`;
  }
  SHEETS.food4=sh=>{
    const d=sh.d;
    return sheet(sh.editing?'Изменить порцию':'Записать еду',
      field('name','Название',d.name,'text','maxlength="70" placeholder="Можно указать только ккал"')+
      grid(select('meal','Приём',Object.fromEntries(['Завтрак','Обед','Ужин','Перекус'].map(m=>[m,m])),d.meal)+select('state','Вес',{'порция':'Порция','сырой':'Сырой','готовый':'Готовый'},d.state))+
      grid(dec('grams','Съедено, г',d.grams)+dec('basis','КБЖУ на, г',d.basis??d.grams))+
      grid(N.macros.map(k=>dec(k,names[k],d[k])).join(''))+
      '<p class="fine">Для этикетки укажите 100 г во втором поле. Для общей калорийности оставьте обе массы одинаковыми.</p>'+
      field('source','Источник',d.source,'text','maxlength="100"')+check('approx','Примерная оценка / без весов',d.approx)+
      check('product','Сохранить продукт',d.product)+check('stock','Есть дома',d.stock)+dec('cost','Цена за базовую массу, ₽',d.cost)+
      (d.recipe?'<p>'+esc(d.recipe)+'</p>':'')+button('storeOnly4','Сохранить без записи в дневник')+(d.productId?button('forget4','Убрать из продуктов'):''),'foodSave4',sh.editing?'Сохранить':'Добавить',sh.editing?button('removeFood4','Удалить'):'');
  };
  SHEETS.recipe4=sh=>sheet('Своё блюдо',field('name','Название',sh.d.name,'text','maxlength="70"')+
    '<p class="fine">Введите граммы каждого ингредиента в исходном виде, включая масло и соусы. Пустое поле пропускается.</p>'+
    products().map(x=>dec('ing'+x.id,esc(x.name)+' · '+esc(x.state||'порция'),sh.d['ing'+x.id])).join('')+
    dec('yield','Готовое блюдо, г',sh.d.yield)+dec('cost','Стоимость всего блюда, ₽',sh.d.cost),'recipeSave4','Сохранить рецепт');
  SHEETS.quick4=sh=>sheet('Быстрая запись',field('text','Что добавить?',sh.d.text,'text','maxlength="150" placeholder="205 ккал или 150 г творога"')+
    '<p class="fine">Ещё варианты — «вес 80,7», «спал 7 ч 30 мин», «талия 81 см», «8500 шагов». Подходит диктовка с клавиатуры.</p>'+
    grid(['weigh','sleep','steps','energy','measure','photo'].map(k=>button('shortcut4',tasks[k],k)).join('')),'quickSave4','Записать');
  const put=x=>N.putFood(S.profile,date(),uid(),['trip','holiday','scales'].includes(rec().mode)?{...x,approx:true}:x);
  Object.assign(A,{
    recipe4:()=>products().length?open('recipe4'):toast('Сначала сохраните продукты с массой и КБЖУ'),
    recipeSave4:()=>{
      const a=[],cost=number('cost');
      for(const x of products()){
        const g=number('ing'+x.id); if(g==null) continue;
        if(!(g>0&&g<=50000)) return toast('Проверьте массу ингредиентов');
        a.push(N.portion(x,g));
      }
      const grams=number('yield'), name=val('name'), id=uid(), t=N.total(a);
      if(!name||!N.validate('food',t)||!(grams>0&&grams<=50000)||!(cost==null||cost>=0)) return toast('Проверьте ингредиенты, название, цену и выход');
      (S.profile.products4??={})[id]={id,name,grams,cost,...t,source:'Расчёт рецепта',state:'готовый',stock:true,approx:a.some(x=>x.approx),parts:a.map(x=>({name:x.name,grams:x.grams})),recipe:a.map(x=>x.name+' '+x.grams+' г').join(', '),at:Date.now()};
      save('Рецепт добавлен');
    },
    shortcut4:x=>{S.sheets.pop();task(x.dataset.v);},
    quickSave4:()=>{
      const a=N.parse(val('text'),S.profile,date()), k=a.key;
      if(a.error) return toast(a.error);
      if(k==='food'&&N.validate(k,a.item)) put(a.item);
      else if(k==='move') {try{N.move(S.profile,date(),'train',N.shift(date(),1));}catch(e){return toast(e.message);}}
      else if(k==='mode'||k==='skip_train'||k==='closed'&&N.foods(rec()).length) stamp(k,a.value);
      else if(N.validate(k,a.value)) {
        if(['w','waist'].includes(k)) {N.measure(S.profile,date(),k,a.value);stamp(k==='w'?'removed_body':'removed_meas',false);}
        else stamp(k,a.value);
      } else return toast('Проверьте запись и единицы');
      save('Записано');
    },
    recent4:x=>{const f=recent()[+x.dataset.v];if(f){put(f);save('Добавлено',false);}},
    product4:x=>{const f=S.profile.products4[x.dataset.v];foodOpen({...f,productId:f.id,product:false});},
    forget4:()=>{const id=top().d.productId;if(!id||!confirm('Убрать из продуктов? Дневник сохранится.'))return;
      S.profile.products4[id]={deleted:true,at:Date.now()};save('Продукт убран');},
    storeOnly4:()=>A.foodSave4(true),
    star4:x=>{const f=S.profile.products4[x.dataset.v];f.star=!f.star;f.at=Date.now();save('',false);},
    editFood4:x=>foodOpen(rec().food[x.dataset.v],true),
    removeFood4:()=>{N.putFood(S.profile,date(),top().d.id,{deleted:true});save('Запись удалена');},
    copyFood4:x=>{
      const a=N.foods(N.read(S.profile,N.shift(date(),-1)));
      if(!confirm('Добавить записи к выбранному дню?')) return;
      a.filter(f=>x.dataset.v==='all'||f.meal===a.at(-1)?.meal).forEach(put);save('Скопировано',false);
    },
    foodSave4:(only=false)=>{
      const sh=top(),grams=number('grams'),base=number('basis'),cost=number('cost');
      const x={name:val('name')||'Быстрая запись',grams:base,source:val('source')||'Вручную',state:val('state'),meal:val('meal'),approx:el('approx').checked,stock:el('stock').checked,cost,recipe:sh.d.recipe,parts:sh.d.parts};
      for(const k of N.macros)x[k]=number(k);
      if(!N.validate('food',x)||!(grams>0&&grams<=50000&&base>0&&base<=50000)||!(cost==null||cost>=0))return toast('Проверьте массу, ккал и состав');
      const item=N.portion(x,grams); if(!N.validate('food',item)) return toast('Проверьте размер порции');
      if(only===true||el('product').checked||x.stock&&!sh.d.id){
        const id=sh.d.productId||uid();
        (S.profile.products4??={})[id]={...x,star:!!sh.d.star,id,productId:id,at:Date.now()};
        item.productId=id; if(only===true)return save('Продукт сохранён');
      }
      N.putFood(S.profile,date(),sh.editing?sh.d.id:uid(),item);
      save('Записано · '+N.num(item.kcal)+' ккал');
    }
  });

  const guide={neck:'У основания шеи, без натяжения.',chest:'По линии груди, руки опущены.',waist:'Между нижним ребром и тазовой костью после спокойного выдоха.',belly:'На уровне пупка.',hips:'По самым выступающим точкам ягодиц.',arm:'Середина плеча, рука расслаблена.',fore:'В самом широком месте предплечья.',thigh:'Середина бедра, нога расслаблена.',calf:'В самом широком месте икры.'};
  SHEETS.measure4=sh=>{
    const [k,l]=N.measures[sh.i],last=S.profile.meas.filter(x=>x[k]&&N.entryDate(S.profile,x)<sh.date).sort((a,b)=>b.d-a.d)[0];
    return sheet('Замеры · '+(sh.i+1)+' / '+N.measures.length,dec(k,l+', см',sh.d[k])+'<p>'+guide[k.replace(/[LR]$/,'')]+'</p><p class="fine">Лента горизонтальна, не сдавливайте кожу. Прошлый замер '+N.num(last?.[k])+' см.</p>'+
      (sh.i?button('measureStep','Назад','-1'):'')+(sh.i+1<N.measures.length?button('measureStep','Далее / пропустить','1'):''),'measureDone4','Записать');
  };
  A.measureStep=x=>{const s=top();s.i+=+x.dataset.v;s.key=uid();render();};
  A.measureDone4=()=>{
    const sh=top(), vals=N.measures.map(([k])=>[k,String(sh.d[k]??'').trim()]).filter(([,v])=>v).map(([k,v])=>[k,Number(v.replace(',','.'))]);
    if(!vals.length||vals.some(([k,v])=>!N.validate(k,v))) return toast('Заполните хотя бы один замер от 10 до 300 см');
    for(const [k,v] of vals) N.measure(S.profile,sh.date,k,v);
    stamp('removed_meas',false,sh.date);save('Замеры сохранены');
  };
  function habits(h){
    const p=S.profile, d=now().day, a=N.habit(p,h,d);
    return `<details class="d4habit"><summary>${esc(h.name)} · ${a.rates.map(N.num).join(' / ')} %</summary>
      <p>За 7, 30 и 90 дней по текущему расписанию. Предыдущая неделя ${N.num(a.prev)}%. Серия ${a.run}, лучшая за 90 дней ${a.best}.</p>
      <div class="d4calendar">${N.range(d,30).map(k=>`<i title="${k}" class="${p.hlog[k]?.[h.id]!=null?'hit':a.history.includes(k)?'due':''}">${+k.slice(-2)}</i>`).join('')}</div>
      <p>${esc(a.tip)} ${a.usual?'Обычно около '+esc(a.usual):''} ${a.reason?'Чаще всего мешает '+esc(a.reason[0])+' ('+a.reason[1]+')':''}</p>
      ${button('habDetails4','Изменить',h.id)}</details>`;
  }
  const habitFields=d=>`<div class="d4form">${[['why','Зачем'],['target','Цель'],['anchor','После чего'],['minimum','Минимум'],['standard','Обычно'],['stretch','Расширенный вариант'],['time','Удобное время']].map(([k,l])=>field(k,l,d[k],k==='time'?'time':'text','maxlength="80"')).join('')}${check('silent','Без напоминаний',d.silent)}</div>`;
  SHEETS.habit4=sh=>{
    const h=sh.h;
    return sheet(esc(h.name),'<p>'+esc([h.why,h.anchor&&'После '+h.anchor,h.target].filter(Boolean).join(' · '))+'</p>'+
      select('level','Сегодня', {minimum:h.minimum||'Минимум',standard:h.standard||'Обычно',stretch:h.stretch||'Расширенный вариант'},sh.d.level),
      'tick4',S.profile.hlog[date()]?.[h.id]!=null?'Снять отметку':'Готово');
  };
  A.tick4=()=>{const h=top().h;stamp('level_'+h.id,val('level'));stamp('skip_h'+h.id,null);habToggle(h.id,new Date(date()+'T12:00').getTime());closeSheet();};
  A.habDetails4=x=>A.habEdit({dataset:{id:x.dataset.v}});
  function insights(){
    const p=S.profile,d=date(), rep=N.report(p,d,S.workouts), all=N.series(p,S.workouts);
    const f=S.period4||{from:N.shift(d,-29),to:d}, rows=all.filter(x=>x.day>=f.from&&x.day<=f.to);
    const metric=S.metric4||'w', pts=rows.filter(x=>Number.isFinite(x[metric])).map(x=>({x:new Date(x.day+'T12:00').getTime(),y:x[metric]}));
    const vals=pts.map(x=>x.y), trend=metric==='w'?pts.map((x,i)=>({x:x.x,y:N.mean(pts.slice(Math.max(0,i-6),i+1).filter(t=>x.x-t.x<7*DAY).map(t=>t.y))})):null;
    const plot=(id,points,label)=>chart('line',id,points,{h:176,endLabel:true,key:metric,fy:v=>N.num(v),fa:v=>N.num(v),aria:label,empty:'Нет записей за этот период'});
    return `<div class="daily4">${headHTML('Динамика','Прогресс')}
      <div class="d4links">${[7,14,30,90,0].map(n=>button('period4',n?n+' дн.':'Всё',n,'chip')).join('')}</div>
      ${grid(field('from','С',f.from,'date')+field('to','По',f.to,'date'))}${button('period4','Применить даты','custom','btn btn-block')}
      ${select('metric','Показатель',names,metric).replace('data-in="dailyDraft"','data-ch="metric4"')}
      <h3>${names[metric]} · среднее ${N.num(N.mean(vals))}</h3>${plot('diary4',pts,names[metric])}
      ${trend?.length?'<h3>Вес · скользящее среднее за 7 дней</h3>'+plot('trend4',trend,'Тренд'):''}
      <p class="fine">Среднее по имеющимся записям. На графике питания есть и открытые дни. В обзор входят только завершённые.</p>
      <h3>Обзор за неделю до ${d}</h3>${rep.lines.map(l=>'<p>'+esc(l)+'</p>').join('')}
      <div class="d4links">${button('nav','Замеры и фото','body','chip')}${button('nav','Силовые','progress','chip')}${button('csv4','CSV','','chip')}${button('nav','Сегодня','today','chip')}</div></div>`;
  }
  CHG.metric4=x=>{S.metric4=x.value;render();};
  A.period4=x=>{
    const k=x.dataset.v,d=date(), a=N.series(S.profile,S.workouts);
    const f=k==='custom'?{from:val('from'),to:val('to')}:{from:+k?N.shift(d,1-k):a[0]?.day||d,to:d};
    if(!N.validDate(f.from)||!N.validDate(f.to)||f.from>f.to) return toast('Проверьте даты');
    S.period4=f;render();
  };
  A.csv4=()=>{
    const rows=N.series(S.profile,S.workouts), keys=['day',...Object.keys(names)];
    const csv=[['Дата',...Object.values(names)],...rows.map(r=>keys.map(k=>k==='day'?r.day:Number.isFinite(r[k])?r[k]:''))].map(l=>l.join(';')).join('\r\n');
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv'}));a.download='podhod-diary.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
  };
  SHEETS.ask4=sh=>sheet('По моим данным',field('ask','Спросить без внешнего ИИ',sh.d.ask,'text','placeholder="Как прошла неделя?"')+
    grid(['Что сейчас?','Что съесть?','Мой вес','Тренироваться?','Сколько съел?','Привычки','Как прошла неделя?','Сравнить фото'].map(q=>button('ask4',q,q)).join(''))+
    (sh.answer?'<p class="d4hint">'+sh.answer+'</p>':''),'ask4','Ответить');
  A.ask4=x=>{
    const q=(x.dataset.v||val('ask')).toLowerCase(), p=S.profile,d=date();
    const text=/съесть|приготов|блюд/.test(q)?suggest():/съел|остат|питани/.test(q)?summary():
      /тренир|устал/.test(q)?N.recovery(rec()):/сейчас|делать|план/.test(q)?esc(list().find(x=>!x.done)?.label||'План выполнен'):
      /привы/.test(q)?p.habits.filter(h=>!h.ar&&!h.off).map(h=>({h,rate:N.habit(p,h,d).rates[0]})).sort((a,b)=>(a.rate??101)-(b.rate??101)).map(({h,rate})=>esc(h.name)+' · '+N.num(rate)+'%').join('<br>')||'Пока нет привычек':
      /фото|форм/.test(q)?button('shortcut4','Сравнить на устройстве','photo'):N.report(p,d,S.workouts).lines.map(esc).join('<br>');
    top().answer=text;render();
  };
  let last='';
  document.addEventListener('keydown',e=>{
    if(e.key==='Enter'&&e.target.closest?.('.d4form')&&['check4','quick4','measure4'].includes(top()?.type)){
      e.preventDefault(); if(top().type==='measure4'&&top().i<N.measures.length-1) A.measureStep({dataset:{v:'1'}});
      else $('#sheet-root .sheet-foot .btn-primary')?.click();
    }
  });
  function refresh(){
    if(!ready()||document.hidden||S.sheets.length||S.active||document.activeElement?.matches('input,select,textarea'))return;
    const k=now().day+now().time;
    if(last!==k&&['today','nutrition','insights'].includes(S.view)){last=k;render();}
  }
  setInterval(refresh,30000);document.addEventListener('visibilitychange',refresh);
  return {today,insights,nutrition,date,habits,habitFields};
})();
