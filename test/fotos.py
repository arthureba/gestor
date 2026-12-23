# Fotografa todas as telas com uma conta cheia (entrada completa + sonhos + agenda + avisos), pra revisão de design.
import sys, time, json
from playwright.sync_api import sync_playwright
B = 'http://127.0.0.1:8787'
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1 GestorApp/1'
OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/ui/f'
FECHA = open(__file__.replace('fotos.py', 'ui.py')).read().split('FECHA = """')[1].split('"""')[0]
errs = []
def until(page, js, timeout=20000):
    t0 = time.time()
    while time.time() - t0 < timeout / 1000:
        if page.evaluate(js): return True
        page.wait_for_timeout(300)
    raise AssertionError('esperei demais: ' + js)
with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
    ctx = br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, user_agent=UA, is_mobile=True, has_touch=True, locale='pt-BR', timezone_id='America/Sao_Paulo', permissions=['microphone'])
    ctx.add_init_script(FECHA);ctx.add_init_script("try{localStorage.setItem('gestor-cofre-depois','9999999999999')}catch(e){}")
    page = ctx.new_page()
    page.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    page.on('console', lambda m: m.type == 'error' and errs.append('console: ' + m.text))
    shot = lambda n, full=False: page.screenshot(path=f'{OUT}-{n}.png', full_page=full)
    page.goto(B + '/?convite=k7q2mz'); page.wait_for_timeout(1500); shot('00-convite')
    page.click('#gwNewB'); page.wait_for_timeout(4500)
    ty = lambda: page.evaluate("document.getElementById('ob').dataset.ty")
    seen = set()
    for _ in range(40):
        t = ty(); page.wait_for_timeout(350)
        if t not in seen: seen.add(t); shot('ob-' + t)
        if t in ('intro', 'trust'): page.click('#obCard [data-obgo]')
        elif t == 'text': page.fill('#obIn', 'Ana'); page.click('#obCard [data-obgo]')
        elif t == 'date': page.fill('#obIn', '1994-05-12'); page.click('#obCard [data-obgo]')
        elif t == 'money': page.fill('#obIn', '4800'); page.click('#obCard [data-obgo]')
        elif t == 'multi': page.click('#obCard .opt'); page.click('#obCard [data-obgo]')
        elif t in ('one', 'tone'): page.click('#obCard .opt'); page.wait_for_timeout(500)
        elif t == 'dream':
            page.fill('#obDn', 'Viagem pro Japão'); page.fill('#obDc', '18000'); page.click('#obCard [data-k=prazo] .opt'); page.wait_for_timeout(200); shot('ob-dream-cheio'); page.click('#obCard [data-obgo]')
        elif t == 'debts':
            page.fill('#dvTxt', 'Devo uns 3 mil no cartão do Nubank, 800 pro meu irmão, 18 parcelas de 450 da moto e a luz tá atrasada, 230.')
            page.click('#dvGo'); page.wait_for_selector('#obCard .dvi', timeout=15000); page.wait_for_timeout(300); shot('ob-debts-lista'); page.click('#obCard [data-obgo]')
        elif t == 'bank':
            page.wait_for_timeout(500)
            page.click('#obCard [data-bkm=pluggy]'); page.wait_for_timeout(500)
            page.fill('#obBkId', 'client-abc-123'); page.fill('#obBkSec', 'segredo-bom-123'); page.fill('#obBkItem', 'item-123')
            page.click('#bkGo'); page.wait_for_selector('#obCard .bkok', timeout=15000); page.click('#obCard [data-obgo]')
        elif t == 'load': until(page, "document.getElementById('ob').dataset.ty!=='load'", 60000)
        elif t == 'result': page.click('#obCard [data-obdito]'); page.wait_for_timeout(1200); page.click('#obCard [data-obfim]'); page.wait_for_timeout(3500); page.evaluate("(document.getElementById('scrim')||{click(){}}).click()"); page.wait_for_timeout(900); break
    page.wait_for_timeout(2500)
    page.evaluate("""(()=>{const A=[{id:'a1',title:'Entrou R$ 2.400',msg:'Salário caiu. Separa 10% pros sonhos antes de qualquer coisa.',kind:'in',at:Date.now()-120000,read:false},{id:'a2',title:'Saiu R$ 86',msg:'iFood de novo. Ainda cabe na comida do mês, mas tá no limite.',kind:'out',cat:'comida',at:Date.now()-3600000,read:false}];Object.defineProperty(GWdev.S,"alerts",{get:()=>A,set:()=>{},configurable:true});GWdev.renderAlerts()})()""")
    page.wait_for_timeout(800)
    shot('10-inicio'); shot('11-inicio-cheio', True)
    for n, js in [('12-inicio-meio', 'scrollTo(0,700)'), ('13-inicio-baixo', 'scrollTo(0,1500)'), ('14-inicio-fim', 'scrollTo(0,99999)')]:
        page.evaluate(js); page.wait_for_timeout(600); shot(n)
    page.evaluate('scrollTo(0,0)')
    page.click('.tabcap a[data-t=agenda]'); page.wait_for_timeout(1300); shot('20-agenda'); shot('21-agenda-cheia', True)
    page.click('.tabcap a[data-t=dividas]'); page.wait_for_timeout(2000); shot('30-dividas'); shot('31-dividas-cheia', True)
    page.evaluate('scrollTo(0,0)'); page.click('.tabcap a[data-t=inicio]'); page.wait_for_timeout(1200)
    page.click('#menuFix'); page.wait_for_timeout(900); shot('40-menu')
    page.evaluate("document.querySelector('#sheet').scrollTop=9999"); page.wait_for_timeout(300); shot('41-menu-fim')
    page.evaluate("document.querySelector('#scrim').click()"); page.wait_for_timeout(600)
    plus = page.query_selector('[aria-label*="Adicionar"], #plusBtn, .top .round:not(#menuFix)')
    if plus:
        plus.click(); page.wait_for_timeout(900); shot('42-mais')
        page.evaluate("document.querySelector('#scrim').click()"); page.wait_for_timeout(600)
    page.click('.tabcap a[data-t=dividas]'); page.wait_for_timeout(1200)
    d = page.query_selector('[data-debt], .drow, .debt')
    if d: d.click(); page.wait_for_timeout(1000); shot('50-divida-aberta'); page.evaluate("document.querySelector('#scrim').click()"); page.wait_for_timeout(600)
    print('erros:', errs or 'nenhum')
    br.close()
