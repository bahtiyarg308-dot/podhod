/* 3.7 · Motion belongs to the controls. Starting a workout never waits for a transition. */
const fxMedia = window.matchMedia('(prefers-reduced-motion: reduce)');
const motionOn = () => !fxMedia.matches && S.meta?.gameFx !== false;
function syncMotion() {
  const on = motionOn();
  document.documentElement.toggleAttribute('data-kinetic', on);
  if (!on) document.querySelectorAll('.fx-particles').forEach(el => el.remove());
}
fxMedia.addEventListener?.('change', () => { syncMotion(); if (top()?.type === 'set') render(); });
A.toggleMotion = () => { const m = ensureMeta(); m.gameFx = m.gameFx === false; saveMeta(); render(); };
function motionSettings() {
  return `<div class="sblock"><div class="srow" style="border:0;padding:0"><div class="srow-t"><b>Игровые эффекты</b><span>${fxMedia.matches ? 'Движение ограничено в настройках устройства' : 'Переходы, вращение диска и эффекты подходов'}</span></div><button class="switch" role="switch" aria-label="Игровые эффекты" aria-checked="${motionOn()}" data-act="toggleMotion"${fxMedia.matches ? ' disabled' : ''}></button></div></div>`;
}
function launchOrigin(tpl, repeat) {
  if (!motionOn() || repeat || S.sheets.length || S.view !== 'today') return null;
  const btn = document.querySelector(tpl ? '.fx-plan [data-act="startTpl"]' : '.fx-start');
  if (!btn || (tpl && tpl.id !== btn.dataset.id)) return null;
  const disk = btn.closest('.fx-plan,.fx-start')?.querySelector('.flywheel');
  const r = disk?.getBoundingClientRect();
  return r && r.top >= 0 && r.bottom <= innerHeight ? r : null;
}
function landWheel(from) {
  const disk = document.querySelector('.fx-stats .flywheel');
  if (!from || !motionOn() || !disk?.animate) return;
  const to = disk.getBoundingClientRect();
  if (!to.width) return;
  const dx = from.left + from.width/2 - to.left - to.width/2;
  const dy = from.top + from.height/2 - to.top - to.height/2;
  disk.animate([
    {transform:`translate(${dx}px,${dy}px) scale(${Math.min(2.4,from.height/to.height)}) rotateY(-27deg) rotate(195deg)`},
    {transform:`translate(${dx*.32}px,${dy*.20-23}px) scale(1.34) rotateY(34deg) rotate(52deg)`,offset:.49},
    {transform:'translate(0,0) scale(.93) rotateY(0deg) rotate(-23deg)',offset:.8},
    {transform:'translate(0,0) scale(1) rotateY(0deg) rotate(-18deg)'}
  ],{id:'landing',duration:560,easing:'cubic-bezier(.15,.55,.3,1)'});
}
function motionEnter(main, prev) {
  const idx = v => tabsNow().findIndex(([id]) => id === tabOf(v));
  const before = prev && prev.split('|')[0];
  const a = before && idx(before), b = idx(S.view);
  main.dataset.fx = !before || before === S.view ? 'in' : a > b ? 'back' : 'next';
  if (!motionOn() || !before || a === b || b < 0) return;
  for (const btn of [$$('.tab')[b], $$('.rlink')[b]]) {
    const ic = btn && $('.ic',btn); if (!ic?.animate) continue;
    ic.getAnimations().filter(m => m.id === 'turn').forEach(m => m.cancel());
    ic.animate([{transform:'scale(.68) rotateY('+(a > b ? -160 : 160)+'deg)'},{transform:'scale(1.18) rotateY(-12deg)',offset:.7},{transform:'none'}],{id:'turn',duration:420,easing:'cubic-bezier(.2,.8,.25,1)'});
  }
}
// The plate rotates separately from the numbers so they stay readable.
function flywheel(id,turns=0) {
  const repeat = (n, shape) => Array.from({length:n}, (_,i) => `<g transform="rotate(${i*360/n})">${shape}</g>`).join('');
  return `<svg class="flywheel" style="--turn:${turns*82-18}deg" aria-hidden="true" focusable="false" viewBox="-60 -60 120 120">
    <defs>
      <linearGradient id="${id}-steel" x2="0.62" y2="1"><stop stop-color="#f6f7fa"/><stop offset=".23" stop-color="#545a65"/><stop offset=".46" stop-color="#15181d"/><stop offset=".73" stop-color="#333944"/><stop offset=".91" stop-color="#8f969f"/><stop offset="1" stop-color="#191b21"/></linearGradient>
      <linearGradient id="${id}-rubber" x2=".28" y2="1"><stop stop-color="#444850"/><stop offset=".52" stop-color="#181a20"/><stop offset="1" stop-color="#090a0d"/></linearGradient>
    </defs>
    <circle r="56" cy="3" fill="#060709"/><circle r="55" fill="url(#${id}-steel)"/><circle r="53.5" fill="#0c0d11"/>
    <circle r="51" fill="url(#${id}-rubber)" stroke="#626773" stroke-width=".8"/>
    <circle r="48" stroke="#030409" fill="none" stroke-width="2"/>
    <circle r="45" stroke="#8a94a5" stroke-dasharray=".54 2.405" stroke-width="3" opacity=".55" fill="none"/>
    <g class="fly-face">
      ${repeat(3,`<path d="M-19 -32 Q0 -42 19 -32" stroke="#696f78" stroke-width="9" stroke-linecap="round" fill="none"/>
      <path d="M-19 -33 Q0 -43 19 -33" stroke="#030406" stroke-width="9" stroke-linecap="round" fill="none"/>
      <path d="M-19 -33 Q0 -43 19 -33" stroke="#171a21" stroke-width="5" stroke-linecap="round" fill="none"/>
      <path d="M-20 -44 Q0 -53 20 -44" stroke="currentColor" stroke-width="3" stroke-linecap="round" fill="none"/>
      <path d="M-9 38 L-5 30 H5 L9 38 L5 41 H-5Z" fill="#13151a" stroke="#484d56"/><circle cy="36" r="3" fill="url(#${id}-steel)"/><circle cy="36" r="1.5" fill="#08090c"/>`)}
    </g>
    <circle r="28" fill="#090a0e" stroke="url(#${id}-steel)" stroke-width="1.3"/><circle r="24" fill="url(#${id}-rubber)"/>
    <circle r="17" fill="url(#${id}-steel)"/><circle r="12" fill="#050607" stroke="#14171d" stroke-width="2"/>
    <circle r="10.5" fill="none" stroke="currentColor" stroke-width="1.4"/>
  </svg>`;
}
function startControl(plan,done) {
  if (done) return plan + freeStart();
  return plan + `<button class="btn btn-ghost btn-block start free-start" data-act="startEmpty">${icon('plus')} Без программы</button>`;
}
function freeStart() {
  return `<button class="btn btn-primary btn-lg btn-block start fx-start" data-act="startEmpty">${icon('play','ic-f')}<span>Начать тренировку</span>${flywheel('free')}</button>`;
}
function setMeter(w, done) {
  const total = w.exercises.reduce((n,x) => n + x.sets.filter(s => !s.warm).length, 0);
  if (!total) return '';
  return `<div class="fx-meter" aria-label="Рабочие подходы" role="progressbar" aria-valuemin="0" aria-valuenow="${done}" aria-valuemax="${total}" style="--cells:${Math.min(total,48)}"><i style="transform:scaleX(${Math.min(1,done/total)})"></i></div>`;
}
function meterUpdate(done) {
  const disk = $('.fx-stats .flywheel'); if (disk) disk.style.setProperty('--turn', (done*82-18)+'deg');
  const m = $('.fx-meter'); if (!m) return;
  m.setAttribute('aria-valuenow',done);
  m.firstElementChild.style.transform = 'scaleX(' + Math.min(1,done / +m.getAttribute('aria-valuemax')) + ')';
}
function setImpulse(xi, si, pr) {
  if (!motionOn()) return;
  const btn = document.querySelector(`.set-check[data-x="${xi}"][data-i="${si}"]`);
  if (!btn?.animate) return;
  const rect = btn.getBoundingClientRect();
  if (!rect.width || rect.top > innerHeight || rect.bottom < 0) return;
  const spark = document.createElement('div');
  spark.className = 'fx-particles'; spark.setAttribute('aria-hidden','true');
  spark.style.cssText = `left:${rect.x+rect.width/2}px;top:${rect.y+rect.height/2}px;color:var(${pr ? '--gold-fill' : '--good'})`;
  for (let k=0;k<10;k++) {
    const s = document.createElement('i'); s.style.cssText = `--angle:${k*36+12}deg;--reach:${k%2?40:54}px`; spark.append(s);
  }
  document.body.append(spark); setTimeout(() => spark.remove(),650);
  const card = btn.closest('.xcard');
  if (card && $$('.set-check',card).every(el => el.getAttribute('aria-pressed') === 'true')) {
    card.animate([{boxShadow:'0 0 0 0 transparent'},{boxShadow:'0 0 0 2px var(--good),inset 0 0 26px var(--good-soft)',offset:.24},{boxShadow:'0 0 0 0 transparent'}],{duration:760});
  }
}
function panTransition() {
  if (!motionOn()) return;
  const list = $('.pan-list');
  if (!list?.animate) return;
  const parent = list.closest('.sheet-body'); if (parent) parent.scrollTop = 0;
  [...list.children].forEach((el,i) => {
    el.getAnimations().filter(m => m.id === 'plan').forEach(m => m.cancel());
    el.animate([{opacity:.18,transform:'perspective(520px) translateX(16px) rotateY(-12deg)'},{opacity:1,transform:'none'}],{id:'plan',duration:260,delay:i*21,fill:'backwards',easing:'cubic-bezier(.2,.8,.25,1)'});
  });
}
