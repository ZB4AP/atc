import asyncio,subprocess,sys,os
from lib import *
def enc(naam,w,h): return subprocess.Popen(['ffmpeg','-v','error','-y','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-vf',f'scale={w}:{h},format=yuv420p','-c:v','libx264','-crf','14','-preset','veryfast',f'/tmp/r/{naam}.tmp.mp4'],stdin=subprocess.PIPE)
async def film(pg,naam,n,per,w=1080,h=1200):
    e=enc(naam,w,h)
    for i in range(n):
        await per(pg,i); e.stdin.write(await pg.screenshot(type='jpeg',quality=92))
    e.stdin.close(); assert e.wait()==0; os.rename(f'/tmp/r/{naam}.tmp.mp4',f'/tmp/r/{naam}.mp4'); print(naam,n)
KAART='.venster,#kop,#balk,#regel,#tip,.hoek,#zoomveld,#tabs{display:none!important}#kaart{inset:0!important}'
KIES="()=>{const e=document.querySelector('#lijst .roept');if(e)e.click()}"; KLIK="()=>{const g=document.querySelector('#knoppen .goed');if(g)g.click()}"
async def a(b):
    pg=await begin(b,'eham',{'width':680,'height':756},1.5883,druk=26); await loop(pg,17); await pg.add_style_tag(content=KAART); await pg.evaluate("()=>{document.querySelector('#vlak').dataset.tab='geen'}")
    async def per(pg,i):
        if i%8==0: await pg.evaluate(KIES)
        if i%8==3: await pg.evaluate(KLIK)
        await pg.evaluate('stap(200,4)')
    await pg.evaluate("()=>{dispatchEvent(new Event('resize'));document.querySelector('#zoomveld').click()}"); await pg.wait_for_timeout(200); await pg.evaluate('()=>{stap(33,3);document.querySelector("#zoomveld").click()}')
    await film(pg,'schiphol',135,per)
async def c(b):
    pg=await begin(b,'kjfk',{'width':680,'height':756},1.5883,druk=26); await loop(pg,16); await pg.add_style_tag(content=KAART); await pg.evaluate("()=>{document.querySelector('#vlak').dataset.tab='geen'}")
    async def per(pg,i):
        if i%8==0: await pg.evaluate(KIES)
        if i%8==3: await pg.evaluate(KLIK)
        await pg.evaluate('stap(200,4)')
    await pg.evaluate("()=>{dispatchEvent(new Event('resize'));document.querySelector('#zoomveld').click()}"); await pg.wait_for_timeout(200); await pg.evaluate('()=>{stap(33,3);document.querySelector("#zoomveld").click()}')
    await film(pg,'kennedy',100,per)
async def r(b):
    for poging in range(8):
        pg=await begin(b,'ehbk',{'width':540,'height':600},2,druk=26); await loop(pg,5); await pg.click('#tabs button:has-text("Radio")')
        async def per(pg,i):
            if i%30==4: await pg.evaluate(KIES)
            if i%30==18: await pg.evaluate("()=>{const g=document.querySelector('#knoppen .goed');if(g)g.style.outline='4px solid #fff'}")
            if i%30==24: await pg.evaluate(KLIK)
            await pg.evaluate("()=>{stap(180,2);const r=document.querySelector('#radio');r.scrollTop=r.scrollHeight}")
        voor=await pg.evaluate("document.querySelectorAll('#radio .atc').length")
        await film(pg,'radio',165,per); n=await pg.evaluate("document.querySelectorAll('#radio .atc').length")-voor; print('opdrachten',n); await pg.context.close()
        if n>=5: break
async def h(b):
    pg=await begin(b,'egll',{'width':680,'height':756},1.5883,pos='app',druk=36,niveau='Intermediate'); await pg.evaluate('()=>{for(let i=0;i<40;i++)stap(200,30)}'); await pg.add_style_tag(content='.venster,#kop,#regel,#tip,.hoek,#zoomveld,#ptt,#tabs{display:none!important}#kaart{inset:0!important}')
    async def per(pg,i): await pg.evaluate('stap(240,4)')
    await pg.evaluate("()=>{dispatchEvent(new Event('resize'));document.querySelector('#zoomveld').click()}"); await pg.wait_for_timeout(200); await pg.evaluate('()=>{stap(33,3);document.querySelector("#zoomveld").click()}')
    await film(pg,'heathrow',100,per)
async def m():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS)
        for f in (a,c,r,h):
            if len(sys.argv)<2 or f.__name__ in sys.argv[1]: await f(b)
        await b.close()
asyncio.run(m())
