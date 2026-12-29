# Arena das dívidas: cria duas dívidas, olha o monstro, registra pagamento (golpe) e quita (derrota).
import os, sys
from playwright.sync_api import sync_playwright
B = 'http://127.0.0.1:8787'
UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
OUT = '/tmp/ui_arena'
os.makedirs(OUT, exist_ok=True)
errs = []
def shot(page, n):
    page.screenshot(path=f'{OUT}/{n}.png')
def nova(page, nome, total, pago, juros=None):
    page.click('#vPlus'); page.wait_for_timeout(600); page.click('#sheetBody [data-act=debt]'); page.wait_for_timeout(500)
    page.fill('#dfName', nome); page.fill('#dfTotal', total); page.fill('#dfPaid', pago)
    if juros is not None: page.fill('#dfJur', juros)
    page.click('#debtForm [type=submit]'); page.wait_for_timeout(1200)
FECHA = """(()=>{const go=()=>new MutationObserver(()=>{for(const id of ['t3','cqv']){const t=document.getElementById(id);if(t&&!t.hidden&&!t.dataset.auto){t.dataset.auto='1';setTimeout(()=>{document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));setTimeout(()=>{t.dataset.auto=''},500)},300)}}}).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','class']});if(document.documentElement)go();else document.addEventListener('DOMContentLoaded',go)})()"""  # fecha sozinho a comemoração dos troféus de teste (só a dona vê)
with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'])
    ctx = br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, user_agent=UA, is_mobile=True, has_touch=True, locale='pt-BR', timezone_id='America/Sao_Paulo')
    ctx.add_init_script(FECHA);ctx.add_init_script("try{localStorage.setItem('gestor-cofre-depois','9999999999999')}catch(e){}")
    page = ctx.new_page()
    page.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    page.on('console', lambda m: m.type in ('error', 'warning') and errs.append(m.type + ': ' + m.text))
    page.goto(B + '/?convite=k7q2mz'); page.wait_for_timeout(1500)
    (page.click('#gwGo') if page.is_visible('#gwGo') else None); page.wait_for_timeout(400); shot(page, '00-entrada'); page.click('#gwNewB'); page.wait_for_timeout(3500)
    page.evaluate("localStorage.setItem('fin-ob-later', String(Date.now()))")
    page.goto(B + '/#dividas'); page.reload()
    try:
        page.wait_for_selector('#cqPop.on', timeout=12000); page.wait_for_timeout(500); shot(page, '01a-trofeu-ao-abrir')
        print('pop ao abrir:', page.evaluate("document.querySelector('#cqPop').innerText.replace(/\\n+/g,' | ')"))
    except Exception as x: print('sem pop de troféu', x)
    page.wait_for_timeout(4500); shot(page, '01b-arena-vazia')
    print('arena vazia:', page.evaluate("(()=>{const a=document.querySelector('#vDebts');return a&&!a.hidden?a.innerText.replace(/\\n+/g,' | '):'sem arena'})()"))
    page.click('[data-vprofile] >> visible=true'); page.wait_for_timeout(500); page.click('#mConq'); page.wait_for_timeout(1300); shot(page, '01c-conquistas')
    page.evaluate("document.querySelector('#sheet').scrollTop=520"); page.wait_for_timeout(400); shot(page, '01d-conquistas-2')
    page.evaluate("document.querySelector('#scrim').click()"); page.wait_for_timeout(500)
    nova(page, 'Cartão de crédito', '4.320', '0', '14,5')
    page.click('#vPlus'); page.wait_for_timeout(600); page.click('#sheetBody [data-act=debt]'); page.wait_for_timeout(500); page.fill('#dfName', 'Fatura'); page.wait_for_timeout(200)
    print('tipo adivinhado pra "Fatura":', page.input_value('#dfFam')); shot(page, '01-form')
    page.evaluate("document.querySelector('#scrim').click()"); page.wait_for_timeout(600)
    nova(page, 'Empréstimo do banco', '2.000', '1.200')
    page.evaluate('scrollTo(0,0)'); page.wait_for_timeout(2500); shot(page, '02-arena')
    print('arena:', page.evaluate("(()=>{const a=document.querySelector('#vDebts');return a&&!a.hidden?a.innerText.replace(/\\n+/g,' | '):'sem arena'})()"))
    print('vídeo:', page.evaluate("(()=>{const v=document.querySelector('#vStage .vmon img');return v?{src:v.currentSrc,ok:v.complete,w:v.naturalWidth}:null})()"))
    page.evaluate("document.querySelector('#vDebts').scrollIntoView({block:'center'})"); page.wait_for_timeout(1200); shot(page, '03-arena-centro')
    page.click('[data-vdord="1"]'); page.wait_for_timeout(1500); shot(page, '04-arena-perto')
    page.click('[data-vdord="0"]'); page.wait_for_timeout(1200)
    page.click('#vStage .vmon'); page.wait_for_timeout(1500); shot(page, '05-ficha')
    page.evaluate("(()=>{const d=document.querySelector('.da-d[data-d=pagar]');if(d)d.open=true})()"); page.fill('#payIn', '300'); page.click('[data-pay]'); page.wait_for_timeout(450); shot(page, '06-golpe-1')
    print('golpe:', page.evaluate("(()=>{const v=document.querySelector('.da-golpe');return v?v.innerText.replace(/\\n+/g,' '):'sem golpe'})()"))
    page.wait_for_timeout(500); shot(page, '07-golpe-2'); page.wait_for_timeout(1500); shot(page, '08-depois')
    page.evaluate("document.querySelector('#scrim').click()"); page.wait_for_timeout(600)
    page.click('[data-vdord="1"]'); page.wait_for_timeout(800); page.click('#vStage .vmon'); page.wait_for_timeout(1200)
    page.evaluate("(()=>{const d=document.querySelector('.da-d[data-d=pagar]');if(d)d.open=true})()"); page.fill('#payIn', '800'); page.click('[data-pay]'); page.wait_for_timeout(900); shot(page, '09-derrota-1')
    page.wait_for_timeout(1600); shot(page, '10-derrota-2'); page.wait_for_timeout(2200); shot(page, '11-derrota-3')
    page.evaluate("document.querySelector('#scrim').click()"); page.wait_for_timeout(1500); page.evaluate('scrollTo(0,0)'); page.wait_for_timeout(800); shot(page, '12-arena-final')
    br.close()
print('\n'.join(errs) or 'sem erros no console')
