/* 3.6 · Пантера. Номера относятся к иллюстрациям программы, а не к маркировке в зале. */
let panLink = location.hash === '#pantera';
window.addEventListener('hashchange', () => { if (location.hash === '#pantera') { panLink = true; render(); } });
const PANTERA = [
  { d:1, title:'Верх А', items:[
    ['smith-bench', 3, '6-10', 180, 'Если Смит занят, жим от груди в тренажёре №5.'],
    ['lat-pulldown', 3, '8-12', 120, '№1 · Тяните локти вниз без раскачивания.'],
    ['incline-db', 2, '8-12', 120, 'Стопы на полу, гантели опускайте плавно.'],
    ['cable-row', 2, '10-12', 120, '№2 · Сидя, тяга к поясу.'],
    ['lateral', 2, '12-20', 90, 'Без раскачивания корпуса.'],
    ['triceps-push', 2, '10-15', 90, '№13 · Локти у корпуса.'],
    ['db-curl', 2, '10-15', 90, 'Если остались время и силы.', true]
  ] },
  { d:2, title:'Низ А', items:[
    ['smith-squat', 3, '8-12', 180, 'Если Смит занят, гакк-присед №8.'],
    ['db-rdl', 3, '8-12', 180, 'Таз назад, гантели близко к ногам.'],
    ['seated-leg-curl', 2, '10-15', 90, '№10 · Не отрывайте таз от сиденья.'],
    ['smith-calf', 3, '12-20', 90, 'Стоя, с короткой паузой вверху.'],
    ['dead-bug', 2, '8-12', 60, 'На каждую сторону. Опускайте противоположные руку и ногу.']
  ] },
  { d:4, title:'Верх Б', items:[
    ['smith-incline', 3, '8-12', 180, 'Сохраняйте один и тот же наклон скамьи.'],
    ['machine-row', 3, '10-12', 120, '№3 · С упором грудью.'],
    ['lat-pulldown', 2, '8-12', 120, '№1 · Тяните локти вниз без раскачивания.'],
    ['lateral', 3, '12-20', 90, 'Замена — махи на нижнем блоке №13.'],
    ['reverse-pec-deck', 2, '12-20', 90, '№4 · Разводите руки плавно.'],
    ['hammer', 2, '10-15', 90, 'Кисти в нейтральном положении.'],
    ['cable-overhead', 2, '10-15', 90, '№13 · Плавно разгибайте руки над головой.', true]
  ] },
  { d:5, title:'Низ Б', items:[
    ['leg-press', 3, '10-12', 180, '№7 · Платформа 45°. Таз прижат к опоре.'],
    ['bulgarian', 2, '8-12', 120, 'На каждую ногу. Начните со слабейшей.'],
    ['lying-leg-curl', 3, '10-15', 90, '№11 · Контролируйте возврат.'],
    ['machine-thrust', 2, '10-15', 120, '№12 · Не переразгибайте поясницу.'],
    ['seated-calf', 2, '12-20', 90, '№14 · Работайте в полной амплитуде.'],
    ['cable-crunch', 2, '12-15', 90, '№13 · Плавно сближайте рёбра и таз. Не тяните руками.']
  ] }
];
const panTemplate = d => S.profile.templates.find(t => t.panteraDay === d);
const panItem = x => x.panteraDay && PANTERA.find(day => day.d === x.panteraDay)?.items.find(it => it[0] === x.ex);
const panReps = r => String(r ?? '').replace('-', '–');
const panRest = ([ex,,,sec]) => +S.profile.rx?.[ex] ? fmtClock(+S.profile.rx[ex]) : sec === 180 ? '2–3 мин' : ex === 'machine-thrust' ? '90–120 с' : sec === 120 ? '2 мин' : sec === 90 && !ex.endsWith('leg-curl') ? '60–90 с' : sec + ' с';
function panSheet() {
  const d = new Date(Date.now()).getDay();
  return { type:'pantera', d:(PANTERA.find(day => day.d >= d) || PANTERA[0]).d };
}
function panTodayHTML() {
  const installed = PANTERA.some(day => panTemplate(day.d));
  if (!installed && S.meta?.v36seen) return '';
  const d = new Date(Date.now()).getDay();
  if (installed && S.profile.templates.some(t => t.id === S.profile.plan?.[d])) return '';
  const sub = !installed ? '4 недели · Пн, Вт, Чт, Пт' : !d ? 'Сегодня отдых' : [3,6].includes(d) ? 'Ходьба или велосипед · 20–30 мин' : 'Все тренировочные дни';
  return `<div class="pan-news"><button data-act="panOpen">${icon('today')}<span><b>${installed ? 'Пантера' : 'Новая программа «Пантера»'}</b><small>${sub}</small></span>${icon('chevron')}</button>${installed ? '' : `<button class="icon-btn" data-act="panHide" aria-label="Скрыть новость">${icon('x')}</button>`}</div>`;
}
function panConflict() {
  return PANTERA.filter(({d}) => S.profile.templates.some(t => t.id === S.profile.plan?.[d] && t.panteraDay !== d));
}
SHEETS.pantera = sh => {
  const day = PANTERA.find(a => a.d === sh.d), t = panTemplate(day.d);
  const count = PANTERA.filter(a => panTemplate(a.d)).length;
  const planned = PANTERA.every(a => panTemplate(a.d) && S.profile.plan?.[a.d] === panTemplate(a.d).id);
  const conflicts = panConflict().map(a => WD[a.d]).join(', ');
  const action = conflicts ? (sh.confirm ? 'Подтвердить замену' : 'Заменить дни в плане') : count === 4 ? 'Поставить в план' : count ? 'Дополнить и поставить в план' : 'Добавить в план на неделю';
  const items = t ? t.items : day.items.map(([ex, sets, reps]) => ({ex, sets, reps}));
  const opt = ex => day.items.find(i => i[0] === ex);
  return `${sheetHead('Пантера', '4 недели · 4 дня · до 60 мин')}<div class="sheet-body pan-body">
    <div class="pan-days" role="group" aria-label="Дни тренировок">${PANTERA.map(a => `<button data-act="panDay" data-d="${a.d}" aria-pressed="${day.d === a.d}"><small>${WD[a.d]}</small>${a.title}</button>`).join('')}</div>
    <div class="pan-summary"><b>${esc(t ? t.name : WD_FULL[day.d] + ' · ' + day.title)}</b><span>${items.reduce((n,it) => n + (+it.sets || 0), 0)} подх.</span></div>
    <ol class="pan-list">${items.map(({ex,sets,reps}) => { const it = opt(ex); return `<li><div>${gymButton(ex,exById(ex).name)}<small>${it?.[5] ? '<strong>По желанию</strong> · ' : ''}${esc(it?.[4] || '')}</small></div><div>${esc(sets)}${reps ? ' × ' + esc(panReps(reps)) : ' подх.'}<small>${it ? panRest(it) : ''}</small></div></li>`; }).join('')}</ol>
    <div class="pan-guide"><b>Разминка</b> 5–7 минут и 2–3 подводящих подхода. Оставляйте 2–3 повтора в запасе в основных упражнениях и 1–2 в изолирующих после адаптации.
    <p>Дошли до верхней границы во всех подходах с запасом? Прибавьте минимальный шаг веса.</p>
    <p>Ср и сб — 20–30 минут лёгкой ходьбы или велосипеда и 10 минут на подвижность. Вс — отдых.</p>
    <p>Номера взяты из схемы программы. В зале они могут отличаться. Таймер берёт верхнюю границу отдыха, если для упражнения не задан свой интервал.</p></div>
  </div><footer class="sheet-foot pan-foot">
    ${t ? `<button class="btn btn-block btn-primary" data-act="startTpl" data-id="${esc(t.id)}">${icon('play','ic-f')} Начать · ${day.title}</button>` : ''}
    ${planned ? '' : `${conflicts ? `<p class="fine">${sh.confirm ? 'Программы сохранятся. Заменить занятия в эти дни —' : 'Занятые дни —'} ${conflicts}.</p>` : '<p class="fine">В плане появятся Пн, Вт, Чт и Пт.</p>'}
      ${conflicts && count < 4 ? '<button class="btn btn-block btn-primary" data-act="panSave">Добавить без расписания</button>' : ''}
      <button class="btn btn-block ${t || conflicts ? 'btn-soft' : 'btn-primary'}" data-act="panSave" data-plan="1">${action}</button>`}
  </footer>`;
};
Object.assign(A, {
  panOpen: () => openSheet(panSheet()),
  panHide: () => { ensureMeta().v36seen = true; saveMeta(); render(); },
  panDay: el => { const d = +el.dataset.d; if (top().d === d) return; top().d = d; render(); panTransition(); },
  panSave: el => {
    const sh = top(), plan = !!el.dataset.plan;
    if (sh?.type !== 'pantera') return;
    if (plan && panConflict().length && !sh.confirm) { sh.confirm = true; render(); return; }
    for (const {d, title, items} of PANTERA) {
      let t = panTemplate(d);
      if (!t) {
        t = { id:uid(), panteraDay:d, name:`${WD[d][0].toUpperCase()+WD[d][1]} · ${title} · Пантера`, items:items.map(([ex,sets,reps]) => ({ex,sets,reps})) };
        S.profile.templates.push(t);
      }
      if (plan) (S.profile.plan ||= {})[d] = t.id;
    }
    ensureMeta().v36seen = true; saveMeta(); saveProfile(); flush(); S.sheets = []; sfx('goal');
    go('today'); window.scrollTo(0,0); toast(plan ? 'Пантера в плане на неделю' : 'Пантера в ваших программах');
  }
});
function panHint(x, last) {
  const it = panItem(x); if (!it) return '';
  const ws = last?.all.filter(s => !s.warm) || [], n = x.sets.filter(s => !s.warm).length;
  const max = Number(panReps(x.target).split('–').pop());
  const up = max > 0 && n > 0 && ws.length >= n && ws.every(s => +s.r >= max && +s.rir >= 1 && +s.w > 0 && +s.w === +ws[0].w);
  const reserve = it[3] >= 120 || x.ex === 'dead-bug' ? '2–3' : '1–2';
  return `<div class="pan-hint"><b>${it[5] ? 'По желанию · ' : ''}${n}${x.target ? ' × ' + esc(panReps(x.target)) : ' подх.'}</b> · запас ${reserve} · отдых ${panRest(it)}<small>${esc(it[4])}</small>${up ? '<small>В прошлый раз все подходы с запасом. Можно добавить минимальный шаг веса.</small>' : ''}</div>`;
}
