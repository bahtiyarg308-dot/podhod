/* Technique viewer. Right-handed world in metres: x forward, y left, z up.
   One small articulated scene at a time. No downloads or video decoder. */
const Gym3D = (() => {
const {sin,cos,sqrt,PI,abs,min,max}=Math, rad=PI/180, tau=2*PI;
const X=[1,0,0], Y=[0,1,0], Z=[0,0,1], DOWN=[0,0,-1], BACK=[-1,0,0];
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k], sub=(a,b)=>add(a,b,-1);
const mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],mix=(a,b,k)=>add(a,sub(b,a),k);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>sqrt(dot(a,a)),unit=a=>mul(a,1/(len(a)||1));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const clamp=(t,a=0,b=1)=>max(a,min(b,t)), ease=t=>.5-.5*cos(PI*clamp(t));
const sag=(angle,length)=>[sin(angle*rad)*length,0,-cos(angle*rad)*length];
function keys(t,...p){const k=clamp(t)*(p.length-1),i=min(p.length-2,Math.floor(k));return mix(p[i],p[i+1],ease(k-i));}
function joint(a,b,pole,l=.316,r=.347){
 const delta=sub(b,a),d=max(.001,len(delta)),n=unit(delta);
 const h=clamp((l*l-r*r+d*d)/(2*d),-l,l);
 let v=add(pole,n,-dot(n,pole));
 if(len(v)<.00001)v=cross(n,abs(n[1])<.9?Y:X);
 return add(add(a,n,h),unit(v),sqrt(max(0,l*l-h*h)));
}
const skin=0xbec5ce,shade=0x9ca6b7,light=0xe0e7eb,dark=0x222936,cloth=0x303848,steel=0x8798ae,
 silver=0xd4e1f3,iron=0x526074,rubber=0x151b26,red=0xff4b5e,pink=0xf18287,blue=0x72ddff;
const sides=[-1,1];
function scene(ex,mus,t){
 const {id,equip}=ex; const elapsed=t;if(id==='walk-lunge'||id==='box-jump')t=min(1,t/.66);const is=(...a)=>a.includes(id), smith=equip==='smith',db=equip==='dumbbell';
 let q=ease((t-.09)/.405)-ease((t-.55)/.43), loop=t*tau;
 let hip=[0,0,.94],lean=0,twist=0,headTilt=0,spread=.14,lift=0,roll=0,shrug=0,bend=0;
 let leg,arm,props=()=>{},mode='arms',camera=-53,elev=15,track='hand',bar=false,weights=db,handAxis=Y;
 let cue=['Подготовка','Движение','Возврат'],hold=false,warning='',target;
 const move=(a,b,c)=>{cue=[a,b,c]};
 const shapes=[],links=[],limbs=[];
 const tube=(a,b,w,c,h=w,guide=Y,type='pipe')=>{if(len(sub(a,b))>1e-5)shapes.push({a,b,w,h,c,guide,type})};
 const oval=(a,b,w,c,h=w,guide=Y)=>tube(a,b,w,c,h,guide,'oval');
 const ball=(p,r,c,h=r,g=Y)=>oval(add(p,Z,-r),add(p,Z,r),h,c,r,g);
 const box=(a,b,w,h,c=iron,g=Y)=>tube(a,b,w/2,c,h/2,g,'box');
 const color=(key,fallback=skin)=>{let v=0;for(const k of key.split(' '))v=max(v,mus[k]||0);return v>=.7?red:v>=.25?pink:fallback};
 const pad=(a,b,w=.31,h=.087)=>{box(a,b,w,h,rubber);box(add(a,Z,-.044),add(b,Z,-.044),w*.93,.033,iron)};
 function post(p,r=.056){box([p[0],p[1],.035],p,r,r);box([p[0],p[1]-.23,.035],[p[0],p[1]+.23,.035],.075,.07,iron,X)}
 function bench(a,b,w=.3){pad(a,b,w);for(const k of [.13,.84])post(mix(a,b,k))}
 function seat(back=true){
  const u=[sin(lean*rad),0,cos(lean*rad)];
  const p=add(hip,Z,-.153);bench(add(p,X,-.15),add(p,X,.325),.34);
  if(back){const v=add(hip,[u[2],0,-u[0]],-.164);pad(add(v,u,-.12),add(v,u,.69),.34)}
 }
 function cable(a,b){tube(a,b,.006,silver);ball(b,.038,steel);box(add(b,Z,-.13),add(b,Z,.105),.047,.048);tube(a,add(a,unit(sub(b,a)),.08),.018,dark)}
 function dumb(p,v=Y){
  tube(add(p,v,-.159),add(p,v,.159),.017,silver);
  for(const s of sides){
   tube(add(p,v,s*.076),add(p,v,s*.146),.085,rubber);
   tube(add(p,v,s*.142),add(p,v,s*.15),.067,iron);
   tube(add(p,v,s*.15),add(p,v,s*.159),.029,steel)
  }
 }
 function lengthBar(p,r=.16,rail=smith){
  if(id==='ez-curl'){
   let a=add(p,Y,-.96);
   for(const y of [-.38,-.264,-.119,0,.119,.264,.38,.96]){
    const b=add(add(p,Y,y),Z,abs(y)===.264?-.033:abs(y)===.119?.015:0);
    tube(a,b,.017,silver);a=b
   }
  }else tube(add(p,Y,-.99),add(p,Y,.99),.016,silver);
  for(const s of sides){
   const h=d=>add(p,Y,s*d);
   tube(h(.72),h(.995),.026,steel);tube(h(.754),h(.813),r,rubber);
   tube(h(.811),h(.822),r*.93,iron);tube(h(.822),h(.826),r*.84,dark);
   tube(h(.826),h(.838),r*.32,steel);tube(h(.988),h(1.0),.02,light);
   for(const k of [.245,.3,.475,.55])tube(h(k),h(k+.007),.017,iron);
   if(rail){
    const x=p[0],y=.685*s,top=id==='smith-bench'?1.61:id==='smith-incline'?1.95:2.17;
    box([x-.52,y,.05],[x+.42,y,.05],.095,.09);
    tube([x,y,.075],[x,y,top],.021,silver);
    box([x-.145,y,.07],[x-.145,y,top],.072,.075);
    box([x-.19,y,top],[x+.05,y,top],.105,.075,dark);
    for(let z=.26;z<top-.06;z+=.125)tube([x-.145,y,z],[x-.082,y,z],.011,steel);
    box(add(h(.685),Z,-.067),add(h(.685),Z,.067),.09,.095,iron);
    const stop=is('smith-bench')?.602:is('smith-incline')?.84:is('smith-calf')?1.32:.81;
    box([x,y,stop-.045],[x,y,stop+.034],.085,.095,dark);
    box([x,y,stop+.018],[x,y,stop+.031],.087,.097,silver)
   }
  }
 }
 function bell(p){const a=add(p,Z,-.145);ball(a,.093,iron);for(const s of sides)tube(add(a,Y,s*.055),add(p,Y,s*.061),.015,steel);tube(add(p,Y,-.07),add(p,Y,.07),.016,steel)}
 function block(x,z,y=0,w=.52,depth=.46){box([x,y,0],[x,y,z],w,depth,iron);box([x,y,z-.025],[x,y,z],w+.012,depth+.012,dark)}
 const foot=(p,angle=0)=>[p,null,angle],hands=(p,pole=BACK)=>[p,null,pole];
 const straight=(a,v)=>[add(a,v,.66),add(a,v,.316)];
 const lower=()=>{mode='legs';track='knee';camera=-62};
 const stand=()=>{leg=(s,h)=>foot([0,s*spread,.082+lift])};
 const sit=(back=true)=>{hip=[0,0,.57];leg=(s,h)=>foot([.46,s*.14,.08]);seat(back)};
 const kneel=()=>{hip=[0,0,.484];leg=(s,h)=>[[-.426,s*.104,.079],[0,s*.104,.061],-83]};
 const rack=(height,wide=.65)=>{tube([0,-wide,height],[0,wide,height],.02,steel);for(const s of sides)tube([0,s*wide,.03],[0,s*wide,height],.03,iron)};
 const armsDown=(s,p)=>straight(p,[.06,.08*s,-.995]);
 arm=armsDown;stand();
 // Bench presses. Align the bar with the guide rails and solve the elbows in 3D.
 if(is('bench','incline-bench','db-bench','incline-db','fly','decline-bench','smith-bench','smith-incline','db-decline','incline-fly','floor-press','cg-bench','pullover','skull','neck-curl','neck-ext')){
  const incline=id.includes('incline'),decline=id.includes('decline'),floor=id==='floor-press',fly=id.includes('fly'),neck=id.startsWith('neck');
  const angle=incline?32:decline?-15:0;
  lean=id==='neck-ext'?90:-90+angle;hip=[0,0,floor?.119:decline?.789:.564];
  const u=[sin(lean*rad),0,cos(lean*rad)],front=[u[2],0,-u[0]];
  if(!floor){
   const a=add(hip,front,lean===90?.16:-.16);
   bench(add(a,X,lean===90?-.69:.25),add(a,u,neck?.595:.899));
   if(incline)pad([-.04,0,.405],[.284,0,.443]);
  }
  leg=(s,h)=>floor?[[.61,s*.18,.081],joint(h,[.61,s*.18,.081],[.06,s*.09,1],.429,.431),0]:decline?[[.417,s*.124,.727],[.27,s*.124,1.095],0]:foot([floor?.635:.47,s*.238,.08]);
  if(decline)tube([.42,-.27,.801],[.42,.27,.801],.056,dark);
  camera=-49;elev=29;
  if(neck){
   const prone=id==='neck-ext',sign=prone?-1:1;
   headTilt=prone?18*(1-q):q*19;track='head';camera=-78;elev=18;
   if(prone)leg=s=>[[-.85,s*.116,.538],[-.424,s*.115,.549],-72];
   const offset=prone?.098:.116;
   arm=(s,p)=>hands(at(.058,s*.091,sign*(offset+.028)),[-.24*sign,s,.46]);
   props=()=>{
    const point=d=>at(.058,0,sign*(offset+d));
    tube(point(-.005),point(.013),.067,light,.058);
    tube(point(.013),point(.036),.091,iron);
    tube(point(.036),point(.039),.072,dark);
    tube(point(.039),point(.041),.021,steel)
   };
   move('Исходное положение','Плавное движение','Медленный возврат')
  }
  else if(id==='pullover'){
   arm=(s,p)=>hands(add(p,[-.6*sin(q*1.54),-.135*s,.595*cos(q*1.54)]),[0,s,-.12]);weights=false;
   props=([a,b])=>dumb(mix(a.hand,b.hand,.5),Z);move('Над грудью','За голову','К груди')
  }else if(id==='skull'){
   arm=(s,p)=>{const e=add(p,[-.054,0,.311]);return [add(e,sag(180+97*q,.345)),e]};bar=true;
   move('Руки над грудью','Сгибание локтей','Разгибание')
  }else{
   const w=id==='cg-bench'?.225:db?.441:.412;
   arm=(s,p)=>{
    if(fly){const a=q*1.48;return hands(add(p,[.018,s*(-.092+.684*sin(a)),.63*cos(a)]),[.8,s,-.25])}
    const y=db?.18+(w-.18)*q:w, x=incline?.083:decline?.138:.158;
    const dx=smith?x:.018+(x-.018)*q, dz=sqrt(.66**2-(y-.193)**2-dx**2);
    return hands(add(p,[dx,s*(y-.193),dz*(1-q)+(floor?.303:incline?.115:decline?.202:.17)*q]),[x,s*(w-.193),-.183])
   };
   bar=!db;handAxis=fly?X:Y;
   move('Опора и хват',fly?'Разведение':'Опускание',fly?'Сведение':'Жим вверх');
   warning=smith?'Проверь положение скамьи и страховочных упоров с пустым грифом. Не отбивай гриф от груди.':'Не теряй опору лопатками и не отбивай вес в нижней точке.'
  }
 }else if(is('chest-press','incline-machine','pec-deck','crossover','low-cable-fly','high-cable-fly','svend','reverse-pec-deck','cable-rear-delt','band-pull-apart')){
  const seated=equip==='machine',rev=is('reverse-pec-deck','cable-rear-delt','band-pull-apart'),press=is('chest-press','incline-machine','svend');
  lean=id==='incline-machine'?-25:seated||id==='svend'?0:10;
  if(seated)sit(!rev);else if(!rev&&id!=='svend')leg=s=>foot([s*.235,s*.17,.08]);
  const v=rev?1-q:q, tilt=(id==='low-cable-fly'?-.37:id==='high-cable-fly'?.37:0)*(1-2*v);
  arm=(s,p)=>{
   if(press)return hands(add(p,[.146+.456*q,s*(id==='svend'?-.15:.105-.07*q),id==='incline-machine'?.04+.215*q:-.08]),[-1,s*.63,-1]);
   const a=v*(id==="band-pull-apart"?1.43:1.69);
   return hands(add(p,[(.575-abs(tilt)*.3)*sin(a)+.045,s*(.528*cos(a)-.073*v),-.055+tilt]),[-.45,s,-.64])
  };
  props=ls=>{
   if(id==='svend'){const p=mix(ls[0].hand,ls[1].hand,.5);tube(add(p,Y,-.03),add(p,Y,.03),.125,iron)}
   else if(id==='band-pull-apart')tube(ls[0].hand,ls[1].hand,.014,red);
   else for(const {hand:h,s} of ls){
    if(seated){const b=[rev?.65:-.22,s*.455,1.59];tube(h,b,.025,iron);tube(add(h,Z,-.095),add(h,Z,.095),.019,dark);tube(b,[rev?.65:-.22,0,1.59],.028,iron)}
    else cable(h,[rev?.87:-.32,(rev?-s:s)*.995,id==='low-cable-fly'?.06:id==='high-cable-fly'?1.99:1.415])
   }
   if(seated)post([rev?.65:-.22,0,1.59]);
   if(rev&&seated)pad([.19,0,.642],[.19,0,1.107])
  };
  move('Положение плеч',rev?'Разведение':press?'Жим':'Сведение','Плавный возврат')
 }else if(is('pushup','wide-pushup','incline-pushup','decline-pushup','diamond-pushup','plank','mountain-climber','pike-pushup','hspu','burpee')){
  const plank=id==='plank',climb=id==='mountain-climber',pike=id==='pike-pushup',inv=id==='hspu',burpee=id==='burpee';
  let dh=id==='incline-pushup'?.39:0,df=id==='decline-pushup'?.34:0;
  if(dh)block(0,dh,0,.86);if(df)block(-1.43,df);
  let z=dh+(plank?.36:climb?.675:.696-.413*q),a=Math.asin((z-df-.11)/1.44);
  lean=90-a/rad;hip=[-.551*cos(a),0,z-.551*sin(a)];
  let x=-1.396*cos(a);
  leg=(s,h)=>foot([x+(climb?.56*(1+s*sin(loop))*.5:0),s*.12,df+.123+(climb?.113*(1+s*sin(loop)):0)],-73);
  if(plank){hold=true;arm=(s,p)=>[[.32,s*.18,.052],[0,s*.196,.056]]}
  else if(pike){hip=[-.45,0,.865-.111*q];lean=125+6*q;leg=s=>foot([-.827,s*.15,.105],-30)}
  else if(inv){camera=-117;hip=[0,0,1.23-.213*q];lean=180;leg=s=>foot([.045,s*.124,hip[2]+.846],-90);box([.16,0,0],[.16,0,2.38],.73,.02,iron)}
  if(!plank)arm=(s,p)=>hands([pike?.02:0,s*(id==='wide-pushup'?.43:id==='diamond-pushup'?.055:.29),dh+.051],[-1,s*.76,.05]);
  if(burpee){
   hip=keys(t,[0,0,.94],[-.16,0,.441],[-.54,0,.49],[-.16,0,.441],[0,0,1.09],[0,0,.94]);
   lean=keys(t,[2,0,0],[57,0,0],[73,0,0],[57,0,0],[0,0,0],[2,0,0])[0];
   leg=s=>foot(keys(t,[0,s*.15,.08],[0,s*.15,.08],[-1.28,s*.12,.128],[0,s*.15,.08],[0,s*.15,.235],[0,s*.15,.08]),-65*max(0,1-abs(t-.4)*5));
   arm=(s,p)=>t<.6?hands(keys(t*.5/.6,add(p,DOWN,.64),[.38,s*.24,.06],[.01,s*.24,.06],[.38,s*.24,.06],[.38,s*.24,.06],[.38,s*.24,.06], [.38,s*.24,.06]),[-1,s,0]):hands(add(p,sag((12*(1-ease((t-.6)/.154)))+167*sin(PI*(t-.6)/.4),.64)),[-1,s,0])
  }
  move('Положение корпуса',plank?'Удержание':climb?'Колено к груди':burpee?'Упор лёжа':'Опускание',plank?'Дыхание':burpee?'Подъём и прыжок':'Возврат');camera=inv?-125:-65
 }else if(is('dips','assist-dips','bench-dips')){
  const low=id==='bench-dips',assist=id==='assist-dips';lean=low?0:assist?6+7*q:12+9*q;
  hip=[low?.18:0,0,(low?.51:1.1)-.282*q];
  leg=s=>assist?[[-.423,s*.125,hip[2]-.406],[.005,s*.125,hip[2]-.424],-75]:low?foot([.935,s*.13,.081]):[[ -.28,s*.113,hip[2]-.641],[.057,s*.113,hip[2]-.418],-45];
  const z=low?.44:1.015;
  arm=(s,p)=>hands([low?-.012:0,s*.283,z],BACK);
  if(low)bench([-.47,0,.352],[0,0,.352],.82);
  else for(const s of sides){tube([-.324,s*.283,z],[.32,s*.283,z],.025,steel);post([.302,s*.283,z])}
  if(assist)pad([-.23,0,hip[2]-.512],[.196,0,hip[2]-.512],.45);
  track='shoulder';move('Упор','Сгибание локтей','Подъём')
 }else if(is('pullup','assist-pullup','chinup','neutral-pullup','leg-raise','hanging-knee','dead-hang')){
  const raise=is('leg-raise','hanging-knee'),assist=id==='assist-pullup',neutral=id==='neutral-pullup';
  hold=id==='dead-hang';hip=[0,0,1.174+(raise||hold?0:q*.498)];lean=raise||hold?0:-7*q;
  const w=id==='chinup'?.204:neutral?.254:.355;
  arm=(s,p)=>hands([0,s*w,2.36],[-.49,s*.96,-1]);
  leg=(s,h)=>{
   const k=add(h,sag(raise?101*q:assist?4:0,.427));
   const a=add(k,sag(assist?-79:id==='hanging-knee'?0:raise?88*q:-9,.421));return [a,k,-31]
  };
  if(neutral){for(const s of sides){tube([-.19,s*w,2.36],[.19,s*w,2.36],.021,iron);tube([.19,s*w,2.36],[.19,s*.634,2.36],.025,steel);post([.19,s*.634,2.36])}}else rack(2.36);
  if(assist)pad([-.34,0,hip[2]-.526],[.14,0,hip[2]-.526],.41);
  if(raise)lower();track=raise?'ankle':'shoulder';move('Хват и вис',raise?'Подъём ног':hold?'Удержание':'Подтягивание','Контроль корпуса')
 }else if(is('lat-pulldown','wide-pulldown','close-pulldown','reverse-pulldown','high-row','straight-pulldown','face-pull','triceps-push','rope-pushdown','cable-crunch','ski-erg')){
  const straightPull=id==='straight-pulldown',push=is('triceps-push','rope-pushdown'),face=id==='face-pull',crunch=id==='cable-crunch',ski=id==='ski-erg';
  const w=id==='wide-pulldown'?.484:id==='close-pulldown'?.112:id==='reverse-pulldown'?.215:.349;
  if(push){lean=8;arm=(s,p)=>{const e=add(p,[-.016,0,-.315]);return [add(add(e,sag(100-87*q,.346)),Y,s*(id==='rope-pushdown'?.07*q-.056:0)),e]}}
  else if(face){arm=(s,p)=>hands(add(p,[.649-.509*q,s*(-.108+.235*q),.149*q]),[-.45,s,.18])}
  else if(crunch){kneel();lean=17+44*q;bend=35*q;arm=(s,p)=>hands(add(p,[.172,-.075*s,-.04-.167*q]),[1,0,-1]);track='head'}
  else if(straightPull||ski){lean=ski?9+56*q:21;if(ski)hip=[-.166*q,0,.935-.123*q];arm=(s,p)=>straight(p,sag((ski?143:121)-(ski?155:131)*q,1))}
  else{
   lean=id==="high-row"?-4:-9;sit(false);tube([.28,-.295,.705],[.28,.295,.705],.064,dark);
   arm=(s,p)=>id==="high-row"?hands(add(p,[.49-.271*q,s*.105,.395-.495*q]),[-1,s*.45,-1]):hands(add(p,[.226+.07*q,s*(w-.193),(.59-.65*q)-(w-.33)*.36*(1-q)]),[-.85,s*.59,-1])
  }
  props=ls=>{
   const p=mix(ls[0].hand,ls[1].hand,.5),h=crunch?[-.35,0,1.88]:face?[1.12,0,1.486]:[push||ski||straightPull?.927:.226,0,push?2.08:2.1];
   if(id!=='high-row'){
    const base=add(h,X,crunch?-.307:.522);
    post(base);box(h,base,.074,.061);
    for(let i=0;i<8;i++){const a=[base[0],0,.092+i*.032];box(a,add(a,Z,.028),.31,.16,dark)}
   }
   if(crunch||face||id==='rope-pushdown'||ski){
    for(const l of ls)cable(l.hand,add(h,Y,l.s*(ski?.33:.02)))
   }else if(id==='high-row'){
    for(const l of ls){tube(l.hand,[.937,l.s*.33,1.76],.03,iron);tube(add(l.hand,X,-.08),add(l.hand,X,.08),.019,dark)}
   }else{
    const b=push?.23:w+.106;tube(add(p,Y,-b),add(p,Y,b),.017,steel);cable(p,h)
   }
  };
  move('Исходное положение',push?'Разгибание':crunch?'Скручивание':'Тяга','Плавный возврат')
 }else if(is('row','db-row','cable-row','t-row','pendlay-row','yates-row','seal-row','chest-row','machine-row','meadows-row','single-cable-row','inverted-row','row-erg')){
  const low=is('cable-row','single-cable-row','machine-row','row-erg'),one=is('single-cable-row','meadows-row','db-row'),erg=id==='row-erg',inv=id==='inverted-row';
  if(low){
   lean=erg?18-31*q:0;hip=[erg?.32-.32*clamp(q*1.6):0,0,.492];
   leg=s=>foot([id==='machine-row'?.46:.762,s*.148,id==='machine-row'?.081:.168],15);
   if(erg){pad(add(hip,[-.11,0,-.139]),add(hip,[.11,0,-.139]));box([-.35,0,.24],[1.08,0,.24],.09,.085);post([.816,0,.24]);post([-.26,0,.24])}else seat(false);
   if(id==='machine-row'){post([.798,0,.239]);box([.798,-.291,.221],[.798,.291,.221],.061,.066,iron,X)}
   if(id==='machine-row')pad([.19,0,.691],[.19,0,1.016],.24);
   else for(const s of sides)box([.793,s*.146,.065],[.87,s*.146,.326],.145,.05)
  }else if(inv){
   const z=.41+.423*q;lean=-90+Math.asin((z-.085)/1.383)/rad;hip=[.55*cos((lean+90)*rad),0,z-.55*sin((lean+90)*rad)];
   leg=s=>foot([1.383*cos((lean+90)*rad),s*.13,.09],63);rack(1.054);track='shoulder'
  }else{
   lean=id==='seal-row'?90:id==='chest-row'?55:id==='yates-row'?30:id==='pendlay-row'?83:id==='db-row'?76:id==='meadows-row'?61:46;
   hip=[-.283,0,id==='seal-row'?.85:id==='pendlay-row'?.803:.85];
   if(id==='db-row'){
    bench([-.547,.14,.395],[.486,.14,.395],.28);
    leg=s=>s>0?[[-.694,.14,.486],[-.273,.14,.455],-77]:foot([-.218,-.285,.08])
   }
   if(is('seal-row','chest-row')){
    bench([-.45,0,.677],[.16,0,id==='seal-row'?.677:1.04],.265);
    leg=(s,h)=>id==='seal-row'?[add(h,X,-.843),add(h,X,-.425),-63]:foot([-.693,s*.157,.081])
   }
  }
  arm=(s,p)=>{
   if(inv)return hands([0,s*.305,1.054],[1,s*.6,-.4]);
   if(one&&s===1)return id==='db-row'?hands([.325,.168,.477]):straight(p,[.186,.066,-.974]);
   const f=erg?clamp((q-.54)/.46):q;
   const dest=low?[p[0]+.65-.38*f,s*(id==='machine-row'?.266:.15),p[2]-.083-.119*f]:[p[0]-.306*f,s*(id==='t-row'?.094:.307),p[2]-.646+.343*f];
   return hands(dest,[-1,s*.325,.08])
  };
  if(id==='db-row')weights=false;if(id==='chest-row')handAxis=X;
  props=ls=>{
   const a=ls[0].hand,b=ls[1].hand,p=one?a:mix(a,b,.5);
   if(id==='db-row')dumb(a,X);
   else if(id==='machine-row')for(const h of [a,b]){tube(add(h,Z,-.11),add(h,Z,.11),.017,dark);tube(h,[.81,h[1],.21],.032,iron)}
   else if(low){if(!one)tube(a,b,.021,steel);cable(p,[1.212,0,erg?.54:.39]);if(erg)tube([1.18,-.087,.52],[1.18,.087,.52],.199,iron)}
   else if(is('t-row','meadows-row')){const end=id==='t-row'?[-1.28,0,.04]:[.11,-1.627,.04];tube(p,end,.023,steel);tube(p,add(p,unit(sub(p,end)),.09),.155,iron);if(!one)tube(a,b,.02,silver)}
   else if(!inv&&!db)lengthBar(p,id==='pendlay-row'?.216:.144)
  };
  move('Исходное положение',erg?'Толчок и тяга':'Тяга к корпусу','Обратный ход')
 }else if(is('deadlift','rdl','db-rdl','single-rdl','stiff-deadlift','good-morning','trap-deadlift','sumo-deadlift','rack-pull','kb-swing','pull-through','power-clean','kb-clean','kb-snatch')){
  const classic=is('deadlift','sumo-deadlift','trap-deadlift','rack-pull','power-clean'),sumo=id==='sumo-deadlift',one=id==='single-rdl',clean=is('power-clean','kb-clean','kb-snatch'),swing=id==='kb-swing',good=id==='good-morning';
  const d=clean?1-clamp(q*1.66):classic?1-q:q,catching=clean?clamp((q-.6)/.4):0;
  lean=(sumo?39:id==='rack-pull'?36:one?78:classic?55:65)*d;
  spread=sumo?.34:.145;
  hip=[-(one?.148:classic?.278:id==='stiff-deadlift'?.264:.34)*d,0,.935-(sumo?.301:id==='rack-pull'?.115:classic?.353:one?.052:id==='stiff-deadlift'?.054:.133)*d-.125*sin(catching*PI)];
  if(one)leg=(s,h)=>s===1?[add(h,sag(-lean,.845)),add(h,sag(-lean,.423)),-73]:foot([0,-.14,.08]);
  arm=(s,p)=>{
   if(good)return hands(add(p,[-.084,.181*s,.039]),[-1,s,-1]);
   if(swing||id==='pull-through'){
    const a=swing?78-78*d:12-35*d;
    return hands(add(add(p,sag(a,.631)),Y,-.131*s),BACK)
   }
   if(clean&&id!=='power-clean'&&s>0)return armsDown(s,p);
   const v=[one?p[0]-.107*d:.087-(classic?.042:.06)*d,s*(sumo?.167:db?.271:id==='trap-deadlift'?.332:.267),p[2]-.644];
   if(clean){
    const t=catching,dx=id==='kb-snatch'?.109:.165;
    const goal=add(p,[dx,.025*s,id==='kb-snatch'?.627:.055]);
    const pos=mix(v,goal,t);pos[0]+=.074*sin(PI*t);
    return hands(pos,[.86*t,s*(1.12-.73*t),-.75])
   }
   return hands(v,BACK)
  };
  handAxis=X;
  props=ls=>{
   const a=ls[0].hand,b=ls[1].hand,p=mix(a,b,.5);
   if(good)lengthBar(p);
   else if(id==='trap-deadlift'){for(const s of sides){const h=add(p,Y,.33*s);tube(add(h,X,-.26),add(h,X,.26),.018,silver);for(const j of sides)tube(add(h,X,.26*j),add(h,Y,.26*s),.018,steel);tube(add(h,Y,.259*s),add(h,Y,.42*s),.026,silver);tube(add(h,Y,.32*s),add(h,Y,.393*s),.193,dark)}}
   else if(swing)bell(p);else if(id==='pull-through')cable(p,[-1.28,0,.09]);else if(clean&&id!=='power-clean')bell(a);
   else if(!db){lengthBar(p,classic?.216:.151);if(id==='rack-pull')for(const s of sides)block(.06,.388,s*.786,.25)}
  };
  lower();track='hand';move('Положение спины',clean?'Разгибание и приём':classic?'Подъём':'Наклон таза','Обратное движение')
 }else if(is('hyperext','glute-hyper','reverse-hyper','superman','cobra','foam-roll')){
  const hyper=id.includes('hyper')&&id!=='reverse-hyper',rev=id==='reverse-hyper',foam=id==='foam-roll';
  hip=[foam?.22*q:0,0,hyper?.735:rev?.934:foam?.219:.117];lean=hyper?98-53*q:id==='cobra'?90-38*q:id==='superman'?90-13*q:90;
  if(hyper){
   if(id==='glute-hyper')bend=10;leg=(s,h)=>[add(h,sag(-45,.844)),add(h,sag(-45,.43)),-15];
   arm=(s,p)=>hands(add(p,[.108,-s*.299,-.165]),[1,s,-1]);pad([-.246,0,.345],[.014,0,.611],.46);post([-.13,0,.48]);tube([-.663,-.31,.182],[-.663,.31,.182],.058,dark)
  }else{
   const a=rev?-14-76*q:id==='superman'?-90-12*q:-88;
   leg=(s,h)=>[add(h,sag(a,.85)),add(h,sag(a,.431)),-87];
   if(rev){bench([.012,0,.776],[.921,0,.776]);arm=(s,p)=>hands([.907,s*.17,.775])}
   else if(id==='superman')arm=(s,p)=>straight(p,sag(90+15*q,1));
   else if(foam){tube([-.222,-.321,.077],[-.222,.321,.077],.079,iron);arm=(s,p)=>hands([p[0]+.532,s*.235,.047],[-1,s*.143,-.63])}
   else arm=(s,p)=>hands([.456,s*.224,.052],[-1,s,0])
  }
  lower();track=rev?'ankle':'shoulder';move('Опора',foam?'Прокат':'Подъём','Возврат')
 }else if(is('squat','front-squat','goblet','hack-squat','smith-squat','box-squat','zercher','pistol','sissy','wall-sit','jump-squat','box-jump','belt-squat','plie','thruster','wall-ball')){
  lower();
  const wall=id==='wall-sit',hack=id==='hack-squat',jump=is('box-jump','jump-squat'),front=is('front-squat','goblet','zercher','thruster','wall-ball'),press=is('thruster','wall-ball');
  hold=wall;const d=wall?1:press?1-clamp(q*1.68):jump?max(0,(q-.4)/.6):q,f=press?clamp((q-.61)/.39):0;
  const air=jump?sin(PI*clamp((t-.58)/.355)):0,onBox=id==='box-jump'?ease((t-.58)/.355):0;
  const dx=.715*onBox,dz=.365*onBox+.278*air;
  if(id==="box-jump")block(.715,.365);
  lean=wall?0:hack?-36:id==='sissy'?-26*d:front?17*d:smith?13*d:30*d;
  spread=id==='plie'?.317:.182;
  hip=[dx-(wall?.426:id==='sissy'?-.141:hack?.33-.185*d:smith?.132+.126*d:front?.166*d:.245*d),0,.931+dz-(hack?.063:0)-(wall?.377:id==='sissy'?.204:hack?.407:smith?.455:.467)*d-(id==='plie'?.04:0)];
  leg=(s,h)=>id==='pistol'&&s>0?[add(h,sag(30+62*d,.84)),add(h,sag(30+62*d,.423)),45]:foot([dx,s*spread,.08+dz+(id==='sissy'?.062*d:0)],id==='sissy'?-29*d:0);
  if(wall)box([-.593,0,0],[-.593,0,1.65],.671,.056);
  if(elapsed>.66&&id==='box-jump'){
   const v=(elapsed-.66)/.34,k=ease(v),a=ease(v*1.7),b=ease((v-.43)/.57);
   hip=[.715*(1-k),0,.931+.365*(1-k)-.149*sin(PI*k)];lean=15*sin(PI*k);
   leg=s=>{const f=s<0?a:b;return foot([.715*(1-f),s*.182,.08+.365*(1-f)+.151*sin(PI*f)])}
  }
  if(id==="box-squat"){hip[0]-=.077*d;hip[2]+=.01*d;lean=36*d;block(-.365,.355)}
  if(hack){pad([-.205,0,.18],[-1.076,0,1.445],.51);box([-.205,0,.018],[.282,0,.018],.681,.04)}
  arm=(s,p)=>{
   if(id==='plie')return hands(add(p,[.113,-s*.139,-.62]));
   if(id==='belt-squat'||wall||jump||is('sissy','pistol'))return straight(p,sag(jump?10+114*air:wall?14:84,1));
   if(front||hack)return hands(add(p,[hack?.18:.167,s*(id==='goblet'?-.131:id==='wall-ball'?-.077:.049),id==='zercher'?-.102:.023+f*.593]),[1,s*.31,id==='front-squat'?0:-1]);
   return hands(add(p,[-.083,.203*s,.01]),[-1,s*.6,-1])
  };
  weights=false;
  props=ls=>{
   const h=mix(ls[0].hand,ls[1].hand,.5);
   if(id==='plie'||id==='goblet')dumb(h,Z);
   else if(id==='wall-ball'){ball(add(h,[.082+.54*f*f,0,.02+.48*f*f]),.138,iron);box([.984,0,0],[.984,0,2.77],.51,.03)}
   else if(id==='belt-squat'){const mid=add(hip,[sin(lean*rad),0,cos(lean*rad)],.106);
    tube(add(mid,Z,-.049),add(mid,Z,.049),.184,iron,.146);
    for(const s of sides)tube(add(mid,[.092,s*.142,-.033]),[hip[0]+.093,0,hip[2]-.216],.018,steel);
    tube([hip[0]+.093,0,hip[2]-.216],[hip[0]+.093,0,.064],.011,silver);
    tube([hip[0]+.093,0,0],[hip[0]+.093,0,.069],.082,dark)}
   else if(hack)for(const l of ls)pad(add(l.shoulder,[-.186,0,.062]),add(l.shoulder,[.094,0,.158]),.131);
   else if(equip==='barbell'||smith)lengthBar(smith?[-.21,0,h[2]]:h)
  };
  move('Опора на стопы',press?'Вставание и жим':wall?'Удержание':'Приседание',jump?'Прыжок и приземление':wall?'Дыхание':'Возврат')
 }else if(is('lunge','bulgarian','split-squat','walk-lunge','reverse-lunge','stretch-hip','step-up')){
  lower();handAxis=X;const step=id==='step-up',bul=id==='bulgarian',stretch=id==='stretch-hip',dynamic=is('lunge','reverse-lunge','walk-lunge'),rev=id==='reverse-lunge';
  const d=dynamic?clamp(q*2.7):1,shift=dynamic?(rev?-.25:.454)*d:0;
  hip=step?[-.241+.536*q,0,.878+.419*q]:[.093*d+shift,0,stretch?.42:.912-.405*q-.064*d];
  lean=stretch?0:step?21*(1-q):bul?19:11;
  if(step){block(.303,.36);leg=s=>s<0?foot([.298,-.121,.44]):foot([-.322+.61*q,.129,.082+.358*q+.091*sin(PI*q)])}
  else leg=s=>s<0?foot([shift+.441*d,-.133,.08+(dynamic&&!rev?.08*sin(d*PI):0)]):foot([shift-(bul?.551:.422)*d,.14,bul?.483:.08+.069*d+(dynamic&&rev?.086*sin(d*PI):0)],bul?-80:-52*d);
  if(id==='walk-lunge'&&t>.55){
   const f=ease((t-.55)/.43);
   hip[0]=.547+.339*f;
   leg=s=>s<0?foot([.895,-.133,.08]):foot([.032+.811*f,.14,.08+.149*sin(PI*f)+.069*(1-f)],-52*(1-f))
  }
  if(elapsed>.66&&id==='walk-lunge'){
   const v=(elapsed-.66)/.34,k=ease(v);hip=[.886*(1-k),0,.912-.045*sin(PI*k)];
   leg=s=>{const f=s>0?ease(v*1.65):ease((v-.38)/.62);return foot([(s<0?.895:.843)*(1-f),s<0?-.133:.14,.08+.118*sin(PI*f)])}
  }
  if(bul)bench([-.763,0,.362],[-.487,0,.362],.611);
  if(stretch)leg=s=>s<0?foot([.517,-.14,.081]):[[-.485,.138,.07],[-.066,.138,.054],-89];
  move('Положение стоп',step?'Подъём':'Сгибание ног','Плавный возврат')
 }else if(is('leg-press','press-calf')){
  lower();lean=-45;hip=[0,0,.371];seat();
  const calf=id==='press-calf',d=calf?0:q;
  const a=[.691-.242*d,0,.853-.237*d];
  leg=s=>foot(add(a,Y,s*.16),135-(calf?23*q:0));
  const b=add(a,[.072+(calf?.049*q:0),0,.072+(calf?.049*q:0)]);
  box(add(b,[-.24,0,.24]),add(b,[.24,0,-.24]),.735,.044);
  for(const s of sides){tube([.014,s*.413,.18],[1.06,s*.413,1.226],.027,steel);tube(add(b,Y,s*.34),add(b,Y,s*.535),.123,iron)}
  arm=(s,p)=>hands([-.081,s*.233,.317],[-1,s,0]);track='ankle';move('Опора',calf?'Работа стоп':'Сгибание ног',calf?'Возврат':'Жим платформы')
 }else if(is('leg-ext','leg-curl','lying-leg-curl','seated-leg-curl','hip-add','hip-abd','seated-calf','wrist-curl','reverse-wrist')){
  const prone=id==='lying-leg-curl',calf=id==='seated-calf',wrist=id.includes('wrist'),open=is('hip-add','hip-abd');
  if(!wrist)lower();track=wrist?'hand':'ankle';
  if(prone){lean=90;hip=[0,0,.68];bench([-.367,0,.525],[.85,0,.525]);arm=(s,p)=>hands([.805,s*.212,.519]);leg=(s,h)=>{const k=add(h,[-.423,0,-.042]);return [add(k,sag(-83-q*109,.42)),k,-81-109*q]}}
  else{
   lean=wrist?26:-6;hip=[0,0,.558];seat(!wrist);
   if(calf){leg=s=>foot([.433,s*.135,.08+.08*q],-31*q)}
   else if(open){const a=.08+.865*(id==='hip-add'?1-q:q);camera=-19;leg=(s,h)=>{const k=add(h,[.422*cos(a),s*.422*sin(a),-.063]);return [add(k,[.027,0,-.414]),k,0]}}
   else if(!wrist)leg=(s,h)=>{const k=add(h,[.424,0,-.019]),a=id==='leg-ext'?-5+91*q:82-(id==='leg-curl'?94:87)*q;return [add(k,sag(a,.42)),k,a]};
   arm=(s,p)=>wrist?[[.58,s*.182,.653+(id==='wrist-curl'?1:-1)*.063*(2*q-1)],[.249,s*.18,.724]]:hands([.015,s*.264,.47],BACK);
   if(wrist){bar=true;pad([.202,0,.58],[.486,0,.58],.54)}
  }
  if(!wrist)props=ls=>{
   if(!open){
    const y=.306,ax=prone?-.427:.424,az=prone?.632:.538;
    box([ax,y,.048],[ax,y,az],.052,.059);box([ax,y,.041],[0,y,.041],.072,.061);
    tube([ax,y-.109,az],[ax,y+.053,az],.064,iron)
   }
   for(const l of ls){
   const b=open?add(l.knee,Y,l.s*(id==='hip-add'?-.077:.077)):calf?add(l.knee,Z,.125):mix(l.ankle,l.knee,.13);
   if(open)tube(add(b,Z,-.093),add(b,Z,.084),.059,dark);
   else{const p=add(b,unit(cross(sub(l.ankle,l.knee),Y)),id==='leg-ext'?.097:prone||calf?0:-.094);tube(add(p,Y,-.121),add(p,Y,.121),.061,iron);tube(add(p,Y,l.s*.122),add(l.knee,Y,l.s*.122),.024,steel)}
  }};
  move('Настройка опоры',open?id==='hip-add'?'Сведение':'Разведение':calf?'На носки':is('leg-ext','reverse-wrist')?'Разгибание':'Сгибание','Возврат')
 }else if(is('calf','smith-calf','tib-raise','nordic')){
  lower();const nordic=id==='nordic',tib=id==='tib-raise';track=nordic?'shoulder':'toe';
  if(nordic){kneel();lean=58*q;hip=add([0,0,.061],sag(180-lean,.42));leg=s=>[[-.425,s*.105,.078],[0,s*.105,.06],-89];arm=(s,p)=>hands(add(p,[.368,0,-.277]));tube([-.385,-.29,.155],[-.385,.29,.155],.064,iron)}
  else{
   lift=tib?0:q*.083;hip[2]+=lift;
   leg=s=>foot([0,s*.149,.081+lift],tib?29*q:-32*q);
   if(!tib){arm=(s,p)=>hands(add(p,[smith?-.064:.114,.18*s,.026]),[-1,s,-1]);
    if(smith)bar=true;else for(const s of sides){pad([-.176,s*.183,1.596+lift],[.171,s*.183,1.596+lift],.139);tube([-.248,s*.282,.02],[-.248,s*.282,1.89],.027,steel)}}
  }
  move('Опора',nordic?'Наклон':tib?'Носки вверх':'Пятки вверх','Контроль возврата')
 }else if(is('hip-thrust','glute-bridge','machine-thrust','single-thrust','frog-pump')){
  lower();track='hip';const benchTop=is('hip-thrust','machine-thrust'),frog=id==='frog-pump';
  const pivot=[-.535,0,benchTop?.538:.131];
  lean=id==="machine-thrust"?-59-29*q:benchTop?-55-35*q:-90-24*q;hip=add(pivot,sag(-lean,.55));
  if(benchTop)bench([-.681,0,.371],[-.374,0,.371],.776);
  leg=(s,h)=>id==='single-thrust'&&s>0?[add(h,[.579,0,.579]),add(h,[.297,0,.297]),42]:[[.48,s*(frog?.043:.16),.08],joint(h,[.48,s*(frog?.043:.16),.08],[.1,frog?s*1.52:0,1],.431,.437),0];
  const b=add(hip,Z,.153);
  arm=(s,p)=>benchTop?hands(add(b,Y,s*.283),[0,s,-1]):hands([.067,s*.276,.049],[0,s,-1]);
  if(id==='hip-thrust')lengthBar(b);
  if(id==='machine-thrust'){tube(add(b,Y,-.29),add(b,Y,.29),.073,iron);for(const s of sides)tube(add(b,Y,s*.288),[-.49,s*.288,.184],.03,steel)}
  move('Стопы и плечи','Подъём таза','Опускание таза')
 }else if(is('donkey-kick','fire-hydrant','bird-dog','cat-cow','child-pose','pigeon')){
  lower();lean=90;hip=[0,0,.48];
  const child=id==='child-pose',cat=id==='cat-cow',bird=id==='bird-dog',pigeon=id==='pigeon';
  if(cat){bend=-18+36*q;lean=99-19*q;headTilt=22*q-11;track='head'}
  if(child){hip=[-.36,0,.284];lean=101;hold=true}
  if(pigeon){hip=[0,0,.196];lean=39+31*q;leg=s=>s<0?[[.272,.156,.085],[.337,-.233,.073],-54]:[[-.833,.106,.066],[-.413,.106,.081],-84]}
  else leg=(s,h)=>{
   if(s>0||child||cat)return [[-.422,s*.105,.078],[0,s*.105,.06],-83];
   const k=id==='fire-hydrant'?add(h,[0,-.423*sin(q*1.28),-.423*cos(q*1.28)]):add(h,sag(-q*91,.425));
   return [add(k,sag(-87-(id==='donkey-kick'?91*q:0),.418)),k,-83-(id==='donkey-kick'?91*q:0)]
  };
  arm=(s,p)=>bird&&s>0?hands(mix([.55,s*.212,.051],add(p,X,.648),q),[0,s,-1]):hands([child?.851:pigeon?.76:.551,s*.21,.054],[-1,s*.61,0]);
  move('Опора',cat?'Округление':child?'Вытяжение':pigeon?'Наклон':'Подъём','Возврат')
 }else if(is('side-abd','copenhagen','side-plank')){
  lower();roll=-90;const cop=id==='copenhagen',abd=id==='side-abd';hold=!abd;
  hip=[0,0,abd?.215:cop?.553:.413];lean=abd?-90:cop?-90:-74;
  if(cop)bench([.293,0,.552],[.664,0,.552],.554);
  leg=(s,h)=>{const a=abd&&s>0?q*39:cop?(s>0?0:-17): -20;
   return [add(h,sag(90+a,.843)),add(h,sag(90+a,.425)),a+80]};
  arm=(s,p)=>s>0?hands(add(hip,Z,.211),[0,-1,.45]):abd?straight(p,BACK):hands([p[0],.34,.054],[0,-1,-1]);
  move('Опора на бок',abd?'Отведение ноги':'Удержание','Контроль таза')
 }else if(is('glute-kick','cable-abd','band-walk')){
  lower();track='ankle';lean=id==='glute-kick'?27:9;
  const walk=id==='band-walk';hip=[-.113,walk?.172*sin(loop):.08,.891-(walk?.087:0)];
  leg=(s,h)=>walk?foot([0,s*(.192+.135*q)+hip[1],.08+.044*max(0,s*sin(loop))]):s>0?foot([0,.164,.082]):[add(h,[-(id==='glute-kick'?.524:.051)*q,-(id==='cable-abd'?.518:.038)*q,-.77+.217*q]),null,-21];
  props=ls=>{if(walk)tube(ls[0].knee,ls[1].knee,.028,red);else cable(ls[0].ankle,id==='glute-kick'?[.975,-.126,.123]:[.1,1.08,.12])};
  if(!walk)arm=(s,p)=>hands(add(p,[.568,0,-.276]));
  move('Опорная нога',walk?'Шаг в сторону':'Отведение','Возврат')
 }else if(is('ohp','db-press','arnold','machine-ohp','smith-ohp','push-press','landmine-press','overhead-ext','cable-overhead')){
  const ext=id.endsWith('overhead')||id==='overhead-ext',land=id==='landmine-press',arnold=id==='arnold';
  if(is('db-press','machine-ohp','smith-ohp','arnold')){lean=-7;sit()}
  const dip=id==='push-press'?sin(PI*clamp(q*3)):0;
  hip[2]-=.157*dip;hip[0]-=.073*dip;
  if(ext){lean=id==='cable-overhead'?19:0;weights=false;arm=(s,p)=>{const e=add(p,[.08,-s*.079,.293]);return [add(e,sag(299-139*q-(id==='cable-overhead'?23:0),.345)),e]}}
  else arm=(s,p)=>land?s<0?hands([1.66-2.116*cos(.79+.183*q),-.193,.064+2.116*sin(.79+.183*q)],[.18,-.21,-1]):armsDown(s,p):
    hands(add(p,[smith?.137:.215-.172*q,s*((arnold?-.052+.173*sin(q*PI):.175)*(1-q)+.059*q),.026+.614*q]),[.178,s,-1]);
  bar=!ext&&!land&&(smith||equip==='barbell');if(arnold)handAxis=[cos(q*PI/2),sin(q*PI/2),0];
  props=ls=>{
   if(land){const p=ls[0].hand,b=[1.66,-.193,.064];tube(p,b,.022,steel);tube(mix(p,b,.081),mix(p,b,.12),.127,dark);block(1.66,.065,-.193,.26,.23)}
   if(id==='overhead-ext')dumb(mix(ls[0].hand,ls[1].hand,.5),Z);
   if(id==='cable-overhead')post([-.518,0,.487]);
   if(id==='cable-overhead')for(const l of ls)cable(l.hand,[-.518,l.s*.061,.46]);
   if(id==='machine-ohp')for(const l of ls){tube(l.hand,[-.55,l.s*.39,1.56],.03,iron);tube(add(l.hand,X,-.09),add(l.hand,X,.09),.017,dark)}
  };
  move('Опора и хват',ext?'Разгибание':'Жим вверх','Опускание')
 }else if(is('lateral','machine-lateral','cable-lateral','front-raise','rear-delt','shrug','barbell-shrug','upright-row','ext-rotation','y-raise')){
  const back=id==='rear-delt',y=id==='y-raise',shrugs=id.includes('shrug'),front=id==='front-raise';
  if(back||y){lean=y?64:72;hip=[-.268,0,.82];if(y)bench([-.402,0,.61],[.255,0,.96])}
  if(id==='machine-lateral')sit();
  if(shrugs){shrug=.074*q;track='shoulder'}
  handAxis=front||id==='barbell-shrug'?Y:X;
  bar=is('barbell-shrug','upright-row');
  camera=back?142:-30;
  arm=(s,p)=>{
   if(id==='ext-rotation'){const e=add(p,[.018,s*.023,-.313]);return [add(e,[.344*cos(1.59*q-.65),s*.344*sin(1.59*q-.65),0]),e]}
   if(shrugs)return straight(p,db?[.018,s*.111,-.99]:[.243,s*.053,-.967]);
   if(id==='upright-row')return hands(add(p,[.176,s*.082,-.629+.521*q]),[0,s,1]);
   if(id==='cable-lateral'&&s>0)return armsDown(s,p);
   const a=(id==='cable-lateral'?-.36:.119)+(id==='cable-lateral'?1.86:1.393)*q;
   const v=unit([front?sin(a):y?.878*sin(a):.129,front?0:s*sin(a)*(y?.632:1),-cos(a)+(y?.312*q:0)]);
   const e=add(p,v,.316);
   return [add(e,unit(add(v,front?Z:X,id==='machine-lateral'?2.9:.242)),.344),e]
  };
  props=ls=>{if(is('cable-lateral','ext-rotation'))cable(ls[0].hand,[.29,.938,id==='ext-rotation'?1.17:.065]);
   if(id==='machine-lateral')for(const l of ls){tube(l.elbow,[-.246,l.s*.205,1.12],.028,iron);ball(l.elbow,.069,dark)}
  };
  if(id==='ext-rotation'){const both=arm;arm=(s,p)=>s>0?armsDown(s,p):both(s,p)}
  move('Положение плеч',shrugs?'Подъём плеч':front?'Вперёд':id==='ext-rotation'?'Вращение':bar?'Тяга':'Разведение','Возврат')
 }else if(is('curl','db-curl','hammer','ez-curl','preacher','incline-curl','concentration','cable-curl','spider-curl','reverse-curl','machine-curl','kickback','machine-triceps')){
  const conc=id==='concentration',kick=id==='kickback',pre=is('preacher','machine-curl','machine-triceps'),ext=id==='machine-triceps',spider=id==='spider-curl';
  if(pre||conc||id==='incline-curl'){lean=conc?28:pre?5:-31;sit(!pre&&!conc);if(conc)leg=s=>foot([.392,s*.31,.081])}
  if(pre)pad([.106,0,.961],[.421,0,.663],.547);
  if(kick||spider){lean=spider?49:66;hip=[-.222,0,.813];if(spider)bench([-.43,0,.61],[.217,0,1.035],.244)}
  handAxis=is('hammer','kickback')?X:Y;
  arm=(s,p)=>{
   if((conc||kick)&&s>0)return hands([.308,.29,conc?.645:.724]);
   const e=add(p,sag(kick?-84:id==="machine-curl"?49:pre?42:conc?13:id==="cable-curl"?11:4,.318));
   if(is('curl','db-curl','ez-curl','reverse-curl','cable-curl')){
    const w=id==='db-curl'?.264-.052*q:id==='ez-curl'?.237:id==='reverse-curl'?.224:id==='cable-curl'?.157:.193;
    const a=id==='db-curl'?6+137*q:id==='reverse-curl'?11+117*q:id==='cable-curl'?19+117*q:10+131*q;
    if(id==='db-curl')handAxis=[cos(q*PI/2),sin(q*PI/2),0];
    return [add(add(e,sag(a,sqrt(.344**2-(w-.193)**2))),Y,s*(w-.193)),e]
   }
   return [add(e,sag(kick?2-85*q:pre?47+108*(ext?1-q:q):10+131*q,.343)),e]
  };
  bar=equip==='barbell';if(conc||kick)weights=false;
  props=ls=>{
   if(conc||kick)dumb(ls[0].hand,handAxis);
   if(id==='cable-curl'){tube(ls[0].hand,ls[1].hand,.018,silver);cable(mix(ls[0].hand,ls[1].hand,.5),[.537,0,.068])}
   if(equip==='machine')for(const l of ls)tube(l.hand,add(l.elbow,Y,l.s*.116),.021,iron)
  };
  move('Локти и хват',ext||kick?'Разгибание':'Сгибание','Возврат')
 }else if(is('crunch','decline-crunch','dead-bug','bicycle','v-up','reverse-crunch','hollow','russian-twist','turkish-getup')){
  const dec=id==='decline-crunch',bug=id==='dead-bug',bike=id==='bicycle',fold=id==='v-up',tw=id==='russian-twist',rev=id==='reverse-crunch',get=id==='turkish-getup';
  hip=[0,0,dec?.734:rev?.122+.105*q:.124];
  lean=tw?-39:fold?-82+44*q:dec?-109+27*q:bike?-72:bug||rev?-90:-89+17*q;hold=id==='hollow';
  if(hold)lean=-76;
  if(dec)bench([-.874,0,.267],[.303,0,.673]);
  if(bike||tw)twist=(bike?23:47)*sin(loop);
  if(get){hip=keys(q,[0,0,.128],[.052,0,.31],[.098,0,.498],[.086,0,.503],[.362,0,.922]);track='hip'}
  if(get){lean=-90+90*clamp(q*1.39);camera=-46}
  leg=(s,h)=>{
   const v=bug?(s>0?q:0):bike?.5+.5*s*sin(loop):0;
   if(get){
    if(s<0)return foot([.475,-.153,.082]);
    const v=ease((q-.16)/.41),u=ease((q-.77)/.23);
    return foot([.831-1.228*v+.676*u,.116+.282*sin(PI*v),.085+.117*sin(PI*v)+.127*sin(PI*u)],-49*v*(1-u))
   }
   if(bug||bike||fold||rev||hold){
    const k=add(h,sag(rev?166+42*q:fold?102+46*q:hold?107:176-67*v,.428));
    return [add(k,sag(fold?102+46*q:hold?107:rev?96+42*q:90+19*v,.421)),k,45]
   }
   return foot([dec?.477:tw?.661:.545,s*.129,dec?.736:tw?.14:.082])
  };
  arm=(s,p)=>{
   if(get)return s<0?straight(p,Z):hands(mix([p[0]-.05,.42,max(.066,p[2]-.576)],add(p,DOWN,.636),clamp((q-.56)*3)));
   if(tw)return hands(add(p,[.539*cos(twist*rad),.539*sin(twist*rad)-s*.146,-.1]),DOWN);
   if(bug)return straight(p,sag(180+(s<0?73*q:0),1));
   if(fold)return straight(p,sag(245-165*q,1));
   if(hold)return straight(p,sag(249,1));
   if(rev)return hands([.082,s*.255,.05]);
   return hands(add(p,[-.107,s*-.06,.106]),[.08,s,.62])
  };
  if(get)props=ls=>bell(ls[0].hand);
  else if(!bug)track=rev?'knee':'head';
  move('Положение корпуса',get?'Подъём через колено':bug?'Рука и нога':tw?'Поворот':hold?'Удержание':'Сокращение','Контроль корпуса')
 }else if(is('ab-wheel','pallof','woodchop','l-sit')){
  if(id==='ab-wheel'){
   kneel();lean=58+19*q;hip=add([0,0,.058],sag(180-58*q,.421));leg=s=>[[-.423,s*.105,.074],[0,s*.106,.061],-84];
   arm=(s,p)=>hands([hip[0]+.551*sin(lean*rad)+sqrt(max(0,.655**2-(hip[2]+.551*cos(lean*rad)-.107)**2)),s*.134,.107]);
   props=ls=>{const x=ls[0].hand[0];tube([x,-.049,.107],[x,.049,.107],.105,dark);tube([x,-.19,.107],[x,.19,.107],.016,steel)}
  }else if(id==='l-sit'){
   hold=true;hip=[0,0,.326];lean=-7;leg=(s,h)=>[add(h,X,.849),add(h,X,.425),49];arm=(s,p)=>hands([0,s*.232,.247]);for(const s of sides)bench([-.2,.232*s,.153],[.236,.232*s,.153],.084)
  }else{
   const wood=id==='woodchop';twist=wood?45-90*q:0;arm=(s,p)=>hands([wood?.31:.211+.39*q,wood?.391-.782*q:s*.037,wood?1.628-.533*q:1.398],[-1,s,-.322]);props=ls=>cable(ls[0].hand,[.21,1.013,wood?2.132:1.398])
  }
  move('Положение корпуса',id==='pallof'?'Жим':hold?'Удержание':id==='woodchop'?'Поворот':'Прокат','Возврат')
 }else if(is('run','treadmill','sprint','farmer','walk','incline-walk','stairs','ellipse','bike','air-bike','sled-push','swim')){
  lower();track='ankle';const cycle=is('bike','air-bike'),ell=id==='ellipse',stair=id==='stairs',fast=is('run','treadmill','sprint'),sled=id==='sled-push',swim=id==='swim',belt=is('treadmill','incline-walk');
  lean=swim?90:cycle?29:sled?38:id==="treadmill"?8:fast?12:5;camera=-68;handAxis=X;
  hip=swim?[0,0,.447]:cycle?[0,0,.895]:[sled?-.181:0,0,(stair?.985:ell?.941:fast?.871:sled?.767:.893)+.029*cos(loop*2)];
  const step=id==='sprint'?.456:fast?.374:.296;
  leg=(s,h)=>{
   if(swim){const k=add(h,sag(-90+s*sin(loop)*12,.428));return [add(k,sag(-94+s*cos(loop)*24,.421)),k,-81]}
   const f=s*sin(loop),r=s*cos(loop);
   if(cycle)return foot([.202+.169*f,s*.121,.346+.169*r]);
   const x=stair?.236+.059*f:step*f;
   return foot([x,s*.112,(ell?.197:stair?.301:.08)+(ell?.094*r:stair?.144*r:(fast?.319:.097)*max(0,r))+(id==='incline-walk'?.118*x:0)],fast?-46*max(0,r):0)
  };
  arm=(s,p)=>{
   if(cycle||ell)return hands([(ell?.48:.73)+(id==='bike'?0:-s*sin(loop)*.13),s*.27,ell?1.343:1.245]);
   if(sled)return hands([.413,s*.311,1.065]);if(swim)return straight(p,sag(90+360*t+(s>0?180:0),1));
   const a=-s*sin(loop)*(fast?44:id==='farmer'?5:21),e=add(p,sag(a,.316));return [add(e,sag(a+(fast?86:id==='farmer'?4:25),.344)),e]
  };
  props=ls=>{
   if(belt){box([-.72,0,id==='incline-walk'?-.124:-.046],[.78,0,id==='incline-walk'?.047:-.046],.65,.093);post([.682,0,1.09]);pad([.566,0,1.111],[.741,0,1.192],.438)}
   if(cycle){pad([-.138,0,.747],[.143,0,.747],.243);post([0,0,.738]);tube([0,0,.12],[.73,0,1.211],.038,iron);tube([.603,-.067,.32],[.603,.067,.32],.281,dark)}
   for(const l of ls){
    if(cycle||ell||stair){const p=add(l.ankle,[.06,0,-.077]);box(add(p,X,-.109),add(p,X,.186),.155,.044);tube(p,[cycle?.256:.419,0,cycle?.271:.073],.022,steel)}
    if(cycle||ell||sled)tube(l.hand,[sled?.416:.598,l.s*.246,sled?.041:.244],.026,iron)
   }
   if(sled){block(.435,.093,0,.682,.74);tube([.432,0,.096],[.432,0,.274],.199,dark)}
  };
  move('Положение тела',swim?'Гребок':cycle?'Вращение педалей':'Перенос веса','Ритм')
 }else if(is('jump-rope','jumping-jack','battle-ropes','boxing')){
  const rope=id==='jump-rope',jack=id==='jumping-jack',boxer=id==='boxing';
  if(jack||rope){hip[2]+=(jack?.094*sin(q*PI):.115*(1-cos(loop))*.5)-(jack?.114*q:0);leg=s=>foot([0,s*(.131+(jack?.366*q:0)),.081+(jack?.094*sin(q*PI):.107*(1-cos(loop))*.5)],-9)}
  else{hip=[-.134,0,.809];lean=17;twist=boxer?16*sin(loop):0;leg=s=>foot([boxer?s*.304:0,s*.21,.079])}
  arm=(s,p)=>{
   if(boxer){const k=max(0,s*sin(loop));return hands(add(p,[.179+.453*k,-.05*s,.13-.074*k]),DOWN)}
   if(jack)return straight(p,[0,s*sin(.11+2.848*q),-cos(.11+2.848*q)]);
   if(rope)return hands(add(p,[.088+.036*sin(loop),s*.187,-.567+.036*cos(loop)]));
   return hands(add(p,[.469,0,-.236+s*.211*sin(loop*2)]))
  };
  if(boxer)tube([1.028,0,.504],[1.028,0,1.956],.211,dark);
  if(!jack&&!boxer)props=ls=>{for(const l of ls){let a=l.hand;for(let i=1;i<=21;i++){
   const k=i/21,b=rope?[(1-k)*l.hand[0]+1.064*sin(loop)*sin(k*PI/2),l.hand[1]*(1-k),l.hand[2]+.972*cos(loop)*sin(k*PI/2)]:[l.hand[0]+1.46*k,l.hand[1],(1-k)*(.969+l.s*.211*sin(loop*2-12*k))+.071*k];
   tube(a,b,rope?.010:.022,steel);a=b
  }}};
  move('Стойка',boxer?'Удар':jack||rope?'Прыжок':'Волна','Возврат')
 }else if(is('stretch-hams','stretch-quad','stretch-chest','stretch-shoulder','stretch-calf')){
  hold=true;
  if(id==='stretch-hams'){lean=49;hip=[-.17,0,.804];leg=s=>s<0?foot([.288,-.138,.118],43):foot([-.221,.138,.081]);lower()}
  if(id==='stretch-quad'){lean=-6;leg=(s,h)=>s<0?[[-.249,-.143,.883],[-.029,-.142,.516],-131]:foot([0,.126,.082]);arm=(s,p)=>s<0?hands([-.249,-.143,.883]):armsDown(s,p);lower()}
  if(id==='stretch-shoulder')arm=(s,p)=>s<0?hands([.162,.395,1.422],[1,0,0]):hands([.318,.032,1.542],[1,0,-1]);
  if(id==='stretch-chest'){camera=32;twist=15;arm=(s,p)=>s<0?[[-.11,-.508,1.791],[-.11,-.508,1.456]]:armsDown(s,p);box([-.12,-.575,0],[-.12,-.575,1.97],.06,.588)}
  if(id==='stretch-calf'){camera=-109;lean=17;hip=[.057,0,.823];leg=s=>foot([s*.251,s*.142,.082]);arm=(s,p)=>hands([.788,s*.244,1.438]);box([.916,0,0],[.916,0,1.863],.723,.06)}
  move('Положение тела','Удержание','Спокойное дыхание')
 }else throw Error('Нет движения: '+id);
 // Resolve joint centres before adding the muscle volumes and equipment.
 const enter=ease(t/.245)-ease((t-.735)/.265),out=1-enter;
 if(hold||id==='stretch-hip'){
  hold=true;move('Вход в позу','Удержание','Выход из позы');
  if(id==='wall-sit'){hip[2]+=.243*out;arm=(s,p)=>straight(p,sag(14+54*out,1))}
  if(id==='plank'){hip[2]+=.074*out;lean+=7*out;hip[0]=-.551*sin(lean*rad);leg=(s,h)=>{const k=add(h,sag(-79+28*out,.429));return [add(k,sag(-81-15*out,.431)),k,-55]}}
  if(id==='l-sit'){hip[2]-=.088*out;leg=(s,h)=>[add(h,sag(90-11*out,.849)),add(h,sag(90-11*out,.425)),49-29*out]}
  if(id==='dead-hang'){hip[2]+=.094*out;leg=(s,h)=>{const k=add(h,sag(38*out,.429));return [add(k,sag(-9-38*out,.428)),k,-31]}}
  if(id==='hollow'){lean-=14*out;leg=(s,h)=>[add(h,sag(107-15*out,.849)),add(h,sag(107-15*out,.428)),45-31*out];arm=(s,p)=>straight(p,sag(249+23*out,1))}
  if(id==='child-pose'){hip= [0,0,.061];hip=add(hip,sag(180+58*enter,.423));lean=90+11*enter;arm=(s,p)=>hands([.551+.30*enter,s*.21,.054],[-1,s,0])}
  if(is('copenhagen','side-plank')){const cop=id==='copenhagen';hip[2]-=out*(cop?.225:.187);lean+=(cop?19:18)*out;const ll=leg;leg=(s,h)=>{let [a,k,r]=ll(s,h);return [add(a,Z,(cop?.225:.187)*out),add(k,Z,(cop?.115:.093)*out),r]}}
  if(id==='stretch-hip'){hip[0]-=.151*out;hip[2]+=.045*out;lean=12*out}
  if(id==='stretch-hams'){lean=9+40*enter;hip= mix([-.05,0,.859],hip,enter)}
  if(id==='stretch-calf'){lean=8+9*enter;hip[0]-=.061*out}
  if(id==='stretch-shoulder'){arm=(s,p)=>hands(mix(add(p,[.283,s*.061,-.558]),s<0?[.21,.375,1.422]:[.318,.032,1.542],enter),[.71,s*.47,-.42])}
  if(id==='stretch-chest'){twist=15*enter-12*out;hip[0]-=.09*out;arm=(s,p)=>s<0?hands([-.11,-.508,1.791],[0,-1,-1]):armsDown(s,p)}
  if(id==='stretch-quad'){const ankle=add([-.029,-.142,.516],sag(-149+64*out,.426));leg=s=>s<0?[ankle,[-.029,-.142,.516],-131+53*out]:foot([0,.126,.082]);arm=(s,p)=>s<0?hands(mix(add(p,[0,-.059,-.64]),ankle,enter)):armsDown(s,p)}
 }
 if(id==='zercher'){
  arm=(s,p)=>{const e=add(p,[.164,s*.013,-.27]);return [add(e,[.164,-.138*s,.264]),e]};
  props=ls=>lengthBar(add(mix(ls[0].elbow,ls[1].elbow,.5),[.045,0,.028]))
 }
 if(is('squat','box-squat','smith-squat','front-squat')){const old=arm;arm=(s,p)=>{const [h,e,pole]=old(s,p);if(smith)h[0]=-.21;else if(is('front-squat','zercher'))h[0]-=.053;else h[2]+=.046;return hands(h,pole)}}
 if(is('high-row','neutral-pullup','machine-ohp','dips','assist-dips','close-pulldown','l-sit'))handAxis=X;
 const upAt=a=>[sin(a*rad)*cos(twist*rad),sin(a*rad)*sin(twist*rad),cos(a*rad)];
 const axis=upAt(lean+bend),side0=[-sin(twist*rad),cos(twist*rad),0];
 const side=add(mul(side0,cos(roll*rad)),cross(side0,axis),-sin(roll*rad)),front=cross(side,axis);
 const chest=add(add(hip,upAt(lean),.239),axis,.312+shrug);
 const skullAxis=upAt(lean+bend+headTilt),face=cross(side,skullAxis),head=add(chest,skullAxis,.209);
 const center=(v,w=0,f=0)=>add(add(add(chest,axis,v),side,w),front,f);
 const at=(d,w=0,f=0)=>add(add(add(head,skullAxis,d),side,w),face,f);
 const equipment=shapes.slice(),base=add(hip,axis,-.058);
 tube(base,center(.052),.203,skin,.127,side,'body');
 tube(add(hip,axis,-.086),add(hip,axis,.114),.174,cloth,.12,side,'short');
 tube(add(hip,axis,.083),add(hip,axis,.123),.16,dark,.111,side);
 oval(center(-.07),at(-.046),.08,color('neck',shade),.077,side);
 tube(at(-.119,0,.019),at(.118),.091,skin,.103,side,'head');
 oval(at(-.068,0,-.021),at(.124,0,-.013),.097,dark,.104,side);
 tube(at(-.03,0,.007),at(.054,0,.007),.099,0x151e2b,.112,side,'short');
 tube(at(.008,0,.012),at(.016,0,.012),.098,steel,.109,side);
 for(const s of sides){
  const shoulder=center(0,s*.193),pelvis=add(hip,roll?side:Y,s*.102);
  let [hand,e,pole]=arm(s,shoulder);
  if(!e&&!is("pullup","assist-pullup","neutral-pullup","dead-hang","chinup","leg-raise","hanging-knee","pushup","wide-pushup","diamond-pushup","incline-pushup","decline-pushup","plank","wall-sit")&&len(sub(hand,shoulder))>.665)hand=add(shoulder,unit(sub(hand,shoulder)),.661);
  const elbow=e||joint(shoulder,hand,pole||BACK);
  const [ankle,k,angle=0]=leg(s,pelvis);
  const knee=k||joint(pelvis,ankle,is('crunch','decline-crunch','russian-twist')?[0,s*.06,1]:is('leg-press','press-calf')?[-1,0,1]:[1,(spread-.14)*s*1.65,0],.429,.431);
  const fw=roll?[0,1,0]:[cos(angle*rad),0,sin(angle*rad)],sole=roll?X:[sin(angle*rad),0,-cos(angle*rad)];
  const toe=add(add(ankle,fw,.188),sole,.042);
  const limb={s,hip:pelvis,shoulder,elbow,hand,knee,ankle,toe,head,fw,sole};limbs.push(limb);
  const mark=mode==='arms'?[shoulder,elbow,hand]:[pelvis,knee,ankle];links.push(mark);
  const ear=at(0,.089*s,-.002);tube(ear,add(ear,side,s*.016),.021,iron,.021,face);
  oval(center(.061,.039*s,-.018),center(-.141,.089*s,.01),.126,skin,.104,side);
  oval(center(.025,s*.142,.082),center(-.174,s*.075,.104),.098,color('pec pec_up'),.058,side);
  oval(center(.057,s*.027,-.063),center(-.135,s*.126,-.063),.084,color('traps_up traps_mid traps_low',shade),.055,side);
  oval(center(-.071,s*.127,-.048),center(-.398,s*.083,-.045),.086,color('lats teres rotator',shade),.071,side);
  oval(center(-.227,s*.123,.024),center(-.432,s*.106,.034),.051,color('obliques serratus',shade),.051,side);
  for(let i=0;i<3;i++){const z=-.158-i*.079;oval(center(z,.047*s,.105-i*.009),center(z-.101,.043*s,.09-i*.006),.05,color(i?'abs_low':'abs_up'),.029,side)}
  // Deltoid, upper arm and forearm. The elbow flexor faces the bend plane.
  const upper=unit(sub(elbow,shoulder)),fore=unit(sub(hand,elbow)),flex=add(fore,upper,-dot(upper,fore));
  const f=len(flex)>.08?unit(flex):unit(add(front,upper,-dot(front,upper)));
  tube(shoulder,elbow,.073,skin,.07,f,'arm');
  oval(add(shoulder,upper,-.084),add(shoulder,upper,.141),.092,color('delt_side delt_front delt_rear'),.092,f);
  const bicep=(sign,c)=>oval(add(mix(shoulder,elbow,.18),f,sign*.044),add(mix(shoulder,elbow,.895),f,sign*.033),.044,c,.04,f);
  bicep(1,color('biceps brachiorad'));bicep(-1,color('triceps_long triceps_lat',shade));
  ball(elbow,.045,shade);tube(elbow,hand,.055,color('forearm_f forearm_e brachiorad'),.052,Y,'arm');
  tube(mix(elbow,hand,.695),mix(elbow,hand,.818),.038,dark);
  tube(mix(elbow,hand,.721),mix(elbow,hand,.743),.039,steel);
  const grip=unit(handAxis),palm=add(hand,fore,-.016);
  oval(add(palm,grip,-.054),add(palm,grip,.054),.044,dark);
  const knuckle=unit(cross(grip,abs(dot(grip,fore))>.96?(abs(grip[0])>.9?Y:X):fore));
  const underhand=is('db-curl','curl','ez-curl','chinup','reverse-pulldown','preacher','yates-row','wrist-curl','incline-curl','concentration','cable-curl');
  const thumb=add(hand,grip,(underhand?1:-1)*s*.04);
  oval(add(thumb,knuckle,-.036),add(add(thumb,fore,.031),knuckle,.009),.016,steel);
  for(let j=0;j<4;j++){const v=add(hand,grip,.021*(j-1.5));oval(add(add(v,fore,.019),knuckle,-.03),add(add(v,fore,.021),knuckle,.031),.011,iron,.011,grip)}
  const thigh=unit(sub(knee,pelvis)),calf=unit(sub(ankle,knee));
  const ext=add(thigh,calf,-dot(thigh,calf)),quadVec=add(mul(calf,-1),thigh,dot(calf,thigh));
  const quad=len(quadVec)>.17?unit(quadVec):unit(add(front,thigh,-dot(front,thigh)));
  tube(pelvis,knee,.091,shade,.101,quad,'arm');
  tube(add(pelvis,thigh,-.073),mix(pelvis,knee,.44),.106,cloth,.113,quad,'short');
  oval(add(pelvis,front,-.059),add(add(pelvis,thigh,.132),front,-.062),.099,color('glute_max glute_med',cloth),.076,side);
  for(const sign of sides){
   const c=sign>0?color('rect_fem vast_lat vast_med adductors'):color('biceps_fem semitend',shade);
   oval(add(mix(pelvis,knee,.275),quad,.04*sign),add(mix(pelvis,knee,.943),quad,.029*sign),.073,c,.052,side)
  }
  ball(knee,.057,skin);tube(knee,ankle,.062,color('tibialis'),.058,Y,'arm');
  const cv=len(ext)>.07?unit(ext):mul(quad,-1);
  oval(add(mix(knee,ankle,.08),cv,.023),add(mix(knee,ankle,.683),cv,.027),.064,color('gastro soleus',shade),.051,side);
  tube(mix(knee,ankle,.674),ankle,.042,dark,.042,side,'short');
  for(const v of [.697,.741])tube(mix(knee,ankle,v),mix(knee,ankle,v+.018),.044,light);
  const heel=add(add(ankle,fw,-.067),sole,.032),footSide=roll?Z:Y;
  tube(heel,add(toe,fw,.022),.06,dark,.054,footSide,'short');
  oval(add(heel,fw,.017),add(ankle,fw,.102),.056,dark,.058,footSide);
  tube(add(heel,sole,.032),add(add(toe,fw,.022),sole,.026),.061,light,.016,footSide,'short');
  for(let j=0;j<3;j++){const v=add(add(ankle,fw,.049+j*.022),sole,-.022+j*.004);tube(add(v,footSide,-.044),add(v,footSide,.044),.004,steel)}
  if(weights){const start=shapes.length;dumb(hand,id==='db-curl'||id==='arnold'?[handAxis[0]*s,handAxis[1],0]:handAxis);equipment.push(...shapes.slice(start))}
 }
 if(is('pushup','wide-pushup','incline-pushup','decline-pushup','diamond-pushup','hspu','pike-pushup','pigeon'))track='shoulder';
 if(is('press-calf'))track='toe';
 if(is('mountain-climber')){mode='legs';track='knee'}
 if(id==='side-abd')track='ankle';
 if(id==='stretch-hip'){hold=true;move('Вход в позу','Удержание','Выход из позы')}
 if(is('kb-swing','pull-through'))move('Опора и хват','Таз назад','Разгибание бёдер');
 if(is('deadlift','trap-deadlift','rack-pull','sumo-deadlift','power-clean','pendlay-row','db-rdl','rdl','single-rdl','row','leg-press','smith-squat','squat','lying-leg-curl','seated-leg-curl','wall-sit','bulgarian','leg-ext','hip-thrust','machine-thrust','cable-crunch','triceps-push','cable-overhead','lat-pulldown','machine-row','ab-wheel','cable-row','pushup','dead-bug'))camera=-68;
 if(is('lateral','jumping-jack','cable-lateral','machine-lateral','fire-hydrant'))camera=-24;
 if(is('stretch-hip','stretch-quad','cobra','step-up','donkey-kick','stretch-hams','cat-cow','pike-pushup','incline-walk'))camera=-78;
 if(is('pullover','skull','incline-fly','fly','bench','smith-bench','smith-incline','incline-bench','cg-bench','db-bench','incline-db','floor-press','db-decline','decline-bench'))elev=28;
 if(is('dead-bug','bird-dog'))track='ankle';
 const markEquip=shapes.length; if(bar)lengthBar(mix(limbs[0].hand,limbs[1].hand,.5));
 props(limbs);
 target=limbs[is('side-abd','dead-bug')?1:0][track];
 if(ex.id==='plank'||ex.id==='hollow'||ex.id==='l-sit'||ex.id==='wall-sit'||ex.id==='side-plank'||ex.id==='copenhagen'||ex.id==='dead-hang'||ex.id==='child-pose')cue[1]='Удержание';
 if(bar&&track==='hand')target=mix(limbs[0].hand,limbs[1].hand,.5);
 equipment.push(...shapes.slice(markEquip));return {equipment,side,front,axis,skullAxis,hip,chest,handAxis,shapes,limbs,links,mode,camera,elev,cue,hold,warning,target};
}
/* Indexed surfaces of revolution. The same depth buffer works offline and on
   devices that refuse WebGL contexts. Normals are shaded in camera space. */
const profiles={
 oval:[[0,.012],[.035,.367],[.13,.673],[.27,.89],[.5,1],[.73,.89],[.87,.673],[.965,.367],[1,.012]],
 body:[[0,.59],[.108,.79],[.296,.71],[.49,.747],[.7,.986],[.85,1.072],[.93,1],[1,.58]],
 arm:[[0,.65],[.105,.96],[.276,1.03],[.46,.916],[.736,.677],[.931,.566],[1,.46]],
 head:[[0,.34],[.13,.737],[.405,.946],[.677,1],[.893,.734],[1,.236]],
 short:[[0,.81],[.108,.983],[.49,1],[.89,.965],[1,.874]],
 pipe:[[0,.001],[0,.91],[.038,1],[.962,1],[1,.91],[1,.001]]
};
const meshes=new Map();
function mesh(type,n){
 const key=type+n;if(meshes.has(key))return meshes.get(key);
 const v=[],idx=[];
 if(type==='box'){
  for(let axis=0;axis<3;axis++)for(const s of sides){
   const b=v.length;
   for(const j of [0,1,3,2]){
    let p=[0,0,0],normal=[0,0,0];normal[axis]=s;p[axis]=s;p[(axis+1)%3]=j&1?1:-1;p[(axis+2)%3]=j&2?1:-1;
    v.push([...p.slice(0,2),(p[2]+1)/2,...normal])
   }
   idx.push(b,b+1,b+2,b,b+2,b+3)
  }
 }else{
  const path=profiles[type];
  for(let i=0;i<path.length;i++){
   const [z,r]=path[i],a=path[max(0,i-1)],b=path[min(path.length-1,i+1)];
   for(let j=0;j<n;j++){
    const x=cos(j*tau/n),y=sin(j*tau/n);
    v.push([r*x,r*y,z,x*(b[0]-a[0]),y*(b[0]-a[0]),a[1]-b[1]]);
    const k=i*n+j,l=i*n+(j+1)%n;
    if(i)idx.push(k-n,l-n,k,k,l-n,l)
   }
  }
 }
 const m={v,idx};meshes.set(key,m);return m
}
function samples(ex,mus){
 const frames=[],points=[],focus=[],path=[];
 for(let i=0;i<=24;i++){
  const f=scene(ex,mus,i/24);
  if(i===0)frames.push(f);
  for(const l of f.limbs){
   for(const name of ['head','shoulder','hip','knee','ankle','toe','hand','elbow'])points.push(l[name]);
  }
  for(const l of f.links)focus.push(...l);
  path.push(f.target);
  if(i%4===0)for(const o of f.shapes)if(o.w>=.075&&o.w<.18&&[rubber,iron,dark].includes(o.c))points.push(o.a,o.b)
 }
 return {info:frames[0],points,focus,path}
}
function cameraFor(sample,w,h,az,el,detail=false,zoom=1){
 const a=az*rad,b=el*rad,right=[-sin(a),cos(a),0],eye=[cos(a)*cos(b),sin(a)*cos(b),sin(b)],up=cross(eye,right);
 const pts=detail?sample.focus:sample.points;
 let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
 for(const p of pts){const x=dot(p,right),y=dot(p,up);x0=min(x0,x);y0=min(y0,y);x1=max(x1,x);y1=max(y1,y)}
 const margin=detail?.295:.368;
 const scale=min(w/(x1-x0+margin),h/(y1-y0+margin))*zoom;
 const cx=w*.5-scale*(x0+x1)/2,cy=h*.5+scale*(y0+y1)/2;
 const project=p=>[cx+scale*dot(p,right),cy-scale*dot(p,up),dot(p,eye)];
 return {project,scale,right,eye,up}
}
function renderer(w,h,rgba){
 const dep=new Float32Array(w*h),pixel=new Uint32Array(rgba.buffer,rgba.byteOffset,w*h);
 const sx=new Float32Array(220),sy=sx.slice(),sz=sx.slice(),lum=sx.slice(),rim=sx.slice();
 let cr,cg,cb;
 function triangle(i,j,k){
  const ax=sx[i],ay=sy[i],bx=sx[j],by=sy[j],cx=sx[k],cy=sy[k];
  const det=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);
  if(abs(det)<.01)return;
  const xa=max(0,Math.ceil(min(ax,bx,cx))),xb=min(w-1,Math.floor(max(ax,bx,cx)));
  const ya=max(0,Math.ceil(min(ay,by,cy))),yb=min(h-1,Math.floor(max(ay,by,cy)));
  if(xb<xa||yb<ya)return;
  const ux=(cy-ay)/det,uy=(ax-cx)/det,vx=(ay-by)/det,vy=(bx-ax)/det;
  const az=sz[i],bz=sz[j]-az,cz=sz[k]-az,al=lum[i],bl=lum[j]-al,cl=lum[k]-al;
  const ar=rim[i],br=rim[j]-ar,dr=rim[k]-ar;
  for(let y=ya;y<=yb;y++){
   let u=(xa-ax)*ux+(y-ay)*uy,v=(xa-ax)*vx+(y-ay)*vy;
   for(let x=xa,p=y*w+xa;x<=xb;x++,p++,u+=ux,v+=vx){
    if(u<-.0002||v<-.0002||u+v>1.0002)continue;
    const z=az+bz*u+cz*v;if(z<=dep[p])continue;
    dep[p]=z;
    const l=al+bl*u+cl*v,r=ar+br*u+dr*v;
    pixel[p]=0xff000000|min(255,cr*l+r)|(min(255,cg*l+r*1.12)<<8)|(min(255,cb*l+r*1.34)<<16)
   }
  }
 }
 function paint(o,cam){
  const {right,eye,up,project,scale}=cam,{a,b,w:rx,h:ry,c,guide,type}=o;
  const axis=sub(b,a),L=len(axis),n=mul(axis,1/L),u=unit(cross(n,abs(dot(guide,n))>.994?(abs(n[0])<.9?X:Y):guide)),v=cross(u,n);
  const x=project(a),dx=scale*dot(axis,right),dy=-scale*dot(axis,up),dz=dot(axis,eye);
  const vx=dot(v,right),vy=dot(v,up),vz=dot(v,eye),ux=dot(u,right),uy=dot(u,up),uz=dot(u,eye);
  const {idx,v:verts}=mesh(type,rx*scale<7?7:rx*scale<18?11:16);
  const metal=c===silver||c===steel||c===iron;
  cr=c>>16;cg=c>>8&255;cb=c&255;
  for(let i=0;i<verts.length;i++){
   const r=verts[i],aa=r[0]*rx,bb=r[1]*ry,t=r[2];
   sx[i]=x[0]+scale*(aa*vx+bb*ux)+dx*t;sy[i]=x[1]-scale*(aa*vy+bb*uy)+dy*t;sz[i]=x[2]+aa*vz+bb*uz+dz*t;
   let A=r[3]/rx,B=r[4]/ry,C=r[5]/L;
   const d=1/(sqrt(A*A+B*B+C*C)||1);A*=d;B*=d;C*=d;
   const hx=A*vx+B*ux+C*dx/scale/L,hy=A*vy+B*uy-C*dy/scale/L,hz=A*vz+B*uz+C*dz/L;
   const light1=max(0,-.452*hx+.699*hy+.553*hz),light2=max(0,.865*hx+.359*hy-.34*hz);
   const spec=max(0,-.25*hx+.391*hy+.886*hz),f=1-abs(hz);
   lum[i]=.494+.596*light1+.256*light2+.082*hy;
   rim[i]=f*f*(metal?46:17)+light2**4*31+spec**(metal?33:15)*(metal?101:22)
  }
  for(let i=0;i<idx.length;i+=3)triangle(idx[i],idx[i+1],idx[i+2])
 }
 return (frame,cam)=>{dep.fill(-100);pixel.fill(0);for(const shape of frame.shapes)paint(shape,cam)}
}
return {scene,samples,cameraFor,renderer};
})();
