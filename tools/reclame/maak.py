import asyncio,subprocess,os,base64,sys
from playwright.async_api import async_playwright
W='/home/claude/atc'; U='/home/claude/atc/reclame-uit'; os.makedirs(U,exist_ok=True)
T={ # sleutel: (kop en, onder en, kop nl, onder nl)
 'schiphol':('Ground and tower at Schiphol','From push and start to contact departure','Ground en Tower op Schiphol','Van push en start tot contact departure'),
 'radio':('Talk to every pilot','They ask, you answer, they read it back','Praat met elke piloot','Zij vragen, jij antwoordt, zij herhalen het'),
 'kennedy':('12 real airports','Real runways and taxiways','12 echte vliegvelden','Echte banen en taxibanen'),
 'heathrow':('Approach radar','Heading, altitude, speed and ILS','Naderingsradar','Koers, hoogte, snelheid en ILS'),
 'vensters':('Each screen in its own window','Put them on any monitor','Elk scherm in een eigen venster','Zet ze op elke monitor'),
 'velden':('12 airports','','12 vliegvelden','')}
VELDEN=[('EHAM','Amsterdam Schiphol'),('EGLL','London Heathrow'),('KJFK','New York Kennedy'),('EDDF','Frankfurt'),('EBBR','Brussels'),('EDDL','Düsseldorf'),('EGCC','Manchester'),('KSAN','San Diego'),('EHBK','Maastricht'),('EDDG','Münster Osnabrück'),('EGLC','London City'),('KBTV','Burlington')]
CSS=f'''@font-face{{font-family:B;src:url(file://{W}/css/lettertype/b612-latin-400-normal.woff2)}}@font-face{{font-family:B;font-weight:700;src:url(file://{W}/css/lettertype/b612-latin-700-normal.woff2)}}@font-face{{font-family:M;font-weight:700;src:url(file://{W}/css/lettertype/b612-mono-latin-700-normal.woff2)}}
*{{box-sizing:border-box;margin:0}}body{{background:#0a1a2b;color:#fff;font-family:B;overflow:hidden;position:relative}}h1{{font-size:61px;white-space:nowrap;line-height:1.08;letter-spacing:-.01em}}p{{font-size:36px;line-height:1.3;color:#a9c4d8;margin-top:18px}}
.kop{{position:absolute;left:64px;right:64px}}.scherm{{position:absolute;background:#0a1a2b center/cover;border:10px solid #22394f;outline:2px solid #3b5f7e}}.voet{{position:absolute;background:#22394f}}img{{display:block}}
.lijst div{{display:flex;gap:44px;font-size:46px;line-height:1.72}}.lijst b{{font-family:M;color:#ffd34e;width:130px}}'''
def F(n): return f'file:///tmp/r/{n}'
def monitor(x,y,b,h,beeld,extra='cover'): return f'<div class=scherm style="left:{x}px;top:{y}px;width:{b}px;height:{h}px;background-image:url({F(beeld)});background-size:{extra}"></div><div class=voet style="left:{x+b/2-22}px;top:{y+h}px;width:44px;height:46px"></div><div class=voet style="left:{x+b/2-110}px;top:{y+h+46}px;width:220px;height:12px"></div>'
def opstelling(y): return monitor(60,y,960,540,'v_kaart.png')+monitor(60,y+650,300,330,'v_lijst.png','cover').replace('background-size:cover','background-size:96% auto;background-repeat:no-repeat;background-position:8px 10px')+monitor(390,y+650,300,330,'v_nadering.png').replace('background-size:cover','background-size:auto 88%;background-position:55% 60%;background-repeat:no-repeat')+monitor(720,y+650,300,330,'v_radio.png').replace('background-size:cover','background-size:96% auto;background-repeat:no-repeat;background-position:8px 10px')
logo=lambda b:f'<img src="file://{W}/beeld/logo.svg" width={b}>'
def lijst(y): return f'<div class="kop lijst" style="top:{y}px">'+''.join(f'<div><b>{a}</b>{n}</div>' for a,n in VELDEN)+'</div>'
async def beeld(b,html,w,h,uit,schaal=1,door=False):
    pg=await b.new_page(viewport={'width':w,'height':h},device_scale_factor=schaal); f='/tmp/r/tmp.html'; open(f,'w').write(f'<!DOCTYPE html><meta charset=utf-8><style>{CSS}</style><body style="width:{w}px;height:{h}px{";background:none" if door else ""}">{html}'); await pg.goto('file://'+f); await pg.evaluate('document.fonts.ready'); await pg.wait_for_timeout(80); await pg.screenshot(path=uit,omit_background=door); await pg.close()
def kop(k,i,y): return f'<div class=kop style="top:{y}px"><h1>{T[k][i*2]}</h1>'+(f'<p>{T[k][i*2+1]}</p>' if T[k][i*2+1] else '')+'</div>'
async def m():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
        for i,t in enumerate(('en','nl')):
            os.makedirs(f'{U}/{t}',exist_ok=True)
            for nr,k in enumerate(('schiphol','radio','kennedy','heathrow','vensters'),1):
                bodem=opstelling(250) if k=='vensters' else f'<img src="{F("p_"+k+".png")}" width=918 style="position:absolute;left:81px;top:270px">'
                await beeld(b,bodem+kop(k,i,56)+f'<div style="position:absolute;left:64px;bottom:24px"></div>',1080,1350,f'{U}/{t}/post-{nr}-{k}-{t}.png')
            await beeld(b,kop('velden',i,64)+lijst(200)+f'<div style="position:absolute;left:52px;bottom:52px">{logo(360)}</div>',1080,1350,f'{U}/{t}/post-6-airports-{t}.png')
            for k in ('schiphol','radio','kennedy','heathrow','vensters'): await beeld(b,kop(k,i,150),1080,1920,f'/tmp/r/o_{k}_{t}.png',door=True)
            await beeld(b,kop('velden',i,150)+lijst(300),1080,1920,f'/tmp/r/k_velden_{t}.png')
            await beeld(b,kop('vensters',i,150)+opstelling(430),1080,1920,f'/tmp/r/k_vensters_{t}.png')
            await beeld(b,f'<div style="position:absolute;left:130px;top:720px">{logo(820)}<p style="font-size:52px;color:#fff;margin:70px 0 0 0;text-align:center">atc.skln.nl</p></div>',1080,1920,f'/tmp/r/k_eind_{t}.png')
        await beeld(b,f'<img src="{F("desk.png")}" width=1200 style="position:absolute;left:0;top:0"><div style="position:absolute;left:0;top:0;width:470px;height:630px;background:#0a1a2b"></div><div style="position:absolute;left:40px;top:215px">{logo(400)}</div>',1200,630,f'{W}/beeld/deel.png')
        await beeld(b,f'<div style="position:absolute;left:60px;top:60px">{logo(900)}</div>',1020,440,f'{U}/logo-donkere-achtergrond.png',2)
        await beeld(b,f'<div style="position:absolute;left:60px;top:60px">{logo(900)}</div>',1020,440,f'{U}/logo-doorzichtig-wit.png',2,True)
        await beeld(b,f'<div style="position:absolute;left:60px;top:60px"><img src="file://{W}/beeld/logo-donker.svg" width=900></div>',1020,440,f'{U}/logo-doorzichtig-donker.png',2,True)
        await beeld(b,f'<img src="file://{W}/beeld/icoon.svg" width=1080>',1080,1080,f'{U}/profielfoto.png')
        await b.close()
for k,t in (('schiphol',1.5),('kennedy',2),('radio',4.6),('heathrow',2)): subprocess.run(['ffmpeg','-v','error','-y','-ss',str(t),'-i',f'/tmp/r/{k}.mp4','-frames:v','1',f'/tmp/r/p_{k}.png'],check=True)
asyncio.run(m())
