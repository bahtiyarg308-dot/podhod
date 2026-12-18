/* Exercise sheet. Playback is transient and never stored in a workout. */
const gymButton = (id,name) => `<button class="gym-open" data-act="techOpen" data-id="${esc(id)}" aria-label="Техника выполнения: ${esc(name)}">${esc(name)}<span>${icon('play','ic-f')} 3D</span></button>`;
const gymSteps = {
 'smith-bench':['Сведи лопатки. Упрись стопами в пол.','Плавно опусти гриф к нижней части груди.','Выжми гриф вверх, сохраняя таз на скамье.'],
 'smith-incline':['Угол скамьи 30–45°. Прижми лопатки.','Опускай гриф к верху груди, кисти над локтями.','Выжми гриф плавно, не поднимая плечи.'],
 'incline-db':['Упрись стопами, удерживай гантели над грудью.','Опускай гантели одновременно и без рывка.','Выжми их вверх, не сталкивая вверху.'],
 'lat-pulldown':['Зафиксируй бёдра под валиками.','Веди локти вниз, рукоять к верхней части груди.','Разогни руки плавно, не раскачивайся.'],
 'machine-row':['Настрой сиденье и упрись грудью в подушку.','Своди лопатки, тяни локти назад.','Выпрями руки, сохраняя опору грудью.'],
 'cable-row':['Сядь ровно, оставь колени чуть согнутыми.','Веди рукоять к животу, локти вдоль тела.','Выпрями руки без раскачивания корпуса.'],
 'lateral':['Слегка согни локти. Расслабь шею.','Подними локти в стороны до высоты плеч.','Опусти руки подконтрольно, без раскачки.'],
 'triceps-push':['Держи локти у корпуса, плечи опусти.','Разгибай руки, не двигая плечами.','Согни локти, сохраняя их положение.'],
 'db-curl':['Встань устойчиво, ладони вперёд.','Согни руки, не выводя локти вперёд.','Плавно опусти гантели без раскачки.'],
 'hammer':['Держи гантели ладонями друг к другу.','Согни локти, не разворачивая кисти.','Опусти гантели, сохраняя нейтральный хват.'],
 'cable-overhead':['Повернись спиной к блоку, локти направь вверх.','Выпрями руки вперёд и вверх.','Плавно согни локти, не разводя их в стороны.'],
 'reverse-pec-deck':['Прижми грудь к опоре. Слегка согни локти.','Разведи руки до линии корпуса.','Плавно сведи руки, не поднимай плечи.'],
 'smith-squat':['Поставь стопы немного впереди грифа.','Согни колени по направлению носков.','Встань с опорой на всю стопу.'],
 'db-rdl':['Слегка согни колени. Держи гантели у бёдер.','Отведи таз назад. Веди гантели вдоль ног.','Выпрямись, не отклоняясь назад.'],
 'seated-leg-curl':['Прижми бёдра, валик расположи над пятками.','Заведи голени под сиденье без рывка.','Медленно разогни ноги, не отрывая таз.'],
 'lying-leg-curl':['Совмести колени с осью тренажёра.','Сгибай ноги, сохраняя таз на опоре.','Опускай валик без удара о стопку весов.'],
 'smith-calf':['Расположи гриф на трапециях.','Поднимись на носки без пружинящего движения.','Плавно опусти пятки.'],
 'seated-calf':['Поставь носки на опору. Валик над коленями.','Подними пятки и задержись наверху.','Медленно вернись в исходное положение.'],
 'dead-bug':['Прижми поясницу, вытяни руки вверх.','Опусти противоположные руку и ногу.','Верни их обратно. Повтори на другую сторону.'],
 'leg-press':['Прижми таз и спину, стопы на платформе.','Сгибай ноги до комфортной глубины без отрыва таза.','Толкай платформу всей стопой, не блокируя колени.'],
 'bulgarian':['Поставь заднюю ногу на устойчивую опору.','Опускай таз вниз, передняя пятка на полу.','Встань за счёт передней ноги. Повтори на другую.'],
 'machine-thrust':['Упрись лопатками. Валик лежит на сгибе бёдер.','Подними таз до линии корпуса, сожми ягодицы.','Опускай таз плавно, не прогибай поясницу.'],
 'cable-crunch':['Встань на колени, канат по сторонам головы.','Сближай рёбра и таз. Не тяни канат руками.','Подними корпус, оставляя таз на месте.']
};
// Variations share the phases of their lift. The original catalogue tips
// remain available below each viewer, including grip and equipment specifics.
function gymGuide(ids,a,b,c){
 for(const id of ids.split(' '))if(!gymSteps[id])gymSteps[id]=[a,b,c];
}
gymGuide('bench db-bench incline-bench decline-bench db-decline floor-press cg-bench','Зафиксируй лопатки и выровняй хват.','Опускай вес под контролем. Кисти над локтями.','Выжми вес, сохраняя устойчивое положение корпуса.');
gymGuide('fly incline-fly','Руки над грудью, локти слегка согнуты.','Разводи гантели по дуге, не меняя угол локтей.','Сведи руки над грудью без удара гантелей.');
gymGuide('crossover pec-deck high-cable-fly low-cable-fly','Расположи плечи симметрично.','Сведи руки перед собой по дуге.','Контролируй обратное движение.');
gymGuide('chest-press incline-machine svend','Приготовься к жиму, опусти плечи.','Выжимай вес от груди обеими руками.','Подведи вес обратно без рывка.');
gymGuide('dips assist-dips bench-dips','Удерживай корпус на руках. Плечи опущены.','Согни локти до комфортной глубины.','Оттолкнись руками без раскачивания.');
gymGuide('pushup wide-pushup incline-pushup decline-pushup hspu pike-pushup diamond-pushup','Прижми ладони к опоре. Напряги корпус.','Плавно сгибай локти, контролируя положение головы.','Оттолкнись обеими руками.');
gymGuide('pullover','Удерживай гантель обеими руками.','Веди руки по дуге без прогиба в пояснице.','Верни вес по той же дуге.');
gymGuide('deadlift rack-pull sumo-deadlift trap-deadlift','Натяни руки и зафиксируй спину.','Дави стопами в пол, выпрямляя ноги и корпус.','Отведи таз назад и согни ноги, опуская вес.');
gymGuide('pullup assist-pullup chinup neutral-pullup','Возьмись за перекладину. Убери раскачку.','Тяни локти вниз, приближаясь к перекладине.','Подконтрольно разогни руки.');
gymGuide('row db-row t-row pendlay-row yates-row seal-row chest-row meadows-row single-cable-row inverted-row','Сохраняй опору и ровное положение спины.','Веди локти назад, своди лопатки.','Разогни руки плавно и без разворота таза.');
gymGuide('wide-pulldown close-pulldown reverse-pulldown high-row','Зафиксируй ноги и расправь грудь.','Тяни локти вниз к рёбрам.','Вытяни руки вверх под контролем.');
gymGuide('straight-pulldown','Слегка наклонись, вытянув руки к блоку.','Веди рукоять к бёдрам, сохраняя угол локтей.','По той же дуге верни руки вверх.');
gymGuide('face-pull','Выпрями руки перед собой.','Тяни канат к лицу, разводя его концы.','Без рывка вернись к началу.');
gymGuide('hyperext glute-hyper','Расположи таз у края подушки.','Выпрямись до одной линии с ногами.','Сгибайся в тазобедренных суставах.');
gymGuide('reverse-hyper superman','Ляг животом на опору. Держи шею ровно.','Подними ноги без маха и чрезмерного прогиба.','Плавно опусти ноги.');
gymGuide('rdl stiff-deadlift single-rdl good-morning','Сохраняй нейтральное положение спины.','Отводи таз назад, наклоняя корпус.','Верни таз вперёд без прогиба в пояснице.');
gymGuide('squat front-squat goblet hack-squat box-squat zercher pistol belt-squat plie','Поставь стопы устойчиво. Собери корпус.','Сгибай ноги в направлении носков.','Встань, опираясь на всю стопу.');
gymGuide('sissy','Удерживай равновесие с помощью опоры.','Плавно подай колени вперёд, приподнимая пятки.','Разогни колени под контролем.');
gymGuide('lunge split-squat walk-lunge reverse-lunge','Поставь ноги на две параллельные линии.','Опусти таз, сохраняя переднюю стопу на полу.','Поднимись с опорой на переднюю ногу.');
gymGuide('leg-curl leg-ext','Совмести колено с осью тренажёра.','Двигай валик голенями, прижимая таз к сиденью.','Верни вес без удара о стопку.');
gymGuide('calf press-calf tib-raise','Сохраняй устойчивую опору.','Двигай стопами без раскачивания корпуса.','Плавно верни стопы в исходное положение.');
gymGuide('hip-add hip-abd','Упрись спиной в спинку. Поставь ноги на опоры.','Перемещай колени симметрично, удерживая таз.','Плавно верни валики на место.');
gymGuide('nordic','Зафиксируй голени. Подложи мягкую опору под колени.','Наклоняй прямой корпус только до контролируемой точки.','Помоги себе руками при необходимости.');
gymGuide('jump-squat box-jump','Проверь место для приземления.','Согни ноги и подготовься к толчку.','Оттолкнись обеими ногами и мягко приземлись.');
gymGuide('hip-thrust glute-bridge single-thrust frog-pump','Прижми стопы к полу. Удерживай плечи на опоре.','Подними таз, сокращая ягодицы.','Верни таз вниз под контролем.');
gymGuide('glute-kick cable-abd side-abd','Зафиксируй таз и рабочую ногу.','Отводи ногу без разворота корпуса.','Верни её медленно, без маха.');
gymGuide('donkey-kick fire-hydrant bird-dog','Ладони под плечами, колени под тазом.','Подними ногу, не разворачивая таз.','Вернись в упор. Повтори на другую сторону.');
gymGuide('step-up','Поставь всю рабочую стопу на тумбу.','Перенеси вес на верхнюю ногу и поднимись.','Спустись плавно, удерживая равновесие.');
gymGuide('band-walk','Слегка согни ноги, натяни резинку.','Шагни в сторону, удерживая колени над стопами.','Подтяни вторую ногу, сохраняя натяжение.');
gymGuide('kb-swing pull-through','Проверь хват. Оставь место между ногами.','Согнись в тазобедренных суставах.','Выпрями бёдра, не тяни вес плечами.');
gymGuide('ohp db-press arnold machine-ohp smith-ohp push-press landmine-press','Зафиксируй корпус и положение кистей.','Выжми вес вверх без прогиба в пояснице.','Подконтрольно верни вес к плечам.');
gymGuide('rear-delt cable-lateral machine-lateral y-raise front-raise','Опусти плечи, слегка согни локти.','Подними руки в заданном направлении без рывка.','Плавно опусти руки.');
gymGuide('shrug barbell-shrug','Выпрями руки, держи голову ровно.','Подними плечи строго вверх.','Опусти плечи без круговых движений.');
gymGuide('upright-row','Держи гриф перед бёдрами.','Веди локти в стороны до комфортной высоты.','Плавно опусти гриф.');
gymGuide('cable-rear-delt band-pull-apart','Вытяни руки перед собой.','Разведи руки, сохраняя положение спины.','Вернись в начало, сохраняя натяжение.');
gymGuide('ext-rotation','Прижми локоть к боку.','Разверни предплечье наружу, не поворачивая корпус.','Верни кисть под контролем.');
gymGuide('curl ez-curl preacher incline-curl concentration cable-curl spider-curl reverse-curl machine-curl','Удерживай плечо и локоть в исходном положении.','Согни руку в локте без раскачивания.','Медленно разогни руку.');
gymGuide('rope-pushdown overhead-ext kickback machine-triceps','Удерживай локти на месте.','Разогни руки за счёт трицепса.','Согни локти, контролируя вес.');
gymGuide('skull','Удерживай плечи неподвижно.','Согни руки в локтях, подведи гриф к голове.','Разогни руки под контролем.');
gymGuide('wrist-curl reverse-wrist','Положи предплечья на опору.','Двигай только кистями.','Медленно вернись к началу.');
gymGuide('farmer run treadmill ellipse stairs walk sprint sled-push incline-walk','Найди устойчивый темп, смотри вперёд.','Плавно перенеси вес с ноги на ногу.','Сохраняй ритм и контроль корпуса.');
gymGuide('crunch bicycle reverse-crunch v-up decline-crunch','Займи устойчивое положение, расслабь шею.','На выдохе сближай рёбра и таз.','Плавно вернись, не бросая корпус.');
gymGuide('leg-raise hanging-knee','Стабилизируй вис.','Подними ноги, слегка подкручивая таз.','Опусти ноги без раскачивания.');
gymGuide('ab-wheel','Встань на колени, возьмись за ручки.','Выкати ролик, сохраняя контроль поясницы.','Верни ролик к коленям.');
gymGuide('russian-twist woodchop','Стабилизируй таз.','Поверни корпус вместе с руками.','Контролируй обратное движение.');
gymGuide('pallof','Удерживай рукоять у груди.','Выжми её перед собой, сопротивляясь повороту.','Верни руки к груди.');
gymGuide('mountain-climber','Ладони под плечами, корпус напряжён.','Подтяни одно колено к груди.','Верни ногу и поменяй стороны.');
gymGuide('turkish-getup','Ляг, подними руку вертикально. Разучи движение без веса.','Через опору на локоть и ладонь перейди на колено. Встань.','Вернись в обратном порядке. Смотри за положением руки.');
gymGuide('thruster wall-ball','Удерживай вес перед грудью.','Разогни ноги и продолжи движение руками вверх.','Прими вес у груди, смягчая движение ногами.');
gymGuide('power-clean kb-clean kb-snatch','Зафиксируй спину. Отработай движение без тяжёлого веса.','Разогни ноги и таз, удерживай снаряд близко.','Стабилизируй вес перед возвратом.');
gymGuide('burpee','Стопы устойчивы, место вокруг свободно.','Через присед перейди в упор на ладони.','Верни ноги к рукам, встань и мягко приземлись.');
gymGuide('bike air-bike','Настрой высоту седла.','Нажимай на педали плавно и поочерёдно.','Поддерживай ровный темп.');
gymGuide('row-erg','Подъедь к маховику, руки выпрямлены.','Сначала разогни ноги, затем корпус, подтяни рукоять.','Выпрями руки, наклонись и согни ноги.');
gymGuide('jump-rope jumping-jack','Расслабь плечи и слегка согни колени.','Оттолкнись стопами, сохраняя ритм.','Мягко приземлись и повтори.');
gymGuide('ski-erg','Возьмись за рукояти, смягчи колени.','Тяни вниз, включая в движение корпус.','Выпрямись и подними руки.');
gymGuide('swim','Вытяни тело вдоль поверхности воды.','Чередуй гребки руками и работу ног.','Сохраняй равномерный ритм дыхания.');
gymGuide('battle-ropes','Слегка согни колени, удерживай канаты.','Чередуй движения рук вверх и вниз.','Поддерживай ритм волн.');
gymGuide('boxing','Руки у лица, колени мягкие.','Выведи кулак вперёд с небольшим поворотом корпуса.','Сразу верни руку к лицу.');
gymGuide('pigeon','Расположи согнутую ногу впереди.','Плавно наклонись, не дави на колено.','Медленно выпрямись и смени сторону.');
gymGuide('cat-cow','Расположи ладони под плечами, колени под тазом.','На выдохе плавно округли спину.','На вдохе плавно прогнись.');
gymGuide('foam-roll','Расположи ролик под мышцей бедра.','Медленно смести тело относительно ролика.','Прокатись обратно, обходя суставы.');
gymGuide('neck-curl neck-ext','Начни без отягощения, шея в удобном положении.','Выполни маленькое движение без рывка.','Медленно верни голову к исходному положению.');
gymGuide('cobra','Ляг на живот. Положи ладони рядом с грудью.','Мягко подними грудь, не отрывая таз.','Плавно опустись на пол.');
const gymMistake = {
 chest:'Не поднимай плечи к ушам и не форсируй глубину в нижней точке.',
 back:'Не подменяй тягу рывком и не запрокидывай голову.',
 legs:'Не заваливай колени внутрь и не ускоряйся за счёт отскока.',
 glutes:'Не компенсируй движение бедра прогибом поясницы.',
 shoulders:'Не форсируй амплитуду, если теряешь контроль над плечом.',
 arms:'Избегай рывков корпусом и резких движений в суставах.',
 core:'Не тяни голову руками. Сохраняй контроль положения таза.',
 cardio:'Не ускоряйся, если из-за темпа теряешь координацию.',
 stretch:'Избегай пружинящих движений и растяжения через боль.'
};
CHG.gymDemo = el => {
 const sh=top(); if(sh?.type!=='tech')return;
 const rec=S.profile.custom.find(x=>x.id===sh.id);if(!rec)return;
 if(EXMAP[el.value])rec.demoId=el.value;else delete rec.demoId;
 saveProfile();render()
};
function gymSheet(sh){
 const original=exById(sh.id),custom=!Object.hasOwn(EXMAP,sh.id);
 const ex=custom?EXMAP[original.demoId]:original;
 const chooser=custom&&S.profile.custom.includes(original)?`<label class="gym-choose">Показать технику похожего упражнения<select class="field" data-ch="gymDemo"><option value="">Выбери демонстрацию</option>${Object.keys(MUSCLES).map(k=>`<optgroup label="${esc(MUSCLES[k])}">${BUILTIN.filter(b=>b.muscle===k).map(b=>`<option value="${esc(b.id)}"${b===ex?' selected':''}>${esc(b.name)}</option>`).join('')}</optgroup>`).join('')}</select></label>`:'';
 const head=sheetHead(esc(original.name),'Техника упражнения');
 if(!ex||!Object.hasOwn(EXMAP,ex.id))return head+`<div class="sheet-body">${chooser}<p class="fine">Для своего упражнения можно выбрать пример из каталога. Индивидуальные настройки запиши в заметку.</p></div>`;
 const m=musOf(ex.id),keys=Object.keys(m).sort((a,b)=>m[b]-m[a]),tips=TECH[ex.id]||[],info=Gym3D.scene(ex,m,0);
 const steps=info.hold?null:gymSteps[ex.id],legs=info.mode==='legs';
 const label=legs?'Колени и стопы':'Кисти и локти';
 const summary=keys.slice(0,3).map(k=>MUS[k][0]).join(' · ');
 const phases=steps||tips;
 const error=info.warning||(info.hold?'Не задерживай дыхание и не удерживай позу через боль.':gymMistake[ex.muscle]);
 return `${head}<div class="sheet-body gym-body">${chooser}
 <div data-gym="${esc(ex.id)}" data-key="gym-${esc(ex.id)}" class="gym">
  <div class="gym-view" data-noswipe>
   <div class="gym-tabs"><button data-gctrl="home" aria-pressed="true">Общий вид</button><button data-gctrl="joints" aria-pressed="false">${label}</button></div>
   <div class="gym-stage">
    <canvas tabindex="0" role="img" aria-label="${esc(ex.name)}. Вращай модель пальцем или стрелками, пробел для паузы."></canvas>
    <div class="gym-zoom"><button data-gctrl="in" aria-label="Приблизить">+</button><button data-gctrl="out" aria-label="Отдалить">−</button></div>
    <button class="gym-style" data-gctrl="style" aria-label="Переключить модель и схему мышц" disabled>Загрузка…</button>
    <div class="gym-badge">↔ Вращай пальцем</div>
    <button class="gym-reset" data-gctrl="reset" aria-label="Вернуть исходный ракурс">⟲</button>
   </div>
   <div class="gym-controls">
    <button data-gctrl="play" aria-label="Пауза"></button>
    <input type="range" min="0" max="1000" value="0" step="1" aria-label="Положение в повторе">
    <button data-gctrl="speed" aria-label="Скорость воспроизведения">1×</button>
    <button data-gctrl="expand" aria-label="Развернуть" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6"/></svg></button>
   </div>
   <div class="gym-key"><i></i><span>${esc(summary||'Положение тела')}</span></div>
  </div>
  <div class="gym-title"><b>${steps?'Техника по шагам':'Ориентиры'}</b><span></span></div>
  <ol class="gym-steps">${phases.map((s,i)=>`<li><i>${i+1}</i><div>${steps?`<strong>${esc(info.cue[i])}</strong>`:''}${esc(s)}</div></li>`).join('')}</ol>
 </div>
 ${error?`<div class="gym-error"><b>Частая ошибка</b><p>${esc(error)}</p></div>`:''}
 ${steps?`<details class="gym-more"><summary>Подробности техники</summary><ol class="tech">${tips.map(t=>`<li>${esc(t)}</li>`).join('')}</ol></details>`:''}
 ${keys.length?`<details class="gym-more"><summary>Карта мышц</summary><div class="ex-map">${anatSVG(k=>heatCls(m[k]),k=>MUS[k][0],{cls:'mid',label:'Мышцы упражнения'})}${musListHTML(m)}</div></details>`:''}
 <p class="fine">3D-схема движения. Учитывай конструкцию тренажёра и свою амплитуду. При боли остановись.</p></div>`
}
let gymActive=null;
function gymMount(root){
 if(gymActive?.root===root)return;
 gymActive?.destroy();gymActive=null;
 if(!root)return;
 const ex=EXMAP[root.dataset.gym],m=musOf(ex.id),sample=Gym3D.samples(ex,m);
 const {info}=sample, canvas=root.querySelector('canvas'),ctx=canvas.getContext('2d');root.dataset.hold=String(info.hold);
 if(!ctx){root.querySelector('.gym-view').hidden=true;return}
 const btn=k=>root.querySelector('[data-gctrl="'+k+'"]');
 const slider=root.querySelector('input'),badge=root.querySelector('.gym-badge'),caption=root.querySelector('.gym-title span');
 const rows=root.querySelectorAll('.gym-steps li'),label=root.querySelector('.gym-key span'),initial=label.textContent;
 const rates=[1,.5,.25],ms=info.hold?7000:ex.id==='turkish-getup'?11000:ex.muscle==='cardio'?2800:5100;
 let rate=0,t=0,detail=false,big=false,playing=motionOn();
 let az=info.camera,el=info.elev,zoom=1,raf=0,prev=0,phase=-1,dirty=true,visible=true;
 let coach=null,schematic=false;let paint,img,cam,quality=1,slow=0,drag=null,stopped=false,hintTimer=0;
 const setPlay=v=>{
  playing=v;prev=0;
  btn('play').setAttribute('aria-label',v?'Пауза':'Воспроизвести');
  btn('play').innerHTML=v?'<svg viewBox="0 0 24 24" fill="currentColor"><rect x="5" y="4" width="5" height="16" rx="1"/><rect x="14" y="4" width="5" height="16" rx="1"/></svg>':icon('play','ic-f');
  request()
 };
 function request(){if(!stopped&&!raf&&visible&&!document.hidden)raf=requestAnimationFrame(draw)}
 function update(){dirty=true;request()}
 function view(reset){
  if(reset){az=detail?(info.mode==='legs'?-31:0):info.camera;el=detail?13:info.elev;zoom=1}
  btn('home').setAttribute('aria-pressed',String(!detail));btn('joints').setAttribute('aria-pressed',String(detail));
  root.classList.toggle('gym-detail',detail);
  label.textContent=detail?(info.mode==='legs'?'Таз, колени и голеностопы':'Плечи, локти и кисти'):initial;
  cam=null;update()
 }
 function fit(){
  const cw=canvas.clientWidth,ch=canvas.clientHeight;if(!cw||!ch)return;
  const scale=Math.min(window.devicePixelRatio||1,2,Math.sqrt((big?805000:418000)/(cw*ch)))*quality;
  const w=Math.max(1,Math.round(cw*scale)),h=Math.max(1,Math.round(ch*scale));
  if(!img||w!==img.width||h!==img.height){
   canvas.width=w;canvas.height=h;img=ctx.createImageData(w,h);paint=Gym3D.renderer(w,h,img.data);cam=null;update()
  }
 }
 function overlay(f){
  const u=img.width/canvas.clientWidth;
  function trace(points,col,width){
   ctx.strokeStyle=col;ctx.lineWidth=u*width;ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();
   points.forEach((v,i)=>{const [x,y]=cam.project(v);if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y)});ctx.stroke()
  }
  function mark(v,c,r){
   const [x,y]=cam.project(v);ctx.fillStyle=c;ctx.strokeStyle='#12141a';ctx.lineWidth=u*1.25;
   ctx.beginPath();ctx.arc(x,y,u*r,0,Math.PI*2);ctx.fill();ctx.stroke()
  }
  if(detail){
   for(const chain of f.links){
    trace(chain,'#101624aa',4);trace(chain,'#89e6ff',1.9);
    for(const p of chain)mark(p,'#89e6ff',4)
   }
  }else if(!info.hold&&ex.muscle!=='cardio'){
   ctx.setLineDash([2.4*u,4*u]);trace(sample.path,'#f9faffae',1.15);ctx.setLineDash([]);
   mark(f.target,'#ff616d',4)
  }
 }
 function draw(now){
  raf=0;if(stopped||!root.isConnected||!visible||document.hidden)return;
  if(!img)fit();if(!img)return;
  if(playing&&prev&&now-prev<31&&!dirty){request();return}
  if(playing&&prev)t=(t+Math.min(135,now-prev)*rates[rate]/ms)%1;
  prev=now;
  const start=performance.now();
  if(!cam)cam=Gym3D.cameraFor(sample,img.width,img.height,az,el,detail,zoom);
  const f=Gym3D.scene(ex,m,t);if(coach&&!schematic)coach.draw(ctx,cam,t,img.width,img.height);
  else{paint(f,cam);ctx.putImageData(img,0,0)}
  overlay(f);root.dataset.frame=String(Math.round(t*1000));root.dataset.az=String(Math.round(az));root.dataset.zoom=String(zoom);
  const next=info.hold?(t<.245?0:t<.735?1:2):t<.09?0:t<.55?1:2;
  if(next!==phase){
   phase=next;caption.textContent=f.cue[phase];
   rows.forEach((row,i)=>row.classList.toggle('is-current',!!gymSteps[ex.id]&&i===phase))
  }
  slider.value=String(Math.round(t*1000));slider.style.setProperty('--pos',(t*100)+'%');
  dirty=false;
  if(playing&&performance.now()-start>37&&++slow>=4&&quality>.62){quality*=.8;slow=0;fit()}
  if(playing)request()
 }
 function expand(){
  big=!big;root.closest('.sheet').classList.toggle('gym-big',big);
  btn('expand').setAttribute('aria-pressed',String(big));btn('expand').setAttribute('aria-label',big?'Свернуть':'Развернуть');
  fit()
 }
 const ac=new AbortController(),on=(el,k,fn,opt={})=>el.addEventListener(k,fn,{...opt,signal:ac.signal});
 on(root,'click',e=>{
  switch(e.target.closest('[data-gctrl]')?.dataset.gctrl){
   case 'home':detail=false;view(true);break;
   case 'joints':detail=true;view(true);break;
   case 'reset':view(true);break;
   case 'play':setPlay(!playing);break;
   case 'speed':rate=(rate+1)%rates.length;btn('speed').textContent=String(rates[rate]).replace('.',',')+'×';break;
   case 'expand':expand();break;
   case 'in':zoomTo(zoom*1.22);break;
   case 'out':zoomTo(zoom/1.22);break;
   case 'style':if(coach){schematic=!schematic;btn('style').textContent=schematic?'Тренер':'Мышцы';update()}break;
  }
 });
 on(slider,'input',()=>{t=Number(slider.value)/1000;setPlay(false);update()});
 const fingers=new Map();
 let pinch=0;
 function zoomTo(z){zoom=Math.max(.56,Math.min(3.2,z));cam=null;update()}
 function distance(){const [a,b]=fingers.values();return Math.hypot(a[0]-b[0],a[1]-b[1])}
 on(canvas,'wheel',e=>{e.preventDefault();zoomTo(zoom*Math.exp(-e.deltaY*.0017))},{passive:false});
 on(canvas,'pointerdown',e=>{
  if(e.button!==0)return;
  fingers.set(e.pointerId,[e.clientX,e.clientY]);
  if(fingers.size>1){try{canvas.setPointerCapture(e.pointerId)}catch{}drag=null;pinch=distance();return}
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,a:az,b:el};
  try{canvas.setPointerCapture(e.pointerId)}catch{}
  badge.hidden=true
 });
 on(canvas,'pointermove',e=>{
  if(fingers.has(e.pointerId))fingers.set(e.pointerId,[e.clientX,e.clientY]);
  if(fingers.size>1){const next=distance();if(pinch)zoomTo(zoom*next/pinch);pinch=next;return}
  if(!drag||drag.id!==e.pointerId)return;
  az=drag.a-(e.clientX-drag.x)*320/canvas.clientWidth;
  el=Math.min(83,Math.max(-24,drag.b+(e.clientY-drag.y)*.4));cam=null;update()
 });
 for(const k of ['pointerup','pointercancel','lostpointercapture'])on(canvas,k,e=>{fingers.delete(e.pointerId);if(drag?.id===e.pointerId)drag=null});
 on(canvas,'keydown',e=>{
  if(e.key===' '){e.preventDefault();setPlay(!playing);return}
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(e.key))return;
  e.preventDefault();az+=e.key==='ArrowLeft'?-15:e.key==='ArrowRight'?15:0;
  el=Math.min(83,Math.max(-24,el+(e.key==='ArrowUp'?10:e.key==='ArrowDown'?-10:0)));cam=null;
  if(e.key==='Home')view(true);else update()
 });
 on(canvas,'dblclick',()=>{zoom=zoom===1?1.32:1;cam=null;update()});
 on(document,'visibilitychange',()=>{prev=0;request()});
 on(fxMedia,'change',()=>{if(fxMedia.matches)setPlay(false)});
 const ro=typeof ResizeObserver==='function'?new ResizeObserver(fit):null;ro?.observe(canvas);
 const io=typeof IntersectionObserver==='function'?new IntersectionObserver(es=>{visible=es[0].isIntersecting;prev=0;request()}):null;io?.observe(canvas);
 on(window,'resize',fit);
 import('./vendor/coach.js').then(module=>module.open(ex.id,ac.signal)).then(asset=>{
  if(stopped){asset.close();return}
  coach=asset;root.dataset.clip=asset.clip;
  btn('style').disabled=false;btn('style').textContent='Мышцы';prev=0;update()
 }).catch(err=>{if(!stopped){btn('style').textContent='Схема · 3D недоступно';root.dataset.loadError=err.message}})
 gymActive={root,destroy(){stopped=true;coach?.close();cancelAnimationFrame(raf);clearTimeout(hintTimer);ac.abort();ro?.disconnect();io?.disconnect();root.closest('.sheet')?.classList.remove('gym-big')}};
 hintTimer=setTimeout(()=>{badge.hidden=true},3800);
 setPlay(playing);fit();update()
}
