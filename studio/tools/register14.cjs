// Register only the additional ComfyUI drawings. The earlier atlas stays intact.
// node tools/register14.cjs path/to/Megumi local/r13/proof/audit.json [--proof]
'use strict';
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp');
const {frame}=require('./frames12.cjs');
const [source,registration,option]=process.argv.slice(2),anchors=JSON.parse(fs.readFileSync(registration));
const names='arc1 arc2 arc3 arc4 arc5 arc6 arc7 soft load sink left1 left3 right1 right3'.split(' ');
const out=path.resolve(__dirname,'../local/r14/proof'),target=path.resolve(__dirname,'../v6/assets/megumi');
fs.mkdirSync(out,{recursive:true});fs.mkdirSync(target,{recursive:true});
(async()=>{
 const tiles=[],captions=[];
 for(const [i,name] of names.entries()){
   if(option==='--proof'&&!fs.existsSync(path.join(source,name+'_00001_.png')))continue;
   const base=i<7?'b0':i<10?'ready':'hang';
   const {cell}=await frame(name,null,null,base==='ready'?0:null,anchors[base],source,out);
   const left=i%5*336,top=Math.floor(i/5)*384;
   tiles.push({left,top,input:cell});
   captions.push({left,top:top+356,input:Buffer.from('<svg width="108" height="28"><text x="4" y="20" font-size="20" fill="#fcce92">'+name+'</text></svg>')});
 }
 const plate=()=>sharp({create:{width:1680,height:1152,channels:4,background:'#00000000'}});
 const contact=await plate().composite(tiles.concat(captions)).png().toBuffer();
 await sharp(contact).flatten({background:'#1c1015'}).resize(1050).jpeg({quality:93}).toFile(path.join(out,'frames.jpg'));
 if(option!=='--proof')await plate().composite(tiles).webp({quality:94,alphaQuality:100,effort:5}).toFile(path.join(target,'drag.webp'));
 console.log(tiles.length,'drawings');
})().catch(e=>{console.error(e);process.exitCode=1});
