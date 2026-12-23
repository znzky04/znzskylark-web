// node tools/bench.cjs <Comfy Workbench source directory> [preview.webp]
// Requires Playwright, Chromium (or CHROME_PATH), and Sharp. No server needed.
// Only the editor frame comes from Comfy Workbench by ZNZ (znzky04), 2026.
// The input is a sample. The engraving is the poster's artwork, not a model output.
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const {chromium} = require('playwright');
const root = path.resolve(__dirname, '..');
const out = process.argv[3] || path.join(root, 'v3/assets/bench.webp');
const input = process.argv[2];
if (!input) throw new Error('Pass the directory of a local Comfy Workbench checkout.');
const read = name => fs.readFileSync(path.join(input, name), 'utf8');
const asset = name => fs.readFileSync(path.join(root, 'v1/assets', name)).toString('base64');
const repeat = (n, fn) => Array.from({length:n}, (_,i)=>fn(i)).join('');

async function editor(browser) {
  const src = 'src/comfyui_agent_studio/web_assets/';
  const form = read(src+'index.html').match(/<form id="compose"[\s\S]*?<\/form>/)?.[0];
  const recipe = JSON.parse(read('workflows/registry.json')).workflows.find(w=>w.workflow_id==='anima.standard.v1');
  if (!form || recipe?.title!=='Anima Standard' || recipe.mode!=='txt2img') throw new Error('Review the new editor before capturing it.');
  const page = await browser.newPage({viewport:{width:1098,height:830},deviceScaleFactor:3,offline:true,javaScriptEnabled:false});
  await page.setContent('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><style>'+read(src+'studio.css')+'</style><main><div class="workbench">'+form+'</div></main></html>');
  await page.evaluate(({title,mode})=>{
    const byId = id => document.getElementById(id);
    byId('workflow').replaceChildren(new Option(title));
    byId('workflow-mode').textContent=mode.toUpperCase();
    byId('workflow-hint').textContent='文字生成图片';
    byId('prompt').value='深蓝色的夜空里，一颗四芒星缓缓展开，像一朵透明的玻璃花。\n星光穿过薄薄的花瓣，折射出冰蓝与浅金的光。';
  },{title:recipe.title,mode:recipe.mode});
  const bytes=await page.locator('#compose').screenshot({animations:'disabled'});
  await page.close();
  return bytes.toString('base64');
}

// Four curved leaves echo the four-pointed mark on the original editor.
function engraving() {
  let seed = 3467;
  const rnd = () => (seed=seed*16807%2147483647)/2147483647;
  const star = 'M0 -1 C .075 -.21 .21 -.075 1 0 C .21 .075 .075 .21 0 1 C -.075 .21 -.21 .075 -1 0 C -.21 -.075 -.075 -.21 0 -1 Z';
  const spark=(x,y,r,color)=>`<path d="${star}" transform="translate(${x} ${y}) scale(${r})" fill="${color}"/>`;
  const ribbon = repeat(4,i=>`<g transform="rotate(${90*i})">
    <path d="M0 -344 Q30 -57 255 0 Q60 15 0 0 Z" fill="url(#glass)" opacity=".68"/>
    ${repeat(65,j=>{
      const t=j/64;
      const x = 176*Math.sin(t*Math.PI), y = 220*t;
      return `<path d="M0 -344 C${x-72*t} ${-225+y/2} ${46+x} ${-65+y*.82} 255 0" fill="none" stroke="url(#thread)" stroke-width="${1+t}" opacity="${.8-.47*t}"/>`;
    })}
    <path d="M0 -347 L0 0 256 0" fill="none" stroke="#d7f8ff" opacity=".52" />
  </g>`);
  return `<svg viewBox="0 0 1200 1200" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="glass" x1="0" y1="0" x2=".85" y2=".4"><stop stop-color="#fff"/><stop offset=".53" stop-color="#60cffb" stop-opacity=".48"/><stop offset="1" stop-color="#416dcb" stop-opacity=".07"/></linearGradient>
      <linearGradient id="thread" x1="0" y1="0" x2=".9" y2=".6"><stop stop-color="#dfffff"/><stop offset=".42" stop-color="#72eee3"/><stop offset=".8" stop-color="#4284e3"/><stop offset="1" stop-color="#fdf9e6"/></linearGradient>
      <radialGradient id="shine"><stop stop-color="#f8ffe0"/><stop offset=".15" stop-color="#b0fcff" stop-opacity=".85"/><stop offset=".55" stop-color="#238def" stop-opacity=".49"/><stop offset="1" stop-color="#2783f5" stop-opacity="0"/></radialGradient>
    </defs>
    ${repeat(520,()=>`<circle cx="${1200*rnd()}" cy="${1200*rnd()}" r="${.38+rnd()**5*1.8}" fill="#d5e8ff" opacity="${.12+rnd()*.7}"/>`)}
    <g transform="translate(870 716) scale(.9 1) rotate(18)">
      <g fill="none" stroke="#8cd8f6">
        <circle r="398" opacity=".21"/><circle r="352" opacity=".3"/>
        <circle r="337" stroke-width="11" stroke-dasharray="1 8.5" opacity=".52"/>
        <circle r="317" stroke-dasharray="2 7" opacity=".8"/>
        <ellipse rx="612" ry="204" opacity=".35" transform="rotate(-51)"/>
        <ellipse rx="609" ry="191" opacity=".7" transform="rotate(-51)"/>
        <ellipse rx="542" ry="183" opacity=".4" transform="rotate(25)"/>
        <path d="M-420 0H420 M0 -420V420" opacity=".32"/>
      </g>
      <circle r="296" fill="url(#shine)"/>
      ${ribbon}
      <g transform="scale(.95) rotate(45)" opacity=".46">${ribbon}</g>
      <g style="mix-blend-mode:screen" transform="scale(.81 -1)">${ribbon}</g>
      <circle r="128" fill="url(#shine)"/>
      ${spark(0,0,189,'#f9fff6')}
      ${spark(0,-352,40,'#ffdd95')}${spark(0,352,40,'#ffdd95')}
      ${spark(-241,-241,26,'#beefff')}${spark(241,241,26,'#beefff')}
    </g>
    ${spark(1090,391,12,'#fff4c3')}
    ${spark(1017,955,27,'#ffdc96')}${spark(693,1004,13,'#fff')}
  </svg>`;
}

async function render() {
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH || undefined});
  try {
    const frame=await editor(browser);
    const page=await browser.newPage({viewport:{width:1200,height:1200},deviceScaleFactor:2,offline:true});
    await page.setContent(`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><style>
      @font-face{font-family:space;src:url(data:font/woff2;base64,${asset('space.woff2')});font-weight:300 700}
      @font-face{font-family:ink;src:url(data:font/woff2;base64,${asset('fraunces-italic.woff2')});font-weight:100 900;font-style:italic}
      body{margin:0;height:1200px;overflow:hidden;background:radial-gradient(ellipse 740px 770px at 80% 66%,#21477f,#102444 50%,#090f1d 90%);font-family:space,sans-serif;color:#e9f2ff}
      svg{position:absolute;inset:0;width:1200px}
      h1{position:absolute;left:62px;top:59px;font:550 164px/.93 space;letter-spacing:-11px;margin:0}
      i{position:relative;top:-20px;font:italic 380 146px/.86 ink;color:#ffe4ad;letter-spacing:-8px}
      aside{position:absolute;top:96px;right:63px;font:500 32px "Noto Serif SC","Microsoft YaHei",serif;letter-spacing:10px;color:#ffe4ad}
      small{display:block;color:#98bbdf;font:500 17px space;letter-spacing:2.85px;margin-top:12px}
      img{position:absolute;left:86px;top:419px;width:502px;transform:rotate(-6deg);box-shadow:0 0 0 2px #9ebfdb77,0 0 0 11px #090f1d88,0 15px 70px #030811bd}
      footer{position:absolute;bottom:43px;right:57px;color:#abc6df;font:500 16px space;letter-spacing:3.8px}
    </style><body>${engraving()}
    <h1><i>Comfy</i><br>Workbench</h1>
    <aside>星夜绘图室<small>LOCAL DIFFUSION</small></aside>
    <img src="data:image/png;base64,${frame}" alt="">
    <footer>WEB &nbsp; / &nbsp; CLI &nbsp; / &nbsp; HOT FOLDER</footer>
    </body></html>`);
    await page.evaluate(()=>document.fonts.ready);
    const capture=await page.screenshot();
    const info=await sharp(capture).resize(1200).webp({quality:92,effort:5,smartSubsample:true}).toFile(out);
    console.log(out,info);
  } finally { await browser.close(); }
}
render().catch(err=>{console.error(err);process.exitCode=1});
