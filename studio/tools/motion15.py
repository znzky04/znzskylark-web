"""Render in-betweens with local ComfyUI's RIFE model. No changes to the ComfyUI install."""
from pathlib import Path
import json
import sys
import subprocess
from functools import lru_cache
import cv2 as cv
import numpy as np
import torch
import torch.nn.functional as F
from safetensors.torch import load_file
from comfy_extras.nodes_frame_interpolation import FrameInterpolationModelLoader

ROOT = Path(__file__).resolve().parents[1]
WORK = ROOT / 'local/r15'
ART = ROOT / 'v6/assets/megumi'
W, H = 336, 384
cv.setNumThreads(2)
device = 'cuda' if torch.cuda.is_available() else 'cpu'
net = FrameInterpolationModelLoader._detect_and_load(load_file(WORK/'rife_v4.26.safetensors')).eval().to(device)
data = json.loads(subprocess.check_output(['node','-e',"""
global.window={};require('./v6/sprite.js');require('./v6/performance.js');
const {main,extra}=window.createHuiSprite;
const {sequences}=window.huiPerformance;
console.log(JSON.stringify({main,extra,sequences}));
"""],cwd=ROOT))
arts = {}
for file,names,cols in [('hanger',data['extra'],5),('base',data['main'],6)]:
    sheet = cv.imread(str(ART/('drag.webp' if file=='hanger' else '../hui-frames.webp')),cv.IMREAD_UNCHANGED)
    for i,name in enumerate(names):
        y,x = i//cols*H,i%cols*W
        arts[name] = cv.cvtColor(sheet[y:y+H,x:x+W], cv.COLOR_BGRA2RGBA)

# Let the model see RGB on a neutral stage. Keep the two final flow fields and
# occlusion mask so transparent edges follow exactly the same paths as color.
final = {}
warp = net.warp
def remember(img, flow):
    if img.size(1)==3:
        final['flow']=(final.get('flow',[])+[flow])[-2:]
    return warp(img,flow)
net.warp=remember
def capture(_model,_inputs,out):
    final['weight'] = out[1].sigmoid()
net.blocks[-1].register_forward_hook(capture)

@lru_cache(maxsize=16)
def tensor(name):
    a=torch.tensor(arts[name],device=device,dtype=torch.float32).permute(2,0,1)[None]/255
    a=F.pad(a,(24,24,0,0))
    a[:,:3]*=a[:,3:]
    return a

@torch.inference_mode()
def tween(first, second, times):
    if not len(times):
        return []
    if first==second:
        return [arts[first]]*len(times)
    if len(times)>6:
        return tween(first,second,times[:6])+tween(first,second,times[6:])
    n=len(times)
    a,b=[tensor(k).expand(n,-1,-1,-1) for k in (first,second)]
    phase=torch.tensor(times,device=device,dtype=a.dtype)[:,None,None,None].expand(-1,1,H,384)
    net(a[:,:3]+.24*(1-a[:,3:]),b[:,:3]+.24*(1-b[:,3:]),phase)
    f0,f1=final['flow']
    out=torch.lerp(warp(b,f1),warp(a,f0),final['weight'])[:,:,:,24:24+W]
    final.clear()
    out[:,:3]/=out[:,3:].clamp(min=1/255)
    return list((out.clamp_(0,1)*255).round().byte().permute(0,2,3,1).contiguous().cpu().numpy())

def bridge(first,second,n):
    # Use the same eyes/feet on the way back, with an eased turn at both ends.
    times = [i/n for i in range(1,n)]
    if n>=5:
        times = [.45*t + .55*t*t*(3-2*t) for t in times]
    return [arts[first], *tween(first,second,times)]

def strip(name,frames,width,cols):
    h=width*H//W
    sheet=np.zeros((((len(frames)+cols-1)//cols)*h,cols*width,4),np.uint8)
    for i,img in enumerate(frames):
        x,y=(i%cols)*width,(i//cols)*h
        sheet[y:y+h,x:x+width]=cv.resize(img,(width,h),interpolation=cv.INTER_AREA)
    cv.imwrite(str(WORK/(name+'.webp')),cv.cvtColor(sheet,cv.COLOR_RGBA2BGRA),[cv.IMWRITE_WEBP_QUALITY,86])

def interactive():
    # 0..24 left to right, 25..30 pickup, 31..35 wink and 36..47 landing.
    swing=[]
    for a,b in [('trailingL','left3'),('left3','hang'),('hang','right3'),('right3','trailingR')]:
        swing+=bridge(a,b,6)
    swing.append(arts['trailingR'])
    pickup=bridge('b0','hang',6)
    wink=bridge('b0','wink',5)
    land=bridge('hang','ready',4)+bridge('ready','dip',3)+bridge('dip','b0',5)
    strip('touch',swing+pickup+wink+land,252,8)

def premiere(mode):
    keys=[(k,round(ms*.03)) for k,ms in data['sequences'][mode]]
    frames=[]
    for i,(pose,n) in enumerate(keys):
        nxt=keys[min(i+1,len(keys)-1)][0]
        frames.extend(bridge(pose,nxt,n))
    # Travel and effects are applied AFTER interpolation. The model sees
    # the original poses, never a displaced shadow or a floating music note.
    count=len(frames)
    old_count=dict(hop=39,wave=46,walk=50,groove=63,nap=126,peek=47)[mode]
    effect=subprocess.check_output(['node','-e',f"""
        const fx=require('./tools/film14.cjs');
        for(let i=0;i<{count};i++)process.stdout.write(fx('{mode}',i*{old_count/count}));
        """],cwd=ROOT)
    effect=np.frombuffer(effect,dtype=np.uint8).reshape(count,H,W,4)
    result=[]
    for i,base in enumerate(frames):
        t=i/(count-1)
        env=np.sin(np.pi*t)**2
        x=y=angle=0.
        if mode=='hop' and 9<i<14:
            # Accelerate out of the crouch instead of snapping to take-off.
            y=[86,79,68,55][i-10]-np.nonzero(base[:,:,3]>184)[0].min()
        if mode=='hop' and 14<=i<=31:
            # Match the top of the headphones across the change of pose.
            u=(i-14)/17
            top=np.nonzero(base[:,:,3]>184)[0].min()
            y=43-36*4*u*(1-u)-top
        if mode=='groove':
            angle=3.8*np.sin(4*np.pi*t)*env**.5
            y=-5*np.sin(4*np.pi*t)**2*env
        if mode=='walk':
            angle=-2*np.sin(t*np.pi*4)*env
            y=-9*np.sin((i-7)*np.pi/10)**2*env
            x=6*np.sin(t*np.pi*4)*env
        if mode=='peek':
            angle=env*2.5*np.sin(t*np.pi*3)
            y=-9*np.exp(-((i-34)/4)**2)
        if mode=='wave':
            angle=-2.2*np.sin(np.pi*t)**2+.95*np.sin(4*np.pi*t)*env
        if mode=='nap':
            angle=-1.2*env*np.cos((i-53)*np.pi/26)
            y=-3*env*(1+np.cos((i-43)*np.pi/26))/2
        a=base.astype(np.float32)/255
        a[:,:,:3]*=a[:,:,3:]
        if abs(x)+abs(y)+abs(angle)>.01:
            mat=cv.getRotationMatrix2D((W/2,359),angle,1.)
            mat[:,2]+=(x,y)
            a=cv.warpAffine(a,mat,(W,H),flags=cv.INTER_LINEAR)
        v=effect[i].astype(np.float32)/255
        a*=1-v[:,:,3:]
        a[:,:,:3]+=v[:,:,:3]*v[:,:,3:]
        a[:,:,3:]+=v[:,:,3:]
        a[:,:,:3]/=np.maximum(a[:,:,3:],1/255)
        rgba=np.clip(a*255+.5,0,255).astype(np.uint8)
        # Extend colors a couple of pixels into the matte for YUV subsampling.
        empty=rgba[:,:,3]<2
        rgba[empty,:3]=cv.dilate(rgba[:,:,:3],np.ones((3,3),np.uint8),iterations=2)[empty]
        result.append(rgba)
    strip(mode,result,168,10)
    output=WORK/(mode+'.webm')
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','rawvideo','-s','336x384',
        '-pix_fmt','rgba','-framerate','30','-i','pipe:0','-an','-c:v','libvpx-vp9',
        '-row-mt','1','-threads','4','-pix_fmt','yuva420p','-b:v','0','-crf','16',
        '-auto-alt-ref','0','-cpu-used','3',str(output)],input=np.stack(result).tobytes(),check=True)
    print(mode,count,output.stat().st_size,flush=True)

if __name__=='__main__':
    for item in sys.argv[1:] or ['touch','nap','groove','peek','walk','hop','wave']:
        if item=='touch':
            interactive()
        else:
            premiere(item)
