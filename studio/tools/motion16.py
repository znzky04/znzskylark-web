"""Four grounded takes. Use the local ComfyUI model and complete RGBA keys from round 15."""
import subprocess
import sys
import cv2 as cv
import numpy as np
import motion15 as source

ROOT, W, H = source.ROOT, source.W, source.H
OUT = ROOT / "local/r16"
OUT.mkdir(parents=True, exist_ok=True)
source.WORK = OUT  # Only the output strip. Model and registered sheets stay in place.

# Only the eight selected in-betweens are present in the browser atlas.
sheet = cv.imread(str(source.ART/'bridges.webp'),cv.IMREAD_UNCHANGED)
for i, key in enumerate('midA midB midC ear joy secret rubB rubC'.split()):
    x, y = i%4*W, i//4*H
    source.arts[key]=cv.cvtColor(sheet[y:y+H,x:x+W],cv.COLOR_BGRA2RGBA)

# frame, lean in degrees (about the supporting shoe), vertical travel of the crown
# in pixels. No independent face, limb or hair transformations.
marks = {
    "groove": [(0,0,0),(8,-1,1),(14,-2.2,-2),(21,0,1),(25,2.9,6),
               (34,0,-1),(40,-2.9,5),(48,-.4,-2),(54,1.7,3),(62,-.5,-1),(69,0,0)],
    "walk": [(0,0,0),(7,1,6),(15,-1.6,-4),(23,.6,7),(32,-1.1,-6),
             (40,.8,9),(47,-1.2,-4),(55,.2,3),(59,0,0)],
    "peek": [(0,0,0),(8,-.8,-2),(16,-2,2),(21,-2.4,4),(24,-1.8,9),
             (31,1.5,-6),(36,1.2,1),(43,.3,-2),(54,-.45,1),(61,0,0)],
    "nap": [(0,0,0),(12,.9,2),(22,2,8),(28,1.3,3),(34,1.8,5),(49,3.8,15),
            (62,1.3,4),(70,1.9,6),(84,4.1,17),(94,2,8),(101,-.8,-3),
            (106,.25,2),(110,0,0)]
}

def eased(t):
    return t*t*(3-2*t)

def direction(mode, i):
    poses = marks[mode]
    for (a, r, y), (b, s, z) in zip(poses, poses[1:]):
        if i <= b:
            t=eased((i-a)/(b-a))
            return r+(s-r)*t, y+(z-y)*t
    return 0,0

def feature(img):
    # Measure change on the dark stage at the actual approximate viewing size.
    x = img.astype(np.float32)
    return cv.resize((x[:,:,:3]-32)*(x[:,:,3:]/255), (84,96), interpolation=cv.INTER_AREA)

def passage(a,b,n):
    if a==b:
        return [source.arts[a]]*n
    # RIFE's phase is not proportional to apparent distance, particularly around
    # eyelids and the silhouettes of hands. Measure the passage before timing it.
    samples = np.linspace(0.,1.,max(n+1,13))
    ref = [source.arts[a], *source.tween(a,b,list(samples[1:-1])), source.arts[b]]
    delta = np.abs(np.diff(np.stack([feature(img) for img in ref]),axis=0)).mean(axis=(1,2,3))
    distance = np.r_[0,np.cumsum(delta+delta.mean()*.2)]
    progress = np.arange(1,n)/n
    times = np.interp((.55*progress+.45*eased(progress))*distance[-1],distance,samples)
    return [ref[0], *source.tween(a,b,list(times))]

def render(mode):
    keys=[(k,round(ms*.03)) for k,ms in source.data['sequences'][mode]]
    frames=[]
    for idx,(a,n) in enumerate(keys):
        frames.extend(passage(a,keys[min(idx+1,len(keys)-1)][0],n))
    count=len(frames)
    assert marks[mode][-1][0]==count-1, (mode,count)
    effect=subprocess.check_output(['node','-e',f"""
        const fx=require('./tools/film14.cjs');
        for(let i=0;i<{count};i++)process.stdout.write(fx('{mode}',i,true));
    """],cwd=ROOT)
    fx=np.frombuffer(effect,dtype=np.uint8).reshape(count,H,W,4)
    result=[]
    for i,base in enumerate(frames):
        angle,drop=direction(mode,i)
        # Keep the floor fixed throughout the two fist pumps.
        anchor=168
        mat=cv.getRotationMatrix2D((anchor,359),angle,1.)
        mat[:,2]+=mat[:,1]*359*drop/313
        mat[:,1]*=1-drop/313
        img=base.astype(np.float32)/255
        img[:,:,:3]*=img[:,:,3:]
        img=cv.warpAffine(img,mat,(W,H),flags=cv.INTER_LINEAR)
        v=fx[i].astype(np.float32)/255
        img*=1-v[:,:,3:]
        img[:,:,:3]+=v[:,:,:3]*v[:,:,3:]
        img[:,:,3:]+=v[:,:,3:]
        img[:,:,:3]/=np.maximum(img[:,:,3:],1/255)
        rgba=np.clip(img*255+.5,0,255).astype(np.uint8)
        empty=rgba[:,:,3]<2
        rgba[empty,:3]=cv.dilate(rgba[:,:,:3],np.ones((3,3),np.uint8),iterations=2)[empty]
        result.append(rgba)
    source.strip(mode,result,168,10)
    output=OUT/(mode+'.webm')
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','rawvideo','-s','336x384',
        '-pix_fmt','rgba','-framerate','30','-i','pipe:0','-an','-c:v','libvpx-vp9',
        '-row-mt','1','-threads','4','-pix_fmt','yuva420p','-b:v','0','-crf','16',
        '-auto-alt-ref','0','-cpu-used','3',str(output)],input=np.stack(result).tobytes(),check=True)
    print(mode,count,output.stat().st_size,flush=True)

if __name__=='__main__':
    for name in sys.argv[1:] or marks:
        render(name)
