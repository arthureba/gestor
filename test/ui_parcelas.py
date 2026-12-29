# Parcelas no cartão: o app acha sozinho as compras parceladas (pela Pluggy e pelo texto "Parcela 2/10"),
# vê quantas faltam e quando acabam, põe no roteiro e na agenda, não conta duas vezes com uma dívida parecida
# ("É ela?"), a dívida ligada anda sozinha pela fatura e "Não é parcela" esconde. Roda depois de ./test/run.sh.
import json, os, datetime, calendar, subprocess
from zoneinfo import ZoneInfo
from playwright.sync_api import sync_playwright
B = 'http://127.0.0.1:8787'
OUT = '/tmp/ui_parcelas'; os.makedirs(OUT, exist_ok=True)
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
FECHA = open('/home/claude/gestorweb/test/ui.py').read().split('FECHA = """')[1].split('"""')[0]
errs, fails = [], []
def ok(c, m):
    print(('  ok  ' if c else '  FAIL') + ' ' + m)
    if not c: fails.append(m)
hoje = datetime.datetime.now(ZoneInfo('America/Sao_Paulo')).date()
iso = lambda d: d.isoformat()
def soma_mes(d, k):
    y, m = d.year, d.month - 1 + k
    y += m // 12; m = m % 12 + 1
    return datetime.date(y, m, min(d.day, calendar.monthrange(y, m)[1]))
ym = lambda d: d.isoformat()[:7]
dia = lambda k: soma_mes(hoje.replace(day=min(hoje.day, 15)), k)   # o dia 15 (ou hoje) de k meses atrás/à frente
n = 0
def shot(p, nome):
    global n; n += 1; p.screenshot(path=f'{OUT}/{n:02d}-{nome}.png')

print('— o servidor guarda a parcela da Pluggy')
r = subprocess.run(['node', '--input-type=module', '-e', """
import { mapTx } from './src/pluggy.js';
const t={id:'x1',accountId:'cc1',type:'DEBIT',amount:500,description:'SONY STORE',date:'2026-12-10T03:00:00.000Z',category:'Shopping',creditCardMetadata:{installmentNumber:7,totalInstallments:12,billId:'bill-9'}};
const a=mapTx(t,{type:'CREDIT'},{itemId:'i'}),b=mapTx({...t,creditCardMetadata:{installmentNumber:1,totalInstallments:1}},{type:'CREDIT'},{itemId:'i'});
console.log(JSON.stringify({a:a.parcela,fa:a.fatura_id,t:a.type,b:b.parcela}));"""], capture_output=True, text=True, cwd='/home/claude/gestorweb')
mp = json.loads(r.stdout.strip() or '{}')
ok(mp.get('a') == {'n': 7, 'de': 12, 'total': None} and mp.get('fa') == 'bill-9' and mp.get('t') == 'OUTFLOW' and mp.get('b') is None, 'parcela 7 de 12 e a fatura vêm junto da compra; compra à vista não: ' + r.stdout.strip() + r.stderr[-300:])

TX = []
def tx(i, k, v, desc, parc=None, acc='cc1', tipo='CREDIT', fat=None):
    t = {'transaction_id': i, 'account_id': acc, 'account_type': tipo, 'type': 'OUTFLOW', 'date': iso(dia(k)), 'local_currency_amount': -v, 'amount': v, 'description': desc}
    if parc: t['parcela'] = {'n': parc[0], 'de': parc[1], 'total': None}
    if fat: t['fatura_id'] = fat
    TX.append(t)
for j, k in enumerate([-3, -2, -1, 0]): tx(f'sony{j}', k, 500, 'SONY STORE', (4 + j, 12), fat=('b0' if k < 0 else None))
tx('mag0', -1, 250, 'MAGAZINE LUIZA - Parcela 1/10'); tx('mag1', 0, 250, 'MAGAZINE LUIZA - Parcela 2/10')
tx('lojx', 0, 120, 'LOJA X PARC 03/03')                      # já acabou
tx('ifd', 0, 48.9, 'IFOOD')                                   # à vista
tx('amz', 0, 89.9, 'AMAZON MARKETPLACE 10/12')               # "10/12" sozinho no fim: pode ser data, não conta
tx('pix', 0, 300, 'PIX ENVIADO 05/12', acc='bank1', tipo='BANK')  # conta, não cartão
bill_due = iso(hoje.replace(day=10)) if hoje.day >= 10 else iso(soma_mes(hoje.replace(day=10), -1))
BILLS = [{'bill_id': 'b0', 'account_id': 'cc1', 'due_date': bill_due, 'total_amount': 1300, 'payments': [{'amount': 1300}], 'minimum_amount': 200}]
proxima = soma_mes(datetime.date.fromisoformat(bill_due), 2)  # a parcela de agora ainda não tem fatura: a próxima vem na outra

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, user_agent=UA, is_mobile=True, has_touch=True, locale='pt-BR', timezone_id='America/Sao_Paulo')
    ctx.add_init_script(FECHA); ctx.add_init_script("try{localStorage.setItem('gestor-cofre-depois','9999999999999')}catch(e){}")
    page = ctx.new_page()
    page.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    page.on('console', lambda m: m.type == 'error' and 'status of 4' not in m.text and errs.append('console: ' + m.text))
    page.goto(B + '/?convite=k7q2mz'); page.wait_for_timeout(1500); page.click('#gwGo'); page.wait_for_timeout(300); page.click('#gwNewB'); page.wait_for_timeout(3500)
    tok = page.evaluate("localStorage.getItem('gestor-token')")
    put = lambda path, data: page.evaluate("""([tok,path,d])=>fetch('/api/'+path,{method:'PUT',headers:{authorization:'Bearer '+tok,'content-type':'application/json'},body:JSON.stringify({data:d})}).then(r=>r.status)""", [tok, path, data])
    perfil = {'v': 1, 'tipo': 'recomeco', 'tracos': [], 'tom': 'lata', 'nome': 'Ana', 'nasc': '1994-05-10', 'renda': 3500, 'varia': False, 'sobra': 600,
              'respostas': {'hoje': 'vermelho', 'pega': ['dividas'], 'motivo': ['dividas'], 'entra': ['salario'], 'renda': 3500, 'sobra': 600}, 'at': 1766000000000}
    put('state', {'perfil': perfil})
    put('doc/debts/p2', {'name': 'Cartão Nubank', 'total': 2400, 'paid': 0, 'status': 'aberta', 'familia': 'cartao', 'priority': 2, 'createdAt': 1766000000002})
    page.reload(); page.wait_for_timeout(7000)
    injeta = lambda: page.evaluate("([t,b])=>{GWdev.S.tx=t.filter(x=>x.date.slice(0,7)>=new Date().toISOString().slice(0,7));GWdev.S.txPrev=t.filter(x=>!GWdev.S.tx.includes(x));GWdev.S.bills=b;GWdev.renderAll()}", [TX, BILLS])
    injeta(); page.wait_for_timeout(700)

    print('— acha as compras parceladas')
    cs = page.evaluate("GWdev.parcelas.compras()")
    nomes = [c['nome'] for c in cs]
    print('   ', [(c['nome'], c['atual'], c['de'], c['falta'], c['next'], c['fim']) for c in cs])
    sony = next((c for c in cs if 'Sony' in c['nome'] or 'SONY' in c['nome']), None)
    mag = next((c for c in cs if 'agazine' in c['nome'] or 'AGAZINE' in c['nome']), None)
    ok(len(cs) == 2 and sony and mag, 'duas compras parceladas (pela Pluggy e pelo texto); a que acabou, a à vista e o Pix da conta ficam de fora: ' + str(nomes))
    ok(sony and sony['atual'] == 7 and sony['falta'] == 5 and sony['v'] == 500 and sony['next'] == iso(proxima) and sony['fim'] == ym(soma_mes(proxima, 4)), 'Sony: 7 de 12, faltam 5, a próxima e a última no mês certo')
    ok(mag and mag['atual'] == 2 and mag['falta'] == 8 and mag['v'] == 250 and 'Parcela' not in mag['nome'], 'Magazine: 2 de 10 pelo texto, faltam 8, sem o "Parcela 2/10" no nome: ' + (mag['nome'] if mag else ''))
    gs = page.evaluate("GWdev.parcelas.grupos().map(g=>[g.nome,g.falta])")
    ok(any(f == 0 for _, f in gs), 'a compra que acabou fica guardada com falta 0: ' + str(gs))

    print('— entra no roteiro e na agenda, sem digitar nada')
    fim = page.evaluate("GWdev.plano.agora().fim")
    ok(fim.get('pc:' + sony['k']) == sony['fim'] and fim.get('pc:' + mag['k']) == mag['fim'], 'roteiro: cada compra acaba no mês da última parcela')
    it = page.evaluate(f"GWdev.divida.itens('{iso(hoje)}','{iso(soma_mes(hoje, 12))}').filter(x=>x.pg==='cartao').map(x=>[x.on,x.amount,x.sub])")
    print('   ', it[:4])
    ok(it and it[0][1] == 750 and 'e' in it[0][2] and all(x[0][:7] > bill_due[:7] for x in it), 'agenda: um item por fatura com as parcelas juntas, só depois da fatura que o app já conhece')
    ok(page.evaluate("GWdev.divida.itens(new Date().toISOString().slice(0,10),new Date(Date.now()+400*864e5).toISOString().slice(0,10)).filter(x=>x.pg==='cartao').every(x=>x.bill&&x.naFatura)"), 'os itens do cartão não entram no teto nem viram aviso de "vence amanhã" (a fatura já soma)')

    print('— a página e a aba Dívidas')
    page.evaluate("location.hash='#dividas'"); page.wait_for_timeout(900)
    ok(page.is_visible('#vPc') and 'R$ 750' in page.inner_text('#vPc').replace('\u00a0', ' '), 'a aba Dívidas mostra o total das parcelas no cartão: ' + (page.inner_text('#vPc').replace('\n', ' | ') if page.is_visible('#vPc') else ''))
    page.evaluate("document.getElementById('vPc').scrollIntoView({block:'center'})"); page.wait_for_timeout(300); shot(page, 'aba-dividas')
    page.click('#vPc [data-vpage="parcelas"] >> nth=0'); page.wait_for_timeout(1000)
    t = page.inner_text('#sheetBody').replace('\u00a0', ' ')
    ok('Parcelas no cartão' in t and 'por mês já estão comprometidos' in t and page.get_attribute('#sheetBody .vmoney', 'aria-label').replace('\u00a0', ' ') == 'R$ 750,00' and 'Já está no seu roteiro' in t and '7 de 12' in t, 'a página explica cada compra e quando acaba')
    shot(page, 'pagina')

    print('— dívida parecida: não conta duas vezes')
    page.evaluate("GWdev.divida.fecha()"); page.wait_for_timeout(400)
    put('doc/debts/p1', {'name': 'Câmera', 'total': 2500, 'paid': 0, 'status': 'aberta', 'familia': 'carne', 'forma': 'parcelas', 'parcN': 5, 'parcV': 500, 'nextDue': iso(proxima), 'priority': 1, 'createdAt': 1766000000001})
    page.reload(); page.wait_for_timeout(7000); injeta(); page.wait_for_timeout(700)
    ok(page.evaluate(f"GWdev.parcelas.parece({json.dumps(sony['k'])})") == 'p1', 'a compra da Sony parece a dívida Câmera')
    ok(not any(c['k'] == sony['k'] for c in page.evaluate("GWdev.parcelas.soltas()")), 'enquanto a pessoa não responde, a Sony não entra de novo no roteiro')
    page.evaluate("GWdev.parcelas.abre()"); page.wait_for_timeout(1000)
    ok('Parece a dívida Câmera. É ela?' in page.inner_text('#sheetBody'), 'pergunta se é a dívida Câmera')
    shot(page, 'e-ela')
    page.click('[data-pcliga]'); page.wait_for_timeout(2200)
    d1 = page.evaluate("(GWdev.S.debts||[]).find(d=>d.id==='p1')")
    ok(d1.get('naFatura', {}).get('k') == sony['k'] and d1['parcN'] == 5 and d1['nextDue'] == iso(proxima), 'É ela: a Câmera fica ligada à compra no cartão')
    ok('anda sozinha pela fatura' in page.inner_text('#sheetBody'), 'a página mostra que ela anda sozinha')
    it = page.evaluate(f"GWdev.divida.itens('{iso(hoje)}','{iso(soma_mes(hoje, 12))}').filter(x=>x.debt==='p1').map(x=>[x.on,!!x.naFatura,x.sub])")
    ok(it and all(x[1] for x in it) and it[0][2].startswith('Na fatura'), 'as parcelas da Câmera aparecem como "na fatura": ' + str(it[:2]))
    page.evaluate(f"GWdev.PG.pagar('p1','{iso(proxima)}')"); page.wait_for_timeout(1000)
    t = page.inner_text('#sheetBody')
    ok('vem na fatura do cartão' in t and not page.is_visible('[data-dvpaguei]'), 'a parcela na fatura não pede Paguei: a fatura paga')
    shot(page, 'pagar-na-fatura')
    page.evaluate("GWdev.divida.fecha()"); page.wait_for_timeout(400)

    print('— a dívida ligada anda sozinha')
    TX.append({'transaction_id': 'sony8', 'account_id': 'cc1', 'account_type': 'CREDIT', 'type': 'OUTFLOW', 'date': iso(hoje), 'local_currency_amount': -500, 'amount': 500, 'description': 'SONY STORE', 'parcela': {'n': 8, 'de': 12, 'total': None}})
    injeta(); page.wait_for_timeout(2500)
    d1 = page.evaluate("(GWdev.S.debts||[]).find(d=>d.id==='p1')")
    ok(d1['parcN'] == 4 and d1['paid'] == 500, 'caiu a parcela 8 no cartão: faltam 4 e R$ 500 pagos: ' + json.dumps({k: d1.get(k) for k in ['parcN', 'paid', 'nextDue']}))
    # uma compra cuja última parcela já caiu (a Loja X, 3 de 3), ligada a uma dívida que ainda tinha 1 pra pagar
    kx = page.evaluate("(GWdev.parcelas.grupos().find(g=>g.nome==='Loja X')||{}).k")
    put('doc/debts/p5', {'name': 'Loja X', 'total': 360, 'paid': 240, 'status': 'aberta', 'familia': 'carne', 'forma': 'parcelas', 'parcN': 1, 'parcV': 120, 'nextDue': iso(hoje), 'naFatura': {'k': kx, 'acc': 'cc1'}, 'priority': 5, 'createdAt': 1766000000005})
    page.reload(); page.wait_for_timeout(7000); injeta(); page.wait_for_timeout(4000)
    d5 = page.evaluate("(GWdev.S.debts||[]).find(d=>d.id==='p5')")
    ok(d5 and d5['status'] == 'quitada' and d5['paid'] == 360 and d5.get('parcN') == 0, 'caiu a última parcela no cartão: a dívida fica quitada sozinha: ' + json.dumps({k: d5.get(k) for k in ['status', 'paid', 'parcN']} if d5 else None))
    page.wait_for_timeout(3000)
    # o "Dito e feito!" da quitação e o troféu que vem depois
    for _ in range(6):
        if page.is_visible('[data-dito-ok]'): page.click('[data-dito-ok]'); page.wait_for_timeout(1500)
        else: page.keyboard.press('Escape'); page.wait_for_timeout(700)

    print('— "Não é parcela" esconde')
    page.evaluate("GWdev.parcelas.abre()"); page.wait_for_timeout(1000)
    page.click('[data-pcign] >> nth=0'); page.wait_for_timeout(1500)
    st = page.evaluate("(GWdev.divida.sett()||{}).parcIgn||[]")
    ok(len(st) == 1 and not any(c['k'] in st for c in page.evaluate("GWdev.parcelas.soltas()")), 'escondida sai do roteiro e da agenda')
    ok('Escondidas' in page.inner_text('#sheetBody'), 'aparece em Escondidas, pra mostrar de novo')
    shot(page, 'escondida')
    page.click('[data-pcmostra]'); page.wait_for_timeout(1500)
    ok(page.evaluate("((GWdev.divida.sett()||{}).parcIgn||[]).length") == 0, 'mostrar de novo')
    page.evaluate("GWdev.divida.fecha()"); page.wait_for_timeout(400)

    print('— o roteiro mostra as do cartão')
    page.evaluate("GWdev.PG.plano()"); page.wait_for_timeout(1500)
    t = page.evaluate("document.querySelector('#sheetBody').textContent")
    ok('No cartão · ' in t, 'Cada dívida mostra as compras no cartão')
    page.evaluate("GWdev.perfil.vai('roteiro')"); page.wait_for_timeout(500); page.click('[data-dob=cada] summary'); page.wait_for_timeout(500)
    page.evaluate("document.querySelector('#vpf-p-roteiro [data-vpage=\"parcelas\"]').scrollIntoView({block:'center'})"); page.wait_for_timeout(300); shot(page, 'roteiro')
    page.click('#vpf-p-roteiro [data-vpage="parcelas"]'); page.wait_for_timeout(1000)
    ok('arcela' in page.inner_text('#sheetBody .vnav'), 'e abre as parcelas no cartão')
    br.close()
print('\n'.join(errs) or 'sem erros no console'); print('tudo certo' if not fails and not errs else f'{len(fails)} falhas, {len(errs)} erros')
