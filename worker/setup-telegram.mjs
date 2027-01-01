// Run locally with a trusted, authenticated Wrangler CLI. No credentials in argv, logs or files.
import {spawnSync} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createInterface} from 'node:readline/promises';
const cwd=fileURLToPath(new URL('../',import.meta.url));
async function prompt(label,hidden=false) {
  const rl=createInterface({input:process.stdin,output:process.stdout,terminal:true,historySize:0});
  try {
    if(hidden) {process.stdout.write(label);rl._writeToOutput=()=>{};}
    const v=await rl.question(hidden?'':label);return hidden?v:v.trim();
  }finally{rl.close();if(hidden)process.stdout.write('\n');}
}
async function configure(){
  if(!process.stdin.isTTY)throw Error();
  const WORKER_URL=await prompt('HTTPS-адрес вашего Worker на workers.dev: ');
  if(!/^https:\/\/[a-z0-9-]+[.][a-z0-9-]+[.]workers[.]dev\/?$/.test(WORKER_URL))throw Error();
  const TG_USER_ID=await prompt('Ваш числовой Telegram ID: ');
  const BOT_TOKEN=await prompt('Токен нового личного бота: ',true);
  if(!/^[1-9]\d+$/.test(TG_USER_ID)||!/^\d+:[\w-]+$/.test(BOT_TOKEN))throw Error();
  const email=await prompt('Почта аккаунта Подход: ');
  const password=await prompt('Пароль Подхода (только для входа в Firebase): ',true);
  const FIREBASE_API_KEY=readFileSync(new URL('../src/js/39-2-8-accounts-and-cloud.js',import.meta.url),'utf8').match(/const FB = \{ key:'([^']+)'/)[1];
  const api=async(method,body)=>{
    const r=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:'+method+'?key='+FIREBASE_API_KEY,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    if(!r.ok)throw Error();return r.json();
  };
  const a=await api('signInWithPassword',{email,password,returnSecureToken:true});
  if(!(await api('lookup',{idToken:a.idToken})).users?.[0]?.emailVerified)throw Error();
  const HOOK_SECRET=randomBytes(32).toString('hex');
  const secrets={FIREBASE_API_KEY,FIREBASE_UID:a.localId,FIREBASE_REFRESH_TOKEN:a.refreshToken,BOT_TOKEN,TG_USER_ID,HOOK_SECRET,WORKER_URL};
  const r=spawnSync('wrangler',['secret','bulk','--config','worker/telegram.jsonc'],{cwd,input:JSON.stringify(secrets),shell:process.platform==='win32'});
  if(r.status!==0)throw Error();
  const hook=await fetch('https://api.telegram.org/bot'+BOT_TOKEN+'/setWebhook',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({
    url:new URL('/hook',WORKER_URL).href,secret_token:HOOK_SECRET,allowed_updates:['message','callback_query'],max_connections:1
  })});
  if(!hook.ok||!(await hook.json()).ok)throw Error();
  console.log('Готово. Откройте личный чат и отправьте /plan.');
}
configure().catch(()=>{console.error('Не удалось завершить настройку. Проверьте адрес, вход с подтверждённой почтой, Wrangler и токен.');process.exitCode=1;});
