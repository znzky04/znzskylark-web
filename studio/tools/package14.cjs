// Collect the combined preview's modern site. Recordings are never bundled.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const {Script}=require('node:vm'),{createHash}=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const dep=require;
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const assets=[
  'after-school.svg','arcade.svg','gametrace.svg','journey-duke.svg','journey-dusk.svg','journey-xjtlu.svg',
  'panelroam.svg','skylark-overview.webp','skylark.svg','surf.svg','voices.webp','workbench.webp',
  'sans.woff','serif.woff','hui-a.webp','hui-lyric.webp','hui-frames.webp','hui-af.webp','hui-bf.webp','hui-cf.webp',
  'hui/mesh.local.js','hui-b/mesh.local.js','hui-c/mesh.local.js'
];
const legacy=[
  ...['Fraunces','SpaceGrotesk','NotoSansSC','NotoSerifSC'].map(n=>'v1/assets/'+n+'-LICENSE.txt'),
  'v1/assets/fraunces.woff2','v1/assets/fraunces-italic.woff2','v1/assets/space.woff2',
  'v2/posters/storm.svg','v3/assets/voice.webp','v4/assets/unity.webp','v4/assets/editor.webp','v4/assets/pad.webp'
];

function source(name){
  const file=path.join(root,name);
  assert.equal(fs.realpathSync.native(file),file,'Unexpected link or case mismatch: '+name);
  assert(fs.lstatSync(file).isFile(),'Expected regular file: '+name);
  const bytes=fs.readFileSync(file);
  assert(bytes.length,'Empty file: '+name);
  return bytes;
}
function publicText(name,data){
  let text=data.toString('utf8')
    .replace(/\.\.\/(v[1-4]\/(?:assets|posters)\/)/g,'$1')
    .replace(/\bnocturne\.html\b/g,'index.html');
  if(name.endsWith('.html')){
    text=text.replace(/\s*<script\b[^>]*\bsrc=["'](?:\.\/)?accents\.js(?:[?#][^"']*)?["'][^>]*>\s*<\/script>/gi,'');
    assert(/<head>/i.test(text),'Missing head in '+name);
    if(name!=='desk.html'){
      text=text.replace(/<meta charset=["']utf-8["']\s*\/?>/i,'$&\n  <script>window.skylarkPublic=true;</script>');
      assert(text.indexOf('window.skylarkPublic=true;')>0,'Missing public mode: '+name);
    }
    for(const [,js] of text.matchAll(/<script\s*>([\s\S]*?)<\/script>/gi))new Script(js,{filename:name});
  }
  if(name.endsWith('.js'))new Script(text,{filename:name});
  require('./contact27.cjs').checkContacts(name,text);
  if(name!=='contact.js'&&/(?:mailto:|tel:)/i.test(text))throw Error('Unexpected contact link in '+name);
  if(/(?:file:\/\/\/|[a-z]:[\\/](?:Users|AI|TRANS)[\\/]|(?:localhost|127\.0\.0\.1):\d+|-----BEGIN [A-Z ]*PRIVATE KEY-----|\b(?:ghp_|github_pat_|sk-proj-)[\w-]{20,})/i.test(text))
    throw Error('Private contact, secret, or local path in '+name);
  return Buffer.from(text);
}
function inventory(){
  const files=new Map(),scripts=new Set();
  const desk=require('./writer21.cjs').compiled();
  for(const [name,entry] of [['index.html','nocturne.html'],['casting.html','casting.html'],['desk.html','desk.html']]){
    const html=publicText(name,source('v6/'+entry));
    files.set(name,html);
    for(const [,file] of html.toString().matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)=["'](?:\.\/)?([\w-]+\.(?:js|css))(?:[?#][^"']*)?["']/gi))
      scripts.add(file);
  }
  // Dependency declared via CSS @import.
  scripts.add('exhibits.css');
  for(const file of scripts){
    if(desk.has(file)){files.set(file,desk.get(file));continue}
    // The production host already serves these six tracks. Portable copies
    // contain no recordings and use the original synthetic score instead.
    const buffer=file==='audio.js'?Buffer.from(
      "if(location.origin==='https://znzskylark.150-109-198-209.sslip.io'){\n"+
      source('v6/audio.js').toString()+'\n}else{\n'+require('./score14.cjs')()+'\n}'):source('v6/'+file);
    files.set(file,publicText(file,buffer));
  }
  for(const file of assets)files.set('assets/'+file,source('v6/assets/'+file));
  for(const file of legacy)files.set(file,source(file));
  const clips=['groove','hop','nap','peek','walk','wave'];
  for(const file of ['bridges.webp','drag.webp','touch.webp',...clips.flatMap(id=>[id+'.webm',id+'.webp'])]){
    files.set('assets/megumi/'+file,source('v6/assets/megumi/'+file));
  }
  // Refuse broken local references rather than copying arbitrary paths recursively.
  for(const [name,bytes] of files){
    if(!/\.(?:html|js|css)$/.test(name)||name.startsWith('assets/'))continue;
    const text=bytes.toString();
    const check=ref=>{
      if(ref.startsWith('data:')||ref.includes('$'+'{'))return;
      const local=ref.split(/[?#]/)[0].replace(/^\.\//,'');
      if(!local||local.startsWith('%23'))return;
      assert(files.has(local),'Unknown public dependency in '+name+': '+local);
    };
    if(name.endsWith('.html')){
      for(const [,url] of text.matchAll(/<(?:link|script|img|source|video)\b[^>]*?\b(?:href|src|poster)=["']([^"']+)["']/gi))check(url);
    }
    if(!name.endsWith('.js'))for(const [,url] of text.matchAll(/(?:\burl\(\s*["']?|@import\s+["'])([^"'\s)]+)/gi))check(url);
    for(const [,url] of text.matchAll(/["']((?:assets\/|v[1-4]\/)[\w./-]+\.(?:js|webp|jpe?g|png|webm|woff2?|svg))["']/gi))check(url);
  }
  return files;
}
module.exports={root,dep,hash,inventory};
