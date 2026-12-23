// Nocturne, chapter III. Only the words explicitly supplied for this spread belong here.
(() => {
  'use strict';
  const {t}=window.edition;
  const chapter={
    title:t('写在页边','Margins'),en:t('In the Margins','Journal'),
    headline:t('为什么做这个网站？','Why I built this site'),
    copy:t(
      '<p>做这个网站的原因就是我想适当的表达自己，起因是我对美术设计比较感兴趣，又碍于自己能力受限，就想着制作网站，而个人网站又可以鼓励我表现自己，尽量<em>把自己不为人知的一面表达出来</em>，并且附带记录功能可以作为我个人的网页日记本使用，制作了这么多版本也是为了不断迭代新的审美以及尝试最新的ai功能，制作过程我还是很享受的。</p>',
      `<p>I wanted a place where I could express myself a little more. I’m drawn to art and design, but I felt limited by my skills as an artist, so I thought I’d try building a website.</p>
       <p>Having a site of my own nudges me to <em>share a side of myself that most people don’t see</em>. It also gives me a place to keep an online diary.</p>
       <p>With each new version, I get to refine my eye for design and try out the latest AI features. I’ve really enjoyed the whole process.</p>`),
    next:t('翻开记录空间','Open my journal'),href:'#notes'
  };

  // Tiny marks of ink build the woodcut on the page. Keep the drawing deterministic.
  const trees=Array.from({length:42},(_,i)=>{
    const x=112+i*8.65,side=Math.abs(x-289)/180;
    const y=308-45*side+Math.sin(i*.61)*6;
    const height=(.5+.5*Math.sin(i*73.41))*38*side+3;
    return `<use href="#leaf-pine" transform="translate(${x} ${y}) scale(${height/35})"/>`;
  }).join('');
  const lake=Array.from({length:72},(_,i)=>{
    const y=310+i*.92,mid=298+Math.sin(i*31)*((i%4)*18+4),w=9+Math.cos(i*33)*8+(i%9)*2;
    return `<path d="M${mid-w} ${y}l${2*w} -.7" stroke="${i%5?'#fff2b2':'#b84823'}" opacity="${.85-i*.009}"/>`;
  }).join('');
  const art=`<svg viewBox="0 0 600 600" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="leaf-paper" x1=".1" x2=".86" y1=".2" y2="1">
      <stop stop-color="#fff3d1"/><stop offset=".54" stop-color="#ffe5b2"/><stop offset=".84" stop-color="#edc189"/><stop offset="1" stop-color="#f7d49d"/>
    </linearGradient>
    <linearGradient id="leaf-leather" x1="0" x2=".92" y1="0" y2=".38">
      <stop stop-color="#872119"/><stop offset=".04" stop-color="#d24b30"/><stop offset=".072" stop-color="#761a14"/><stop offset=".11" stop-color="#9e2218"/><stop offset=".65" stop-color="#67151c"/><stop offset="1" stop-color="#44111a"/>
    </linearGradient>
    <linearGradient id="leaf-silk">
      <stop stop-color="#73111d"/><stop offset=".15" stop-color="#d92e24"/><stop offset=".37" stop-color="#b3101b"/><stop offset=".89" stop-color="#80111e"/><stop offset="1" stop-color="#e44127"/>
    </linearGradient>
    <linearGradient id="leaf-sky" x1="0" x2="0" y1="0" y2="1">
      <stop stop-color="#f9d293"/><stop offset=".45" stop-color="#ffe5ad"/><stop offset=".65" stop-color="#ed9c57"/><stop offset="1" stop-color="#ffda91"/>
    </linearGradient>
    <linearGradient id="leaf-sun" x1="0" x2="0" y1="0" y2="1">
      <stop stop-color="#ae1520"/><stop offset=".52" stop-color="#f3481b"/><stop offset="1" stop-color="#ffb32d"/>
    </linearGradient>
    <linearGradient id="leaf-gold" x1="0" x2="0" y1="0" y2="1">
      <stop stop-color="#7b310e"/><stop offset=".15" stop-color="#faae58"/><stop offset=".31" stop-color="#fff4c0"/><stop offset=".45" stop-color="#ffc55f"/><stop offset=".69" stop-color="#9c4012"/><stop offset=".9" stop-color="#ec9741"/><stop offset="1" stop-color="#5b200f"/>
    </linearGradient>
    <linearGradient id="leaf-lacquer" x1="0" x2="0" y1="0" y2="1">
      <stop stop-color="#ff7c48"/><stop offset=".09" stop-color="#831724"/><stop offset=".25" stop-color="#de4835"/><stop offset=".31" stop-color="#fe9571"/><stop offset=".39" stop-color="#ae211b"/><stop offset=".58" stop-color="#690e13"/><stop offset=".9" stop-color="#250a13"/><stop offset="1" stop-color="#95231f"/>
    </linearGradient>
    <linearGradient id="leaf-black" x1="0" x2="0" y1="0" y2="1">
      <stop stop-color="#190e17"/><stop offset=".26" stop-color="#91624d"/><stop offset=".39" stop-color="#301520"/><stop offset=".82" stop-color="#150910"/><stop offset="1" stop-color="#69312a"/>
    </linearGradient>
    <linearGradient id="leaf-fold" x1="0" x2=".65" y1="0" y2="1">
      <stop stop-color="#895328"/><stop offset=".54" stop-color="#c28c51"/><stop offset="1" stop-color="#fff3d3"/>
    </linearGradient>
    <pattern id="leaf-grain" width="141" height="141" patternUnits="userSpaceOnUse">
      <rect width="141" height="141" filter="url(#leaf-noise)" opacity=".37"/>
    </pattern>
    <filter id="leaf-noise" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency=".56" numOctaves="3" stitchTiles="stitch"/>
      <feColorMatrix type="saturate" values="0"/>
    </filter>
    <filter id="leaf-shadow" x="-50%" y="-50%" width="200%" height="200%">
      <feDropShadow dx="0" dy="14" stdDeviation="15" flood-color="#100408" flood-opacity=".73"/>
    </filter>
    <filter id="leaf-small-shadow" x="-40%" y="-80%" width="200%" height="300%">
      <feDropShadow dx="-5" dy="8" stdDeviation="5" flood-color="#29000a" flood-opacity=".56"/>
    </filter>
    <clipPath id="leaf-window"><path d="M110 125H470V357L450 355 419 361 408 359 373 363 390 357 352 361 293 357 260 364 234 360 180 365 189 361 120 360 110 356Z"/></clipPath>
    <path id="leaf-pine" d="M0-35L-4-22 -2-23 -7-13 -4-14 -9-5 -6-6 -10 1 0-2 9 1 6-6 9-5 4-14 7-13 2-23 4-22Z"/>
    <path id="leaf-bird" d="M0 2Q-7-7-22-6Q-10-11 1-2Q9-9 22-7Q8-5 2 2L1 6Z"/>
    <path id="leaf-star" d="M0-8Q1 0 7 0Q1 0 0 8Q-1 0-7 0Q-1 0 0-8Z"/>
  </defs>
  <g transform="rotate(5 278 315)" filter="url(#leaf-shadow)">
    <rect x="60" y="61" width="425" height="481" rx="14" fill="url(#leaf-leather)" stroke="#d28442"/>
    <rect x="68" y="69" width="409" height="465" rx="10" stroke="#f6ac66" stroke-dasharray="3 4" fill="none"/>
    <path d="M135 528l-6 61 16-12 12 14 5-63" fill="url(#leaf-silk)" stroke="#8f241a"/>
  </g>
  <g class="leaf"><g transform="rotate(-8 287 295)">
    <path d="M81 57H491V534Q298 522 88 536Z" fill="#c89159" stroke="#f9c674" stroke-width="2"/>
    <path d="M84 53L495 60 494 526Q292 519 82 529Z" fill="#eec693" stroke="#8b5430"/>
    <path d="M82 50Q181 54 268 50T495 54V481L444 522Q316 513 83 521Z" fill="url(#leaf-paper)" stroke="#fff2c5" stroke-width="1.6"/>
    <path d="M109 107H470M110 385H470M110 425H470M110 465H470" stroke="#a04a2a" opacity=".32"/>
    <path d="M102 55V519" stroke="#b84225" opacity=".28"/>
    <text x="113" y="92" fill="#792821" font-family="Fraunces,serif" font-size="26" font-style="italic">Enze Zhou</text>
    <use href="#leaf-star" fill="#a34122" transform="translate(459 85)"/>
    <g clip-path="url(#leaf-window)">
      <!-- Construction marks sit beneath the finished print. -->
      <g fill="none" stroke="#7d4c37" opacity=".75" stroke-width="1.3">
        <path stroke-dasharray="4 5" d="M110 122L474 366M110 366L470 122M297 121V364M107 232H475M108 295H474"/>
        <circle cx="297" cy="232" r="80"/><circle cx="299" cy="233" r="81" opacity=".5"/>
        <path d="M105 188L150 210 176 207 205 223 247 215 309 249 378 208 392 209 439 184 469 175M104 180L133 201 148 198 209 230 220 227 278 255 337 240 367 253 397 231 420 233 476 198"/>
        <path d="M108 228L143 245 162 244 221 270 235 266 284 285 351 270 398 254 434 257 480 239M98 256L176 278 229 295 198 299 246 303 154 323 214 325 126 368M473 245L403 280 334 296 431 305 367 315 453 318 343 337 413 337 332 352"/>
        <path d="M203 310H383M237 319H313M293 325H358M207 337H305M241 351H327"/>
        <g fill="#76503a" stroke="none">${trees}</g>
      </g>
      <g class="leaf-print">
      <path fill="url(#leaf-sky)" d="M109 124H471V366H109Z"/>
      <circle cx="297" cy="232" r="80" fill="url(#leaf-sun)"/>
      <circle cx="297" cy="232" r="88" fill="none" stroke="#c64d23" stroke-width=".7" opacity=".65"/>
      <g fill="#ffedb7" opacity=".82">
        <path d="M100 176H184L205 171 254 173 282 171 252 178 323 179Q265 185 100 184Z"/>
        <path d="M355 201L437 193 499 191V206L348 207 300 205Z"/>
        <path d="M177 229L252 227 299 230H209Z"/>
      </g>
      <path fill="#e68442" d="M105 188L150 210 176 207 205 223 247 215 309 249 378 208 392 209 439 184 469 175V305H105Z"/>
      <path fill="#ba462a" d="M104 180L133 201 148 198 209 230 220 227 278 255 337 240 367 253 397 231 420 233 476 198V309H104Z"/>
      <path fill="#8d2e29" d="M97 215L129 227 154 225 166 234 226 251 246 249 312 273 362 251 410 246 477 210V310H97Z"/>
      <path fill="#5e2025" d="M108 228L143 245 162 244 221 270 235 266 284 285 351 270 398 254 434 257 480 239V316H107Z"/>
      <path fill="#361b25" d="M94 251Q172 270 212 276T280 304H320Q342 282 390 278T478 244V324H94Z"/>
      <g fill="#371c21">${trees}</g>
      <path fill="#e47832" d="M108 296H477V370H108Z"/>
      <path stroke="#ffe1a1" stroke-width="1.7" d="M123 305H464M93 314H395M116 328H452M101 343H387M169 354H470"/>
      <g stroke-width="1.7" stroke-linecap="round" transform="translate(0 -12)">${lake}</g>
      <path fill="#2a1721" d="M97 254L143 278 172 279 193 293 231 295 202 298 245 303 193 308 156 324 215 324 161 334 130 364H97ZM481 244L413 279 377 282 337 297 380 297 368 301 430 305 371 316 450 319 343 337 413 337 338 350 478 368Z"/>
      <g fill="#351723">
        <use href="#leaf-bird" transform="translate(247 212)rotate(12) scale(.64)"/>
        <use href="#leaf-bird" transform="translate(295 200)rotate(-11) scale(.38)"/>
        <use href="#leaf-bird" transform="translate(323 225)rotate(15) scale(.5)"/>
        <use href="#leaf-bird" transform="translate(200 202)rotate(-21) scale(.34)"/>
      </g>
      </g>
    </g>
    <path d="M82 50H495V481L444 522H83Z" fill="url(#leaf-grain)" style="mix-blend-mode:multiply"/>
    <path d="M448 520Q451 499 442 478Q470 488 495 481Z" fill="#713516" opacity=".4" filter="url(#leaf-small-shadow)"/>
    <path d="M445 522Q453 499 442 472Q468 484 495 481Q471 502 445 522" fill="url(#leaf-fold)" stroke="#ffe9bb"/>
    <path class="ribbon" d="M377 50Q396 46 413 51L415 155 394 140 376 155Z" fill="url(#leaf-silk)" filter="url(#leaf-small-shadow)"/>
    <g fill="none" stroke="#692219" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" transform="translate(128 403) skewX(-13)">
      <path class="ink-stroke" pathLength="1" d="M65 6C81-17 31-8 20 6C9 21 62 20 60 35C58 54 5 60 3 48Q0 37 39 35Q57 34 76 18C102-6 92-22 82 6L68 45L74 32Q91 16 91 26L78 35Q82 37 88 43Q94 48 106 26Q95 62 120 26C118 47 114 77 95 75C78 74 138 43 152 16C171-22 144-12 139 35Q137 56 162 29Q167 21 178 26Q165 16 157 37Q154 53 176 27Q163 59 191 25Q181 59 191 35Q197 22 206 26Q197 48 217 36Q251 15 243-4Q237-8 218 44L224 31Q249 14 241 28L229 35Q252 46 273 32"/>
      <path class="ink-stroke ink-tail" pathLength="1" d="M16 71Q146 45 300 56Q256 57 217 66" stroke="#aa301b" stroke-width="2.2"/>
    </g>
    <g transform="translate(128 497)" fill="#9a3724">
      <text font-family="Skylark Serif,serif" font-weight="600" font-size="17" letter-spacing="3">小云雀<tspan font-style="italic" font-family="Fraunces">ky</tspan></text>
      <path d="M99 -6H225" stroke="#a5653c" opacity=".7"/>
      <use href="#leaf-star" transform="translate(237 -6)scale(.8)"/>
    </g>
  </g></g>
  <g class="pen"><g transform="translate(407 449) rotate(-61)">
    <g filter="url(#leaf-small-shadow)">
      <path d="M0 0Q18-3 33-13L58-8V8L33 13Q17 3 0 0" fill="url(#leaf-gold)" stroke="#803b1e"/>
      <path d="M2 0H28M12-3L34-10 50-7M12 3L34 10 50 7" fill="none" stroke="#633120" stroke-width=".9"/>
      <circle cx="28" r="2.8" fill="#411a1c"/>
      <path d="M34 0L40-4 46 0 40 4Z" stroke="#8e3f1c" fill="#fed37c"/>
      <path d="M51-13Q71-8 111-16V16Q75 9 51 13Z" fill="url(#leaf-black)" stroke="#210d18"/>
      <rect x="49" y="-13.7" width="6" height="27.4" rx="2" fill="url(#leaf-gold)"/>
      <path d="M103-16Q190-19 283-14Q319-12 323 0Q319 12 283 14Q190 19 103 16Z" fill="url(#leaf-lacquer)" stroke="#480d15"/>
      <path d="M122-8Q229-12 307-7" stroke="#ffedaf" opacity=".57" stroke-width="1.2" fill="none"/>
      <g fill="url(#leaf-gold)">
        <rect x="101" y="-16.5" width="11" height="33" rx="2"/>
        <rect x="115" y="-16.5" width="3" height="33" rx="1"/>
        <rect x="274" y="-15.2" width="4" height="30.4" rx="2"/>
        <rect x="282" y="-14.6" width="9" height="29.2" rx="2"/>
        <path d="M292-10L205-14Q190-13 191-9Q193-4 204-7Q217-10 294-6Z" stroke="#6a3111" stroke-width=".85"/>
        <use href="#leaf-star" transform="translate(152 0)scale(.8)"/>
      </g>
      <path class="glint" d="M208-8H270" stroke="#fff9ca" stroke-width="2" stroke-linecap="round" opacity=".75"/>
    </g>
  </g></g>
  </svg>`;
  window.skylarkMargins={chapter,art};
})();
