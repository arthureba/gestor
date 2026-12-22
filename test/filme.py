# Filma uma transição quadro a quadro: dispara a ação, congela as animações e avança o relógio delas.
# uso: python3 test/filme.py SAIDA.jpg "preparo js" "ação js" "0,60,120,200,300,420,560"
import sys, io
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw
B = 'http://127.0.0.1:8787'
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1 GestorApp/1'
out, prep, act, ts = sys.argv[1], sys.argv[2], sys.argv[3], [int(x) for x in sys.argv[4].split(',')]
with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=1, user_agent=UA, is_mobile=True, has_touch=True, locale='pt-BR', timezone_id='America/Sao_Paulo', storage_state='/tmp/ui/state.json')
    ctx.add_init_script("document.addEventListener('DOMContentLoaded',()=>{const st=document.createElement('style');st.textContent='#t3{display:none!important}';document.head.appendChild(st)})")
    ctx.add_init_script("""(()=>{const go=()=>new MutationObserver(()=>{for(const id of ['t3','cqv']){const t=document.getElementById(id);if(t&&!t.hidden&&!t.dataset.auto){t.dataset.auto='1';setTimeout(()=>{document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));setTimeout(()=>{t.dataset.auto=''},500)},300)}}}).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','class']});if(document.documentElement)go();else document.addEventListener('DOMContentLoaded',go)})()""")  # a comemoração dos troféus de teste fecha sozinha
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(B + '/'); pg.wait_for_timeout(3500)
    if prep: pg.evaluate(prep); pg.wait_for_timeout(900)
    pg.evaluate("window.__T0=performance.now()")
    pg.evaluate(act)
    pg.evaluate("document.getAnimations().forEach(a=>a.pause())")
    frames = []
    for t in ts:
        pg.evaluate(f"document.getAnimations().forEach(a=>{{try{{a.pause();a.currentTime={t}}}catch(e){{}}}})")
        pg.wait_for_timeout(30)
        frames.append((t, Image.open(io.BytesIO(pg.screenshot())).convert('RGB')))
    br.close()
w = 200
ims = [(t, im.resize((w, int(w * im.size[1] / im.size[0])))) for t, im in frames]
h = ims[0][1].size[1]
sheet = Image.new('RGB', (len(ims) * (w + 4), h + 24), (30, 30, 34))
d = ImageDraw.Draw(sheet)
for i, (t, im) in enumerate(ims):
    sheet.paste(im, (i * (w + 4), 24)); d.text((i * (w + 4) + 6, 5), f'{t} ms', fill=(230, 230, 240))
sheet.save(out, quality=82)
print('ok', out, 'erros:', errs or 'nenhum')
