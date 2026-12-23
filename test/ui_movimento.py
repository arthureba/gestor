# Confere os movimentos: pílula das abas, página voltando no puxão da borda, aviso saindo no deslize.
import time
from playwright.sync_api import sync_playwright
B = 'http://127.0.0.1:8787'
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1 GestorApp/1'
errs = []
FECHA = open(__file__.replace('ui_movimento.py', 'ui.py')).read().split('FECHA = """')[1].split('"""')[0]
def shot(page, n): page.screenshot(path=f'/tmp/ui/m-{n}.png')
def swipe(cdp, x0, y0, x1, y1, steps=12, ms=16):
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x0, 'y': y0}]})
    for i in range(1, steps + 1):
        x = x0 + (x1 - x0) * i / steps; y = y0 + (y1 - y0) * i / steps
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x, 'y': y}]}); time.sleep(ms / 1000)
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, user_agent=UA, is_mobile=True, has_touch=True, locale='pt-BR')
    ctx.add_init_script(FECHA);ctx.add_init_script("try{localStorage.setItem('gestor-cofre-depois','9999999999999')}catch(e){}")
    page = ctx.new_page(); cdp = ctx.new_cdp_session(page)
    page.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    page.on('console', lambda m: m.type == 'error' and errs.append('console: ' + m.text))
    page.goto(B + '/?convite=k7q2mz'); page.wait_for_timeout(1500)
    page.click('#gwNewB'); page.wait_for_timeout(3500)
    page.evaluate("localStorage.setItem('fin-ob-later', String(Date.now()))")
    page.reload(); page.wait_for_timeout(4000)
    # abas: a pílula desliza até a aba tocada
    pos = lambda: page.evaluate("(()=>{const i=document.querySelector('.vdock .vsel'),a=document.querySelector('.vdock nav a.on');return [i&&i.style.transform,a&&a.dataset.t]})()")
    print('aba início:', pos()); shot(page, '01-inicio')
    page.click('.vdock a[data-t=agenda]'); page.wait_for_timeout(120); shot(page, '02-aba-no-meio')
    page.wait_for_timeout(800); r = pos(); print('aba agenda:', r); shot(page, '03-agenda')
    assert r[1] == 'agenda' and '100%' in (r[0] or ''), 'pílula não foi pra agenda'
    page.click('.vdock a[data-t=inicio]'); page.wait_for_timeout(900)
    # página: abre e volta puxando da borda esquerda (como no iPhone)
    page.click('[data-vprofile] >> visible=true'); page.wait_for_timeout(250); shot(page, '04-pagina-abrindo'); page.wait_for_timeout(500); shot(page, '05-pagina')
    swipe(cdp, 8, 420, 90, 420, steps=6); page.wait_for_timeout(800)
    print('puxão curto, página aberta:', page.evaluate("document.querySelector('#sheet').classList.contains('on')"))
    assert page.evaluate("document.querySelector('#sheet').classList.contains('on')"), 'fechou com puxão curto'
    swipe(cdp, 8, 420, 330, 420, steps=10); page.wait_for_timeout(800)
    on = page.evaluate("document.querySelector('#sheet').classList.contains('on')"); print('puxão longo, página aberta:', on)
    assert not on, 'página não voltou puxando da borda'
    assert not page.evaluate("document.body.classList.contains('vpaged')"), 'app ficou deslocado'
    shot(page, '06-pagina-fechada')
    # página em cima de página: puxar da borda volta pra anterior
    page.click('[data-vprofile] >> visible=true'); page.wait_for_timeout(700); page.click('#sheetBody [data-vpage=tom]'); page.wait_for_timeout(800)
    swipe(cdp, 8, 420, 330, 420, steps=10); page.wait_for_timeout(900)
    t = page.evaluate("document.querySelector('#sheetBody .vnav strong').textContent"); print('voltou pra:', t)
    assert t == 'Meu perfil', 'não voltou pra página anterior'
    page.evaluate("document.querySelector('#scrim').click()"); page.wait_for_timeout(700)
    # avisos: o sino abre a lista; arrastar pro lado marca como lido, o Ok também
    page.evaluate("""(()=>{const A=[{id:'a1',title:'Entrou R$ 1.200',msg:'Pix recebido. Separa 10% pros sonhos.',kind:'in',at:Date.now(),read:false},{id:'a2',title:'Saiu R$ 48',msg:'Mercado. Ainda cabe na comida do mês.',kind:'out',cat:'comida',at:Date.now()-60000,read:false}];Object.defineProperty(GWdev.S,"alerts",{get:()=>A,set:()=>{},configurable:true});GWdev.renderAlerts()})()""")
    page.wait_for_timeout(500); shot(page, '07-sino-com-ponto')
    page.click('[data-vavisos]'); page.wait_for_timeout(800); shot(page, '07b-avisos')
    box = page.evaluate("(()=>{const r=document.querySelector('.vnotice[data-vaid=a1]').getBoundingClientRect();return [r.left,r.top,r.width,r.height]})()")
    y = box[1] + 30
    swipe(cdp, box[0] + box[2] - 30, y, box[0] + 20, y, steps=8); page.wait_for_timeout(150); shot(page, '08-aviso-saindo'); page.wait_for_timeout(1000)
    lidos = page.evaluate("GWdev.S.alerts.filter(a=>a.read).map(a=>a.id)"); print('avisos lidos:', lidos); shot(page, '09-depois')
    assert lidos == ['a1'], 'deslize não dispensou o aviso'
    page.click('#vAvisos [data-aok=a2]'); page.wait_for_timeout(1000)
    lidos = page.evaluate("GWdev.S.alerts.filter(a=>a.read).map(a=>a.id)"); print('depois do Ok:', lidos)
    assert sorted(lidos) == ['a1', 'a2']
    shot(page, '10-avisos-lidos')
    print('erros:', errs or 'nenhum')
    br.close()
