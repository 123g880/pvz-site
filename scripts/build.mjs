import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(fileURLToPath(new URL('..',import.meta.url)));
const images=JSON.parse(fs.readFileSync(path.join(root,'worker/image-assets.json'),'utf8'));
const assets={...images};
for(const name of fs.readdirSync(path.join(root,'static/icons'))){
 const bytes=fs.readFileSync(path.join(root,'static/icons',name));
 assets['/icons/'+name]={type:name.endsWith('.svg')?'image/svg+xml':'image/png',body:bytes.toString('base64')};
}
// Serve the new mark at legacy paths too, including browser auto-discovery.
assets['/favicon.ico']={type:'image/x-icon',body:fs.readFileSync(path.join(root,'static/favicon.ico')).toString('base64')};
assets['/img/favicon.png']=assets['/icons/icon-192.png'];
assets['/apple-touch-icon.png']=assets['/icons/icon-180.png'];
for(const name of ['index.html','style.css','script.js','analytics.js']){
 const types={'html':'text/html; charset=utf-8','css':'text/css; charset=utf-8','js':'text/javascript; charset=utf-8'};
 assets['/'+name]={type:types[name.split('.').at(-1)],body:fs.readFileSync(path.join(root,'static',name)).toString('base64')};
}
const app=fs.readFileSync(path.join(root,'worker/app.js'),'utf8').replace('export async function fetchApplication','async function fetchApplication');
const bundle=app+'\nconst ASSETS='+JSON.stringify(assets)+';\nexport default {fetch(request,env,ctx){return fetchApplication(request,env,ctx,ASSETS);}};\n';
fs.mkdirSync(path.join(root,'dist/server'),{recursive:true});
fs.mkdirSync(path.join(root,'dist/.openai'),{recursive:true});
fs.writeFileSync(path.join(root,'dist/server/index.js'),bundle);
fs.copyFileSync(path.join(root,'.openai/hosting.json'),path.join(root,'dist/.openai/hosting.json'));
console.log('Built production Worker: '+Buffer.byteLength(bundle)+' bytes.');
