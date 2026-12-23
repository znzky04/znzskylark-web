const fs=require('node:fs'),path=require('node:path');
const {min,max,cos,sin,pow,exp,PI,abs,sqrt}=Math,tau=2*PI;
let seed=16527;
function rand(){seed=(seed*16807)%2147483647;return seed/2147483647}
const range=(a,b)=>a+rand()*(b-a);
const pick=a=>a[Math.floor(rand()*a.length)];
const f=a=>Math.round(a*10)/10;
const point=(a,b)=>f(a)+' '+f(b);
const group=(s,p='')=>'<g '+p+'>'+s+'</g>';
const line=(d,color,w=1,o=1)=>'<path fill="none" stroke="'+color+'" stroke-width="'+f(w)+'" opacity="'+o+'" d="'+d+'"/>';
const shape=(d,c,o=1,p='')=>'<path fill="'+c+'" opacity="'+o+'" '+p+' d="'+d+'"/>';
const circle=(cx,cy,r,c,o=1,p='')=>'<circle cx="'+f(cx)+'" cy="'+f(cy)+'" r="'+f(r)+'" fill="'+c+'" opacity="'+o+'" '+p+'/>';
const stroke=(cx,cy,r,c,o=1,w=1)=>circle(cx,cy,r,'none',o,'stroke="'+c+'" stroke-width="'+w+'"');
const rect=(x,y,w,h,c,o=1)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'" opacity="'+o+'"/>';
const ref=id=>'url(#'+id+')';
const grad=(id,palette,radial=false,props='')=>{
 const tag=radial?'radialGradient':'linearGradient';
 return '<'+tag+' id="'+id+'" '+props+'>'+palette.map((p,i)=>{let [color,o=1,at=i/(palette.length-1)]=Array.isArray(p)?p:[p];return '<stop offset="'+at+'" stop-color="'+color+'" stop-opacity="'+o+'"/>'}).join('')+'</'+tag+'>';
};
const xfade=(id,color)=>grad(id,[[color,1],[color,.4,.35],[color,0]],true);
const noise='<filter id="grain" x="0%" y="0%" width="100%" height="100%"><feTurbulence baseFrequency=".81" type="fractalNoise" numOctaves="3" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter>';
const blur=(id,w)=>'<filter id="'+id+'" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="'+w+'"/></filter>';
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
function write(name,defs,paper,grain=.14){
 let svg='<svg xmlns="http://www.w3.org/2000/svg" width="1100" height="1100" viewBox="0 0 1100 1100"><defs>'+defs+noise+'</defs>'+paper+'<rect width="1100" height="1100" opacity="'+grain+'" filter="url(#grain)" style="mix-blend-mode:soft-light"/></svg>';
 fs.writeFileSync(path.resolve(__dirname,'../v2/posters/'+name+'.svg'),svg);console.log(name,svg.length);
}
function spark(x,y,r,c,o=1) {return group(shape('M0 -16Q.5 -.6 11 0Q.6 .6 0 16Q-.5 .6 -11 0Q-.6 -.6 0 -16',c,o),'transform="translate('+point(x,y)+')scale('+(r/10).toFixed(2)+')"')}
function stars(n,colors,s=1){
 return repeat(n,()=>{let x=rand()*1100,y=rand()*1100,r=.3+rand()**2*2.7*s; return rand()<.075?spark(x,y,r*4,pick(colors)):circle(x,y,r,pick(colors),f(range(.3,.95)))});
}

{
const defs=grad('base',['#063978','#03275c','#071634','#050818','#030b18'],true,'cx=".37" cy=".52" r=".78"')+xfade('blue','#087bf4')+xfade('cyan','#00e7fc')+grad('skin',['#0737a8','#03a0d5','#22f7f7','#d0fff6'],false,'x1=".06" y1=".23" x2=".93" y2=".3"')+grad('ray',['#1f4db7','#35aaff','#90fefd','#45f9c9','#1a65bc'])+blur('blur',6);
let bg=rect(0,0,1100,1100,ref('base'))+circle(310,439,482,ref('blue'),.45)+circle(847,555,347,ref('cyan'),.29)+stars(235,['#26bbfa','#75fcff','#568bef']);
let waves='';
for(let i=0;i<16;i++){
 let d='M';
 for(let j=0;j<=95;j++){
  let x=12*j,y=597+sin(x*.014+i*.17)*(95+42*sin(i*.15+x*.008))+(i-7)*4;
  d+=point(x,y)+' ';
 }
 waves+=line(d,ref('ray'),i===5?3.6:1,.44);
}
bg+=waves+stroke(550,502,421,'#2cb7ff',.68,1.6)+stroke(550,502,400,'#2cb7ff',.3,1);
bg+=repeat(144,i=>{let a=tau*i/144,r=i%6?416:405;return line('M'+point(550+r*cos(a),502+r*sin(a))+'L'+point(550+425*cos(a),502+425*sin(a)),'#6dc8ff',i%6?1:2,.62)});
const gauss=(v,c,w)=>exp(-((v-c)**2)/(w*w)), sqr=x=>x*x;
function portrait(i,j) {
 const v=j, theta=i;
 const jaw=.62+.38/(1+exp((v-.555)*11));
 const h=sqrt(max(0,1-sqr(v)));
 let x=.728*h*sin(theta)*jaw, z=.74*h*cos(theta);
 const u=abs(x);
 const face=gauss(theta,0,1.17);
 z+=face*(.082 + .041*gauss(v,-.34,.31));
 z+=face*(.071*gauss(u,.255,.173)*gauss(v,-.168,.112)-.112*gauss(u,.265,.176)*gauss(v,-.028,.099));
 z+=face*(.049*gauss(u,.25,.14)*gauss(v,-.021,.037));
 z+=face*(.094*gauss(u,.298,.21)*gauss(v,.182,.183));
 z+=.134*gauss(theta,0,.139)*gauss(v,.142,.31);
 z+=.076*gauss(theta,0,.165)*gauss(v,.236,.077);
 z+=.052*gauss(theta,0,.289)*gauss(v,.258,.046);
 z-=.046*gauss(theta,0,.187)*gauss(v,.319,.053);
 z+=.135*gauss(theta,0,.533)*gauss(v,.47,.31);
 const p=v+.042*(u/.228)**2;
 z+=gauss(theta,0,.317)*(.076*gauss(p,.436,.048)+.077*gauss(p,.525,.052)-.032*gauss(p,.48,.023));
 z+=.24*gauss(theta,0,.84)*gauss(v,.816,.186);
 z-=.038*gauss(theta,0,.46)*gauss(v,.632,.06);
 const a=1.09,rot=-.098;
 const xx=x*cos(a)+z*sin(a),zz=z*cos(a)-x*sin(a);
 return [f(426+375*(xx*cos(rot)-v*sin(rot))),f(502+375*(v*cos(rot)+xx*sin(rot)+.033*zz)),zz];
}
let paths='',grid='',dots=['','','',''], profile='', silhouette=[],boundary=[];
const m=88,n=87, angle=x=>-.5*PI*1.82+x*3.75;
for(let j=0;j<=n;j++){
 let y=-.997+j*1.989/n;
 const row=Array.from({length:m+1},(_,i)=>portrait(angle(i/m),y));
 let limit=row.reduce((k,p,i)=>p[0]>row[k][0]?i:k,0);
 silhouette.push(row[limit].slice(0,2).join(' '));
 boundary.unshift(row[0].slice(0,2).join(' '));
 const d='M'+row.slice(0,limit+1).map(p=>p.slice(0,2).join(' ')).join(' ');
 paths+=line(d,ref('skin'),j%4?.8:1.4,j%4?.68:.89);
 for(let i=0;i<=limit;i++){
   const [x,y,z]=row[i];
   let k=i/limit;
   const s=k<.18?0:k<.49?1:k<.73?2:3;
   if(k>.15||rand()>.48)dots[s]+='M'+point(x,y)+'l.01 0';
   if(j<n&&i%2===0){
      let next=portrait(angle(i/m),-.997+(j+1)*1.989/n);
      grid+='M'+point(x,y)+'L'+point(next[0],next[1]);
   }
 }
}
let jaw='M'+silhouette.join(' '),back='L'+boundary.join(' ');
let face=shape(jaw+back+'Z','#061538',.86)+circle(585,448,342,ref('blue'),.31);
face+=group(line(jaw,'#15ebff',12,.84),'filter="url(#blur)"')+line(jaw,'#bafcff',3.8)+line(grid,'#32b3ff',.9,.57)+paths;
for(let i=0;i<4;i++)face+=line(dots[i],['#228bff','#20b4ff','#10e7f8','#d1fff7'][i],2+i*.55,.96).replace('<path ','<path stroke-linecap="round" ');
const eye=portrait(-.405,-.022);
let lid='M',ridge='M',mouth='M';
for(let i=0;i<=19;i++){
 let t=i/19;
 let p=portrait(-.68+t*.52,-.035+.039*sin(PI*t));
 let r=portrait(-.65+t*.43,-.146-.055*sin(PI*t));
 let m=portrait(-.31+t*.34,.48-.04*(1-t));
 lid+=point(...p)+' ';ridge+=point(...r)+' ';mouth+=point(...m)+' ';
}
face+=line(lid,'#051431',11)+line(lid,'#89faff',3.4)+line(ridge,'#77fffe',3.1)+line(mouth,'#b0fffb',3.2);
let sound='';
for(let i=0;i<31;i++){
 const x=764+i*11,u=i/30;
 const h=7+109*sin(PI*u)*(.33+.57*cos(i*.59)**2), r=i%5===0?2.85:1.55;
 sound+=line('M'+point(x,636-h)+'v'+f(h*2),i%4?'#65fdf4':'#ffecc1',r,.91);
 sound+=circle(x,636-h-8,r*.81,'#e1fff8');
}
let haze=repeat(351,()=>{
 const x=range(-20,264), y=range(194,854), t=(x+20)/284;
 return circle(x,y,range(.5,3.1),pick(['#587afa','#2d8ffe','#18dadc']),f(t*.83));
});
write('voice',defs,bg+face+haze+circle(791,636,105,ref('cyan'),.58)+sound+spark(706,149,21,'#c0ffff')+spark(907,815,24,'#fffcd6'),.22);
}

{
const defs=grad('base',['#110717','#6d0914','#f42e0a','#fe6c1b','#fb3108','#340414'],true)+grad('fire',['#fff2b7','#ff9527','#f43110','#970420'])+grad('ruby',['#ff6c12','#c81907','#f82e0b','#5b0313'],false,'x1=".93" x2=".06" y1=".19" y2=".97"')+grad('ivory',['#ffefbc','#fffae0','#ffe095','#f37a2d','#95141d'],false,'x1=".05" y1=".3" x2=".89" y2=".95"')+grad('satin',['#16091a','#390713','#1a0511','#58111c','#0e040b'],false,'x1=".12" y1=".04" x2=".9" y2="1"')+xfade('glow','#ffae24');
const bg=rect(0,0,1100,1100,ref('base'));
let sky=repeat(90,j=>{
 let k=range(0,1), b=range(.32,2.45), a=rand()*tau;
 const scale=range(50,300),width=range(.8,1.7);
 let p='',c='';
 for(let i=0;i<=36;i++){
  const t=i/36,r=scale+t*t*740,theta=a+b*t;
  const w=sin(t*PI)*t*width*range(12,34);
  p+=(i?'L':'M')+point(550+r*cos(theta),550+r*sin(theta));
  c='L'+point(550+(r+w)*cos(theta),550+(r+w)*sin(theta))+c;
 }
 return shape(p+c+'Z',pick(['#0b0712','#210512','#bd100c','#ff6b11','#ff2b07','#ffd456']),f(range(.28,.95)));
});
function swirl(a,r,b,c,w){
 let d='M';let trail=[];
 for(let i=0;i<=42;i++){
   let t=i/42, m=r*(1-.75*t),h=a+t*b,k=(1-t)*w;
   d+=point(550+m*cos(h),540+m*sin(h))+' ';
   trail.unshift(point(550+(m-k)*cos(h),540+(m-k)*sin(h)));
 }
 return shape(d+trail.join(' ')+'Z',c);
}
sky+=repeat(24,j=>swirl(j*tau/24,range(800,1000),range(2,3.58),pick(['#10050c','#10050c','#11050f','#bd160e','#ff380a']),range(65,230)));
sky+=repeat(24,j=>swirl(j*tau/24,range(540,820),range(2.3,3.81),pick(['#ff6b18','#ff2b0d','#170412','#fabb62']),range(2,18)));
sky+=stroke(550,540,395,'#fff0b4',.45,1.6)+stroke(550,540,416,'#ffd077',.45,1.4);
sky+=repeat(11,()=>{let d='',p='';let l=range(370,870),a=range(0,tau);for(let i=0;i<14;i++){
 let x=l*cos(a),y=l*sin(a);l-=range(10,42);a+=range(-.07,.17);
 d+=(i?'L':'M')+point(550+x,540+y);p='L'+point(550+x+range(1,9),540+y)+p;
}return shape(d+p+'Z',pick(['#ffa046','#ffd884','#f9550c']),.63)});
function mask(smile) {
 const trim=smile?'#840a13':'#ffaf54',ink=smile?'#1f0711':'#fd711b';
 const outline='M0 -210C76 -235 160 -199 199 -153C191 -52 168 50 132 121Q73 225 0 231Q-73 225 -132 121C-168 50 -191 -52 -199 -153C-160 -199 -76 -235 0 -210Z';
 let s=shape(outline,'#110410',.87,'transform="translate(14 19)scale(1.027)"')+shape(outline,ref(smile?'ivory':'satin'),1,'stroke="#ffc360" stroke-width="5"');
 for(const q of [-1,1]){
   const brow=smile?'M23 -88Q82 -168 158 -104C115 -127 78 -118 23 -88Z':'M16 -122C70 -104 85 -76 165 -101C118 -50 62 -67 16 -122Z';
   const eye=smile?'M37 -22C62 -96 120 -98 166 -62C98 -70 91 -8 37 -22Z':'M35 -58C84 -41 114 -66 163 -57Q83 24 35 -58Z';
   let face=shape('M0 -210 Q104 -209 174 -139 L199 -153 Q178 -176 160 -184Q84 -225 0 -210',smile?'#fffcea':'#ff8a28',.95);
   face+=shape('M0 231Q91 181 116 95L73 43Q144 26 184 -63Q159 111 102 159Q46 226 0 231',smile?'#bd3a18':'#be240b',smile?.47:.4);
   face+=shape('M0 -210L12 -134 Q71 -199 182 -151Q122 -202 0 -210',smile?'#d08036':'#c13815',.35);
   face+=shape('M17 -77Q28 -16 42 26L68 3Q39 -20 17 -77',trim,.75);
   face+=shape('M0 -100L10 13L37 29L1 39Z',smile?'#9a1a0d':'#ff8530',q===1?.85:.2);
   face+=shape(brow,ink)+shape(eye,ink);
   face+=line(smile?'M35 -29Q77 -115 159 -66':'M39 -65Q76 -47 163 -64','#fdd278',3,.87);
   face+=shape('M156 -6Q153 52 118 80Q124 31 156 -6',smile?'#fff9d0':'#ee4916',.98);
   face+=line('M179 -128Q168 91 49 197',smile?'#ffefae':'#ff9f40',2,.78);
   if(!smile)face+=shape('M102 -28C108 0 124 8 118 25C106 43 86 27 93 12Z',ref('fire'));
   s+=group(face,'transform="scale('+q+' 1)"');
 }
 if(smile){
   s+=shape('M-119 48Q0 135 119 48C97 137 51 181 0 182C-51 181 -97 137 -119 48Z','#210612');
   s+=line('M-94 82Q0 158 94 82','#c5240b',6,.75);
   s+=shape('M-46 165Q0 138 46 165Q0 193 -46 165','#ef3d0c',.86);
 }else{
   s+=shape('M-109 147Q-28 47 0 60Q28 47 109 147Q0 77 -109 147',ref('fire'));
   s+=line('M-53 145Q0 111 53 145','#97170a',7);
 }
 return s;
}
const masks=group(mask(false),'transform="translate(692 388)rotate(20)scale(1.11)"')+group(mask(true),'transform="translate(385 654)rotate(-22)scale(1.13)"');
let debris=repeat(95,()=>{const a=range(0,tau),r=range(359,675),k=range(.09,.93);return group(shape('M0 -53L9 4L-6 45L-11 18Z',pick(['#fff4c0','#ffb53b','#ff3812','#100610'])),'transform="translate('+point(550+r*cos(a),550+r*sin(a))+')rotate('+f(62+a*180/PI)+')scale('+k.toFixed(2)+')"')});
write('storm',defs,bg+sky+circle(554,541,392,ref('glow'),.73)+masks+debris+stars(152,['#fff0a0','#ffa331','#fb6614'],.79)+spark(794,259,33,'#ffdd83')+spark(183,613,24,'#fffab7'),.33);
}

{
const defs=grad('indigo',['#25133b','#342061','#5c37ab','#cf7eae'],false,'x2="0" y2="1"')+grad('print',['#281b62','#5250a6','#c398dd','#fac9ba','#ffe7b6'],false,'x2="0" y2="1"')+grad('lake',['#ffd7a8','#d499b1','#9c79c9','#413397','#342469'],false,'x2="0" y2="1"')+grad('snow',['#ffebd3','#f3b3a5','#aa72b2','#704bad'],false,'x2="0" y2="1"')+grad('land',['#ffb393','#a85894','#6248a0','#381652'],false,'x2="0" y2="1"')+xfade('aura','#ffa9b6')+xfade('pearl','#fcddae')+blur('shade',12)+'<clipPath id="paper"><rect x="19" y="19" width="656" height="748"/></clipPath>';
let bg=rect(0,0,1100,1100,ref('indigo'))+circle(813,371,481,ref('aura'),.38)+stars(230,['#ffddd1','#9a9bf7','#ffcf88','#f3ddfd']);
for(let i=0;i<3;i++)bg+=stroke(548,551,484+i*10,'#d1a9eb',i===0?.6:.34,i?1:2);
function ridge(x,y,w,h,c,n=31){
 let d='M'+point(x,y);
 for(let i=0;i<=n;i++){
   let f=i/n;
   d+='L'+point(x+f*w,y-h*min(1,sin(PI*f)*1.5)*(.65+sin(i*.54)*.18+range(-.09,.15)));
 }
 return shape(d+'L'+point(x+w,y)+'Z',c);
}
function cloud(x,y,k,c){
 const d='M-196 0Q-144 -16 -79 -12Q-46 -34 -27 -20Q-7 -72 39 -44Q73 -38 78 -22Q115 -26 155 -5L229 2Q64 8 -196 0Z';
 return group(shape(d,c,.82)+shape('M-80 15Q75 6 170 12Q98 14 -80 15Z',c,.8),'transform="translate('+point(x,y)+')scale('+k+')"');
}
function pine(x,y,k,c){
 let d='M-5 0L0 -117L6 0Z';
 for(let i=0;i<11;i++){
  let w=7+i*3.25,h=-115+i*9.3;
  d+='M'+point(0,h-22)+'L'+point(-w*.58,h-4)+'L'+point(-w*.46,h-5)+'L'+point(-w,h+range(2,12))+'L'+point(-w*.4,h+range(3,7))+'L'+point(-w*.55,h+12)+'L'+point(0,h+4)+'L'+point(w,h+9)+'L'+point(w*.55,h)+'L'+point(w*.79,h+2)+'Z';
 }
 return group(shape(d,c),'transform="translate('+point(x,y)+')scale('+k.toFixed(2)+')"');
}
function sheet(which){
 let s=rect(0,0,694,786,'#240c34',.64);
 s=group(s,'transform="translate(-3 17)" filter="url(#shade)"')+rect(0,0,694,786,which===2?'#fff1db':which===1?'#edbad0':'#efb785');
 const h=495, sun=which===2?411:which===1?150:555;
 let art=rect(0,0,694,786,which===2?ref('print'):which===1?'#673d94':'#bf6d9a');
 art+=circle(sun,242,228,ref('pearl'),.58)+circle(sun,242,140,which===2?'#ffedc6':'#ffc594')+stroke(sun,242,154,'#ffecba',.64,1.5);
 art+=repeat(68,()=>circle(range(10,686),range(19,301),range(.65,1.8),'#fff3d9',.81));
 art+=cloud(93,174,.95,'#f5bdcb')+cloud(597,236,.91,'#ffe9d1')+cloud(531,261,.48,'#ef9cab')+cloud(68,286,.86,'#fef0dc');
 art+=ridge(-50,h,777,115,'#d694ac')+ridge(183,h,607,115,'#b874ac');
 if(which===2){
  let mountain='M-37 493Q129 441 238 359L289 300L308 296L327 314L337 310Q415 387 506 419Q604 461 740 487Z';
  art+=shape(mountain,ref('land'));
  art+=shape('M304 298L327 314L337 310Q420 387 506 419L551 447L310 423Z','#534094',.72);
  art+=shape('M185 399L238 359L289 300L308 296L327 314L337 310L421 384L387 369L398 386L342 342L364 377L330 348L337 375L314 340L311 393L297 351L271 380L282 349L230 391L263 349Z',ref('snow'));
  art+=shape('M289 300L308 296L327 314L337 310L367 338L335 320L324 323L300 313L256 340Z','#fff1d4');
  art+=cloud(444,441,.8,'#f2b3ba')+cloud(90,421,.73,'#ffe1c0');
 }
 art+=ridge(-83,h,400,90,'#624099')+ridge(362,h,390,112,'#6b469f')+ridge(-79,h,367,56,'#3e2e76')+ridge(403,h,310,60,'#4c3073');
 art+=rect(0,h,694,310,ref('lake'))+rect(5,h,679,4,'#ffdfa3');
 art+=repeat(146,i=>{const y=range(h,783),x=range(-60,685);return line('M'+point(x,y)+'h'+f(range(8,175)),pick(['#ffdebb','#493782','#cfa1cd']),range(.6,3),f(range(.2,.73)))});
 art+=repeat(53,j=>{let y=h+4+j*4;let w=range(.4,1.06)*(121-j*1.75);return line('M'+point(sun-w/2+range(-17,17),y)+'h'+f(w),'#ffdfa1',range(.8,3),.78)});
 art+=shape('M300 608L405 608L383 618L310 615Z','#301955')+shape('M360 605L360 545L323 605Z','#ffe7c9')+line('M359 609V543','#3e215d',2);
 art+=ridge(-16,716,261,104,'#402575')+ridge(412,743,384,121,'#4a2571');
 art+=shape('M0 658Q86 677 156 741L339 787H0Z','#21184b')+shape('M710 605Q573 705 503 743L334 800H698Z','#21184b');
 let forest='';
 for(const side of [0,1])for(let j=0;j<14;j++){
   let x=j*14+range(-4,4),y=642+x*.54+range(-6,18);
   forest+=pine(side?694-x:x,y,(1.22-x*.005)*range(.61,1.24),'#241746');
 }
 art+=forest;
 art+=group(shape('M-43 0Q-20 -3 0 10Q9 -10 45 -7Q12 -5 1 15Q-20 2 -43 0Z','#392057'),'transform="translate(253 161)rotate(7)scale(.61)"');
 art+=group(shape('M-43 0Q-20 -3 0 10Q9 -10 45 -7Q12 -5 1 15Q-20 2 -43 0Z','#392057'),'transform="translate(296 138)rotate(-9)scale(.42)"');
 return s+group(art,'clip-path="url(#paper)"');
}
let cards='';
for(const [i,x,y,a] of [[0,478,513,-17],[1,610,531,13],[2,554,580,-5]]){
 cards+=group(sheet(i),'transform="translate('+point(x,y)+')rotate('+a+')translate(-347 -393)"');
}
const blossoms=repeat(78,()=>{const side=rand()>.5,x=side?range(708,1130):range(-40,325),y=side?range(30,530):range(579,1130);
 return group(shape('M-23 0Q-5 -14 15 -2L22 -2L19 4Q-2 12 -23 0Z',pick(['#ffaddb','#ed7ba8','#ffd599','#9571f3']),.95),'transform="translate('+point(x,y)+')rotate('+f(range(-80,80))+')scale('+range(.2,1.05).toFixed(2)+')"');
});
write('ink',defs,bg+cards+blossoms+spark(212,406,39,'#ffefcb')+spark(893,680,27,'#fff6b9')+spark(341,891,19,'#ffeac3'),.29);
}
