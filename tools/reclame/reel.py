import subprocess,os
R='/tmp/r/'; U='/home/claude/atc/reclame-uit/'
V=['-c:v','libx264','-crf','17','-preset','veryfast','-pix_fmt','yuv420p','-r','30','-video_track_timescale','15360']
def sh(*a): subprocess.run(['ffmpeg','-v','error','-y',*a],check=True)
SC=[('schiphol',4.4),('radio',5.2),('kennedy',3.0),('heathrow',3.0),('vensters',2.6),('velden',2.8),('eind',2.6)]
for t in ('en','nl'):
    l=[]
    for k,d in SC:
        f=f'{R}s_{k}_{t}.mp4'
        if k in ('vensters','velden','eind'): sh('-framerate','30','-i',f'{R}k_{k}_{t}.png','-vf',f'format=yuv420p,loop=-1:1,trim=duration={d}',*V,f)
        else: sh('-f','lavfi','-i',f'color=0x0a1a2b:s=1080x1920:r=30:d={d}','-i',f'{R}{k}.mp4','-i',f'{R}o_{k}_{t}.png','-filter_complex','[0][1]overlay=0:380:shortest=1[a];[a][2]overlay=0:0,format=yuv420p','-t',str(d),*V,f)
        l.append(f)
    open(R+'l.txt','w').write(''.join(f"file '{f}'\n" for f in l)); sh('-f','concat','-safe','0','-i',R+'l.txt','-c','copy',f'{R}stil_{t}.mp4')
# Geluid: een radioklik met wat ruis bij elke overgang, verder zachte radioruis
import random,struct,wave,math
n=int(sum(d for _,d in SC)*44100); random.seed(3); g=[0.0]*n; lp=hp=0
for i in range(n):
    x=random.uniform(-1,1); lp+=.35*(x-lp); hp+=.05*(lp-hp); g[i]=(lp-hp)*.012
t0=0
for _,d in SC:
    s=int(t0*44100)
    for i in range(int(.16*44100)):
        if s+i<n: x=random.uniform(-1,1); lp+=.35*(x-lp); hp+=.05*(lp-hp); g[s+i]+=(lp-hp)*.22*math.exp(-i/44100*16)
    t0+=d
w=wave.open(R+'g.wav','wb'); w.setparams((1,2,44100,n,'NONE','')); w.writeframes(b''.join(struct.pack('<h',int(max(-1,min(1,x))*32000)) for x in g)); w.close()
for t in ('en','nl'): sh('-i',f'{R}stil_{t}.mp4','-i',R+'g.wav','-map','0:v','-map','1:a','-c:v','copy','-c:a','aac','-b:a','128k','-shortest','-movflags','+faststart',f'{U}reel-{t}.mp4')
