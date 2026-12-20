# Confere os movimentos: pílula das abas, sheet fechando no arrasto, aviso saindo no deslize, switch.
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
    ctx.add_init_script(FECHA)
    page = ctx.new_page(); cdp = ctx.new_cdp_session(page)
    page.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    page.on('console', lambda m: m.type == 'error' and errs.append('console: ' + m.text))
    page.goto(B + '/?convite=k7q2mz'); page.wait_for_timeout(1500)
    page.click('#gwNewB'); page.wait_for_timeout(3500)
    page.evaluate("localStorage.setItem('fin-ob-later', String(Date.now()))")
    page.reload(); page.wait_for_timeout(4000)
    # abas
    pos = lambda: page.evaluate("(()=>{const i=document.querySelector('.tabind'),a=document.querySelector('.tabcap a.on');return [i&&i.style.transform,a&&a.offsetLeft,a&&a.dataset.t]})()")
    print('aba início:', pos()); shot(page, '01-inicio')
    page.click('.tabcap a[data-t=agenda]'); page.wait_for_timeout(120); shot(page, '02-aba-no-meio')
    page.wait_for_timeout(800); r = pos(); print('aba agenda:', r); shot(page, '03-agenda')
    assert r[2] == 'agenda' and r[0] == f'translateX({r[1]}px)', 'pílula não foi pra agenda'
    page.click('.tabcap a[data-t=inicio]'); page.wait_for_timeout(900)
    # sheet: abre e fecha arrastando
    page.click('#menuFix'); page.wait_for_timeout(250); shot(page, '04-sheet-abrindo'); page.wait_for_timeout(500); shot(page, '05-sheet')
    top = page.evaluate("document.querySelector('#sheet').getBoundingClientRect().top")
    swipe(cdp, 195, top + 20, 195, top + 140, steps=6); page.wait_for_timeout(700)
    print('arrasto curto, sheet aberta:', page.evaluate("document.querySelector('#sheet').classList.contains('on')"))
    assert page.evaluate("document.querySelector('#sheet').classList.contains('on')"), 'fechou com arrasto curto'
    swipe(cdp, 195, top + 20, 195, top + 420, steps=10); page.wait_for_timeout(700)
    on = page.evaluate("document.querySelector('#sheet').classList.contains('on')"); print('arrasto longo, sheet aberta:', on)
    assert not on, 'sheet não fechou arrastando'
    shot(page, '06-sheet-fechada')
    # avisos
    page.evaluate("""(()=>{const A=[{id:'a1',title:'Entrou R$ 1.200',msg:'Pix recebido. Separa 10% pros sonhos.',kind:'in',at:Date.now(),read:false},{id:'a2',title:'Saiu R$ 48',msg:'Mercado. Ainda cabe na comida do mês.',kind:'out',cat:'comida',at:Date.now()-60000,read:false}];Object.defineProperty(GWdev.S,"alerts",{get:()=>A,set:()=>{},configurable:true});GWdev.renderAlerts()})()""")
    page.wait_for_timeout(500); shot(page, '07-avisos')
    box = page.evaluate("(()=>{const r=document.querySelector('#alerts .alert').getBoundingClientRect();return [r.left,r.top,r.width,r.height]})()")
    y = box[1] + box[3] / 2
    swipe(cdp, box[0] + box[2] - 30, y, box[0] + 20, y, steps=8); page.wait_for_timeout(200); shot(page, '08-aviso-saindo'); page.wait_for_timeout(700)
    lidos = page.evaluate("GWdev.S.alerts.filter(a=>a.read).map(a=>a.id)"); print('avisos lidos:', lidos); shot(page, '09-depois')
    assert lidos == ['a1'], 'deslize não dispensou o aviso'
    page.click('#alerts [data-aok=a2]'); page.wait_for_timeout(900)
    lidos = page.evaluate("GWdev.S.alerts.filter(a=>a.read).map(a=>a.id)"); print('depois do Ok:', lidos)
    assert sorted(lidos) == ['a1', 'a2']
    print('erros:', errs or 'nenhum')
    br.close()
