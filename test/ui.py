# Passa pelo app como uma pessoa no iPhone: entrada, banco, cuidado, menu e telas novas.
import json, sys, time
from playwright.sync_api import sync_playwright
B = 'http://127.0.0.1:8787'
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
errs = []
def shot(page, n):
    page.screenshot(path=f'/tmp/ui/{n}.png')
FECHA = """(()=>{const go=()=>new MutationObserver(()=>{for(const id of ['t3','cqv']){const t=document.getElementById(id);if(t&&!t.hidden&&!t.dataset.auto){t.dataset.auto='1';setTimeout(()=>{document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));setTimeout(()=>{t.dataset.auto=''},500)},300)}}}).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','class']});if(document.documentElement)go();else document.addEventListener('DOMContentLoaded',go);if(!window.recapNovo)try{if(!localStorage.getItem('desatou-recap-visto')){const d=new Date(),y=d.getFullYear(),m=k=>{const x=new Date(y,d.getMonth()-k,1);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')};localStorage.setItem('desatou-recap-visto',JSON.stringify([m(0),m(1),'ano:'+y,'ano:'+(y-1),'gerar:'+y,'gerar:'+(y-1)]))}}catch(e){}})()"""  # fecha sozinho a comemoração dos troféus de teste (só a dona vê) e dá os recaps como vistos, senão o recado do Dito muda com o dia do mês
with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    ctx = br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, user_agent=UA, is_mobile=True, has_touch=True, locale='pt-BR', timezone_id='America/Sao_Paulo')
    ctx.add_init_script(FECHA);ctx.add_init_script("try{localStorage.setItem('gestor-cofre-depois','9999999999999')}catch(e){}")
    page = ctx.new_page()
    page.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    page.on('console', lambda m: m.type == 'error' and errs.append('console: ' + m.text))
    page.goto(B + '/?convite=k7q2mz')
    page.wait_for_timeout(1500); shot(page, '01-instalar')
    page.click('#gwGo'); page.wait_for_timeout(400); shot(page, '02-entrar')
    assert page.input_value('#gwInv') == 'K7Q2MZ', 'convite não veio do link'
    page.click('#gwNewB'); page.wait_for_timeout(3500); shot(page, '03-depois-de-entrar')
    tok = page.evaluate("localStorage.getItem('gestor-token')")
    assert tok and len(tok) > 30, 'sem chave'
    page.evaluate("localStorage.setItem('fin-ob-later', String(Date.now()))")
    page.reload(); page.wait_for_timeout(4000); shot(page, '04-inicio-sem-banco')
    page.click('[data-vact=banco]'); page.wait_for_timeout(900); shot(page, '05-conectar-banco')
    page.click('[data-vcx=pluggy]'); page.wait_for_timeout(700)
    page.fill('#wbId', 'client-abc-123'); page.fill('#wbSec', 'segredo-bom-123'); page.fill('#wbItem', 'item-123')
    page.click('#wbForm .cap.yel'); page.wait_for_timeout(3500); shot(page, '06-inicio-com-banco')
    page.click('[data-vprofile] >> visible=true'); page.wait_for_timeout(700); shot(page, '07-menu')
    page.evaluate("document.querySelector('#sheet').scrollTop=9999"); page.wait_for_timeout(300); shot(page, '08-menu-fim')
    page.click('#mwCuid'); page.wait_for_timeout(600); shot(page, '09-cuidado')
    page.click('[data-cdt=nd]'); page.wait_for_timeout(700); page.click('[data-cdm=diminuir]'); page.wait_for_timeout(300); page.fill('#cdLim', '1.000'); page.click('[data-cdok=meta]'); page.wait_for_timeout(900)
    page.click('[data-cdp]:has-text("Fulano")'); page.wait_for_timeout(300); page.click('[data-cdok=onde]'); page.wait_for_timeout(900); page.click('[data-cdok=pula]'); page.wait_for_timeout(2000); shot(page, '10-meu-cuidado')
    for _ in range(4):
        if not page.evaluate("VIO.P.stack.length"): break
        page.evaluate("document.querySelector('#scrim').click()"); page.wait_for_timeout(500)
    shot(page, '10-inicio-com-cuidado')
    page.click('[data-vprofile] >> visible=true'); page.wait_for_timeout(500); page.click('#mwPush'); page.wait_for_timeout(700); shot(page, '11-notificacoes')
    page.evaluate("document.querySelector('#scrim').click()"); page.wait_for_timeout(300)
    page.click('[data-vprofile] >> visible=true'); page.wait_for_timeout(500); page.click('#mwInv'); page.wait_for_timeout(1200); shot(page, '12-convite')
    page.evaluate("document.querySelector('#scrim').click()"); page.wait_for_timeout(300)
    page.click('[data-vprofile] >> visible=true'); page.wait_for_timeout(500); page.click('#mwKey'); page.wait_for_timeout(600); shot(page, '13-chave')
    page.evaluate("document.querySelector('#scrim').click()"); page.wait_for_timeout(300)
    page.click('[data-vprofile] >> visible=true'); page.wait_for_timeout(500); page.click('#mConq'); page.wait_for_timeout(1200); shot(page, '14-conquistas')
    page.evaluate("document.querySelector('#scrim').click()"); page.wait_for_timeout(300)
    page.click('[data-vprofile] >> visible=true'); page.wait_for_timeout(500); page.click('#mPriv'); page.wait_for_timeout(600); shot(page, '15-privacidade')
    page.evaluate("document.querySelector('#scrim').click()"); page.wait_for_timeout(300)
    page.goto(B + '/#gestor'); page.wait_for_timeout(3500); shot(page, '16-sem-aba-de-conversa')
    st = page.evaluate("fetch('/api/data',{headers:{authorization:'Bearer '+localStorage.getItem('gestor-token')}}).then(r=>r.json())")
    print('estado no servidor:', json.dumps({k: st['state'].get(k) for k in ('cuidado', 'budgets')}, ensure_ascii=False))
    print('hash final:', page.evaluate('location.hash'), '| abas visíveis:', page.evaluate("[...document.querySelectorAll('.tabs a')].filter(a=>a.offsetParent).map(a=>a.dataset.t).join(',')"))
    br.close()
print('\n'.join(errs) or 'sem erros no console')
