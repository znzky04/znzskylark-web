// Offline only. Build both clients from source in a fresh, private staging directory.
// Never overlay a previous www tree: old, unreferenced JS also contained contact data.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {root,inventory,hash}=require('./package14.cjs');
const {stage:work}=require('./writer21.cjs');
const v2=path.resolve(process.env.SKYLARK_WRITER_ROOT||
  path.join(root,'..'));
const released=['09e2092572a1','2cab3cda3dd7','32adae171baf','600766b4b211','711b2ef01cae','405a6fea83c1','f0caf6ad61d9','aab4b4cf5888',
  '249c879ece4a','af0414d95fe1']; // v34 production and public preview

function publicFile(name,bytes){
  assert(!path.isAbsolute(name)&&!name.includes('..')&&!name.includes('\\'));
  assert(!/(?:^|\/)(?:downloads|notes-data|\.env)|\.(?:pdf|map|sql|sqlite|zip|docx?)$/i.test(name),'Private file: '+name);
  if(!/\.(?:js|html|css|svg|webmanifest|json)$/i.test(name))return;
  const text=bytes.toString();
  require('./contact27.cjs').checkContacts(name,text);
  const stale=/个人贡献待复核|contributions remain unverified|65\s*项离线测试|znzky04\/articleTrans/i;
  assert(!stale.test(text),'Check personal data or obsolete claims in '+name);
  assert(!/file:\/\/\/|[A-Za-z]:[\\/](?:Users|VibeCoding|AI|TRANS)[\\/]|-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(text),'Local reference in '+name);
}
function entry(html,prefix){
  const moduleTag=/<script type="module"[^>]* src="(\/assets\/[\w.-]+\.js)"><\/script>/;
  assert(moduleTag.test(html)&&html.includes('<head>'));
  const script=`<script>
    window.openNocturne = (() => {
      const route = location.pathname;
      const query = new URLSearchParams(location.search);
      const home = (route === '/' || route === '/index.html') && !query.has('legacy');
      const projects = /^\\/projects\\/?$/i.test(route) || (home && location.hash === '#projects');
      const modern = projects || (home && /^(?:#(?:home|bio|work|notes|sound|resume|collection|liner)(?:[/?].*)?)?$/.test(location.hash));
      if (modern) location.replace('${prefix}' + location.search + (projects ? '#work' : location.hash));
      return modern;
    })();
  </script>`;
  return html.replace('<head>','<head>\n  '+script)
    .replace(moduleTag,(_,src)=>`<script type="module">if (!window.openNocturne) import('${src}');</script>`)
    .replace(/\s*<link rel="modulepreload"[^>]+>/g,'');
}
async function prepare(){
  fs.mkdirSync(work,{recursive:true});
  assert.equal(fs.realpathSync.native(work),work);
  const {bavail,bsize}=fs.statfsSync(work);
  assert(bavail*bsize>1024**3);
  process.env.SKYLARK_WRITER_ROOT=v2;
  await require('./writer21.cjs').build();
  const modern=inventory();
  const digest=hash(JSON.stringify([...modern].map(([name,data])=>[name,hash(data)])));
  const current=digest.slice(0,12),prefix='/assets/nocturne-'+current+'/';
  // A rebuild of a released version must never redirect its own HTML.
  const previous=released.filter(id=>id!==current);
  assert(!process.env.VITE_SUPABASE_URL&&!process.env.VITE_SUPABASE_PUBLISHABLE_KEY,'Unexpected alternate backend');
  process.chdir(v2);
  const {build}=await import(pathToFileURL(path.join(v2,'node_modules/vite/dist/node/index.js')).href);
  const result=await build({envDir:false,configLoader:'runner',cacheDir:path.join(work,'vite-cache'),
    logLevel:'error',build:{write:false,sourcemap:false}});
  const files=new Map();
  for(const item of result.output){
    const name=item.fileName;
    let data=Buffer.from(item.type==='asset'?item.source:item.code);
    if(name==='index.html')data=Buffer.from(entry(data.toString(),prefix));
    files.set(name,data);
  }
  assert(files.has('index.html')&&files.has('site-config.js'));
  assert(!/supabase(?:Url|PublishableKey):\s*['"][^'"]+/i.test(files.get('site-config.js').toString()));
  for(const [name,data] of modern)files.set(prefix.slice(1)+name,data);
  for(const id of previous)for(const page of ['index.html','desk.html','casting.html']){
    const target=prefix+(page==='index.html'?'':page);
    const html=`<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex"><title>周恩泽 · ZNZSKYLARK</title><script>location.replace('${target}'+location.search+location.hash)</script><a href="${target}">ZNZSKYLARK</a>`;
    files.set('assets/nocturne-'+id+'/'+page,Buffer.from(html));
  }
  for(const [name,bytes] of files)publicFile(name,bytes);
  const manifest=Object.fromEntries([...files].map(([name,data])=>[name,hash(data)]));
  const directory='candidate-'+hash(JSON.stringify(manifest)).slice(0,12);
  const site=path.join(work,directory,'www');
  if(!fs.existsSync(site)){
    for(const [name,bytes] of files){
      const dest=path.join(site,name);
      fs.mkdirSync(path.dirname(dest),{recursive:true});
      fs.writeFileSync(dest,bytes,{flag:'wx'});
    }
  }
  const paths=fs.readdirSync(site,{recursive:true,withFileTypes:true}).filter(x=>!x.isDirectory());
  assert.equal(paths.length,files.size);
  for(const p of paths){
    const file=path.join(p.parentPath,p.name),key=path.relative(site,file).replaceAll('\\','/');
    assert(p.isFile()&&fs.realpathSync.native(file)===file&&hash(fs.readFileSync(file))===manifest[key],key);
  }
  const info={directory,v2,prefix,previous,files:manifest};
  fs.writeFileSync(path.join(work,'candidate.json'),JSON.stringify(info,null,2)+'\n');
  console.log('Local only:',directory,files.size,'files',prefix);
}
if(require.main===module)prepare().catch(e=>{console.error(e.message);process.exitCode=1});
