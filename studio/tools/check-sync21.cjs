// node tools/check-sync21.cjs [--legacy-only]
// Real V2 service and static releases, isolated throwaway browser contexts and DB.
'use strict';
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {spawn}=require('node:child_process'),{once}=require('node:events');
const {createInterface}=require('node:readline');
const {root,dep,hash}=require('./package14.cjs');
const {types}=require('./mime.cjs');
const legacy=process.argv.includes('--legacy-only');
assert.deepEqual(process.argv.slice(2),legacy?['--legacy-only']:[]);
const {stage:work}=require('./writer21.cjs');
const info=JSON.parse(fs.readFileSync(path.join(work,'candidate.json')));
const overlay=path.join(work,info.directory,'www');
const backend=path.resolve(process.env.SKYLARK_V2_SERVICE||path.join(info.v2,'deploy/private-notes'));
const current=path.join(overlay,info.prefix.slice(1,-1));
const scratch=path.join(work,'sync');
const prefix=info.prefix;
const api='/api/private-notes';
const mime={...types,mp3:'audio/mpeg',ogg:'audio/ogg',webmanifest:'application/manifest+json',ttf:'font/ttf',png:'image/png',jpg:'image/jpeg'};
const checks=[],errors=[];
let stage='preflight';
function testedFiles(){
  return Object.fromEntries((legacy?[]:['index.html','desk.html','writer.js','writer.css','notes.js','notes.css'])
    .map(file=>[file,hash(fs.readFileSync(path.join(current,file)))]));
}
function passed(){
  const label=legacy?stage.replaceAll('Nocturne','V2'):stage;
  checks.push(label);console.log('ok',label);
}
const desk=(next,suffix)=>next&&!legacy?prefix+'desk.html#/notes/'+suffix:'/notes/'+suffix;
const journal=(next,suffix='')=>(next&&!legacy?prefix+'index.html#notes':'/notes')+suffix;
const article=(next,id,category='life')=>journal(next,'/'+category+'/'+id);
const editions=legacy?[false]:[false,true];
const removedNotes=['/life/third-background','/games/game-jam-moments','/study/saving-listening'];
const bookmarkKey='znzskylark:larkie-bookmark:v1';
const pinControl='.nt-pin-entry,.notes-detail-action--pin';
const enterGate=next=>next&&!legacy?'.nt-gate .nt-primary':'.reflection-choices button';
function read(page,route){
  const url=new URL(route,page.origin).href,opts={waitUntil:'domcontentloaded'};
  // Reopening the same hash route does not perform a navigation in Chrome.
  return page.url()===url?page.reload(opts):page.goto(url,opts);
}

async function get(page,route,status=200){
  const result=await page.evaluate(async url=>{
    const r=await fetch(url,{cache:'no-store'});
    return {status:r.status,data:await r.json()};
  },api+route);
  assert.equal(result.status,status,route.split('?')[0]);
  return result.data;
}
async function pair(page,next,code){
  await read(page,desk(next,'author'));
  const summary=page.locator('.workspace-private-tools > summary').first();
  await summary.waitFor();
  const input=page.locator('.private-draft-sync [name=pairCode]');
  if(!await input.isVisible())await summary.click();
  await input.waitFor();
  // Avoid retaining the fixture code even in a locator failure message.
  await input.evaluate((el,value)=>{
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,value);
    el.dispatchEvent(new Event('input',{bubbles:true}));
  },code);
  const response=page.waitForResponse(r=>r.url()===page.origin+api+'/pair'&&r.request().method()==='POST');
  await page.locator('.private-draft-sync form button').click();
  assert.equal((await response).status(),200);
  await input.waitFor({state:'hidden'});
  assert.equal((await get(page,'/session')).paired,true);
}
async function serverCopy(page,title,images,publication){
  const end=Date.now()+12000;
  while(Date.now()<end){
    const {notes}=await get(page,'/notes');
    for(const head of notes.filter(n=>!n.deleted)){
      const {payload}=await get(page,'/notes/'+head.id);
      if(payload?.note?.title===title){
        if(publication&&(payload.note.isDraft||payload.note.publicPost?.rev!==publication))continue;
        assert.equal(payload.assets.length,images);
        if(images)assert.match(payload.assets[0].dataUrl,/^data:image\/png;base64,/);
        return head.id;
      }
    }
    await page.waitForTimeout(140);
  }
  throw Error('Expected synced record was missing: '+title+(publication?' (public revision '+publication+')':''));
}
async function imageReady(page,selector){
  await page.locator(selector+' img').first().scrollIntoViewIfNeeded();
  await page.waitForFunction(s=>document.querySelector(s+' img')?.naturalWidth===7,selector);
}
async function write(page,next,title,body,category='life'){
  await read(page,desk(next,'new?category='+category));
  await page.locator('.notes-title-input').fill(title);
  const editor=page.locator('.notes-editor__content');
  await editor.click();
  await page.keyboard.insertText(body);
  const png=await page.evaluate(()=>{
    const canvas=document.createElement('canvas');
    canvas.width=7;canvas.height=5;
    canvas.getContext('2d').fillRect(0,0,7,5);
    return canvas.toDataURL('image/png').split(',')[1];
  });
  await page.locator('input[type=file][accept*="image"]').setInputFiles({name:'sample.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});
  await imageReady(page,'.notes-editor__content');
}
async function save(page,title){
  await page.locator('.notes-writing-toolbar .notes-save-button').click();
  await page.locator('.author-record-title').filter({hasText:title}).first().waitFor();
}
async function openDraft(page,next,title,body){
  await read(page,desk(next,'author'));
  const item=page.locator('.author-record-title').filter({hasText:title});
  await item.first().waitFor();assert.equal(await item.count(),1);
  await item.first().click();
  await page.waitForFunction(value=>document.querySelector('.notes-title-input')?.value===value||
    document.querySelector('.desk-failure'),title);
  assert.equal(await page.locator('.notes-title-input').inputValue(),title);
  assert((await page.locator('.notes-editor__content').innerText()).includes(body));
  await imageReady(page,'.notes-editor__content');
}
async function publish(page,revision,category='life'){
  const modern=page.url().includes('/desk.html');
  const reply=page.waitForResponse(r=>r.url().startsWith(page.origin+api+'/public/posts')&&r.request().method()===(revision===1?'POST':'PUT'));
  await page.locator('.composer-publication button').first().click();
  const response=await reply;assert.equal(response.status(),200);
  const {post}=await response.json();
  assert.equal(post.rev,revision);
  assert.equal(post.category,category);
  await page.waitForURL(url=>url.href.endsWith('/'+category+'/'+post.id)&&!url.pathname.endsWith('/desk.html'));
  if(category==='reflections')await page.locator(enterGate(modern)).click();
  if(modern)await page.locator('.nt-reader h2').waitFor();
  return post.id;
}
async function verifyPost(page,next,id,title,body,category='life'){
  await read(page,article(next,id,category));
  const modern=next&&!legacy;
  const heading=page.locator(modern?'.nt-reader h2':'.notes-article-heading h1');
  await heading.waitFor();
  assert.equal(await heading.innerText(),title);
  const content=modern?'.nt-body':'.notes-article-body';
  await imageReady(page,content);
  assert((await page.locator(content).innerText()).includes(body));
}
async function setPin(page,slug,pinned,baseRev,record){
  const controls=record?record.locator('.desk-actions button'):page.locator(pinControl);
  const label=value=>controls.filter({hasText:value?/^\s*置顶\s*$/:/^\s*取消置顶\s*$/});
  const [response]=await Promise.all([
    page.waitForResponse(r=>r.url()===page.origin+api+'/public/posts/'+slug+'/pin'&&r.request().method()==='POST'),
    label(pinned).click()
  ]);
  assert.equal(response.status(),200);
  const sent=response.request().postDataJSON();
  assert.deepEqual(Object.keys(sent).sort(),baseRev===undefined?['pinned']:['baseRev','pinned']);
  assert(sent.pinned===pinned&&sent.baseRev===baseRev);
  const {pinnedAt}=await response.json();
  if(pinned)assert(Number.isFinite(Date.parse(pinnedAt)));
  else assert.equal(pinnedAt,null);
  await label(!pinned).waitFor();
  return pinnedAt;
}
async function rejectPin(page,slug,body,status){
  const result=await page.evaluate(async ({url,body})=>(await fetch(url,{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)
  })).status,{url:api+'/public/posts/'+slug+'/pin',body});
  assert.equal(result,status);
}
async function checkPins(page,next,titles){
  const row=next?'.nt-row':'.note-index-row';
  const marker=next?'[data-pinned=true]':':has(.note-index-pin)';
  const rows=page.locator(row),pins=page.locator(row+marker);
  assert.equal(await pins.count(),titles.length);
  if(next)assert.equal(await page.locator('.nt-index .nt-pinned').filter({hasText:'置顶'}).count(),Number(titles.length>0));
  for(const [index,title] of titles.entries()){
    const item=rows.nth(index);
    assert((await item.locator(next?'strong':'h3').textContent()).includes(title),'Unexpected journal order at '+index);
    assert(await item.evaluate((node,selector)=>node.matches(selector),row+marker));
    if(!next)await item.locator('.note-index-pin').filter({hasText:'置顶'}).waitFor();
  }
}
async function emptyJournal(page,next){
  await page.locator(next?'.nt-index .nt-empty':'.notebook-entries .notes-empty').waitFor();
  assert.equal(await page.locator(next?'.nt-row':'.note-index-row').count(),0);
  await checkPins(page,next,[]);
}
async function reflectionGate(page,next,id,title,body){
  let requests=0;
  const watch=request=>{
    const url=new URL(request.url());
    if(url.pathname.endsWith('/notes-data/reflections.js')||
      (url.pathname.startsWith(api+'/public/posts')&&
        (url.searchParams.get('category')==='reflections'||url.pathname.includes(id))))requests++;
  };
  const hidden=value=>[id,title,body].every(text=>!value.includes(text));
  const rows=page.locator(next?'.nt-row':'.note-index-row');
  page.on('request',watch);
  try{
    const [journalResponse]=await Promise.all([
      page.waitForResponse(r=>{
        const url=new URL(r.url());
        return url.pathname===api+'/public/posts'&&url.searchParams.get('category')==='journal';
      }),
      read(page,journal(next))
    ]);
    assert.equal(journalResponse.status(),200);
    assert(hidden(JSON.stringify(await journalResponse.json())),'Reflection exposed in the journal response');
    await emptyJournal(page,next);
    assert(hidden(await page.locator('body').innerText()),'Reflection exposed in the journal UI');
    await read(page,journal(next,'/reflections'));
    const enter=page.locator(enterGate(next));
    await enter.waitFor();
    const copy=await page.locator(next?'.nt-gate > p':'.reflection-letter-body > p').allTextContents();
    assert(copy.length>1&&copy.every(line=>line.trim()));
    assert.equal((await enter.innerText()).trim(),'继续读');
    assert.equal(await rows.count(),0);
    assert(hidden(await page.locator('body').innerText()),'Reflection exposed before confirmation');
    assert.equal(requests,0,'Reflection requested before confirmation');
    await enter.click();
    await rows.filter({hasText:title}).waitFor();
    assert(requests>0,'Missing reflection request after confirmation');
    await checkPins(page,next,[title]);
    await rows.first().click();
    await page.locator(next?'.nt-body':'.notes-article-body').filter({hasText:body}).waitFor();
    assert.equal(await page.locator(pinControl).count(),0);
    return copy;
  }finally{page.off('request',watch)}
}
async function isolated(browser,origin,mobile=false){
  const context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1366,height:768},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',serviceWorkers:'block'});
  context.setDefaultTimeout(12000);
  // Only the fixture's real API goes to a socket. Static assets come from the two checked local releases.
  await context.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(['blob:','data:'].includes(url.protocol))return route.continue();
    if(url.origin!==origin)return route.abort();
    if(url.pathname.startsWith(api+'/'))return route.continue();
    if(route.request().method()!=='GET')return route.abort();
    const modern=url.pathname.startsWith(prefix);
    const rel=modern?url.pathname.slice(prefix.length):url.pathname.startsWith('/notes')?'index.html':url.pathname.slice(1);
    const dir=modern?current:overlay;
    const file=path.join(dir,rel||'index.html');
    if(!file.startsWith(dir+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()||!fs.realpathSync.native(file).startsWith(dir+path.sep))
      return route.fulfill({status:404,body:''});
    return route.fulfill({path:file,contentType:mime[path.extname(file).slice(1)]||'application/octet-stream'});
  });
  const page=await context.newPage();
  page.origin=origin;
  page.on('console',msg=>{
    if(msg.type()==='error'&&msg.text().startsWith('React Router caught')){
      errors.push('Router boundary');console.error(msg.text().split('\n').slice(0,4).join('\n'));
    }
  });
  page.on('pageerror',e=>errors.push(e.name));
  page.on('dialog',async dialog=>{
    if(dialog.type()==='confirm'&&!page.cancelNext)await dialog.accept();
    else await dialog.dismiss();
    page.cancelNext=false;
  });
  return page;
}
async function run(browser,{origin,code}){
  assert.match(origin,/^http:\/\/127\.0\.0\.1:\d+$/);
  const a=await isolated(browser,origin),b=await isolated(browser,origin,true),guest=await isolated(browser,origin);
  const text='旧版起笔 · Café 🎼',second='夜曲草稿 · 保留图片';
  stage='same browser V2 to Nocturne and back, local only';
  await write(a,false,'V2 本机私稿',text,'messages');
  await save(a,'V2 本机私稿');
  await openDraft(a,true,'V2 本机私稿',text);
  await a.locator('.notes-title-input').fill('夜曲续写');
  await save(a,'夜曲续写');
  await openDraft(a,false,'夜曲续写',text);
  assert.equal((await get(a,'/session')).paired,false);
  assert.equal((await get(a,'/public/posts')).posts.length,0);
  passed();

  stage='V2 pairing, private image upload and Nocturne pairing in a separate browser';
  await pair(a,false,code);
  const aId=await serverCopy(a,'夜曲续写',1);
  const invitation=await a.evaluate(async url=>(await (await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})).json()).code,api+'/codes');
  assert(typeof invitation==='string');
  await pair(b,true,invitation);
  await b.locator('.author-record-title').filter({hasText:'夜曲续写'}).waitFor();
  await openDraft(b,true,'夜曲续写',text);
  await b.locator('.notes-title-input').fill('手机续写');
  await save(b,'手机续写');
  assert.equal(await serverCopy(b,'手机续写',1),aId);
  await openDraft(a,false,'手机续写',text);
  passed();

  stage='Nocturne new image draft to V2, then updated in V2 and reopened in Nocturne';
  await write(b,true,'新站创建',second);
  await save(b,'新站创建');
  const bId=await serverCopy(b,'新站创建',1);
  await openDraft(a,false,'新站创建',second);
  await a.locator('.notes-title-input').fill('旧站回写');
  await save(a,'旧站回写');
  assert.equal(await serverCopy(a,'旧站回写',1),bId);
  // Pull a V2 edit into the already open Nocturne workspace without a reload.
  const sync=b.locator('.private-draft-sync').getByRole('button',{name:'立即同步'});
  if(!await sync.isVisible())await b.locator('.workspace-private-tools > summary').first().click();
  await sync.click();
  await b.locator('.author-record-title').filter({hasText:'旧站回写'}).waitFor();
  await openDraft(b,true,'旧站回写',second);
  passed();

  stage='unpaired browser has neither private content nor draft access';
  await read(guest,desk(true,'author'));
  await get(guest,'/notes',401);
  await get(guest,'/notes/'+aId,401);
  await get(guest,'/public/posts/'+aId+'?category=life',404);
  assert.equal((await get(guest,'/public/posts')).posts.length,0);
  await guest.locator('.workspace-private-tools').first().waitFor();
  assert.equal(await guest.locator('.author-record-title').count(),0);
  assert(!(await guest.locator('body').innerText()).includes(text));
  passed();

  stage='Nocturne publish, V2 read and update, Nocturne read and private edits remain unpublished';
  assert.equal(await publish(b,1),bId);
  assert.equal(await serverCopy(a,'旧站回写',1,1),bId);
  const firstPin=await setPin(b,bId,true,1);
  assert(await b.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await verifyPost(guest,false,bId,'旧站回写',second);
  assert.equal(await guest.locator(pinControl).count(),0);
  await verifyPost(guest,true,bId,'旧站回写',second);
  assert.equal(await guest.locator(pinControl).count(),0);
  await rejectPin(guest,bId,{pinned:false,baseRev:1},403);
  // Reopen the same browser in V2 so it owns the exact revision just published.
  await read(b,desk(false,'life/'+bId+'/edit'));
  await imageReady(b,'.notes-editor__content');
  await b.locator('.notes-title-input').fill('公开修订');
  assert.equal(await publish(b,2),bId);
  const viewport=b.viewportSize();
  await b.setViewportSize({width:375,height:812});
  await b.locator('.notes-detail-action--pin').filter({hasText:'取消置顶'}).waitFor();
  await b.locator('.notes-detail-action--danger').waitFor();
  assert(await b.locator('.notes-article-actions .notes-detail-action').evaluateAll(actions=>
    actions.length===3&&actions.every(node=>{
      const rect=node.getBoundingClientRect();
      return rect.width>0&&rect.left>=-1&&rect.right<=innerWidth+1;
    })));
  await b.setViewportSize(viewport);
  assert.equal((await get(a,'/public/posts/'+bId)).post.pinnedAt,firstPin);
  await rejectPin(a,bId,{pinned:false,baseRev:1},409);
  await verifyPost(guest,true,bId,'公开修订',second);
  await read(b,desk(true,'life/'+bId+'/edit'));
  await imageReady(b,'.notes-editor__content');
  await b.locator('.notes-title-input').fill('仅草稿修订');
  await b.locator('.notes-title-input').press('Control+s');
  await serverCopy(b,'仅草稿修订',1);
  await verifyPost(guest,false,bId,'公开修订',second);
  assert.equal((await get(guest,'/public/posts')).posts.length,1);
  passed();

  stage='removed examples and stale bookmarks stay unavailable, owner pin survives edits, reload and category filtering';
  const listing=await get(guest,'/public/posts?category=journal');
  assert.deepEqual(listing.posts.map(post=>post.id),[bId]);
  assert.equal(listing.posts[0].pinnedAt,firstPin);
  assert.deepEqual(listing.seedPins,{});
  for(const next of editions){
    const rows=guest.locator(next?'.nt-row':'.note-index-row');
    for(const suffix of removedNotes){
      await read(guest,journal(next,suffix));
      // The modern reader also uses .nt-empty while loading.
      if(next)await guest.locator('.nt-page .nt-empty').filter({hasText:'暂未公开'}).waitFor();
      else await guest.locator('.not-found').waitFor();
      assert.equal(await guest.locator(next?'.nt-reader':'.notes-article-body').count(),0,suffix);
      assert.equal(await guest.locator(pinControl).count(),0);
      await guest.evaluate(({key,path})=>localStorage.setItem(key,JSON.stringify({path,title:'失效书签',passage:0})),
        {key:bookmarkKey,path:journal(false,suffix)});
      await read(guest,journal(next));
      await rows.filter({hasText:'公开修订'}).waitFor();
      assert.equal(await guest.locator(next?'.nt-resume':'.journal-bookmark').count(),0,suffix);
      assert.equal(await rows.count(),1);
    }
    await guest.evaluate(key=>localStorage.removeItem(key),bookmarkKey);
    await checkPins(guest,next,['公开修订']);
    await guest.reload({waitUntil:'domcontentloaded'});
    await rows.filter({hasText:'公开修订'}).waitFor();
    assert.equal(await rows.count(),1);
    await checkPins(guest,next,['公开修订']);
    await guest.locator(next?'.nt-filters [data-filter=games]':'.notebook-tabs a[href*="category=games"]').click();
    await emptyJournal(guest,next);
    const filter=guest.locator(next?'.nt-filters [data-filter=life]':'.notebook-tabs a[href*="category=life"]');
    await filter.click();
    await guest.locator(next?'.nt-filters [data-filter=life][aria-pressed=true]':'.notebook-tabs a[href*="category=life"][aria-current=page]').waitFor();
    await rows.filter({hasText:'公开修订'}).waitFor();
    await checkPins(guest,next,['公开修订']);
    assert.equal(await rows.count(),1);
  }
  await read(a,article(false,bId));
  await setPin(a,bId,false,2);
  assert.equal((await get(guest,'/public/posts/'+bId)).post.pinnedAt,null);
  passed();

  stage='V2 withdrawal, Nocturne removes public copy and keeps local draft';
  await read(b,article(false,bId));
  await b.getByRole('button',{name:'删除公开记录'}).click();
  await b.waitForURL(url=>url.pathname==='/notes');
  await get(guest,'/public/posts/'+bId+'?category=life',404);
  if(!legacy){
    await read(guest,article(true,bId));
    await guest.locator('.nt-empty').filter({hasText:'暂未公开'}).waitFor();
    assert.equal(await guest.locator('.nt-reader').count(),0);
  }
  await openDraft(b,true,'仅草稿修订',second);
  passed();

  stage='offline changes conflict with a V2 revision, both copies retain their images';
  await openDraft(b,true,'手机续写',text);
  await b.context().setOffline(true);
  await b.waitForFunction(()=>!navigator.onLine);
  await b.locator('.notes-title-input').fill('离线改稿');
  await save(b,'离线改稿');
  await openDraft(a,false,'手机续写',text);
  await a.locator('.notes-title-input').fill('另一台设备');
  await save(a,'另一台设备');
  assert.equal(await serverCopy(a,'另一台设备',1),aId);
  await b.context().setOffline(false);
  await b.waitForFunction(()=>navigator.onLine);
  const fork='离线改稿（冲突副本）';
  assert.notEqual(await serverCopy(b,fork,1),aId);
  await openDraft(a,false,fork,text);
  await openDraft(b,true,'另一台设备',text);
  assert.equal((await get(guest,'/public/posts')).posts.length,0);
  passed();

  stage='guest cannot compose outside messages, even using a direct editor link';
  for(const modern of editions){
    for(const category of ['life','games','anime','study','reflections']){
      await read(guest,desk(modern,'new?category='+category));
      await guest.getByRole('heading',{name:'这个板块仅供站主写作'}).waitFor();
      assert.equal(await guest.locator('.notes-title-input').count(),0);
    }
    await guest.getByRole('link',{name:'给我留言',exact:true}).first().click();
    await guest.locator('.notes-title-input').waitFor();
    assert.deepEqual(await guest.locator('.notes-category-select option').evaluateAll(opts=>opts.map(o=>o.value)),['messages']);
  }
  passed();
  stage='unpaired guest owns a message across both editions, another visitor cannot edit it';
  const visitor=await isolated(browser,origin);
  await write(guest,false,'访客留言',text,'messages');
  const guestId=await publish(guest,1,'messages');
  await verifyPost(visitor,true,guestId,'访客留言',text,'messages');
  if(!legacy)assert.equal(await visitor.locator('.nt-reader .nt-write').count(),0);
  await verifyPost(a,false,guestId,'访客留言',text,'messages');
  await setPin(a,guestId,true,1);
  await rejectPin(guest,guestId,{pinned:false,baseRev:1},403);
  await read(visitor,desk(true,'messages/'+guestId+'/edit'));
  await visitor.locator(legacy?'.notes-state-heading':'.composer-state h1').filter({hasText:'发表时的浏览器'}).waitFor();
  assert.equal(await visitor.locator('.notes-title-input').count(),0);
  await read(guest,desk(true,'messages/'+guestId+'/edit'));
  await imageReady(guest,'.notes-editor__content');
  await guest.locator('.notes-title-input').fill('原浏览器更新');
  assert.equal(await publish(guest,2,'messages'),guestId);
  assert.equal((await get(visitor,'/public/posts/'+guestId)).post.pinnedAt,null);
  await verifyPost(visitor,false,guestId,'原浏览器更新',text,'messages');
  await get(guest,'/notes',401);
  passed();

  stage='guest edit removes pin, contributor cannot pin or delete using either edition or the original edit key';
  await verifyPost(guest,false,guestId,'原浏览器更新',text,'messages');
  await guest.locator('.notes-article-actions a').waitFor();
  assert.equal(await guest.locator('.notes-detail-action--danger').count(),0);
  assert.equal(await guest.locator(pinControl).count(),0);
  if(!legacy){
    await verifyPost(guest,true,guestId,'原浏览器更新',text,'messages');
    assert.equal(await guest.locator('.nt-reader .nt-write').count(),1);
    assert.equal(await guest.locator('.nt-delete').count(),0);
    assert.equal(await guest.locator(pinControl).count(),0);
    await read(guest,desk(true,'author'));
    await guest.locator('[data-shelf=published]').click();
    await guest.locator('.author-record-row').filter({hasText:'原浏览器更新'}).waitFor();
    assert.equal(await guest.locator('.desk-actions button').count(),0);
  }
  assert.equal(await guest.evaluate(async ({api,id})=>{
    const editKey=localStorage.getItem('znzskylark:post-edit:'+id);
    if(!editKey)return -1;
    return (await fetch(api+'/public/posts/'+id+'/delete',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({editKey,baseRev:2})})).status;
  },{api,id:guestId}),403);
  assert.equal((await get(visitor,'/public/posts/'+guestId)).canDelete,false);
  passed();

  if(!legacy){
    stage='Nocturne desk pins the older post last, both journal lists and the reader follow pin order';
    await write(b,true,'测试公开稿','A paired browser');
    const item=await publish(b,1);
    await setPin(b,item,true,1);
    await read(a,desk(true,'author'));
    await a.locator('[data-shelf=drafts]').waitFor();
    assert.equal(await a.locator('.desk-pin').count(),0);
    await a.locator('[data-shelf=published]').click();
    const records=a.locator('.author-record-row');
    const older=records.filter({hasText:'原浏览器更新'});
    await records.filter({hasText:'测试公开稿'}).locator('.desk-pinned').waitFor();
    await setPin(a,guestId,true,2,older);
    await records.first().getByText('原浏览器更新',{exact:true}).waitFor();
    assert.equal(await a.locator('.desk-pinned').count(),2);
    for(const next of editions){
      await read(visitor,journal(next));
      await visitor.getByText('测试公开稿',{exact:true}).first().waitFor();
      await checkPins(visitor,next,['原浏览器更新','测试公开稿']);
    }
    await visitor.locator('.nt-row').first().click();
    await visitor.locator('.nt-reader .nt-foot button').filter({hasText:/下一篇.*测试公开稿/}).click();
    await visitor.locator('.nt-reader h2').filter({hasText:'测试公开稿'}).waitFor();
    await setPin(a,guestId,false,2,older);
    assert.equal(await a.locator('.desk-pinned').count(),1);
    assert.equal((await get(visitor,'/public/posts/'+guestId)).post.pinnedAt,null);
    passed();

    stage='mobile owner can cancel and delete a pinned post from the reader, leaving a private copy and no bookmark';
    await b.locator('.nt-delete').waitFor();
    await b.locator('.nt-pin').first().click();
    await b.locator('.nt-marked').first().waitFor();
    assert(await b.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    await b.screenshot({path:path.join(scratch,'reader-mobile.png')});
    b.cancelNext=true;
    await b.locator('.nt-delete').click();
    assert.equal((await get(visitor,'/public/posts/'+item)).post.rev,1);
    await b.locator('.nt-delete').click();
    await b.locator('.nt-page > .nt-status').filter({hasText:'私稿已保留'}).waitFor();
    assert.equal(await b.locator('.nt-resume').count(),0);
    await get(visitor,'/public/posts/'+item,404);
    await openDraft(b,true,'测试公开稿','A paired browser');
    passed();
  }

  stage='paired owner deletion retains the draft, JSON export restores text and photo into a clean V2 browser';
  const next=await a.evaluate(async url=>(await (await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})).json()).code,api+'/codes');
  await pair(guest,true,next);
  await serverCopy(guest,'原浏览器更新',1);
  if(legacy){
    await read(guest,article(false,guestId,'messages'));
    await guest.getByRole('button',{name:'删除公开记录'}).click();
    await guest.waitForURL(url=>url.pathname==='/notes');
  }else{
    await read(guest,desk(true,'author'));
    await guest.locator('[data-shelf=published]').click();
    await guest.locator('.author-record-row').filter({hasText:'原浏览器更新'}).getByRole('button',{name:'删除公开记录'}).click();
    await guest.locator('.desk-feedback').filter({hasText:'私稿已保留'}).waitFor();
  }
  await get(visitor,'/public/posts/'+guestId+'?category=messages',404);
  await openDraft(guest,true,'原浏览器更新',text);
  await read(guest,desk(true,'author'));
  if(!legacy)await guest.locator('.workspace-backup-tools > summary').click();
  const [download]=await Promise.all([guest.waitForEvent('download'),guest.locator('.author-backup-controls').getByRole('button',{name:'导出',exact:true}).click()]);
  const backup=fs.readFileSync(await download.path());
  await download.delete();
  const parsed=JSON.parse(backup);
  assert.equal(parsed.assets.filter(item=>item.noteId===guestId).length,1);
  const saved=parsed.notes.find(note=>note.id===guestId);
  assert(saved?.isDraft&&!saved.publicPost&&!saved.publication);
  await read(visitor,desk(false,'author'));
  await visitor.locator('.author-backup-controls input[type=file]').setInputFiles({name:'restore.json',mimeType:'application/json',buffer:backup});
  await visitor.locator('.author-record-title').filter({hasText:'原浏览器更新'}).waitFor();
  await openDraft(visitor,false,'原浏览器更新',text);
  await get(visitor,'/notes',401);
  assert.equal((await get(visitor,'/public/posts')).posts.length,0);
  passed();
  if(!legacy){
    stage='paired owner moderates another visitor’s entry without a local copy and preserves the embedded image';
    await write(visitor,false,'来访者的图文记录','Hello from a visitor','messages');
    const item=await publish(visitor,1,'messages');
    await verifyPost(a,true,item,'来访者的图文记录','Hello from a visitor','messages');
    await a.locator('.nt-delete').waitFor();
    assert.equal(await a.locator('.nt-reader .nt-write').count(),1);
    await a.screenshot({path:path.join(scratch,'reader-desktop.png')});
    await a.locator('.nt-delete').click();
    await a.locator('.nt-page > .nt-status').filter({hasText:'私稿已保留'}).waitFor();
    await get(visitor,'/public/posts/'+item,404);
    const {payload}=await get(b,'/notes/'+item);
    assert(payload.note.isDraft&&!payload.note.publicPost&&!payload.note.publication);
    assert(JSON.stringify(payload.note.content).includes('data:image/png;base64,'));
    // This device is already in the editor. A hash-only navigation need not
    // restart its 30-second polling loop, so trigger the real sync control.
    await read(b,desk(true,'author'));
    if(!await sync.isVisible())await b.locator('.workspace-private-tools > summary').first().click();
    await sync.click();
    await b.locator('.author-record-title').filter({hasText:'来访者的图文记录'}).waitFor();
    await openDraft(b,true,'来访者的图文记录','Hello from a visitor');
    passed();
  }
  stage='pinned reflection stays out of ordinary journals, both introductions match and no reflection loads before consent';
  const title='合成手记 · 隔离检查',body='单独确认后才能看到这段测试文字';
  await write(b,true,title,body,'reflections');
  const reflection=await publish(b,1,'reflections');
  const pinnedAt=await setPin(b,reflection,true,1);
  const special=await get(a,'/public/posts?category=reflections');
  assert.equal(special.posts.find(post=>post.id===reflection)?.pinnedAt,pinnedAt);
  assert.deepEqual(special.seedPins,{});
  const introduction=await reflectionGate(visitor,false,reflection,title,body);
  if(!legacy){
    const modern=await reflectionGate(visitor,true,reflection,title,body);
    assert.deepEqual(modern,introduction);
  }
  passed();
  assert.deepEqual(errors,[]);
}
async function main(){
  assert.equal(hash(fs.readFileSync(path.join(overlay,'index.html'))),info.files['index.html']);
  assert(fs.existsSync(path.join(backend,'server.py')));
  assert(fs.existsSync(path.join(overlay,'index.html')),'Build the updated legacy UI overlay before testing');
  if(!legacy)assert(fs.existsSync(path.join(current,'desk.html')),'Build Nocturne first');
  const tested=testedFiles();
  fs.mkdirSync(scratch,{recursive:true});
  assert.equal(fs.realpathSync.native(scratch),scratch);
  const bytes=fs.readdirSync(scratch,{recursive:true,withFileTypes:true}).filter(e=>e.isFile()).reduce((n,e)=>n+fs.statSync(path.join(e.parentPath,e.name)).size,0);
  assert(bytes<16*2**20,'Check fixture storage before retrying');
  process.env.TMP=process.env.TEMP=process.env.TMPDIR=scratch;
  const win=process.platform==='win32';
  const child=spawn(win?'py':'python3',[...(win?['-3']:[]),'-B','-u',path.join(__dirname,'sync-fixture21.py'),backend],{windowsHide:true,stdio:['pipe','pipe','inherit']});
  const done=once(child,'exit');
  const lines=createInterface({input:child.stdout});
  let browser;
  try{
    const [settings]=await Promise.race([once(lines,'line'),done.then(()=>{throw Error('The fixture did not start')})]);
    browser=await dep('playwright').chromium.launch({channel:'chrome',args:['--disk-cache-size=4194304','--media-cache-size=1048576','--mute-audio']});
    await run(browser,JSON.parse(settings));
  }finally{
    await browser?.close();
    child.stdin.end('\n');lines.close();
    assert.equal((await done)[0],0);
  }
  assert.deepEqual(testedFiles(),tested,'Build changed during tests. Re-run this check.');
  const service=Object.fromEntries(['server.py','public_posts.py'].map(file=>[file,hash(fs.readFileSync(path.join(backend,file)))]));
  const v2=Object.fromEntries(fs.readdirSync(overlay,{recursive:true}).filter(f=>fs.statSync(path.join(overlay,f)).isFile())
    .map(f=>[f.replaceAll('\\','/'),hash(fs.readFileSync(path.join(overlay,f)))]));
  const report={mode:legacy?'legacy-only':'new-and-legacy',tested,service,v2,checks,errors,finished:new Date().toISOString()};
  fs.writeFileSync(path.join(scratch,legacy?'legacy.json':'sync.json'),JSON.stringify(report,null,2)+'\n');
  console.log(report.mode,checks.length,'checks, no live traffic');
}
main().catch(e=>{console.error(stage,e.stack?.slice(0,680));process.exitCode=1});
