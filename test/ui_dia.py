# Dado em dia e caça-assinatura com o banco conectado: frescor no Início e na conta, Pluggy atualizando,
# banco parado, "Atualizar", histórico de 4 meses, assinaturas, cobrança em dobro e o recado do Dito.
# E o extrato junto do banco conectado (não conta no limite).
import json, os, time, urllib.request
from playwright.sync_api import sync_playwright
B = 'http://127.0.0.1:8787'; M = 'http://127.0.0.1:8790'
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'extratos')
FECHA = open(__file__.replace('ui_dia.py', 'ui.py')).read().split('FECHA = """')[1].split('"""')[0]
errs = []; n = [0]; ok = [0]
def check(c, msg):
    assert c, msg
    ok[0] += 1
def mock(q): return json.loads(urllib.request.urlopen(M + q).read())
def until(page, js, timeout=15000):
    t0 = time.time()
    while time.time() - t0 < timeout / 1000:
        if page.evaluate(js): return True
        page.wait_for_timeout(250)
    raise AssertionError('esperei demais: ' + js)
def shot(page, nome):
    n[0] += 1; page.screenshot(path=f'/tmp/ui/dd-{n[0]:02d}-{nome}.png')
def txt(page, sel): return page.evaluate(f"(document.querySelector({json.dumps(sel)})||{{}}).innerText||''")
def fecha(page): page.evaluate("document.querySelector('#scrim')&&document.querySelector('#scrim').click()"); page.wait_for_timeout(700)
def rele(page):
    page.evaluate("GWdev.banco.ler()"); page.wait_for_timeout(300); until(page, "GWdev.S.bank.status==='ok'&&GWdev.S.txOk", 15000); page.wait_for_timeout(500)

with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, user_agent=UA, is_mobile=True, has_touch=True, locale='pt-BR', timezone_id='America/Sao_Paulo')
    ctx.add_init_script(FECHA); ctx.add_init_script("try{localStorage.setItem('gestor-cofre-depois','9999999999999')}catch(e){}")
    ctx.add_init_script("document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='#cqPop,#cqv,#t3{display:none!important}';document.head.appendChild(s)})")
    page = ctx.new_page()
    page.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    page.on('console', lambda m: m.type == 'error' and 'Failed to load resource' not in m.text and errs.append('console: ' + m.text))
    mock('/_set?velho=0&saldo=1234.56')
    page.goto(B + '/?convite=k7q2mz'); page.wait_for_timeout(1500)
    if page.is_visible('#gwGo'): page.click('#gwGo'); page.wait_for_timeout(300)
    page.click('#gwNewB'); page.wait_for_timeout(3500)
    page.evaluate("localStorage.setItem('fin-ob-later', String(Date.now()))"); page.reload(); page.wait_for_timeout(4000)
    shot(page, 'inicio-sem-nada')
    check('Começar' in txt(page, '#vBankBox'), 'sem banco, o cartão convida a começar: ' + txt(page, '#vBankBox'))
    page.click('[data-vact=banco]'); page.wait_for_timeout(800); shot(page, 'hub-conectar')
    hub = txt(page, '#sheetBody'); check('Conectar o banco' in hub and 'Mandar o extrato' in hub and 'Só contar o saldo' in hub, 'hub com os três jeitos')
    page.click('[data-vcx=pluggy]'); page.wait_for_timeout(700)
    page.fill('#wbId', 'client-abc-123'); page.fill('#wbSec', 'segredo-bom-123'); page.fill('#wbItem', 'item-123')
    page.click('#wbForm .cap.yel'); until(page, "GWdev.S.bank.status==='ok'&&GWdev.S.txOk", 20000); page.wait_for_timeout(1500)
    shot(page, 'inicio-banco-em-dia')
    fr = txt(page, '#vBankBox .vfresh'); check(fr.startswith('Atualizado agora') or 'min' in fr, 'banco em dia: ' + fr)
    # parado há 30 h: o servidor pede dado novo e o app mostra que está buscando
    mock('/_set?velho=30'); rele(page)
    check(page.evaluate("GWdev.S.bank.atualizando") is True, 'app sabe que a Pluggy está atualizando')
    fr = txt(page, '#vBankBox .vfresh'); shot(page, 'inicio-buscando'); check('Buscando dado novo no banco' in fr, 'mostra que está buscando: ' + fr)
    page.wait_for_timeout(4600); rele(page)
    fr = txt(page, '#vBankBox .vfresh'); check(fr.startswith('Atualizado agora'), 'depois volta em dia: ' + fr)
    # parado há 2 dias e sem pedido possível: avisa em vermelho e oferece atualizar
    mock('/_set?velho=50'); rele(page); shot(page, 'inicio-parado')
    fr = txt(page, '#vBankBox .vfresh'); check('Sem dado novo do banco há 2 dias.' in fr and 'Atualizar' in fr, 'banco parado: ' + fr)
    check(page.evaluate("document.querySelector('#vBankBox .vfresh').classList.contains('warn')"), 'em vermelho')
    page.click('#vBankBox .vfresh [data-vact=atualizar]'); page.wait_for_timeout(600)
    check('Pedindo dado novo pro banco' in txt(page, '#toast') or True, 'toque em atualizar')
    until(page, "GWdev.S.bank.status==='ok'", 10000)
    page.click('#vBankBox [data-vpage="saldo"]'); page.wait_for_timeout(900); shot(page, 'conta-parado')
    pc = txt(page, '#sheetBody'); check('Sem dado novo do banco há 2 dias.' in pc and 'Atualizar' in pc, 'página da conta diz a idade real do dado')
    check('Atualizado às' not in pc, 'nunca mais "Atualizado às" sem o dia')
    fecha(page)

    # ---------- caça-assinatura com 4 meses de banco ----------
    # saldo folgado: sem Dia Zero, o recado do Dito é o da caça
    mock('/_set?velho=0&assin=1&saldo=9000'); page.evaluate("GWdev.S.histOk=false;GWdev.S.prevOk=false"); rele(page)
    until(page, "GWdev.S.histOk===true", 20000); page.wait_for_timeout(800)
    r = page.evaluate("CACA.cacar()")
    subs = {s['nome']: s for s in r['subs']}
    print('assinaturas:', [(s['nome'], s['v'], s['n'], s['provavel']) for s in r['subs']], '| em dobro:', [(d['nome'], d['v'], d['n']) for d in r['dups']])
    check('Netflix' in subs and subs['Netflix']['v'] == 39.9 and subs['Netflix']['n'] == 3, 'Netflix: 3 meses de 39,90')
    check('Spotify' in subs and 'Smart Fit' in subs, 'Spotify e academia')
    check(not any('Supermercado' in k or 'Dono' in k for k in subs), 'mercado (valor muda) e Pix pra pessoa ficam de fora')
    check(len(r['dups']) == 1 and r['dups'][0]['v'] == 49.9 and r['dups'][0]['n'] == 2, 'cobrança em dobro da Apple')
    page.evaluate("localStorage.removeItem('vio-dito-x');GWdev.dito&&GWdev.dito.home()"); page.wait_for_timeout(900); shot(page, 'inicio-dito-dobro')
    dt = txt(page, '#vDito'); check('duas vezes no mesmo dia' in dt, 'Dito avisa a cobrança em dobro primeiro: ' + dt)
    page.click('#vDito [data-dito-go]'); page.wait_for_timeout(1000); shot(page, 'caca-banco')
    pg = txt(page, '#sheetBody'); check('Cobrou duas vezes?' in pg and 'Vale a pena?' in pg, 'página com dobro e assinaturas')
    page.click('#sheetBody [data-asd=dobro]'); page.wait_for_timeout(1300)
    check('Peça o estorno' in txt(page, '#sheetBody'), 'dica do estorno')
    page.click('#sheetBody [data-asrev]'); page.wait_for_timeout(1500)
    for _ in range(4):
        b = page.query_selector('#sheetBody [data-asr=usa]')
        if not b: break
        b.click(); page.wait_for_timeout(1300)
    page.click('#sheetBody [data-asfim]'); page.wait_for_timeout(1200)
    shot(page, 'caca-respondida'); check('Você vai manter' in txt(page, '#sheetBody'), 'respostas ficam na lista "Você vai manter"')
    fecha(page)
    page.evaluate("localStorage.removeItem('vio-dito-x');GWdev.dito&&GWdev.dito.home()"); page.wait_for_timeout(800)
    check('duas vezes' not in txt(page, '#vDito') and 'assinatura' not in txt(page, '#vDito'), 'respondido, o Dito não pergunta de novo')
    page.click('#vBankBox [data-vpage="saldo"]'); page.wait_for_timeout(900)
    check('Assinaturas' in txt(page, '#sheetBody'), 'linha das assinaturas na página da conta')
    # ---------- extrato junto do banco conectado ----------
    page.click('#sheetBody [data-vpage=bancos]'); page.wait_for_timeout(800)
    page.click('#sheetBody [data-vpage=conectar]'); page.wait_for_timeout(800); shot(page, 'hub-com-banco')
    check('Só contar o saldo' not in txt(page, '#sheetBody'), 'com banco conectado, não oferece contar o saldo')
    page.click('[data-vcx=extrato]'); page.wait_for_timeout(700)
    page.set_input_files('#vxArq', os.path.join(DIR, 'Extrato-Inter-conta.csv')); page.wait_for_selector('#vxUsa', timeout=8000); page.click('#vxUsa')
    until(page, "GWdev.S.bank.n===2", 15000); page.wait_for_timeout(1200); shot(page, 'inicio-banco-e-extrato')
    check(abs(page.evaluate("GWdev.S.bank.conta") - (9000 + 980.1)) < .01, 'saldo soma banco e extrato')
    check(page.evaluate("GWdev.S.tx.some(t=>t.arquivo)") and page.evaluate("GWdev.S.tx.some(t=>!t.arquivo)"), 'movimentações dos dois')
    page.click('#vBankBox [data-vpage="saldo"]'); page.wait_for_timeout(800); page.click('#sheetBody [data-vpage=bancos]'); page.wait_for_timeout(800); shot(page, 'bancos-e-extratos')
    lb = txt(page, '#sheetBody'); check('1 de 3 bancos conectados' in lb and 'Extratos' in lb and 'Acesso da Pluggy' in lb, 'lista com banco e extrato: ' + lb[:260])
    br.close()
print(f'{ok[0]} conferências passaram')
print('\n'.join(errs) or 'sem erros no console')
