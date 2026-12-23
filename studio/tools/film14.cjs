// Offline cel animation. All six clips use the same whole drawings and timing as the fallback.
// Build after register14.cjs with node tools/film14.cjs (Sharp, @napi-rs/canvas, ffmpeg).
'use strict';
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const sharp=require('sharp'),{createCanvas,loadImage}=require('@napi-rs/canvas');
const root=path.join(__dirname,'..'),dir=path.join(root,'v6/assets/megumi');
global.window={};
require('../v6/performance.js');
require('../v6/sprite.js');
const {main,extra,bridges}=window.createHuiSprite;
const {sequences,travel,cel,fps,lengths}=window.huiPerformance;
const w=336,h=384,canvas=createCanvas(w,h),pen=canvas.getContext('2d');
const gold='#ffdd88',pearl='#fff5ca',red='#ff8767';
function line(x,y,dx,dy,width,color){
  pen.strokeStyle=color;pen.lineWidth=width;pen.lineCap='round';
  pen.beginPath();pen.moveTo(x,y);pen.lineTo(x+dx,y+dy);pen.stroke();
}
function glint(x,y,r,color){
  pen.fillStyle=color;pen.beginPath();pen.moveTo(x,y-r);
  for(const [a,b] of [[1,-1],[1,1],[-1,1],[-1,-1]]){
    pen.quadraticCurveTo(x+a*r*.1,y+b*r*.12,x+(a===b?0:a*r*.72),y+(a===b?b*r:0));
  }
  pen.fill();
}
function fx(mode,i,grounded=false){
  const phase=(start,duration,draw)=>{
    const t=(i-start)/duration;
    if(t<=0||t>=1)return;
    pen.save();const opacity=Math.sin(t*Math.PI);pen.globalAlpha=opacity**.55;
    draw(t,opacity);pen.restore();
  };
  if(mode==='hop'){
    for(const [start,x,s] of [[8,78,-1],[9,251,1],[24,95,-1],[25,240,1]]){
      phase(start,9,(t,k)=>line(x+s*30*t,354-14*t,s*23*k,-9*k,4*k,gold));
    }
    phase(13,10,(t,k)=>glint(58-18*t,66-20*t,14*k,pearl));
    phase(14,11,(t,k)=>glint(278+14*t,80-28*t,11*k,gold));
  }
  if(mode==='wave'){
    for(const start of [9,23]){
      for(let j=0;j<3;j++)phase(start+j,11,(t,k)=>{
        const a=j*.53-.94,d=14+23*t;
        line(275+d*Math.cos(a),166+d*Math.sin(a),15*k*Math.cos(a),15*k*Math.sin(a),4*k,j===1?pearl:gold);
      });
    }
  }
  if(mode==='peek'){
    for(const [j,x,y] of [[0,65,94],[2,280,78],[3,307,112],[5,35,169]]){
      phase((grounded?25:19)+j,14,(t,k)=>glint(x,y-30*t,k*(j===3?9:17),j%2?gold:pearl));
    }
  }
  if(mode==='groove'){
    for(let n=0;n<4;n++)phase(grounded?7+14*n:1+12*n,23,(t,k)=>{
      const s=n%2?1:-1,x=168+s*(96+38*t),y=121-79*t;
      const color=n%2?gold:pearl;
      pen.fillStyle=color;pen.beginPath();pen.ellipse(x,y,9,6,-.45,0,Math.PI*2);pen.fill();
      line(x+7,y-2,0,-25,4,color);line(x+7,y-27,11,5,6,color);
      glint(x-s*17,y-15,k*6,color);
    });
  }
  if(mode==='walk'&&grounded){
    for(const start of [10,27,42])for(const side of [-1,1])phase(start,10,(t,k)=>{
      const x=168+side*(89+32*t);
      line(x,194-38*t,side*16*k,-14*k,4*k,gold);
      line(x+4*side,208-33*t,side*13*k,-5*k,3*k,red);
    });
  }
  if(mode==='walk'&&!grounded){
    for(const start of [4,15,26,37])phase(start,11,(t,k)=>{
      const s=start%2?1:-1;
      line(168+s*(76+t*40),347-26*t,19*k*s,-8*k,4*k,gold);
      line(168+s*(70+t*40),355-14*t,14*k*s,-2*k,3*k,red);
    });
  }
  if(mode==='nap'){
    for(let n=0;n<3;n++)phase((grounded?31:26)+20*n,grounded?24:34,(t,k)=>{
      const x=(grounded?259:242)+39*t,y=(grounded?106-78*t:154-97*t)+3*Math.sin(t*8),a=5+9*t;
      line(x-a,y-a,2*a,0,3.5,pearl);line(x+a,y-a,-2*a,2*a,3.5,pearl);line(x-a,y+a,2*a,0,3.5,pearl);
    });
  }
}
async function build(){
  const sheets=await Promise.all([path.join(dir,'../hui-frames.webp'),path.join(dir,'drag.webp'),path.join(dir,'bridges.webp')].map(async f=>loadImage(await sharp(f).png().toBuffer())));
  for(const mode of ['hop','wave','peek','groove','walk','nap']){
    const frames=[],count=Math.round(lengths[mode]*fps/1000);
    const seen=new Set();
    for(let i=0;i<count;i++){
      const ms=1000*(i+.5)/fps,name=cel(sequences[mode],ms),sheet=main.includes(name)?0:extra.includes(name)?1:2;
      const id=[main,extra,bridges][sheet].indexOf(name),cols=[6,5,4][sheet];
      if(id<0)throw Error(name);
      const {x,y}=travel(mode,ms,name);seen.add(name);
      pen.clearRect(0,0,w,h);
      pen.drawImage(sheets[sheet],id%cols*w,Math.floor(id/cols)*h,w,h,Math.round(x),Math.round(y),w,h);
      fx(mode,i);
      frames.push(Buffer.from(pen.getImageData(0,0,w,h).data));
    }
    const output=path.join(dir,mode+'.webm');
    execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','rawvideo','-s',w+'x'+h,'-pix_fmt','rgba','-framerate',String(fps),'-i','pipe:0','-an','-c:v','libvpx-vp9','-row-mt','1','-threads','4','-pix_fmt','yuva420p','-b:v','0','-crf','16','-auto-alt-ref','0','-cpu-used','3',output],{input:Buffer.concat(frames),windowsHide:true});
    console.log(mode,count,'video frames,',seen.size,'distinct poses,',fs.statSync(output).size,'bytes');
  }
}
module.exports=function effect(mode,i,grounded=false){
  pen.clearRect(0,0,w,h);
  fx(mode,i,grounded);
  return Buffer.from(pen.getImageData(0,0,w,h).data);
};
if(require.main===module)build().catch(err=>{console.error(err);process.exitCode=1});
