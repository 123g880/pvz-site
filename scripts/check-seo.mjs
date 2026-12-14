import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const source=await readFile(new URL('../dist/server/index.js',import.meta.url));
const worker=(await import('data:text/javascript;base64,'+source.toString('base64'))).default;
const origin='https://pvz-podkluch.com';
const get=(path,method='GET')=>worker.fetch(new Request(new URL(path,origin),{method}),{},{});
let checks=0;
const check=(condition,message)=>{assert.ok(condition,message);checks++;};
const robots=await get('/robots.txt');
check(robots.status===200,'robots.txt served');
const robotsText=await robots.text();
check(robotsText.includes('Sitemap: '+origin+'/sitemap.xml'),'Sitemap discoverable');
check(!/^Disallow:\s*\/$/m.test(robotsText),'Public pages crawlable');
const sitemap=await get('/sitemap.xml');
check(sitemap.status===200&&sitemap.headers.get('content-type').includes('xml'),'Sitemap XML served');
const urls=[...(await sitemap.text()).matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]);
check(urls.length===3&&new Set(urls).size===3,'Only three distinct canonical pages');
const titles=new Set();
for(const url of urls){
 check(url.startsWith(origin+'/')&&!url.includes('#'),'Canonical origin and no fragment');
 const response=await get(url),html=await response.text();
 check(response.status===200&&response.headers.get('content-type').includes('text/html'),'Page served '+url);
 check(!response.headers.get('x-robots-tag')?.includes('noindex'),'Production page indexable');
 check(html.match(/<h1(?:\s[^>]*)?>/g)?.length===1,'One main heading');
 check(html.includes('<link rel="canonical" href="'+url+'">'),'Canonical matches URL');
 check(!/<meta[^>]+(?:noindex|nofollow)/i.test(html),'No HTML indexing block');
 const title=html.match(/<title>(.*?)<\/title>/s)?.[1];
 check(!!title&&!titles.has(title),'Unique nonempty title');titles.add(title);
 check(/<meta name="description" content=".{70,}"/.test(html),'Useful description');
 const scripts=[...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)];
 for(const [,attrs,body]of scripts){
  if(/\bsrc=/.test(attrs))continue;
  check(attrs.includes('type="application/ld+json"'),'Only data inline, no executable inline JavaScript');
  const parsed=JSON.parse(body);
  check(parsed['@context']==='https://schema.org'&&Array.isArray(parsed['@graph']),'Valid JSON-LD graph');
  const hash="'sha256-"+createHash('sha256').update(body).digest('base64')+"'";
  check(response.headers.get('content-security-policy').includes(hash),'Structured data explicitly allowed by CSP');
 }
 check(!response.headers.get('content-security-policy').split('script-src ')[1].split(';')[0].includes('unsafe-inline'),'Executable inline scripts still blocked');
 for(const [,path]of html.matchAll(/(?:href|src)="(\/(?!\/)[^"#?]*)(?:[?#][^"]*)?"/g)){
  const r=await get(path,'HEAD');
  check(r.status===200,'Internal asset or link exists '+path);
 }
 const alias=new URL(url);alias.hostname='www.pvz-podkluch.com';
 const r=await worker.fetch(new Request(alias),{},{});
 check(r.status===308&&r.headers.get('location')===url,'www redirects to canonical');
}
for(const [path,target]of [['/index.html','/'],['/stoimost-remonta-pvz','/stoimost-remonta-pvz/'],['/podgotovka-pomescheniya-pvz','/podgotovka-pomescheniya-pvz/']]){
 const r=await get(path);check(r.status===308&&new URL(r.headers.get('location'),origin).href===origin+target,'Legacy or slash redirect '+path);
}
for(const url of ['http://pvz-podkluch.com/','http://www.pvz-podkluch.com/']){
 const r=await worker.fetch(new Request(url),{},{});check(r.status===308&&r.headers.get('location')===origin+'/','HTTP redirect');
}
const preview=await worker.fetch(new Request('https://pvz-podkluch.boiledturnip17.chatgpt.site/'),{},{});
check(preview.status===200&&preview.headers.get('x-robots-tag')==='noindex','Platform duplicate not indexable');
const missing=await get('/not-a-page');check(missing.status===404&&missing.headers.get('x-robots-tag')==='noindex','Real 404, no soft 404');
console.log('PASS '+checks+' SEO, routing, structured-data and CSP checks.');
