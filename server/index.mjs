import {resolve} from 'node:path';
import application from '../dist/server/index.js';
import {openDatabase} from './database.mjs';
import {createHTTPServer} from './http.mjs';

const railway=!!process.env.RAILWAY_ENVIRONMENT_ID;
const preview=process.env.PREVIEW_MODE==='1';
const domain=process.env.RAILWAY_PUBLIC_DOMAIN;
const publicOrigin=process.env.PUBLIC_ORIGIN||(domain?'https://'+domain:'http://127.0.0.1:8767');
const originURL=new URL(publicOrigin);
if(railway&&originURL.protocol!=='https:')throw Error('PUBLIC_ORIGIN must use HTTPS');
if(railway&&!preview&&!process.env.RAILWAY_VOLUME_MOUNT_PATH)throw Error('Persistent volume required before production deployment');
const databasePath=resolve(preview?(process.env.TMPDIR||'/tmp')+'/pvz-preview.sqlite':process.env.DATABASE_PATH||((process.env.RAILWAY_VOLUME_MOUNT_PATH||'work/data')+'/pvz.sqlite'));
// Preview never delivers customer data or registers a Telegram webhook.
const env={BOT_TOKEN:preview?undefined:process.env.BOT_TOKEN,MANAGER_IDS:preview?'':process.env.MANAGER_IDS,RATE_SALT:process.env.RATE_SALT,TELEGRAM_WEBHOOK_SECRET:preview?undefined:process.env.TELEGRAM_WEBHOOK_SECRET,PUBLIC_ORIGIN:originURL.origin,DB:openDatabase(databasePath)};
const port=Number(process.env.PORT||8767);
const server=createHTTPServer(application,env,{trustedProxy:railway});
server.listen(port,'0.0.0.0',()=>console.log('PVZ server ready on port '+port));
const shutdown=()=>{server.close(()=>{env.DB.close();process.exit(0);});setTimeout(()=>process.exit(1),20000).unref();};
process.once('SIGTERM',shutdown);process.once('SIGINT',shutdown);
