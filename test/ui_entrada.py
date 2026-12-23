# Entrada completa de uma pessoa nova: perguntas, dívidas por áudio e texto, banco, carregamento e home.
import time
from playwright.sync_api import sync_playwright
B = 'http://127.0.0.1:8787'
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1 GestorApp/1'
errs = []
FECHA = open(__file__.replace('ui_entrada.py', 'ui.py')).read().split('FECHA = """')[1].split('"""')[0]
n = [0]
def until(page, js, timeout=15000):
    t0 = time.time()
    while time.time() - t0 < timeout / 1000:
        if page.evaluate(js): return True
        page.wait_for_timeout(300)
    raise AssertionError('esperei demais: ' + js)
def shot(page, nome):
    n[0] += 1; page.screenshot(path=f'/tmp/ui/e-{n[0]:02d}-{nome}.png')
with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
    ctx = br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, user_agent=UA, is_mobile=True, has_touch=True, locale='pt-BR', permissions=['microphone'])
    ctx.add_init_script(FECHA);ctx.add_init_script("try{localStorage.setItem('gestor-cofre-depois','9999999999999')}catch(e){}")
    page = ctx.new_page()
    page.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    page.on('console', lambda m: m.type == 'error' and errs.append('console: ' + m.text))
    page.goto(B + '/?convite=k7q2mz'); page.wait_for_timeout(1500)
    page.click('#gwNewB'); page.wait_for_timeout(4500)
    ty = lambda: page.evaluate("document.getElementById('ob').dataset.ty")
    vis = lambda: page.evaluate("document.body.classList.contains('onb')")
    assert vis(), 'entrada não abriu'
    assert page.query_selector('#obCard [data-oblater]') is None, 'ainda tem "Agora não" na entrada'
    seen = []
    for _ in range(40):
        t = ty(); seen.append(t); page.wait_for_timeout(350)
        if t in ('intro', 'trust'):
            shot(page, t)
            if t == 'trust':
                g = page.evaluate("(document.querySelector('#obCard .vguide')||{}).innerText||''")
                assert 'Oi, eu sou o Dito' in g, 'o Dito se apresenta: ' + g
                assert page.evaluate("[...document.querySelectorAll('#obCard .vguide img')].map(i=>i.src.split('/').pop())") == ['01-oi.webp']
            page.click('#obCard [data-obgo]')
        elif t == 'text': page.fill('#obIn', 'Ana'); page.click('#obCard [data-obgo]')
        elif t == 'date': page.click('#obCard [data-obgo]')
        elif t == 'money': page.fill('#obIn', '4000'); page.click('#obCard [data-obgo]')
        elif t == 'multi': page.click('#obCard .opt'); page.click('#obCard [data-obgo]')
        elif t == 'tone':
            page.wait_for_timeout(500); shot(page, 'tom')
            fs = page.evaluate("[...document.querySelectorAll('#obCard .opts.tone .vdtw img')].map(i=>i.src.split('/').pop())")
            assert fs == ['06-direto.webp', '12-vamos-ver.webp', '16-respira.webp', '22-bronca.webp'], 'caras do tom: ' + str(fs)
            page.click('#obCard .opt'); page.wait_for_timeout(500)
        elif t == 'one': page.click('#obCard .opt'); page.wait_for_timeout(500)
        elif t == 'dream': page.click('#obSkip')
        elif t == 'debts':
            shot(page, 'dividas')
            page.click('#dvMic'); page.wait_for_timeout(2200); shot(page, 'gravando')
            page.click('#dvMic'); until(page, "!!(document.getElementById('dvTxt')&&document.getElementById('dvTxt').value.length>10)")
            shot(page, 'transcrito')
            page.click('#dvGo'); page.wait_for_selector('#obCard .dvi', timeout=15000); page.wait_for_timeout(400); shot(page, 'dividas-lista')
            assert page.eval_on_selector_all('#obCard .dvi:not(.dvr)', 'e=>e.length') == 4
            assert page.eval_on_selector_all('#obCard .dvr', 'e=>e.length') == 2, 'dinheiro pra cair'
            rc = page.evaluate("[...document.querySelectorAll('#obCard .dvr')].map(r=>r.innerText.replace(/\\s+/g,' ').trim())")
            print('dinheiro pra cair:', rc)
            assert 'Todo dia 5' in rc[0] and 'Dia 20' in rc[1]
            page.click('#obCard .dvi .x'); page.wait_for_timeout(300)
            assert page.eval_on_selector_all('#obCard .dvi:not(.dvr)', 'e=>e.length') == 3
            page.click('#obCard [data-obgo]')
        elif t == 'bank':
            page.wait_for_timeout(600); shot(page, 'banco')
            page.click('#obCard [data-bkm=pluggy]'); page.wait_for_timeout(500)
            page.fill('#obBkId', 'client-abc-123'); page.fill('#obBkSec', 'segredo-bom-123'); page.fill('#obBkItem', 'item-123')
            page.click('#bkGo'); page.wait_for_selector('#obCard .bkok', timeout=15000); shot(page, 'banco-ok')
            page.click('#obCard [data-obgo]')
        elif t == 'load':
            page.wait_for_timeout(1500); shot(page, 'carregando'); page.wait_for_timeout(2600); shot(page, 'carregando-2')
            assert page.evaluate("!!document.querySelector('#obCard .ldorb.dito img[src$=\"03-pensando.webp\"]')"), 'Dito fazendo as contas no carregamento'
            until(page, "document.getElementById('ob').dataset.ty!=='load'", 60000)
        elif t == 'result':
            shot(page, 'resultado')
            assert page.inner_text('#obCard [data-obdito]').strip() == 'Continuar', 'resultado leva pro Dito'
            page.click('#obCard [data-obdito]'); page.wait_for_timeout(1200); shot(page, 'dito-oi')
            dt = page.inner_text('#obCard .obdito')
            assert 'Eu sou o Dito' in dt and 'Seu gestor financeiro' in dt and 'desatando' in dt, 'Dito se apresenta'
            assert page.evaluate("document.getElementById('ob').dataset.ty") == 'dito'
            page.wait_for_timeout(2000); shot(page, 'dito-oi-2')
            page.click('#obCard [data-obfim]'); page.wait_for_timeout(3500)
            pt = page.evaluate("(document.querySelector('#sheetBody')||{}).textContent||''")
            assert 'Seu roteiro' in pt and 'Onde investir' in pt, 'o app abre já no perfil com o roteiro'
            shot(page, 'perfil-roteiro'); page.keyboard.press('Escape'); page.wait_for_timeout(900); break
    print('passos:', [s for i, s in enumerate(seen) if i == 0 or s != seen[i - 1]])
    assert not vis(), 'entrada não fechou'
    page.wait_for_timeout(1500); shot(page, 'home')
    ds = page.evaluate("GWdev.S.debts.map(d=>[d.name,d.total,d.urgent])"); print('dívidas criadas:', ds)
    assert len(ds) == 3, 'dívidas não foram criadas'
    ag = page.evaluate("GWdev.S.agenda.filter(a=>a.kind==='receber').map(a=>[a.title,a.amount,a.date,a.recurring])"); print('a receber na agenda:', ag)
    assert len(ag) == 2 and any(a[0] == 'Salário' and a[3] == 'monthly' and a[2].endswith('-05') for a in ag) and any(a[0] == 'Freela do site' and a[2].endswith('-20') and a[3] == 'none' for a in ag), 'dinheiro pra cair não foi pra agenda'
    print('banco:', page.evaluate("[GWdev.S.bank.status, GWdev.S.tx.length]"))
    page.click('.vdock a[data-t=dividas]'); page.wait_for_timeout(1200); shot(page, 'aba-dividas')
    print('erros:', errs or 'nenhum')
    br.close()
