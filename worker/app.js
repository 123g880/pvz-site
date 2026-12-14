const MAX_BODY=8192;
const HEADERS={
 'X-Content-Type-Options':'nosniff',
 'X-Frame-Options':'DENY',
 'Referrer-Policy':'strict-origin-when-cross-origin',
 'Permissions-Policy':'camera=(), microphone=(), geolocation=(), payment=()',
 'Content-Security-Policy':"default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self' __JSON_LD_HASHES__ https://mc.yandex.ru https://mc.yandex.com https://yastatic.net; style-src 'self' https://fonts.googleapis.com; style-src-attr 'unsafe-inline'; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https://*.yandex.ru https://*.yandex.com https://*.yandex.net; connect-src 'self' https://*.yandex.ru https://*.yandex.com https://*.yandex.net wss://*.yandex.ru wss://*.yandex.com; frame-src 'self' https://mc.yandex.ru https://mc.yandex.com"
};
const ORIGINS=new Set(['https://pvz-podkluch.com','https://www.pvz-podkluch.com','https://pvz-podkluch.boiledturnip17.chatgpt.site','http://127.0.0.1:8767']);
const allowedOrigin=(origin,env)=>ORIGINS.has(origin)||!!env.PUBLIC_ORIGIN&&origin===env.PUBLIC_ORIGIN;
const SERVICES=new Set(['Подготовка планировки','Стяжка, стены, плитка','Покраска, потолок','Электрика и водоснабжение','Сборка мебели и стеллажей','Установка брендинга','Заказ материалов мебели','Установка вывесок и камер','Подготовка и согласование проектов','Электронный замок','Косметический ремонт + стены','Поклейка обоев','Электрика','Установка вывесок','Установка камер','Согласование вывесок']);
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const managers=env=>[...new Set(String(env.MANAGER_IDS||'').split(',').map(s=>s.trim()).filter(s=>/^[1-9][0-9]{0,15}$/.test(s)))];
function json(value,status=200,extra={}){return new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',...extra}});}
function fail(status,detail){return json({detail},status);}
async function bodyJSON(request){
 const length=request.headers.get('content-length');
 if(length!==null&&(!/^[0-9]+$/.test(length)||Number(length)>MAX_BODY))throw {status:413};
 if(request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json')throw {status:415};
 const reader=request.body?.getReader();
 if(!reader)throw {status:400};
 const chunks=[];let size=0;
 const collect=async()=>{
  while(true){
   const next=await reader.read();
   if(next.done)break;
   size+=next.value.byteLength;
   if(size>MAX_BODY)throw {status:413};
   chunks.push(next.value);
  }
 };
 let timeout;
 try{await Promise.race([collect(),new Promise((_,reject)=>{timeout=setTimeout(()=>reject({status:408}),10000);})]);}
 catch(error){void reader.cancel().catch(()=>{});throw error;}
 finally{clearTimeout(timeout);}
 const bytes=new Uint8Array(size);let offset=0;
 for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
 try{return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));}catch{throw {status:400};}
}
function validate(data){
 if(!data||typeof data!=='object'||Array.isArray(data))return null;
 const keys=new Set(['name','phone','city_area','source','services','website','consent']);
 if(Object.keys(data).some(k=>!keys.has(k))||data.consent!==true||typeof data.name!=='string'||!data.name.trim()||data.name.length>100||typeof data.phone!=='string'||!/^[+0-9() \-]{10,32}$/.test(data.phone))return null;
 if(data.website!==undefined&&(typeof data.website!=='string'||data.website!==''))return null;
 for(const key of ['city_area','source'])if(data[key]!=null&&(typeof data[key]!=='string'||data[key].length>(key==='source'?120:250)))return null;
 if(data.services!=null&&(!Array.isArray(data.services)||data.services.length>16||new Set(data.services).size!==data.services.length||data.services.some(s=>!SERVICES.has(s))))return null;
 let phone=data.phone.replace(/[^0-9]/g,'');
 if(phone.length===10&&phone.startsWith('9'))phone='7'+phone;
 if(phone.startsWith('8'))phone='7'+phone.slice(1);
 if(!/^7[0-9]{10}$/.test(phone))return null;
 return {...data,name:data.name.trim(),phone};
}
async function rateLimit(request,env){
 const now=Math.floor(Date.now()/1000),ip=request.headers.get('cf-connecting-ip')||'unknown';
 const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(env.RATE_SALT),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const signature=await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(ip));
 const digest=Array.from(new Uint8Array(signature),v=>v.toString(16).padStart(2,'0')).join('');
 const individual=`ip:${digest}:${Math.floor(now/600)}`,global=`global:${Math.floor(now/60)}`;
 const results=await env.DB.batch([
  env.DB.prepare('INSERT INTO pvz_rate_limits(key,count,expires_at) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count').bind(individual,now+1200),
  env.DB.prepare('INSERT INTO pvz_rate_limits(key,count,expires_at) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count').bind(global,now+120),
  env.DB.prepare('DELETE FROM pvz_rate_limits WHERE expires_at < ?').bind(now)
 ]);
 return results[0].results[0].count<=5&&results[1].results[0].count<=60;
}
async function telegram(env,method,data){
 // The destination is fixed; a secret never enters the browser or a log line.
 const response=await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/${method}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(8000)});
 const result=await response.json();
 if(!response.ok||!result.ok)throw new Error('Telegram delivery unavailable');
 return result.result;
}
async function submitLead(request,env){
 const origin=request.headers.get('origin');
 if(origin&&!allowedOrigin(origin,env)||request.headers.get('sec-fetch-site')==='cross-site')return fail(403,'Недопустимый источник запроса.');
 let payload;
 try{payload=await bodyJSON(request);}catch(error){return fail(error.status||400,'Некорректный запрос.');}
 const data=validate(payload);
 if(!data)return fail(422,'Проверьте поля формы.');
 if(!env.DB||!env.RATE_SALT)return fail(503,'Форма временно недоступна. Позвоните нам.');
 if(!await rateLimit(request,env))return json({detail:'Слишком много заявок. Попробуйте позже.'},429,{'Retry-After':'600'});
 const allowed=managers(env);
 if(!/^[0-9]{5,}:[A-Za-z0-9_-]{20,}$/.test(env.BOT_TOKEN||'')||!allowed.length)return fail(503,'Отправка временно недоступна. Позвоните нам.');
 const disabled=(await env.DB.prepare('SELECT manager_id FROM pvz_subscriptions WHERE enabled=0').all()).results.map(r=>r.manager_id);
 const targets=allowed.filter(id=>!disabled.includes(id));
 if(!targets.length)return fail(503,'Отправка временно недоступна. Позвоните нам.');
 const id=request.headers.get('idempotency-key')||crypto.randomUUID();
 if(!/^[a-zA-Z0-9_-]{20,64}$/.test(id))return fail(400,'Некорректный идентификатор заявки.');
 const now=Math.floor(Date.now()/1000);
 const inserted=await env.DB.prepare('INSERT INTO pvz_leads(id,created_at,status) VALUES (?, ?, ?) ON CONFLICT(id) DO NOTHING RETURNING id').bind(id,now,'pending').first();
 if(!inserted){
  const existing=await env.DB.prepare('SELECT status FROM pvz_leads WHERE id=?').bind(id).first();
  if(existing&&['sent','claimed'].includes(existing.status))return json({status:'success'});
  const retry=await env.DB.prepare("UPDATE pvz_leads SET status='pending' WHERE id=? AND status='failed' RETURNING id").bind(id).first();
  if(!retry)return fail(409,'Заявка уже обрабатывается. Подождите и повторите отправку.');
 }
 let text='📥 <b>Новая заявка ПВЗ</b>\n\n👤 <b>Имя / источник:</b> '+esc(data.name)+'\n📞 <b>Телефон:</b> +'+data.phone;
 if(data.city_area)text+='\n🏙 <b>Детали / тариф:</b> '+esc(data.city_area);
 if(data.source)text+='\n🏷 <b>Форма:</b> '+esc(data.source);
 if(data.services?.length)text+='\n\n📋 <b>Выбранные услуги:</b>\n'+data.services.map(s=>' • '+esc(s)).join('\n');
 const sent=[];
 for(const chat_id of targets){
  try{
   const result=await telegram(env,'sendMessage',{chat_id,text,parse_mode:'HTML',reply_markup:{inline_keyboard:[[{text:'📌 Взять заявку',callback_data:'take_lead:'+id}]]}});
   sent.push({chat_id:String(chat_id),message_id:result.message_id});
   await env.DB.prepare('UPDATE pvz_leads SET messages=? WHERE id=?').bind(JSON.stringify(sent),id).run();
  }catch{ /* Keep the manager enabled after a transient delivery failure. */ }
 }
 await env.DB.prepare('UPDATE pvz_leads SET status=? WHERE id=?').bind(sent.length?'sent':'failed',id).run();
 await env.DB.prepare('DELETE FROM pvz_leads WHERE created_at < ?').bind(now-172800).run();
 return sent.length?json({status:'success'}):fail(503,'Заявка не доставлена. Позвоните нам.');
}
async function secretMatches(actual,expected){
 if(!actual||!expected)return false;
 const hash=async s=>new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)));
 const [a,b]=await Promise.all([hash(actual),hash(expected)]);let difference=0;
 for(let i=0;i<a.length;i++)difference|=a[i]^b[i];
 return difference===0;
}
async function webhook(request,env){
 if(!env.DB||!await secretMatches(request.headers.get('x-telegram-bot-api-secret-token'),env.TELEGRAM_WEBHOOK_SECRET))return fail(403,'Forbidden');
 let update;
 try{update=await bodyJSON(request);}catch(error){return fail(error.status||400,'Invalid update');}
 const allowed=managers(env),message=update?.message,callback=update?.callback_query;
 if(message&&allowed.includes(String(message.from?.id))&&message.chat?.type==='private'&&message.chat.id===message.from.id){
  if(message.text==='/start'||message.text==='/stop'){
   const enabled=message.text==='/start'?1:0;
   await env.DB.prepare('INSERT INTO pvz_subscriptions(manager_id,enabled) VALUES (?,?) ON CONFLICT(manager_id) DO UPDATE SET enabled=excluded.enabled').bind(String(message.from.id),enabled).run();
   await telegram(env,'sendMessage',{chat_id:message.chat.id,text:enabled?'Вы подписаны на получение заявок ПВЗ.':'Получение заявок отключено. Для включения отправьте /start.'});
  }
 }
 if(callback){
  const answer=text=>telegram(env,'answerCallbackQuery',{callback_query_id:callback.id,text,show_alert:true});
  if(!allowed.includes(String(callback.from?.id))||callback.message?.chat?.type!=='private'||callback.message.chat.id!==callback.from.id){await answer('Доступ ограничен.');return json({ok:true});}
  const id=String(callback.data||'').replace(/^take_lead:/,'');
  const lead=await env.DB.prepare('SELECT * FROM pvz_leads WHERE id=?').bind(id).first();
  const messages=lead?JSON.parse(lead.messages):[];
  if(!lead||lead.status!=='sent'||lead.created_at<Math.floor(Date.now()/1000)-172800||!messages.some(m=>m.chat_id===String(callback.from.id)&&m.message_id===callback.message.message_id)){await answer('Заявка уже принята, устарела или ещё отправляется.');return json({ok:true});}
  const claimed=await env.DB.prepare("UPDATE pvz_leads SET claimed_by=?,status='claimed' WHERE id=? AND claimed_by IS NULL AND status='sent' RETURNING id").bind(String(callback.from.id),id).first();
  if(!claimed){await answer('Эту заявку уже принял другой менеджер.');return json({ok:true});}
  const name=callback.from.username?'@'+callback.from.username:callback.from.first_name||'Менеджер';
  for(const entry of messages){
   if(!allowed.includes(entry.chat_id))continue;
   try{await telegram(env,'editMessageText',{...entry,text:(callback.message.text||'Заявка ПВЗ')+'\n\n✅ Заявку принял: '+name,reply_markup:{inline_keyboard:[]}});}catch{}
  }
  await answer('Заявка закреплена за вами.');
 }
 return json({ok:true});
}
export async function fetchApplication(request,env,ctx,assets){
 let response;
 try{
  const url=new URL(request.url),path=decodeURIComponent(url.pathname);
  const publicHost=['pvz-podkluch.com','www.pvz-podkluch.com'].includes(url.host);
  const isPage=path==='/'||path==='/index.html'||['/stoimost-remonta-pvz/','/podgotovka-pomescheniya-pvz/'].includes(path);
  if(publicHost&&(url.protocol==='http:'||url.host==='www.pvz-podkluch.com'))response=new Response(null,{status:308,headers:{Location:'https://pvz-podkluch.com'+url.pathname+url.search}});
  else if(!allowedOrigin(url.origin,env))response=fail(400,'Invalid host');
  else if(['GET','HEAD'].includes(request.method)&&path==='/index.html')response=new Response(null,{status:308,headers:{Location:'https://pvz-podkluch.com/'+url.search}});
  else if(['GET','HEAD'].includes(request.method)&&['/stoimost-remonta-pvz','/podgotovka-pomescheniya-pvz'].includes(path))response=new Response(null,{status:308,headers:{Location:path+'/'+url.search}});
  else if(path==='/api/lead'&&request.method==='POST')response=await submitLead(request,env);
  else if(path==='/api/telegram'&&request.method==='POST')response=await webhook(request,env);
  else if(path==='/healthz'&&request.method==='GET')response=json({status:'ok'});
  else if(['GET','HEAD'].includes(request.method)&&assets[path==='/'?'/index.html':path]){
   const asset=assets[path==='/'?'/index.html':path];
   const bytes=Uint8Array.from(atob(asset.body),c=>c.charCodeAt(0));
   response=new Response(request.method==='HEAD'?null:bytes,{headers:{'Content-Type':asset.type,'Cache-Control':asset.type.startsWith('text/html')?'no-cache':'public, max-age=3600'}});
  }else response=fail(404,'Not found');
  if(path.startsWith('/api/')||path==='/healthz'||response.status>=400||(!publicHost&&isPage))response.headers.set('X-Robots-Tag','noindex');
 }catch{response=fail(500,'Временная ошибка. Попробуйте позже.');}
 const headers=new Headers(response.headers);
 for(const [key,value]of Object.entries(HEADERS))headers.set(key,value);
 return new Response(response.body,{status:response.status,headers});
}
