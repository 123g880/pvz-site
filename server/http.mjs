import {createServer} from 'node:http';
import {isIP} from 'node:net';
const MAX_BODY=8192;

function readBody(request){
 return new Promise((resolve,reject)=>{
  const length=request.headers['content-length'];
  if(length!==undefined&&(!/^\d+$/.test(length)||Number(length)>MAX_BODY)){request.resume();reject({status:413});return;}
  let bytes=0;const chunks=[];
  const cleanup=()=>{clearTimeout(timer);request.off('data',onData);request.off('end',onEnd);request.off('error',onError);request.off('aborted',onError);};
  const fail=status=>{cleanup();request.resume();reject({status});};
  const onData=chunk=>{bytes+=chunk.length;if(bytes>MAX_BODY){fail(413);return;}chunks.push(chunk);};
  const onEnd=()=>{cleanup();resolve(Buffer.concat(chunks));};
  const onError=()=>fail(400);
  const timer=setTimeout(()=>fail(408),10000);timer.unref();
  request.on('data',onData);request.once('end',onEnd);request.once('error',onError);request.once('aborted',onError);
 });
}

export function createHTTPServer(application,env,{trustedProxy=false}={}){
 const publicHosts=new Set(['pvz-podkluch.com','www.pvz-podkluch.com']);
 if(env.PUBLIC_ORIGIN)publicHosts.add(new URL(env.PUBLIC_ORIGIN).host);
 const server=createServer({maxHeaderSize:16384},async(request,response)=>{
  try{
   if(request.url==='/healthz'&&request.method==='GET'){
    response.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store','X-Robots-Tag':'noindex','X-Content-Type-Options':'nosniff'});response.end('{"status":"ok"}');return;
   }
   const host=trustedProxy?request.headers['x-forwarded-host']||request.headers.host:request.headers.host;
   if(typeof host!=='string'||!publicHosts.has(host)||!request.url?.startsWith('/')||request.url.startsWith('//'))throw {status:400};
   const headers=new Headers();
   for(const [key,value]of Object.entries(request.headers))if(value!==undefined&&!['host','connection','transfer-encoding','cf-connecting-ip','x-forwarded-for','x-real-ip'].includes(key))headers.set(key,Array.isArray(value)?value.join(','):value);
   const proxyIP=request.headers['x-real-ip'];
   const ip=trustedProxy&&typeof proxyIP==='string'&&isIP(proxyIP)?proxyIP:request.socket.remoteAddress||'unknown';
   headers.set('cf-connecting-ip',ip);
   const method=request.method||'GET';
   const body=['GET','HEAD'].includes(method)?undefined:await readBody(request);
   const protocol=trustedProxy?'https:':new URL(env.PUBLIC_ORIGIN||'http://localhost').protocol;
   const result=await application.fetch(new Request(protocol+'//'+host+request.url,{method,headers,body}),env,{});
   const outputHeaders=Object.fromEntries(result.headers);
   if(result.headers.get('content-type')?.startsWith('text/html')&&result.status===200)outputHeaders['cache-control']='public, max-age=0, s-maxage=300';
   response.writeHead(result.status,outputHeaders);
   response.end(Buffer.from(await result.arrayBuffer()));
  }catch(error){
   const status=[400,408,413].includes(error?.status)?error.status:500;
   request.resume();
   if(!response.headersSent)response.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex','Connection':'close'});
   response.end(JSON.stringify({detail:status===500?'Временная ошибка. Попробуйте позже.':'Некорректный запрос.'}));
  }
 });
 server.requestTimeout=15000;server.headersTimeout=10000;server.keepAliveTimeout=5000;
 return server;
}
