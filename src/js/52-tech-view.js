/* Exercise sheet. Local technique media never changes a workout. */
const gymButton = (id,name) => `<button class="gym-open" data-act="techOpen" data-id="${esc(id)}" aria-label="Техника выполнения: ${esc(name)}">${esc(name)}<span>Техника</span></button>`;
const gymSteps = {
 'smith-bench':['Сведи лопатки. Упрись стопами в пол.','Плавно опусти гриф к нижней части груди.','Выжми гриф вверх, сохраняя таз на скамье.'],
 'smith-incline':['Угол скамьи 30–45°. Прижми лопатки.','Опускай гриф к верху груди, кисти над локтями.','Выжми гриф плавно, не поднимая плечи.'],
 'incline-db':['Ляг на наклонную скамью. Держи гантели над грудью.','Опусти гантели по сторонам груди.','Выжми их вверх, не сталкивая вверху.'],
 'lat-pulldown':['Зафиксируй бёдра под валиками.','Веди локти вниз, рукоять к верхней части груди.','Разогни руки плавно, не раскачивайся.'],
 'machine-row':['Настрой сиденье и упрись грудью в подушку.','Своди лопатки, тяни локти назад.','Выпрями руки, сохраняя опору грудью.'],
 'cable-row':['Сядь ровно, оставь колени чуть согнутыми.','Веди рукоять к животу, локти вдоль тела.','Выпрями руки без раскачивания корпуса.'],
 'lateral':['Слегка согни локти. Расслабь шею.','Подними локти в стороны до высоты плеч.','Опусти руки подконтрольно, без раскачки.'],
 'triceps-push':['Держи локти у корпуса, плечи опусти.','Разгибай руки, не двигая плечами.','Согни локти, сохраняя их положение.'],
 'db-curl':['Встань устойчиво, ладони вперёд.','Согни руки, не выводя локти вперёд.','Плавно опусти гантели без раскачки.'],
 'hammer':['Держи гантели ладонями друг к другу.','Согни локти, не разворачивая кисти.','Опусти гантели, сохраняя нейтральный хват.'],
 'cable-overhead':['Встань спиной к блоку. Канат за головой, локти вверх.','Выпрями руки вперёд и вверх.','Плавно согни локти, не разводя их в стороны.'],
 'reverse-pec-deck':['Прижми грудь к опоре. Слегка согни локти.','Разведи руки до линии корпуса.','Плавно сведи руки, не поднимай плечи.'],
 'smith-squat':['Положи гриф на трапеции. Стопы чуть впереди грифа.','Присядь, направляя колени вдоль носков.','Встань с опорой на всю стопу.'],
 'db-rdl':['Слегка согни колени. Держи гантели у бёдер.','Отведи таз назад. Веди гантели вдоль ног.','Выпрямись, не отклоняясь назад.'],
 'seated-leg-curl':['Прижми бёдра, валик расположи над пятками.','Заведи голени под сиденье без рывка.','Медленно разогни ноги, не отрывая таз.'],
 'lying-leg-curl':['Совмести колени с осью тренажёра.','Сгибай ноги, сохраняя таз на опоре.','Опускай валик без удара о стопку весов.'],
 'smith-calf':['Расположи гриф на трапециях.','Поднимись на носки без пружинящего движения.','Плавно опусти пятки.'],
 'seated-calf':['Поставь носки на опору. Валик над коленями.','Подними пятки и задержись наверху.','Медленно вернись в исходное положение.'],
 'dead-bug':['Ляг на спину, поясница на полу. Руки вверх, бёдра вертикально, колени согнуты.','Опусти противоположные руку и ногу.','Верни их обратно. Повтори на другую сторону.'],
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
CHG.gymDemo = el => {
 const sh=top(); if(sh?.type!=='tech')return;
 const rec=S.profile.custom.find(x=>x.id===sh.id);if(!rec)return;
 if(EXMAP[el.value])rec.demoId=el.value;else delete rec.demoId;
 saveProfile();render()
};
const quickErrors = {
 'smith-bench':'Таз отрывается от скамьи при жиме.',
 'smith-incline':'Плечи поднимаются к ушам при жиме.',
 'incline-db':'Гантели сталкиваются в верхней точке.',
 'lat-pulldown':'Корпус резко отклоняется назад, чтобы дотянуть рукоять.',
 'machine-row':'Грудь отрывается от опоры в конце тяги.',
 'cable-row':'Корпус раскачивается вслед за рукоятью.',
 'lateral':'Плечи поднимаются к ушам вместе с гантелями.',
 'triceps-push':'Локти уходят вперёд при возврате рукояти.',
 'db-curl':'Корпус отклоняется назад, подбрасывая гантели.',
 'hammer':'Запястья сгибаются при подъёме гантелей.',
 'cable-overhead':'Локти расходятся в стороны при сгибании рук.',
 'reverse-pec-deck':'Руки уходят далеко за спину, плечи заворачиваются вперёд.',
 'smith-squat':'Колени заваливаются внутрь при подъёме.',
 'db-rdl':'Спина округляется в попытке опустить гантели ниже.',
 'seated-leg-curl':'Таз приподнимается при сгибании ног.',
 'lying-leg-curl':'Таз отрывается от опоры при подъёме валика.',
 'smith-calf':'Подъём начинается с толчка коленями.',
 'seated-calf':'Пятки пружинят в нижней точке.',
 'dead-bug':'Поясница отрывается от пола. Сократи амплитуду.',
 'leg-press':'Таз подкручивается и отрывается от спинки.',
 'bulgarian':'Передняя пятка отрывается от пола.',
 'machine-thrust':'Вверху поясница прогибается вместо разгибания бёдер.',
 'cable-crunch':'Руки тянут канат вниз, а спина остаётся прямой.',

 pullup:'Не подбрасывай себя махом ног. Начинай подъём без рывка из виса.'
};
// The preview is part of the local test pack, never an external embed.
function pullupClip(){
 return `<figure class="pullup-clip" data-pullup-clip data-key="pullup-local-clip">
  <div class="pullup-frame" data-noswipe>
   <video data-pullup-video src="./media/pullups.webm" preload="metadata" muted loop playsinline ${motionOn()?'autoplay':''} aria-label="Подтягивания прямым хватом"></video>
  </div>
  <figcaption class="pullup-meta"><span>Видео: FitnessScape · CC BY 3.0</span>
   <button type="button" class="btn btn-sm pullup-toggle" data-act="pullupVideo" aria-label="Воспроизвести видео">Смотреть</button></figcaption>
  <p class="fine pullup-unavailable" role="status" hidden>Видео не загрузилось. Подсказки и схема ниже.</p>
 </figure>`;
}
const pullupPlayer=v=>v instanceof HTMLVideoElement && v.hasAttribute('data-pullup-video');
function pullupControl(v){
 const btn=v.closest('[data-pullup-clip]')?.querySelector('[data-act="pullupVideo"]');
 if(!btn)return;
 btn.textContent=v.paused?'Смотреть':'Пауза';
 btn.setAttribute('aria-label',v.paused?'Воспроизвести видео':'Пауза');
}
A.pullupVideo=btn=>{
 const v=btn.closest('[data-pullup-clip]')?.querySelector('[data-pullup-video]');
 if(!v)return;
 if(v.paused){v.muted=true;v.play().catch(()=>pullupControl(v))}
 else{v.autoplay=false;v.pause()}
};
for(const name of ['play','pause','loadedmetadata'])document.addEventListener(name,e=>{
 if(pullupPlayer(e.target))pullupControl(e.target)
},true);
document.addEventListener('error',e=>{
 const v=e.target;if(!pullupPlayer(v))return;
 if(!v.dataset.triedMp4){v.dataset.triedMp4='1';v.src='./media/pullups.mp4';v.load();return}
 const fig=v.closest('[data-pullup-clip]');if(!fig)return;
 fig.querySelector('.pullup-frame').hidden=true;
 fig.querySelector('.pullup-unavailable').hidden=false;
 fig.querySelector('[data-act="pullupVideo"]').hidden=true;
},true);
function quickTechnique(ex,head,chooser){
 const m=musOf(ex.id);
 const names=Object.keys(m).sort((a,b)=>m[b]-m[a]).slice(0,3).map(k=>MUS[k][0]);
 const cues=ex.id==='pullup'
  ? ['Возьмись чуть шире плеч, ладони от себя. Повисни на прямых руках.',
     'Тяни локти вниз, подбородок выше перекладины. Плавно вернись в вис.']
  : [gymSteps[ex.id][0], gymSteps[ex.id].slice(1).join(" ")];
 const map = `<div class="quick-map">${anatSVG(k=>heatCls(m[k]),k=>MUS[k][0],{label:'Работающие мышцы'})}
    <div><b>Работают</b>${names.map(n=>`<div>${esc(n)}</div>`).join('')}</div>
   </div>`;
 const notes = `<ol class="gym-steps">${cues.map((t,i)=>`<li><i>${i+1}</i><div>${esc(t)}</div></li>`).join('')}</ol>
   <div class="gym-error"><b>Частая ошибка</b><p>${esc(quickErrors[ex.id])}</p></div>`;
 return `${head}<div class="sheet-body gym-body">${chooser}
  <section class="quick-tech" data-quick="${esc(ex.id)}">
   ${ex.id==='pullup'?pullupClip()+notes+map:map+notes}
  </section></div>`;
}
function gymSheet(sh){
 const original=exById(sh.id),custom=!Object.hasOwn(EXMAP,sh.id);
 const ex=custom?EXMAP[original.demoId]:original;
 const chooser=custom&&S.profile.custom.includes(original)?`<label class="gym-choose">Показать технику похожего упражнения<select class="field" data-ch="gymDemo"><option value="">Выбери упражнение</option>${Object.keys(MUSCLES).map(k=>`<optgroup label="${esc(MUSCLES[k])}">${BUILTIN.filter(b=>b.muscle===k).map(b=>`<option value="${esc(b.id)}"${b===ex?' selected':''}>${esc(b.name)}</option>`).join('')}</optgroup>`).join('')}</select></label>`:'';
 const head=sheetHead(esc(original.name),'Техника упражнения');
 if(!ex||!Object.hasOwn(EXMAP,ex.id))return head+`<div class="sheet-body">${chooser}<p class="fine">Для своего упражнения можно выбрать пример из каталога. Индивидуальные настройки запиши в заметку.</p></div>`;
 if(Object.hasOwn(quickErrors,ex.id))return quickTechnique(ex,custom?head:sheetHead(esc(ex.name),ex.id==='pullup'?'Прямой хват':'Техника упражнения'),chooser);
 const m=musOf(ex.id),keys=Object.keys(m),tips=TECH[ex.id]||gymSteps[ex.id]||[];
 return `${head}<div class="sheet-body gym-body">${chooser}
 <ol class="tech">${tips.map(t=>`<li>${esc(t)}</li>`).join('')}</ol>
 ${keys.length?`<details class="gym-more"><summary>Карта мышц</summary><div class="ex-map">${anatSVG(k=>heatCls(m[k]),k=>MUS[k][0],{cls:'mid',label:'Мышцы упражнения'})}${musListHTML(m)}</div></details>`:''}
 </div>`;
}
