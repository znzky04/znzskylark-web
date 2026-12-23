// Compare real alpha decodes, never the storyboard or a synthesized approximation.
'use strict';
const {execFileSync,spawn}=require('node:child_process'),{once}=require('node:events');
const {createCanvas,ImageData}=require('@napi-rs/canvas'),path=require('node:path'),fs=require('node:fs');
const root=path.resolve(__dirname,'..'),out=path.join(root,'docs/round16');
fs.mkdirSync(out,{recursive:true});
const w=336,h=384,size=w*h*4,W=800,H=506,fps=30,stats={};
function decode(mode,previous){
  const file='v6/assets/megumi/'+mode+'.webm';
  const input=previous?execFileSync('git',['show','study-15:'+file],{cwd:root,maxBuffer:5e6}):fs.readFileSync(path.join(root,file));
  const data=execFileSync('ffmpeg',['-loglevel','error','-c:v','libvpx-vp9','-i','pipe:0','-pix_fmt','rgba','-f','rawvideo','pipe:1'],{input,maxBuffer:90e6});
  if(!data.length||data.length%size)throw Error(file);
  const frames=data.length/size;
  // Count near-still pairs: under 1% of the visible union changes by >30
  // on any premultiplied RGBA channel. This is not a test for anatomy or FPS.
  let still=0,run=0,longest=0;
  for(let f=size;f<data.length;f+=size){
    let pixels=0,changes=0;
    for(let j=f;j<f+size;j+=4){
      const a=data[j+3],b=data[j+3-size];
      if(a<16&&b<16)continue;
      pixels++;
      if(Math.abs(a-b)>30||Math.abs(data[j]*a-data[j-size]*b)>7650||
         Math.abs(data[j+1]*a-data[j+1-size]*b)>7650||Math.abs(data[j+2]*a-data[j+2-size]*b)>7650)changes++;
    }
    if(!pixels)throw Error('Empty frame in '+file);
    if(changes/pixels<.01){still++;longest=Math.max(longest,++run)}else run=0;
  }
  stats[mode][previous?'v15':'v16']={frames,still,longest};
  return {frames,at:i=>new ImageData(new Uint8ClampedArray(data.buffer,data.byteOffset+size*Math.min(i,frames-1),size),w,h)};
}
const card=createCanvas(W,H),pen=card.getContext('2d'),sprite=createCanvas(w,h),ctx=sprite.getContext('2d');
const gold='#ecc684';
function label(text,x,y,size,color,ital=false){
  pen.fillStyle=color;pen.textAlign='center';
  pen.font=ital?'italic '+size+'px Georgia':size+'px "Segoe UI", "Microsoft YaHei"';
  pen.fillText(text,x,y);
}
const bg=pen.createRadialGradient(400,245,42,400,245,492);
bg.addColorStop(0,'#48272b');bg.addColorStop(1,'#0c080b');
function scene(n,title,clips,index){
  pen.fillStyle=bg;pen.fillRect(0,0,W,H);
  pen.fillStyle='#ecc88844';pen.fillRect(38,68,724,1);pen.fillRect(400,86,1,382);
  label('Megumi',98,46,35,gold,true);label('NOCTURNE     /     0'+n,400,41,15,'#c58970');
  label(title,705,43,22,'#ffedcc');
  for(let i=0;i<2;i++){
    const x=200+i*400;
    label(i?'16     /     新版':'15     /     上一版',x,474,18,i?gold:'#e2c0b1');
    pen.fillStyle='#ffb66b42';pen.beginPath();pen.ellipse(x,422,54,5,0,0,Math.PI*2);pen.fill();
    ctx.putImageData(clips[i].at(index),0,0);
    pen.drawImage(sprite,x-w/2,62);
  }
}
(async()=>{
 const writer=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-video_size',W+'x'+H,'-framerate',String(fps),'-i','pipe:0','-an','-pix_fmt','yuv420p','-c:v','libx264','-crf','16','-movflags','+faststart',path.join(out,'comparison.mp4')],{windowsHide:true,stdio:['pipe','ignore','inherit']});
 const done=once(writer,'exit');
 try{
  let n=0;
  for(const [mode,title] of Object.entries({groove:'踩节拍',walk:'加油',peek:'小惊喜',nap:'打个盹'})){
    n++;stats[mode]={};
    const clips=[decode(mode,true),decode(mode,false)];
    const end=Math.max(...clips.map(c=>c.frames))+10;
    for(let i=0;i<end;i++){
      scene(n,title,clips,i);
      if(!writer.stdin.write(Buffer.from(pen.getImageData(0,0,W,H).data)))await once(writer.stdin,'drain');
    }
  }
 }finally{writer.stdin.end()}
 if((await done)[0])throw Error('Encoding failed');
 fs.writeFileSync(path.join(out,'motion.json'),JSON.stringify(stats,null,2)+'\n');
 console.log(stats);
})().catch(e=>{console.error(e);process.exitCode=1});
