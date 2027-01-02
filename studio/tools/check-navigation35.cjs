// Run against the isolated public preview after npm run dev.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {dep}=require('./package14.cjs');
const {stage}=require('./writer21.cjs');
const name=process.argv[2]||'navigation';
assert.match(name,/^[a-z0-9-]+$/i);
const base='http://127.0.0.1:'+Number(process.env.HUI_TEST_PORT||4173)+'/';
const out=path.join(stage,'qa',name);
fs.mkdirSync(out,{recursive:true});
const checks=[],errors=[];
async function test(browser,width,height,en){
  const phone=width<600,id=width+'-'+(en?'en':'zh');
  const page=await browser.newPage({viewport:{width,height},isMobile:phone,hasTouch:phone,
    reducedMotion:en?'no-preference':'reduce',serviceWorkers:'block'});
  page.setDefaultTimeout(15000);
  page.on('pageerror',e=>errors.push([id,e.stack?.slice(0,600)||e.message]));
  page.on('response',res=>{if(res.status()>=400)errors.push([id,res.status(),new URL(res.url()).pathname])});
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(['blob:','data:'].includes(url.protocol)||url.origin===new URL(base).origin)return route.continue();
    errors.push([id,'External request blocked']);return route.abort();
  });
  const $=selector=>page.locator(selector);
  const click=el=>phone?el.tap():el.click();
  const view=key=>$('[data-view="'+key+'"]');
  const top=key=>view(key).evaluate(el=>el.scrollTop);
  const focus=el=>el.evaluate(b=>b===document.activeElement);
  const center=el=>el.evaluate(b=>b.scrollIntoView({block:'center',behavior:'instant'}));
  const check=(label,pass,actual)=>{
    checks.push({id,label,pass,actual});
    if(!pass)console.error(id,label,actual);
  };
  async function ready(key){
    await page.waitForFunction(k=>document.body?.dataset.page===k&&window.revealProgress===1,key);
    await view(key).evaluate(async el=>{
      await document.fonts.ready;
      await Promise.all(el.getAnimations().map(a=>a.finished.catch(()=>{})));
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    });
  }
  async function go(key){
    await page.goto(base+(en?'?lang=en':'')+'#'+key);
    await ready(key);
  }
  const visit=async (key,back=true)=>{
    if(back)await page.goBack();else await page.goForward();
    await ready(key);
  };
  const at=async (label,key,expected,el)=>{
    const y=await top(key),focused=!el||await focus(el);
    check(label,Math.abs(expected-y)<=1&&focused,{expected,y,focused});
  };
  const cv=slug=>$('[data-resume-work="'+slug+'"]');
  const nav=key=>$('.bar [data-go="'+key+'"]');
  try{
    await go('resume');
    const first=cv('character'),second=cv('workbench');
    await center(first);
    const y1=await top('resume');
    assert(y1>100);
    await click(first);await ready('detail');
    await view('detail').evaluate(el=>el.scrollTop=el.scrollHeight);
    const yDetail=await top('detail');
    await visit('resume');
    await at('return to MyTalkingAvatar','resume',y1,first);
    if(phone&&await top('resume')>100)await page.screenshot({path:path.join(out,id+'-return.jpg'),quality:88});
    await visit('detail',false);
    await at('forward into project','detail',yDetail);
    await click(nav('resume'));await ready('resume');
    await at('new CV starts at top','resume',0);
    await center(second);
    const y2=await top('resume');
    assert(y2>y1+100);
    await click(second);await ready('detail');
    await visit('resume');
    await at('second CV entry','resume',y2,second);
    await visit('detail');await visit('resume');
    await at('first CV entry stays independent','resume',y1,first);
    await go('work');
    const last=$('.index [data-project]').last();
    await center(last);
    const workTop=await top('work');
    await click(last);await ready('detail');await visit('work');
    await at('return to last work','work',workTop,last);
    await go('bio');
    const trigger=$('.story-copy [data-liner]');
    await center(trigger);
    const bioTop=await top('bio');
    await click(trigger);await $('dialog.liner[open]').waitFor();
    await page.keyboard.press('ArrowRight');
    await page.goBack();await $('dialog.liner[open]').waitFor({state:'hidden'});
    await at('favorites dismissal','bio',bioTop,trigger);
    await page.goForward();await $('dialog.liner[open][data-leaf="1"]').waitFor();
    check('favorites page restored',await page.evaluate(()=>history.state.collection.leaf===1));
    await page.keyboard.press('Escape');await page.waitForURL(u=>u.hash==='#bio');
    await click($('.story-copy [data-chapter="1"]'));
    const readCV=$('.story-copy .more[data-go=resume]');
    await readCV.evaluate(async el=>{
      await Promise.all(el.closest('.words').getAnimations().map(a=>a.finished));
      await document.fonts.ready;
    });
    await center(readCV);
    const educationTop=await top('bio');
    await click(readCV);await ready('resume');await visit('bio');
    await at('return to education link','bio',educationTop,readCV);
    await center(trigger);
    const footerTop=await top('bio');
    await click(trigger);await $('dialog.liner[open]').waitFor();
    await page.keyboard.press('ArrowRight');
    await click($('.in-body:not([inert]) .in-action'));await ready('detail');
    await page.goBack();await $('dialog.liner[open][data-leaf="1"]').waitFor();
    await page.keyboard.press('Escape');await page.waitForURL(u=>u.hash==='#bio/2');
    await ready('bio');
    await at('project to favorites to education','bio',footerTop,trigger);
    await click(nav('notes'));await ready('notes');
    await $('.nt-search').fill('preview-only');
    await click(nav('resume'));await ready('resume');
    await visit('notes');
    check('journal owns its query',await $('.nt-search').inputValue()==='preview-only');
    await go('sound');
    const song=i=>$('.queue [data-song="'+i+'"]');
    await song(0).focus();
    await page.keyboard.press('ArrowRight');
    await page.waitForFunction(()=>skylarkAudio.index===1&&skylarkAudio.time>0);
    check('arrow moves playlist focus',await focus(song(1)));
    await page.keyboard.press('Enter');
    const playback=await page.evaluate(()=>[skylarkAudio.index,skylarkAudio.playing]);
    check('Enter pauses the selected song',playback[0]===1&&!playback[1],playback);
    await page.evaluate(()=>skylarkAudio.pause());
    await $('[data-volume]').focus();await page.keyboard.press('ArrowRight');
    check('volume uses native arrow',await page.evaluate(()=>skylarkAudio.volume===.46&&document.activeElement.matches('[data-volume]')));
    await $('[data-seek]').focus();await page.keyboard.press('ArrowRight');
    check('seek uses native arrow',await page.evaluate(()=>skylarkAudio.index===1&&skylarkAudio.time>0&&document.activeElement.matches('[data-seek]')));
    await click($('[data-listen]'));await page.waitForFunction(()=>skylarkAudio.playing&&skylarkAudio.time>0.6);
    const soundTop=await top('sound');
    await click(nav('work'));await ready('work');await visit('sound');
    await at('return to music','sound',soundTop);
    check('music continues while navigating',await page.evaluate(()=>skylarkAudio.index===1&&skylarkAudio.playing&&skylarkAudio.time>0.6));
    await page.evaluate(()=>skylarkAudio.pause());
    await click(nav('resume'));await ready('resume');
    await center(second);
    const before=(await second.boundingBox()).y;
    await click($('.bar [data-language]'));
    await page.waitForFunction(lang=>document.documentElement.lang===lang,en?'zh-CN':'en');
    await ready('resume');
    const after=(await second.boundingBox()).y;
    check('same CV project across languages',Math.abs(before-after)<3,{before,after});
    check('language handoff keeps music state',await page.evaluate(()=>skylarkAudio.index===1&&skylarkAudio.volume===.46&&!skylarkAudio.playing&&skylarkAudio.time>0.5));
    if(Math.abs(before-after)<3)await page.screenshot({path:path.join(out,id+'-switch.jpg'),quality:88});
  }catch(e){errors.push([id,e.message.slice(0,400)])}
  finally{await page.close()}
}
(async()=>{
  const browser=await dep('playwright').chromium.launch({channel:'chrome',args:['--mute-audio','--disk-cache-size=1048576']});
  try{
    // The local preview limits simultaneous requests. Visit one viewport at a time.
    for(const en of [false,true]){
      await test(browser,390,844,en);
      await test(browser,1440,900,en);
    }
    const passed=checks.filter(c=>c.pass).length;
    fs.writeFileSync(path.join(out,'results.json'),JSON.stringify({version:browser.version(),checks,errors},null,2)+'\n');
    console.log(name,passed+'/'+checks.length,errors);
    if(errors.length||checks.length!==76||passed!==checks.length)process.exitCode=1;
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
