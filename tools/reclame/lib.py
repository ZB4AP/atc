import asyncio,sys
from playwright.async_api import async_playwright
sys.path.insert(0,'/tmp'); 
ARGS=['--no-sandbox','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']
async def begin(b,veld,vp,schaal,niveau='Beginner',pos='beide',druk=20,weer='mooi'):
    c=await b.new_context(viewport=vp,device_scale_factor=schaal,permissions=['microphone']); pg=await c.new_page(); pg.on('pageerror',lambda e:print('ERR',str(e)[:200]))
    await pg.add_init_script(path='/tmp/klok.js'); await pg.goto('http://127.0.0.1:8123/'); await pg.wait_for_timeout(700); await pg.click('#single')
    for n,w in (('veld',veld),('positie',pos),('weer',weer)): await pg.check(f'[name={n}][value={w}]',force=True)
    await pg.click(f'#niveaus >> text={niveau}')
    await pg.evaluate("d=>{for(const n of ['aankomst','vertrek']){const e=document.querySelector(`[name=${n}]`);e.value=d;for(const k of ['input','change'])e.dispatchEvent(new Event(k,{bubbles:true}))}}",druk)
    await pg.wait_for_timeout(500); await pg.click('#startform .hoofdknop'); await pg.wait_for_timeout(900); await pg.add_script_tag(path='/tmp/r/bot.js'); return pg
async def loop(pg,min_):
    for i in range(int(min_*60/4)): await pg.evaluate("()=>{stap(200,18);bot()}"); 
    await pg.wait_for_timeout(100)
