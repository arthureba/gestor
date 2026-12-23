# Traz a cópia dos dados do app antigo e confere se tudo aparece (sonhos com foto, cuidado, troféus).
import json, sys
from playwright.sync_api import sync_playwright
B = 'http://127.0.0.1:8787'
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
errs = []
FECHA = """(()=>{const go=()=>new MutationObserver(()=>{for(const id of ['t3','cqv']){const t=document.getElementById(id);if(t&&!t.hidden&&!t.dataset.auto){t.dataset.auto='1';setTimeout(()=>{document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));setTimeout(()=>{t.dataset.auto=''},500)},300)}}}).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','class']});if(document.documentElement)go();else document.addEventListener('DOMContentLoaded',go)})()"""  # fecha sozinho a comemoração dos troféus de teste (só a dona vê)
with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    ctx = br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, user_agent=UA, is_mobile=True, has_touch=True, locale='pt-BR', timezone_id='America/Sao_Paulo')
    ctx.add_init_script(FECHA);ctx.add_init_script("try{localStorage.setItem('gestor-cofre-depois','9999999999999')}catch(e){}")
    page = ctx.new_page()
    page.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    page.on('console', lambda m: m.type == 'error' and errs.append('console: ' + m.text))
    page.goto(B + '/'); page.wait_for_timeout(1200)
    page.click('#gwGo'); page.click('#gwNewB'); page.wait_for_timeout(3500)
    page.evaluate("localStorage.setItem('fin-ob-later', String(Date.now()))"); page.reload(); page.wait_for_timeout(3500)
    page.click('[data-vprofile] >> visible=true'); page.wait_for_timeout(500); page.click('#mwData'); page.wait_for_timeout(500)
    page.set_input_files('#wdImp', sys.argv[1]); page.wait_for_timeout(4000)
    page.screenshot(path='/tmp/ui/20-importado.png')
    page.click('[data-vact=banco]') if page.is_visible('[data-vact=banco]') else None
    page.wait_for_timeout(600)
    page.click('[data-vcx=pluggy]'); page.wait_for_timeout(700)
    page.fill('#wbId', 'client-abc-123'); page.fill('#wbSec', 'segredo-bom-123'); page.fill('#wbItem', 'item-123')
    page.click('#wbForm .cap.yel'); page.wait_for_timeout(3500)
    page.screenshot(path='/tmp/ui/21-com-banco.png')
    page.evaluate("scrollTo(0, 900)"); page.wait_for_timeout(800); page.screenshot(path='/tmp/ui/22-rolado.png')
    page.click('[data-vprofile] >> visible=true'); page.wait_for_timeout(500); page.click('#mConq'); page.wait_for_timeout(1200)
    page.evaluate("document.querySelector('#sheet').scrollTop=1100"); page.wait_for_timeout(400); page.screenshot(path='/tmp/ui/23-conquistas-cuidado.png')
    imgs = page.evaluate("[...document.querySelectorAll('img')].filter(i=>i.src.includes('/api/a/')).map(i=>[i.naturalWidth, i.src.split('/').pop().slice(0,8)])")
    print('fotos carregadas:', imgs)
    print('rótulo do teto:', page.evaluate("document.querySelector('[data-cap=cuid]') && getComputedStyle(document.querySelector('[data-cap=cuid]')).display"))
    br.close()
print('\n'.join(errs) or 'sem erros no console')
