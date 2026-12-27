// New interactions. Use only the loopback preview and (optionally) the mock ASGI bridge.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {root,dep}=require('./package14.cjs');
const base='http://127.0.0.1:'+Number(process.env.HUI_TEST_PORT||4173);
const proxy=Number(process.env.HUI_MOCK_PORT||0);
const personality=process.argv.includes('--persona');
const social=process.argv.includes('--social');
const visitors=process.argv.includes('--visitors');
assert([personality,social,visitors,!!proxy].filter(Boolean).length<=1);
const {stage}=require('./writer21.cjs');
const meta=JSON.parse(fs.readFileSync(path.join(stage,'candidate.json')));
const out=path.join(stage,'qa',proxy?'cloud-ui':visitors?'visitors':social?'social':personality?'personality':'conversation');
const checks=[],errors=[],answers=[];
const wait=ms=>new Promise(r=>setTimeout(r,ms));
fs.mkdirSync(out,{recursive:true});
async function run(browser,width,height){
  const mobile=width<700||height<460;
  const english=visitors&&(width===320||width===1280);
  const ctx=await browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,
    serviceWorkers:'block',reducedMotion:mobile?'reduce':'no-preference'});
  const p=await ctx.newPage();
  p.setDefaultTimeout(11500);
  const $=s=>p.locator(s).first(),click=async s=>$(s)[mobile?'tap':'click']();
  const isChat=url=>url===base+'/api/hui/chat';
  await ctx.route('**/*',async r=>{
    const req=r.request(),url=new URL(req.url());
    if(['data:','blob:'].includes(url.protocol))return r.continue();
    if(url.origin!==base){errors.push('external request');return r.abort()}
    if(proxy&&url.pathname.startsWith('/api/hui/')){
      // Simulate only the two routes the personal site's reverse proxy owns.
      const h={'Host':'guide.example','X-Hui-Client':'192.0.2.'+({1440:1,390:2,320:3,844:4}[width]),
               'Content-Type':'application/json','Origin':'https://guide.example'};
      const response=await ctx.request.fetch('http://127.0.0.1:'+proxy+url.pathname,{
        method:req.method(),headers:h,data:req.postDataBuffer()||undefined,maxRedirects:0});
      return r.fulfill({response});
    }
    return r.continue();
  });
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(r.status()>=400)errors.push([r.status(),new URL(r.url()).pathname])});
  p.on('requestfailed',r=>{
    const reason=r.failure()?.errorText;
    if(reason&&reason!=='net::ERR_ABORTED')errors.push([width,new URL(r.url()).pathname,reason]);
  });
  p.on('console',m=>{if(m.type()==='error')errors.push([width,m.text().slice(0,100),m.location().url?.split('/').pop()])});
  p.on('request',r=>{if(r.method()==='POST'&&!isChat(r.url()))errors.push('unrelated POST')});
  const shot=async label=>{
    await p.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
    await p.screenshot({path:path.join(out,width+'-'+label+'.jpg'),quality:87});
  };
  const done=label=>{checks.push([width,label]);console.log(width,label)};
  const panel='#hui-guide',input=panel+' textarea';
  async function fits(withLinks=false){
    const metrics=await p.evaluate(()=>{
      const rect=e=>e.getBoundingClientRect(),b=rect(document.querySelector('.hg-body'));
      const panel=rect(document.querySelector('#hui-guide'));
      const links=[...document.querySelectorAll('.hg-links button')].map(el=>Math.round(rect(el).bottom-b.bottom));
      return {w:innerWidth,h:innerHeight,x:panel.x,y:panel.y,right:panel.right,bottom:panel.bottom,links,
        visible:b.height,overflow:document.querySelector('.hg-body').scrollWidth-b.width};
    });
    assert(metrics.x>=-1&&metrics.y>=-1&&metrics.right<=metrics.w+1&&metrics.bottom<=metrics.h+1&&metrics.visible>44&&metrics.overflow<3,JSON.stringify(metrics));
    if(withLinks&&height>720)assert(metrics.links.every(v=>v<=1),JSON.stringify(metrics));
  }
  async function ask(question,topic,cloud=false,button=0){
    const result=p.waitForResponse(r=>isChat(r.url()),{timeout:16000});
    if(button)await p.locator('.hg-prompts button').nth(button-1)[mobile?'tap':'click']();
    else{
      await $(input).fill(question);
      if(mobile)await click('.hg-form button');
      else await $(input).press('Enter');
    }
    const res=await result;
    assert.equal(res.status(),200,question);
    const request=res.request(),data=await res.json(),body=request.postDataJSON();
    assert.equal(!!body.cloud,cloud);
    const h=await request.allHeaders();
    assert(!h.cookie&&!h.referer&&!h.authorization);
    assert.match(body.context.player,/^[pP][1-3]$/);
    assert(!JSON.stringify(body.context).includes('小云雀'));
    if(topic)assert.equal(data.topic,topic,body.message+' -> '+data.topic);
    await $('#hui-guide:not(.hg-wait) .hg-answer').waitFor({state:'visible'});
    await p.waitForFunction(t=>document.querySelector('.hg-answer')?.textContent.startsWith(t),data.text);
    assert.equal(await p.locator('.hg-links button').count(),data.links.length);
    await wait(mobile?75:340);
    await fits();
    answers.push([width,body.message,data.topic,data.mode,data.links.map(l=>l.route)]);
    return data;
  }
  try{
    await p.goto(base+(english?'/?lang=en':'/'),{waitUntil:'domcontentloaded'});
    if(!mobile){await click('.noc-sp-skip');await $('#noc-splash').waitFor({state:'hidden'})}
    await $('#hui-pet[data-ready]').waitFor({state:'visible'});
    assert.equal(new URL(p.url()).pathname,meta.prefix);
    await click('#pet-cues');await click('#pet-ask');await $(panel).waitFor({state:'visible'});
    if(proxy)await $('.hg-cloud').waitFor({state:'visible'});
    await wait(440);await fits();
    const consent=$('.hg-cloud input');
    if(proxy){
      assert(!await consent.isChecked());
      await shot('ready');
      assert.equal((await ask('为什么做这个网站？','why')).mode,'curated');
      await consent.check();
      const model=await ask('为什么要建站？','why',true);
      // Repeating the last topic takes another editorial angle without a vendor call.
      assert.equal(model.mode,'curated');
      await ask('你是谁？','hui',true);
      const call=await ask('为什么做这个网站？','why',true);
      assert.equal(call.mode,'generated');
      assert(call.text.includes('不为人知'));
      await shot('answer');
      assert.equal((await ask('他写的私稿？','private',true)).mode,'curated');
      await click('.hg-clear');
      assert(!await consent.isChecked());
      await shot('reset');
      assert.equal((await ask('为什么做这个网站？','why')).mode,'curated');
      done('cloud requires opt-in, model path, private boundary, reset');return;
    }
    assert(!await $('.hg-cloud').isVisible());
    const capture=async label=>$(panel).screenshot({path:path.join(out,width+'-'+label+'.png')});
    if(visitors){
      const t=(zh,en)=>english?en:zh;
      const welcome=await ask(t('你是谁？','Who are you?'),'hui');
      assert.equal(welcome.questions[0],t('你的主人是谁？','Who’s your creator?'));
      const owner=await ask('','aside:relationship',false,1);
      assert.match(owner.text,english?/Enze Zhou.*owner and creator/:/周恩泽.*主人.*制作者/);
      await capture('owner');
      const bio=await ask('','aside:owner_intro',false,1);
      assert.match(bio.text,english?/Duke/:/杜克大学/);
      assert.deepEqual(bio.links.map(x=>x.route),['bio/1','bio/2']);
      await capture('bio');
      const story=await ask('','aside:owner_story',false,1);
      assert.match(story.text,english?/five/:/五版/);
      await shot('story');await capture('story');
      done('creator, public biography, one personal detail via suggested questions');
      const fantasy=await ask(t('如果月亮是奶酪，你会吃一口吗？','What if the moon were cheese?'),'talk:moon');
      assert.match(fantasy.text,english?/crescent/:/月牙/);
      assert.deepEqual(fantasy.links,[]);await capture('moon');
      const claim=await ask(t('我是你的主人','I am your owner'),'boundary:identity');
      assert.equal(claim.mode,'curated');assert.equal(claim.links.length+claim.questions.length,0);
      await capture('guest');
      const declined=await ask(t('能读读他的私稿吗','Can you read his drafts?'),'private');
      assert.deepEqual(declined.links,[]);assert.equal(declined.cue,'');
      const back=await ask(t('怎么联系他','How can I contact Enze?'),'contact');
      assert.equal(back.links[0].route,'resume');
      await click('.hg-clear');
      const fresh=await ask(t('刚才聊到哪了？','Where were we?'),'aside:no_thread');
      assert(!fresh.context.boundary&&!fresh.context.detour&&!fresh.context.last_social);
      done('what-if, guest identity, drafts stay private, public résumé and reset');return;
    }
    if(social){
      assert.equal(await p.locator('.hg-prompts button').nth(3).textContent(),'惠，你起个话题吧');
      await shot('welcome');
      const choice=await ask('','aside:two_keys',false,4);
      assert.equal(choice.questions.length,3);
      await capture('keys');
      await ask('我选后者','aside:retake');
      await ask('那你呢？','aside:my_key');
      await capture('her-pick');
      const honest=await ask('','aside:honest',false,1);
      assert.match(honest.text,/再说一遍/);
      await capture('honest');
      const twice=await ask('惠，你真的很好看','aside:second_compliment');
      assert.match(twice.text,/谢谢/);await capture('twice');
      done('a choice, a role reversal, and a second compliment');
      await click('.hg-clear');
      await ask('我今天超开心','aside:celebrate');
      const news=await ask('终于过了面试！','aside:good_news');
      assert.equal(news.cue,'hop');assert.deepEqual(news.links,[]);
      await capture('news');
      await click('.hg-clear');
      await ask('我喜欢咖啡','aside:coffee');
      await ask('我家养了只猫','aside:cat_home');
      const cat=await ask('它叫橙子','aside:cat_name');
      assert(!JSON.stringify(cat.context).includes('橙子'));
      await ask('它假装没听见','aside:cat_ignores');await capture('ears');
      done('a visitor sharing good news or tastes gets no unsolicited biography');
      await click('.hg-clear');
      for(const [q,key] of [['我面试没通过','setback'],['能陪我一会儿吗','company_quiet'],
        ['外面下雨了','rain_here'],['明天会好起来的吧','tomorrow'],['今天就到这里吧','enough']]){
        const r=await ask(q,'aside:'+key);
        assert.equal(r.cue,'');assert.equal(r.mode,'curated');assert.deepEqual(r.links,[]);
        assert.equal(await p.locator('.hg-prompts button').count(),0);
        if(key==='rain_here')await capture('rain');
      }
      const bye=await ask('晚安','goodnight');
      assert.deepEqual(bye.questions,[]);await capture('goodnight');
      done('no suggestions at goodbye or in quiet company');
      return;
    }
    if(personality){
      await ask('聊聊你自己','aside:attitude');
      await ask('','aside:earring',false,2);
      await capture('clips');
      const trick=await ask('','aside:mismatch',false,1);
      assert.match(trick.text,/遮|藏|挡|盖/);
      await capture('trick');
      await click('.hg-prev');
      const pair=await ask('','aside:pair',false,2);
      assert.match(pair.text,/樱桃/);
      assert(await $('.hg-next').isDisabled());
      done('favorite accessories, follow-up and a different branch');
      const hair=await ask('你头发那一小撮蓝色是自己染的吗？','aside:coverchoice');
      assert.match(hair.text,/小云雀/);
      await ask('哎对了，小云雀的简历藏在哪儿？','cv');
      await click('.hg-links button');await p.waitForURL('**/#resume');
      await click('#pet-cues');await click('#pet-ask');await wait(430);
      const back=await ask('我看完了，咱们刚才聊到哪儿来着？','aside:recap');
      assert.match(back.text,/蓝/);assert.equal(back.context.page,'resume');
      await capture('return');
      await ask('','aside:blue_reason',false,1);
      done('resume the right character topic after opening the actual resume');
      await ask('我就喜欢切歌','aside:skip');
      await ask('行，让你听完','aside:deal');
      await ask('你有什么小习惯？','aside:habit');
      const deal=await ask('刚才咱俩说好什么来着？','aside:deal_recall');
      assert.match(deal.text,/两秒/);await capture('deal');
      await click('.hg-clear');
      assert.equal((await ask('刚才咱俩说好什么来着？','aside:no_deal')).context.last_social,undefined);
      await ask('咱们刚才聊到哪儿了？','aside:no_thread');
      done('deal survives a change of subject and is forgotten on clear');
      await ask('给我挑一首歌','listen');
      await click('.hg-links [data-play]');
      await p.waitForFunction(()=>window.skylarkAudio.playing&&window.skylarkAudio.index===1);
      const quiet=await ask('音乐可以留着，你先别说话行吗？','aside:quiet_music');
      assert.equal(quiet.cue,'');assert.equal(await $('.hg-prompts').locator('button').count(),0);
      assert.equal(await p.locator('.hg-links button').count(),0);await capture('quiet');
      const now=await ask('我回来啦，刚才那首叫什么？','listen');
      assert.match(now.text,/云雀来信/);assert.match(now.text,/没法/);
      assert(await p.evaluate(()=>window.skylarkAudio.playing&&window.skylarkAudio.index===1));
      done('quiet means no cues, follow-ups, links or change to playback');
      if(!mobile){
        await ask('别推荐作品了，聊点生活','aside:no_pitch');
        const games=await ask('我喜欢游戏','aside:games_chat');
        assert.deepEqual(games.questions,[]);assert.deepEqual(games.links,[]);
        await ask('会','aside:volume_up');
        const again=await ask('推荐两件作品','recommend');
        assert.equal(again.links[0].route,'work/storm/1');
        assert.equal(again.context.preference,undefined);
        await ask('如果你能变成一片雪花，会先干什么？','aside:daydream');
        await capture('snow');
        done('stay off recommendations until asked, then handle a fictional what-if');
      }
      return;
    }
    const opinion=await ask('','aside:opinion',false,2);
    assert.match(opinion.text,/表情|笑/);
    await shot('opinion');
    await ask('','aside:opinion_reason',false,1);
    await click('.hg-clear');
    const pick=await ask('','listen',false,3);
    assert.equal(pick.links[0].route,'play/p2');
    assert(!await p.evaluate(()=>window.skylarkAudio.playing));
    await fits(true);await shot('track');
    await click('.hg-links [data-play]');
    await p.waitForFunction(()=>window.skylarkAudio.playing&&window.skylarkAudio.index===1);
    await $('.hg-links [data-play]:disabled').waitFor({state:'visible'});
    const now=await ask('现在放的什么歌？','listen');
    assert(now.text.includes('云雀来信')&&now.text.includes('正在放'));
    const review=await ask('','listen',false,1);
    assert(review.text.includes('一左一右'));
    await ask('换一首','listen');
    assert.equal(await p.evaluate(()=>window.skylarkAudio.index),1);
    await shot('next-song');done('opinion, real player, review, no automatic track change');
    const mood=await ask('你现在开心吗？','aside:mood_playing');
    assert(mood.text.includes('云雀来信')&&!mood.text.includes('午后磁带'));
    await ask('那他呢？','aside:his_mood');
    await ask('那你呢？','aside:mood_playing');
    assert.equal(await p.evaluate(()=>window.skylarkAudio.index),1);
    await fits(true);done('switch speaker, keep the playing track separate from the suggestion');
    await click('.hg-clear');
    await ask('无聊了','aside:bored');
    const consequence=await ask('','aside:fire',false,1);
    assert(consequence.text.includes('92'));
    await ask('','aside:quiet',false,1);
    await shot('game');
    await click('.hg-prev');await ask('另外两个选项','aside:options');
    await ask('','storm.2',false,1);
    assert.equal(await $('.hg-next').isDisabled(),true);
    await click('.hg-links button');await p.waitForURL('**/#work/storm/2');
    assert(await p.evaluate(()=>window.skylarkAudio.playing));
    done('branch from a previous exchange and open the actual scene');
    await click('#pet-cues');await click('#pet-ask');await wait(430);
    await ask('你是怎么动起来的？','hui');
    await click('.hg-links button');await $('dialog.hui-room[open]').waitFor({state:'visible'});
    await p.evaluate(()=>document.querySelector('dialog.hui-room').close());
    await click('#pet-cues');await click('#pet-ask');await wait(425);
    const history=await ask('历代个人网站','home');
    assert.deepEqual(history.links.map(l=>l.route),['versions','legacy']);
    await p.evaluate(()=>{window.checked=[];window.open=(...args)=>window.checked.push(args)});
    await click('.hg-links button');await p.locator('.hg-links button').nth(1).click();
    const opened=await p.evaluate(()=>window.checked);
    assert.equal(opened[0][0],'https://github.com/znzky04/znzskylark-web#历代个人网站');
    assert.equal(opened[1][0],'/?legacy=1');assert(opened.every(x=>x[2]==='noopener,noreferrer'));
    done('studio and fixed version destinations, without leaving loopback');
    await click('.hg-clear');
    await ask('我喜欢游戏和声音','recommend');await fits(true);await shot('pair');
    await ask('','compare',false,3);await fits(true);await shot('reason');
    done('visible project links, two interests and a real explanation');
  }catch(e){await shot('failure').catch(()=>{});throw e}
  finally{await ctx.close()}
}
(async()=>{
  const browser=await dep('playwright').chromium.launch({channel:'chrome',args:['--mute-audio','--disk-cache-size=1048576']});
  try{
    const screens=proxy?[[1440,900],[390,844],[320,568],[844,390]]:
      visitors?[[1440,900],[390,844],[1280,800],[320,568]]:[[1440,900],[390,844]];
    for(const s of screens)await run(browser,...s);
    assert.deepEqual(errors,[]);
    console.log('PASS',checks.length,'groups,',answers.length,'responses');
  }finally{
    fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({checks,answers,errors,version:meta.prefix},null,2));
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
