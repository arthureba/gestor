# Caiu dinheiro: pra onde vai. O aviso e a página Dividir entrada usam a mesma conta: cartão antes do que não tem
# pressa, nunca pede mais do que caiu, conta o saldo que já existia e percebe quando uma parte já saiu.
# E o "Esse dinheiro não é meu". Roda depois de ./test/run.sh.
import json, os, datetime
from zoneinfo import ZoneInfo
from playwright.sync_api import sync_playwright
B = 'http://127.0.0.1:8787'; M = 'http://127.0.0.1:8790'
OUT = '/tmp/ui_caiu'; os.makedirs(OUT, exist_ok=True)
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
AQUI = os.path.dirname(os.path.abspath(__file__))
FECHA = open(AQUI + '/ui.py').read().split('FECHA = """')[1].split('"""')[0]
errs, fails = [], []
def ok(c, m):
    print(('  ok  ' if c else '  FAIL') + ' ' + m)
    if not c: fails.append(m)
hoje = datetime.datetime.now(ZoneInfo('America/Sao_Paulo')).date()
iso = lambda n: (hoje + datetime.timedelta(days=n)).isoformat()
n = 0
def shot(p, nome):
    global n; n += 1; p.screenshot(path=f'{OUT}/{n:02d}-{nome}.png')

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, user_agent=UA, is_mobile=True, has_touch=True, locale='pt-BR', timezone_id='America/Sao_Paulo')
    ctx.add_init_script(FECHA); ctx.add_init_script("try{localStorage.setItem('gestor-cofre-depois','9999999999999')}catch(e){}")
    page = ctx.new_page()
    page.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    page.on('console', lambda m: m.type == 'error' and 'status of 4' not in m.text and 'fonts.g' not in m.text and 'ERR_' not in m.text and errs.append('console: ' + m.text))
    mock = lambda q: page.request.get(M + q)
    add = lambda t: page.request.post(M + '/_add', data=json.dumps(t))
    page.goto(B + '/?convite=k7q2mz'); page.wait_for_timeout(1500); page.click('#gwGo'); page.wait_for_timeout(300); page.click('#gwNewB'); page.wait_for_timeout(3500)
    tok = page.evaluate("localStorage.getItem('gestor-token')")
    api = lambda path, metodo, corpo: page.evaluate("""([tok,path,m,d])=>fetch('/api/'+path,{method:m,headers:{authorization:'Bearer '+tok,'content-type':'application/json'},body:JSON.stringify(d)}).then(r=>r.status)""", [tok, path, metodo, corpo])
    put = lambda path, data: api(path, 'PUT', {'data': data})
    perfil = lambda tom: {'v': 1, 'tipo': 'recomeco', 'tracos': [], 'tom': tom, 'nome': 'Ana', 'nasc': '1994-05-10', 'renda': 3500, 'varia': False, 'sobra': 600,
              'respostas': {'hoje': 'vermelho', 'pega': ['dividas'], 'motivo': ['dividas'], 'entra': ['salario'], 'renda': 3500, 'sobra': 600}, 'at': 1766000000000}
    put('state', {'perfil': perfil('pistola')})
    # o caso real: caíram R$ 800, um cartão de R$ 3.500 vence logo e uma dívida menor venceria antes
    put('doc/debts/c1', {'name': 'Cartão da Bia', 'total': 3500, 'paid': 0, 'status': 'aberta', 'familia': 'cartao', 'forma': 'parcelas', 'parcN': 1, 'parcV': 3500, 'nextDue': iso(11), 'nivel': 3, 'priority': 2, 'createdAt': 1766000000001})
    put('doc/debts/c2', {'name': 'Advogado', 'total': 550, 'paid': 0, 'status': 'aberta', 'familia': 'outra', 'forma': 'parcelas', 'parcN': 1, 'parcV': 550, 'nextDue': iso(3), 'nivel': 1, 'priority': 1, 'createdAt': 1766000000002})
    mock('/_set?saldo=812&fatura=0')
    add({'id': 't-e-800', 'accountId': 'acc-bank', 'type': 'CREDIT', 'amount': 800, 'description': 'Transferência Recebida', 'paymentData': {'payer': {'name': 'FULANO DA SILVA'}}, 'date': iso(0) + 'T14:00:00.000Z', 'category': 'Transfers'})
    api('bank/config', 'POST', {'clientId': 'client-abc-123', 'clientSecret': 'segredo-bom-123', 'itemId': 'item-123'})
    page.reload(); page.wait_for_timeout(8000)

    print('— caíram R$ 800 e o cartão é de R$ 3.500')
    r = page.evaluate("(()=>{const r=GWdev.entrada.conta(800);return {disp:r.disp,antes:r.antes,vai:r.vai.map(x=>[x.nome,x.vai,x.falta]),l:r.l.map(x=>[x.nome,x.g,x.on])}})()")
    print('  ', json.dumps(r, ensure_ascii=False))
    ok([x[0] for x in r['l']][:2] == ['Cartão da Bia', 'Advogado'], 'cartão vem antes do advogado, mesmo vencendo depois')
    ok(r['vai'] == [['Cartão da Bia', 800, 2688]], 'os 800 vão inteiros pro cartão, contando os R$ 12 que já estavam na conta')
    m = page.evaluate("GWdev.entrada.msg(800,'Fulano da Silva')").replace('\u00a0', ' '); print('  ', m)
    ok('3.500' not in m and 'separa tudo pra Cartão da Bia' in m.replace('Separa', 'separa') and 'faltam R$ 2.688' in m, 'o aviso não pede 3.500 de quem recebeu 800')
    page.evaluate("document.querySelector('[data-vavisos]').click()"); page.wait_for_timeout(900); shot(page, 'avisos')
    ok('3.500' not in page.inner_text('#vAvisos') and 'Não é meu' in page.inner_text('#vAvisos'), 'na lista de avisos também')
    page.click('#vAvisos [data-asplit]'); page.wait_for_timeout(900); shot(page, 'dividir')
    t = page.inner_text('#sheetBody')
    ok('Pra onde vai' in t and t.index('Cartão da Bia') < t.index('Advogado') and 'Ainda sem dinheiro' in t, 'o toque no aviso já abre a divisão, com o cartão em cima e o advogado sem dinheiro')
    ok('Livre' not in t and 'Caixinha' not in t, 'não sobra nada pra livre nem caixinha')
    page.evaluate("document.getElementById('sheet').scrollTo(0,9999)"); page.wait_for_timeout(300); shot(page, 'dividir-fim')

    print('— casa vem antes do cartão')
    put('doc/agenda/a1', {'title': 'Aluguel', 'amount': 700, 'kind': 'pagar', 'date': iso(9), 'recurring': None}); page.wait_for_timeout(200)
    page.reload(); page.wait_for_timeout(8000)
    r = page.evaluate("GWdev.entrada.conta(800).vai.map(x=>[x.nome,x.vai,x.falta])"); print('  ', r)
    ok(r[0][0] == 'Aluguel' and r[1][0] == 'Cartão da Bia', 'aluguel, depois cartão: ' + str(r))
    ok(abs(sum(x[1] for x in r) - 800) < .01, 'a soma nunca passa do que caiu')

    print('— sobra pra tudo')
    r = page.evaluate("(()=>{const r=GWdev.entrada.conta(9000,false);return {vai:r.vai.length,falta:r.l.reduce((a,x)=>a+x.falta,0),sobra:r.sobra,soma:r.vai.reduce((a,x)=>a+x.vai,0)+r.toFixed+r.debt+r.res+r.free}})()"); print('  ', r)
    ok(r['falta'] == 0 and r['sobra'] > 0 and abs(r['soma'] - 9000) < .1, 'cobre todas e o resto segue a regra')
    page.evaluate("GWdev.entrada.abre(9000)"); page.wait_for_timeout(900); shot(page, 'sobra')
    page.evaluate("document.getElementById('sheet').scrollTo(0,9999)"); page.wait_for_timeout(300); shot(page, 'sobra-fim')

    print('— o dinheiro já saiu da conta')
    mock('/_set?saldo=50'); page.reload(); page.wait_for_timeout(8000)
    m = page.evaluate("GWdev.entrada.msg(800,'Fulano da Silva')").replace('\u00a0', ' '); print('  ', m)
    ok('ficaram R$ 50' in m, 'só divide o que ficou')
    mock('/_set?saldo=0'); page.reload(); page.wait_for_timeout(8000)
    m = page.evaluate("GWdev.entrada.msg(800,'Fulano da Silva')").replace('\u00a0', ' '); print('  ', m)
    ok('já saiu tudo' in m.lower() and 'separa' not in m.lower(), 'não sobrou nada: não manda separar')
    page.evaluate("GWdev.entrada.abre(800,'t-e-800')"); page.wait_for_timeout(900); shot(page, 'ja-saiu')

    print('— não é meu')
    ent = lambda: page.evaluate("GWdev.S.tx.filter(t=>t.type==='INFLOW').reduce((a,t)=>a+Math.abs(+t.local_currency_amount),0)")
    e0 = ent(); page.click('[data-entnao]'); page.wait_for_timeout(1500)
    ok(abs(e0 - ent() - 800) < .01, 'deixa de contar como entrada')
    page.reload(); page.wait_for_timeout(8000); ok(abs(e0 - ent() - 800) < .01, 'e fica guardado')
    page.evaluate("GWdev.PG.movimento('t-e-800')"); page.wait_for_timeout(900); shot(page, 'nao-e-meu')
    ok('não é seu' in page.inner_text('#sheetBody'), 'a movimentação diz o que aconteceu')
    page.click('[data-entsim]'); page.wait_for_timeout(1500); ok(abs(e0 - ent()) < .01, 'dá pra desfazer')

    print('— outros tons e telas')
    for tm in ['lata', 'calmo']:
        put('state', {'perfil': perfil(tm)}); mock('/_set?saldo=812'); page.reload(); page.wait_for_timeout(8000)
        m = page.evaluate("GWdev.entrada.msg(800,'Fulano da Silva')").replace('\u00a0', ' '); print('  ', tm, '·', m)
        ok('porra' not in m, 'sem palavrão fora do tom pistola')
    page.set_viewport_size({'width': 320, 'height': 640}); page.evaluate("GWdev.entrada.abre(800,'t-e-800')"); page.wait_for_timeout(900); shot(page, 'dividir-320')
    ok(page.evaluate("document.getElementById('sheet').scrollWidth<=document.getElementById('sheet').clientWidth+1"), 'cabe em 320 px')

    print('erros:', errs or 'nenhum')
    br.close()
print('\n' + (f'{len(fails)} falhas: ' + '; '.join(fails) if fails or errs else 'tudo certo'))
raise SystemExit(1 if fails or errs else 0)
