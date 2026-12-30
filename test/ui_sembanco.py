# Começar sem banco: entrada contando o saldo, depois mandando extrato (OFX e CSV), frescor no Início,
# página da conta, extrato que não conta no limite de bancos e caça-assinatura com dados do arquivo.
import json, os, time
from playwright.sync_api import sync_playwright
B = 'http://127.0.0.1:8787'
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1 GestorApp/1'
DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'extratos')
errs = []
FECHA = open(__file__.replace('ui_sembanco.py', 'ui.py')).read().split('FECHA = """')[1].split('"""')[0]
SEM_TROFEU = "#cqPop,#cqv,#t3{display:none!important}"
n = [0]
ok = [0]
def check(c, msg):
    assert c, msg
    ok[0] += 1
def until(page, js, timeout=15000):
    t0 = time.time()
    while time.time() - t0 < timeout / 1000:
        if page.evaluate(js): return True
        page.wait_for_timeout(250)
    raise AssertionError('esperei demais: ' + js)
def shot(page, nome):
    n[0] += 1; page.screenshot(path=f'/tmp/ui/sb-{n[0]:02d}-{nome}.png')
def fecha(page):
    page.evaluate("document.querySelector('#scrim')&&document.querySelector('#scrim').click()"); page.wait_for_timeout(700)
def txt(page, sel):
    return page.evaluate(f"(document.querySelector({json.dumps(sel)})||{{}}).innerText||''")

def entrada(page, banco):
    """passa pela entrada até o banco e escolhe como começar; devolve os passos vistos"""
    ty = lambda: page.evaluate("document.getElementById('ob').dataset.ty")
    seen = []
    for _ in range(60):
        t = ty(); seen.append(t); page.wait_for_timeout(300)
        if t in ('intro', 'trust'): page.click('#obCard [data-obgo]')
        elif t == 'text': page.fill('#obIn', 'Bia'); page.click('#obCard [data-obgo]')
        elif t == 'date': page.click('#obCard [data-obgo]')
        elif t == 'money': page.fill('#obIn', '3000'); page.click('#obCard [data-obgo]')
        elif t == 'multi': page.click('#obCard .opt'); page.click('#obCard [data-obgo]')
        elif t in ('tone', 'one'): page.click('#obCard .opt'); page.wait_for_timeout(450)
        elif t == 'dream': page.click('#obSkip')
        elif t == 'debts': page.click('#dvNone')
        elif t == 'bank':
            if banco == 'escolhas': return seen
            banco(page); banco = None
            if ty() == 'bank': page.wait_for_timeout(500)
        elif t == 'load': until(page, "document.getElementById('ob').dataset.ty!=='load'", 60000)
        elif t == 'result': page.click('#obCard [data-obdito]'); page.wait_for_timeout(900)
        elif t == 'dito': page.click('#obCard [data-obfim]'); page.wait_for_timeout(2500); page.keyboard.press('Escape'); page.wait_for_timeout(900); break
    return seen

def nova_conta(br, nome, convite='k7q2mz'):
    ctx = br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, user_agent=UA, is_mobile=True, has_touch=True, locale='pt-BR', timezone_id='America/Sao_Paulo')
    ctx.add_init_script(FECHA); ctx.add_init_script("try{localStorage.setItem('gestor-cofre-depois','9999999999999')}catch(e){}")
    ctx.add_init_script("document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent=%s;document.head.appendChild(s)})" % json.dumps(SEM_TROFEU))
    page = ctx.new_page()
    page.on('pageerror', lambda e: errs.append(nome + ' pageerror: ' + str(e)))
    page.on('console', lambda m: m.type == 'error' and 'Failed to load resource' not in m.text and errs.append(nome + ' console: ' + m.text))
    page.goto(B + '/?convite=' + convite); page.wait_for_timeout(1500)
    if page.is_visible('#gwGo'): page.click('#gwGo'); page.wait_for_timeout(300)
    page.click('#gwNewB'); page.wait_for_timeout(4500)
    return ctx, page

with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    # ---------- 1. entrada: as três escolhas e o saldo contado ----------
    ctx, page = nova_conta(br, 'manual')
    entrada(page, 'escolhas')
    page.wait_for_timeout(500); shot(page, 'entrada-banco-escolhas')
    ops = page.evaluate("[...document.querySelectorAll('#obCard .bkop strong')].map(x=>x.innerText)")
    check(ops == ['Conectar o banco', 'Mandar o extrato', 'Só contar o saldo'], 'três jeitos de começar: ' + str(ops))
    check(page.evaluate("[...document.querySelectorAll('#obCard .bkop .bkic svg')].length") == 3, 'cada jeito com ícone')
    page.click('#obCard [data-bkm=pluggy]'); page.wait_for_timeout(400); shot(page, 'entrada-banco-pluggy')
    check(page.query_selector('#obBkId') is not None, 'conectar mostra os três códigos')
    page.click('#obBack'); page.wait_for_timeout(400)
    check(page.evaluate("document.getElementById('ob').dataset.ty") == 'bank' and page.query_selector('#obCard .bkops') is not None, 'voltar leva pras escolhas, não pro passo anterior')
    page.click('#obCard [data-bkm=arquivo]'); page.wait_for_timeout(400); shot(page, 'entrada-banco-arquivo')
    check('OFX' in txt(page, '#obCard'), 'explica como exportar o extrato')
    page.click('#obCard [data-bkm=""]'); page.wait_for_timeout(300)
    page.click('#obCard [data-bkm=manual]'); page.wait_for_timeout(500); shot(page, 'entrada-banco-saldo')
    check(page.is_disabled('#bkSaldo'), 'continuar travado sem valor')
    page.fill('#obSaldo', '850,40'); page.wait_for_timeout(150)
    check(not page.is_disabled('#bkSaldo'), 'continuar libera com valor')
    page.click('#bkSaldo'); page.wait_for_timeout(600)
    entrada(page, None)
    page.wait_for_timeout(2000); shot(page, 'inicio-saldo-contado')
    b = page.evaluate("({f:GWdev.S.bank.fonte,c:GWdev.S.bank.conta,s:GWdev.S.bank.status})")
    check(b == {'f': 'manual', 'c': 850.4, 's': 'ok'}, 'saldo contado vira o saldo do app: ' + str(b))
    card = txt(page, '#vBankBox')
    check('Saldo que você contou' in card and 'Sem banco conectado' in card, 'cartão do Início no modo saldo contado: ' + card)
    check('Você contou agora' in txt(page, '#vBankBox .vfresh'), 'frescor do saldo contado: ' + txt(page, '#vBankBox .vfresh'))
    tt = page.evaluate("VIO.teto()"); check(tt['pronto'] is True, 'teto funciona só com o saldo contado')
    page.click('#vBankBox [data-vpage="saldo"]'); page.wait_for_timeout(900); shot(page, 'conta-saldo-contado')
    check('Pra eu ver os gastos sozinho' in txt(page, '#sheetBody'), 'página da conta oferece conectar ou mandar extrato')
    # contar de novo
    page.click('#sheetBody [data-vact=contar]'); page.wait_for_timeout(800); shot(page, 'contar-de-novo')
    page.fill('#vcSaldo', '-120,00'); page.click('#vcGo'); page.wait_for_timeout(1500)
    check(page.evaluate("GWdev.S.bank.conta") == -120, 'saldo negativo (cheque especial) aceito')
    check(page.evaluate("VIO.teto().zero") is True, 'saldo negativo dá Dia Zero')

    # ---------- 2. mandar extrato: OFX com saldo ----------
    page.click('#vBankBox [data-vpage="saldo"]'); page.wait_for_timeout(800)
    page.click('#sheetBody [data-vcx=extrato]'); page.wait_for_timeout(800); shot(page, 'extrato-pedir')
    page.set_input_files('#vxArq', os.path.join(DIR, 'itau.ofx')); page.wait_for_selector('#vxUsa', timeout=8000); page.wait_for_timeout(300); shot(page, 'extrato-lido-ofx')
    lido = txt(page, '#sheetBody')
    check('Itaú final 6789' in lido and '5 movimentações' in lido, 'resumo do OFX: ' + lido[:200])
    page.click('#vxUsa'); until(page, "GWdev.S.bank.fonte==='arquivo'", 10000); page.wait_for_timeout(1200); shot(page, 'inicio-extrato')
    b = page.evaluate("({c:GWdev.S.bank.conta,n:GWdev.S.bank.n,tx:GWdev.S.tx.length+GWdev.S.txPrev.length+GWdev.S.txHist.length,inst:GWdev.S.bank.inst})")
    check(b['c'] == 1234.56 and b['n'] == 1 and b['tx'] == 5, 'saldo e movimentações do OFX: ' + str(b))
    fr = txt(page, '#vBankBox .vfresh'); check('Extrato até 20 dez' in fr and 'Mandar o novo' in fr, 'frescor do extrato: ' + fr)
    check(page.evaluate("document.querySelector('#vBankBox .vfresh').classList.contains('warn')"), 'extrato de 3 dias atrás pede o novo')
    # o mês passado (novembro) foi pra janela certa
    check(page.evaluate("GWdev.S.txPrev.some(t=>t.date==='2026-11-03')") and page.evaluate("GWdev.S.tx.every(t=>t.date>='2026-12-01')"), 'cada movimentação na janela certa')
    check(page.evaluate("VIO.gastoTipo(GWdev.S.tx.find(t=>/ENEL/.test(t.description)))") == 'ess', 'conta de luz do extrato é essencial')

    # ---------- 3. segundo extrato: CSV sem saldo (pede o saldo de hoje) ----------
    page.click('#vBankBox [data-vpage="saldo"]'); page.wait_for_timeout(800); shot(page, 'conta-extrato')
    page.click('#sheetBody [data-vact=extrato]'); page.wait_for_timeout(700)
    page.set_input_files('#vxArq', os.path.join(DIR, 'NU_conta_2026-12.csv')); page.wait_for_selector('#vxUsa', timeout=8000); page.wait_for_timeout(300); shot(page, 'extrato-lido-csv')
    check(page.is_disabled('#vxUsa') and page.query_selector('#vxS0') is not None, 'CSV sem saldo pede o saldo de hoje')
    page.fill('#vxS0', '310'); page.wait_for_timeout(150); check(not page.is_disabled('#vxUsa'), 'libera com o saldo')
    page.click('#vxUsa'); until(page, "GWdev.S.bank.n===2", 10000); page.wait_for_timeout(1000); shot(page, 'inicio-dois-extratos')
    check(abs(page.evaluate("GWdev.S.bank.conta") - (1234.56 + 310)) < .01, 'saldo soma as duas contas')
    # mandar o mesmo arquivo de novo não repete
    page.click('#vBankBox [data-vpage="saldo"]'); page.wait_for_timeout(700); page.click('#sheetBody [data-vact=extrato]'); page.wait_for_timeout(600)
    page.set_input_files('#vxArq', os.path.join(DIR, 'itau.ofx')); page.wait_for_selector('#vxUsa', timeout=8000); page.click('#vxUsa'); page.wait_for_timeout(2500)
    check(page.evaluate("GWdev.S.extrato.length") == 2 and page.evaluate("GWdev.S.extrato.find(d=>d.inst==='Itaú').t.length") == 5, 'mesma conta junta sem repetir')
    # página de bancos: extratos não contam no limite
    page.click('#vBankBox [data-vpage="saldo"]'); page.wait_for_timeout(700); page.click('#sheetBody [data-vpage=bancos]'); page.wait_for_timeout(800); shot(page, 'extratos-lista')
    lb = txt(page, '#sheetBody'); check('Extrato em arquivo não conta no limite de bancos.' in lb and 'Acesso da Pluggy' not in lb, 'lista de extratos sem Pluggy: ' + lb[:300])
    page.click('#sheetBody [data-vbanco^="arq-"]'); page.wait_for_timeout(800); shot(page, 'extrato-conta')
    check('Apagar este extrato' in txt(page, '#sheetBody'), 'conta do extrato tem apagar')

    # ---------- 4. caça-assinatura com os dados do arquivo ----------
    fecha(page)
    r = page.evaluate("CACA.cacar()")
    nomes = sorted(s['nome'] for s in r['subs'])
    check(len(r['subs']) == 2 and any('Netflix' in x for x in nomes) and any('Spotify' in x for x in nomes), 'acha Netflix e Spotify no extrato: ' + str(nomes))
    check(all(not ('Pix' in s['nome'] or 'Luz' in s['nome']) for s in r['subs']), 'Pix e luz ficam de fora')
    page.evaluate("VIO.PG.assinaturas()"); page.wait_for_timeout(900); shot(page, 'caca-assinaturas')
    pg = txt(page, '#sheetBody'); check('Vale a pena?' in pg and 'em um ano' in pg, 'página pergunta se vale a pena')
    page.click('#sheetBody [data-assin]'); page.wait_for_timeout(1300)
    page.click('#sheetBody [data-asr=corta]'); page.wait_for_timeout(1500); shot(page, 'caca-vou-cortar')
    pg = txt(page, '#sheetBody'); check('Como cancelar' in pg and 'Já cancelei' in pg, 'cortar mostra como cancelar: ' + pg[:400])
    ans = page.evaluate("Object.values(GWdev.S.settings.assin).map(a=>a.r)"); check(ans == ['corta'], 'resposta guardada: ' + str(ans))
    page.click('#sheetBody [data-asr=cortei]'); page.wait_for_timeout(1500)
    check('Se cobrar de novo, eu te aviso aqui.' in txt(page, '#sheetBody'), 'cancelada fica marcada')
    page.evaluate("VIO.back()"); page.wait_for_timeout(900); page.click('#sheetBody [data-asrev]'); page.wait_for_timeout(1300); page.click('#sheetBody details[data-d=errado] summary'); page.wait_for_timeout(400)
    page.click('#sheetBody [data-asr=nao]'); page.wait_for_timeout(1500)
    check(len(page.evaluate("Object.keys(GWdev.S.settings.assin)")) == 2 and 'Vale a pena?' not in txt(page, '#sheetBody'), 'não é assinatura sai da pergunta')
    # apagar um extrato
    fecha(page)
    page.click('#vBankBox [data-vpage="saldo"]'); page.wait_for_timeout(700); page.click('#sheetBody [data-vpage=bancos]'); page.wait_for_timeout(700)
    page.click('#sheetBody [data-vbanco^="arq-"]'); page.wait_for_timeout(700)
    page.click('#sheetBody [data-vxapaga]'); page.wait_for_timeout(200); page.click('#sheetBody [data-vxapaga]'); until(page, "GWdev.S.extrato.length===1", 8000); page.wait_for_timeout(1200)
    check(page.evaluate("GWdev.S.bank.n") == 1, 'apagou um extrato')
    convite = page.evaluate("fetch('/api/invite',{method:'POST',headers:{authorization:'Bearer '+claude.web.token()}}).then(r=>r.json()).then(j=>j.code)")
    ctx.close()

    # ---------- 5. entrada mandando o extrato direto ----------
    ctx, page = nova_conta(br, 'arquivo', convite)
    def pelo_arquivo(pg):
        pg.click('#obCard [data-bkm=arquivo]'); pg.wait_for_timeout(400)
        pg.set_input_files('#obExt', os.path.join(DIR, 'Extrato-Inter-conta.csv')); pg.wait_for_selector('#extUsa', timeout=8000); pg.wait_for_timeout(300); shot(pg, 'entrada-extrato-lido')
        check('Inter' in txt(pg, '#obCard') and '3 movimentações' in txt(pg, '#obCard'), 'entrada mostra o extrato lido')
        pg.click('#extUsa'); pg.wait_for_selector('#obCard .bkok', timeout=8000); shot(pg, 'entrada-extrato-ok')
        pg.click('#obCard [data-obgo]')
    entrada(page, pelo_arquivo)
    page.wait_for_timeout(2000); shot(page, 'inicio-entrada-extrato')
    check(page.evaluate("GWdev.S.bank.fonte") == 'arquivo' and page.evaluate("GWdev.S.bank.conta") == 980.1, 'entrada pelo extrato já abre com o saldo do arquivo')
    ctx.close()
    br.close()
print(f'{ok[0]} conferências passaram')
print('\n'.join(errs) or 'sem erros no console')
