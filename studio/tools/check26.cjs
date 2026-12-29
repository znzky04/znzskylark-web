// Browser checks of the combined static release. All reads stay on loopback.
// Real writing and permissions run separately in check-sync21.cjs.
'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {root,dep,hash}=require('./package14.cjs');
const {stage:work}=require('./writer21.cjs'),meta=JSON.parse(fs.readFileSync(path.join(work,'candidate.json')));
const site=path.join(work,meta.directory,'www'),prefix=meta.prefix;
const output=path.join(work,meta.directory,'qa');
const types={...require('./mime.cjs').types,mp3:'audio/mpeg',ogg:'audio/ogg',webmanifest:'application/manifest+json',ttf:'font/ttf',png:'image/png',jpg:'image/jpeg'};
const server=http.createServer((req,res)=>{
  const u=new URL(req.url,'http://localhost'),p=u.pathname;
  const json=data=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(data))};
  if(req.method!=='GET'){res.writeHead(405);return res.end()}
  if(p==='/api/private-notes/session')return json({paired:false});
  if(p==='/api/private-notes/public/posts')return json({posts:[],nextCursor:null});
  let key=p.slice(1);
  if(p.startsWith('/assets/')&&p.endsWith('/'))key+='index.html';
  if(!key||/^\/(?:notes|projects|worlds|explore)(?:\/|$)/.test(p))key='index.html';
  if(!Object.hasOwn(meta.files,key)){res.writeHead(404);return res.end()}
  const bytes=fs.readFileSync(path.join(site,key));
  res.setHeader('Content-Type',types[path.extname(key).slice(1)]||'application/octet-stream');
  res.setHeader('Cache-Control','no-store');res.end(bytes);
});
let browser,origin;
const errors=[],checks=[],layouts=[];
async function run(width,height){
  const phone=width<600;
  const ctx=await browser.newContext({viewport:{width,height},isMobile:phone,hasTouch:phone,reducedMotion:'reduce',serviceWorkers:'block'});
  await ctx.route('**/*',route=>{
    const req=route.request(),url=new URL(req.url());
    if(['data:','blob:'].includes(url.protocol))return route.continue();
    if(url.origin===origin&&req.method()==='GET')return route.continue();
    errors.push('blocked '+req.method()+' '+url.pathname);return route.abort();
  });
  ctx.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+new URL(r.url()).pathname)});
  let step='initial';
  ctx.on('page',p=>{
    p.on('pageerror',e=>errors.push(step+' '+e.name));
    p.on('console',e=>{if(e.type()==='error')errors.push(step+' console error')});
    p.setDefaultTimeout(11000);
  });
  const p=await ctx.newPage(),one=s=>p.locator(s).first();
  async function check(label,selector,shot){
    step=label;
    await one(selector).waitFor();
    await p.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
    const state=await p.evaluate(()=>{
      const text=document.body.innerText;
      return {title:document.title,links:document.querySelectorAll('a[href*="articleTrans"],a[href*=".pdf" i]').length,
        stale:/65\s*项|贡献待复核|remain unverified|136\/1500|页面未找到|这里还没有故事/i.test(text+document.title),
        overflow:document.documentElement.scrollWidth-innerWidth,
        clipped:[...document.querySelectorAll('.narrative p,.case-copy h2,.x-comment,.desk-heading h1,.nt-tools a,.studio-case__hero h1,.studio-case__snapshot dd,.cv-main h4')].filter(el=>el.clientWidth>0&&el.scrollWidth>el.clientWidth+3).map(el=>el.tagName)};
    });
    assert(!state.links&&!state.stale,label+' contains a private link or stale claim');
    if(state.overflow>2||state.clipped.length)layouts.push({width,label,overflow:state.overflow,clipped:state.clipped});
    if(shot)await p.screenshot({path:path.join(output,width+'-'+shot+'.jpg'),quality:82,animations:'disabled'});
    checks.push([width,label]);
  }
  async function contacts(selector,amount){
    const {approved}=require('./contact27.cjs');
    const block=p.locator(selector).first();
    const data=await block.evaluate(el=>({
      mail:[...el.querySelectorAll('a[href^="mailto:"]')].map(link=>link.href.slice(7)),
      tel:[...el.querySelectorAll('a[href^="tel:+86"]')].map(link=>link.href.slice(7)),
      wx:el.querySelector('[data-wechat],.contact-wechat')?.textContent.trim().split(' ').pop()
    }));
    assert.equal(new Set(data.mail).size,amount);
    assert.equal(data.tel.length,1);
    assert(data.wx&&[...data.mail,...data.tel,data.wx].every(approved),'Unapproved or missing contact');
    await block.locator('a[href^="tel:"]').first().waitFor();
    checks.push([width,selector+' public contact']);
  }
  async function go(url,selector,shot,refresh=false){
    step=url;await p.goto(origin+url,{waitUntil:'domcontentloaded'});
    await check(url,selector,shot);
    if(refresh){await p.reload({waitUntil:'domcontentloaded'});await check(url+' refresh',selector)}
  }
  const list='[data-view=work]:visible [data-project="5"]',details='.case-copy .narrative h3';
  try{
    await go('/','#hui-pet[data-ready]','home');
    assert.equal(new URL(p.url()).pathname,prefix);
    for(const slug of ['character','storm','dialogue','surf','skylark','panelroam']){
      for(const lang of ['','?lang=en'])await go('/'+lang+'#work/'+slug+'/1',details);
    }
    await go('/#sound','.player');
    await go('/#projects',list);
    await go('/projects',list,'projects',true);
    assert.equal(new URL(p.url()).hash,'#work');
    await one(list).click();await check('GameTrace',details,'trace');
    assert((await one('.case-copy h2').innerText()).includes('GameTrace'));
    await one('[data-exhibit="5"]').click();await check('ledger','.x-options button');
    for(const [i,balance] of [[1,'1,200'],[2,'1,100']]){
      await p.locator('.x-options button').nth(i).click();
      assert((await one('.x-figure').innerText()).includes(balance));
      await check('ledger '+i,'.x-figure',i===2?'ledger':null);
    }
    await p.keyboard.press('Escape');
    for(const slug of ['gametrace','workbench']){
      for(const en of [false,true]){
        await go('/'+(en?'?lang=en':'')+'#work/'+slug+'/1',details);
        assert.equal(await one('html').getAttribute('lang'),en?'en':'zh-CN');
        for(const j of [1,2]){
          await p.locator('.case-copy [data-part]').nth(j).click();
          await p.waitForURL(u=>u.hash==='#work/'+slug+'/'+(j+1));
          await check(slug+' '+j+' '+en,details,j===2?slug+(en?'-en':'-zh'):null);
          const copy=await one('.narrative').innerText();
          for(const n of slug==='workbench'?(j===2?['21','367','6/6']:[]):j===1?['1,200','1,100']:['1,100'])assert(copy.includes(n),slug+' '+n);
        }
        if(slug==='workbench')assert.equal(await one('.credits a').getAttribute('href'),'https://github.com/znzky04/comfy-workbench');
      }
    }
    for(const en of [false,true]){
      await go('/'+(en?'?lang=en':'')+'#bio','.bio-contact',en?'bio-en':'bio-zh');
      await contacts('.bio-contact',1);
      await p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async value=>{window.checkedClipboard=value}}}));
      await one('.bio-contact [data-wechat]').click();
      assert(require('./contact27.cjs').approved(await p.evaluate(()=>window.checkedClipboard)));
      await go('/'+(en?'?lang=en':'')+'#resume','.cv-main',en?'cv-en':'cv-zh');
      await contacts('.cv-heading address',1);
      assert.match(await one('.cv-main').innerText(),/CelFrame/);
      assert.equal(await p.locator('.cv-sheet [data-resume-work]').count(),7);
      assert.equal(await p.locator('.cv-main .cv-case').count(),7);
      const cv=await one('.cv-main').innerText();
      for(const label of ['MyTalkingAvatar','2026.05','Dify','MCP','2.35','167','SURF 2025','Persona Storm','Skylark','VoiceLetters','VoxCPM2','Windows','16',en?'Suzhou Baizhitong':'苏州百智通'])assert(cv.includes(label),label);
      assert(!/GameTrace|24\.86|2026\.04/.test(cv));
      if(!phone){
        const pdf=await p.pdf({format:'A4',preferCSSPageSize:true,path:path.join(output,'resume-'+(en?'en':'zh')+'.pdf')});
        const pages=pdf.toString('latin1').match(/\/Type\s*\/Page\b/g);
        assert.equal(pages?.length,1,'Check printable CV pagination');
        checks.push([width,en?'single-page English CV':'single-page Chinese CV']);
      }
      for(const label of ['GPA 3.5/4.0','IELTS 7.0','FastAPI','SQLAlchemy','librosa','OVRLipSync','Git'])assert((await one('.cv-side').innerText()).includes(label),label);
      for(const label of [en?'Hui · VoiceLetters':'惠 · 唱片背面','0.16','Qwen3.5-9B','21','DeepSeek'])assert(cv.includes(label),label);
      assert.equal(await p.locator('.cv-sheet').count(),1);
      assert.equal(await p.locator('.cv-rail [data-print-resume]').count(),1);
      assert.equal(await p.locator('.cv-rail a,.cv-rail nav').count(),0);
      assert.equal(await one('.cv-rail span').innerText(),en?'One-page résumé':'一页简历');
      const overflow=await p.locator('.cv-wrap,.cv-rail,.cv-sheet,.cv-columns,.cv-case,.cv-heading').evaluateAll(els=>els.some(e=>e.scrollWidth>e.clientWidth+2));
      assert(!overflow,'Overflow in résumé');
      await one('[data-resume-work=workbench]').click();
      await check('CV to CelFrame',details);
      assert.equal(await one('.case-copy h2').textContent(),'CelFrame');
    }
    await go('/#work/workbench/2',details);
    await one('.bar [data-language]').click();
    await p.waitForFunction(()=>document.documentElement.lang==='en');
    await check('English language switch',details);
    assert.equal(new URL(p.url()).hash,'#work/workbench/2');
    await go('/projects/?lang=en',list);assert.equal(await one('html').getAttribute('lang'),'en');
    await go('/projects/comfyui-agent-studio','.studio-case__hero','legacy-case',true);
    await one('a[href="#studio-evidence"]').click();
    await one('#studio-evidence').scrollIntoViewIfNeeded();
    await check('current validation data','#studio-evidence');
    assert.match(await one('.studio-case__evidence-copy').innerText(),/2\.1 RC1/);
    assert.match(await one('.studio-case__snapshot').innerText(),/367/);
    await one('.studio-case__back').click();await check('case to current',details);
    assert(new URL(p.url()).hash==='#work/workbench/1');
    await go('/notes','.journal-index','legacy-notes',true);
    await contacts('.syn-footer',1);
    await one('.syn-header nav a[href="/#work"]').click();await check('notes to current work',list);
    await go('/notes','.journal-index');
    await one('.syn-header nav a[href="/#bio"]').click();await check('notes to current bio','[data-view=bio]:visible');
    await go('/notes/author','.author-records','legacy-desk',true);
    assert.equal(await p.locator('input[type=password]').count(),0);
    await one('.workspace-private-tools summary').click();await one('input[name=pairCode]').waitFor();
    for(const cat of ['life','study','games','anime'])await go('/notes/'+cat+'/welcome','.notes-article-heading h1');
    await go('/notes/reflections','.reflection-choices button');
    await go('/#notes/reflections','.nt-gate .nt-primary');
    await go('/#notes','.nt-head .nt-write','notes');
    const [legacyPage]=await Promise.all([ctx.waitForEvent('page'),one('.nt-foot .nt-external').click()]);
    await legacyPage.locator('.journal-index').waitFor();
    assert.equal(new URL(legacyPage.url()).origin,origin); await legacyPage.close();
    await one('.nt-head .nt-write').click();await check('anonymous desk','.desk .author-records','desk');
    assert.equal(await p.locator('.desk-actions button').count(),0);
    await one('.workspace-private-tools summary').click();await check('owner pairing','.workspace-private-tools input','pair');
    await go('/?lang=en#notes/author','.desk .author-records','desk-en',true);
    await one('.workspace-private-tools summary').click();await check('owner pairing EN','.workspace-private-tools input','pair-en');
    await go('/#notes/new?category=messages','.notes-editor__content','editor');
    assert.equal(await one('.notes-category-select').inputValue(),'messages');
    for(const modern of [false,true]){
      const base=modern?'/#notes':'/notes';
      await go(base+'/new?category=life',modern?'.composer-state h1':'.notes-state-heading',null,true);
      assert.equal(await p.locator('.notes-title-input').count(),0);
      await go(base+'/new?category=messages','.notes-title-input',null,true);
      assert.equal(await p.locator('.notes-category-select option').count(),1);
      assert.equal(await one('.notes-category-select').inputValue(),'messages');
      await go(base+'/author','.author-records');
      assert.equal(await p.locator('a[href$="/notes/new"],a[href*="category=reflections"]').count(),0);
    }
    for(const id of meta.previous){
      const base='/assets/nocturne-'+id+'/';
      await go(base+'?lang=en#work/gametrace/2',details);
      assert.equal(new URL(p.url()).pathname,prefix);assert.equal(new URL(p.url()).hash,'#work/gametrace/2');
      await go(base+'casting.html','#art');
      assert.equal(new URL(p.url()).pathname,prefix+'casting.html');
      await go(base+'desk.html#/notes/author','.desk .author-records');
      assert.equal(new URL(p.url()).pathname,prefix+'desk.html');
    }
    for(const url of ['/?legacy=1','/worlds/original','/worlds/radio','/worlds/atlas','/worlds/fusion','/worlds/ideas','/explore/pulse','/explore/flux','/explore/marks','/explore/prism','/notes/life','/notes/study','/notes/anime','/notes/games','/notes/messages']){
      await go(url,url.startsWith('/notes')?'.journal-index':'#root h1, #root main');
    }
    await go('/notes','.journal-index');
    await p.getByRole('button',{name:/召唤惠/}).first().click();
    const guide=p.getByRole('button',{name:/搜站内/});
    if(!await guide.isVisible())await one('[aria-label="和惠说话"]').click();
    await guide.click();await p.getByRole('button',{name:'怎么联系作者？'}).click();
    await check('pet public message','.hui-guide__results a','guide');
    assert.equal(await one('.hui-guide__results a').getAttribute('href'),'/notes/new?category=messages');
    await one('.hui-guide__results a').click();await check('public message','.notes-editor__content');
    await p.emulateMedia({reducedMotion:'no-preference'});
    await p.goto(origin+'/?splash=1',{waitUntil:'domcontentloaded'});
    await one('#noc-splash').waitFor();
    await p.keyboard.press('Escape');
    await one('#noc-splash').waitFor({state:'detached'});
    await check('splash, skip to home','#hui-pet[data-ready]');
    await p.goto(origin+'/?splash=1#work',{waitUntil:'domcontentloaded'});
    await check('direct work with splash flag',list);
    assert.equal(await p.locator('#noc-splash').count(),0);
    console.log(width,'passed',checks.filter(r=>r[0]===width).length);
  }catch(e){
    console.error(width,step,e.message.slice(0,380));
    await p.screenshot({path:path.join(output,width+'-failure.jpg')}).catch(()=>{});
    process.exitCode=1;
  }finally{await ctx.close()}
}
(async()=>{
  fs.mkdirSync(output,{recursive:true});
  for(const [name,h] of Object.entries(meta.files))assert.equal(hash(fs.readFileSync(path.join(site,name))),h,name);
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  origin='http://127.0.0.1:'+server.address().port;
  for(const stale of ['assets/site-BAX8ZUxv.js','assets/index-5cIrGM-f.js','assets/nocturne-711b2ef01cae/catalogue.js']){
    assert.equal((await fetch(origin+'/'+stale)).status,404,'Old bundle is still public');
  }
  browser=await dep('playwright').chromium.launch({channel:'chrome',args:['--mute-audio']});
  await Promise.all([run(1440,900),run(390,844)]);
  const result={checks,layouts,errors,version:browser.version(),directory:meta.directory};
  fs.writeFileSync(path.join(output,'report.json'),JSON.stringify(result,null,2));
  console.log('checks',checks.length,'layouts',layouts.slice(0,5),'errors',errors.slice(0,6));
  if(errors.length||layouts.length)process.exitCode=1;
})().catch(e=>{console.error(e.message);process.exitCode=1}).finally(async()=>{await browser?.close();server.close()});
