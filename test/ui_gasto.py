# Gasto na mão, categorias e tetos: anotar pelo +, o teclado e o detalhe, entrar no teto de hoje e nos gastos por
# categoria, sair do saldo contado, editar e apagar; Pix anotado que o banco mostra depois não conta duas vezes
# (e a saída do banco fica com a categoria escolhida); trocar a categoria de uma saída do banco (só ela ou a loja
# toda) e voltar pro automático; tetos por categoria. Roda depois de ./test/run.sh.
import json, os, datetime
from zoneinfo import ZoneInfo
from playwright.sync_api import sync_playwright
B = 'http://127.0.0.1:8787'
OUT = '/tmp/ui_gasto'; os.makedirs(OUT, exist_ok=True)
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
FECHA = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ui.py')).read().split('FECHA = """')[1].split('"""')[0]
errs, fails = [], []
def ok(c, m):
    print(('  ok  ' if c else '  FAIL') + ' ' + m)
    if not c: fails.append(m)
agora = datetime.datetime.now(ZoneInfo('America/Sao_Paulo'))
hoje = agora.date(); iso = lambda d: d.isoformat()
ontem = hoje - datetime.timedelta(days=1)
n = 0
def shot(p, nome):
    global n; n += 1; p.screenshot(path=f'{OUT}/{n:02d}-{nome}.png')
T = lambda p, sel='#sheetBody': p.inner_text(sel).replace('\u00a0', ' ')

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
    contou = (agora - datetime.timedelta(hours=1)).isoformat()
    ok(put('state', {'perfil': perfil, 'saldoManual': {'v': 900, 'at': contou}}) == 200, 'conta com o saldo contado (R$ 900)')
    ok(put('doc/gastos/teste1', {'v': 1, 'nome': 'x', 'cat': 'outros', 'on': iso(hoje), 'pago': 'dinheiro', 'at': 1}) == 200, 'o servidor aceita a coleção de gastos')
    page.evaluate("""([tok])=>fetch('/api/doc/gastos/teste1',{method:'DELETE',headers:{authorization:'Bearer '+tok}})""", [tok])
    page.reload(); page.wait_for_timeout(7000)
    ok(page.evaluate("GWdev.S.bank.fonte") == 'manual' and page.evaluate("GWdev.S.bank.conta") == 900, 'começa com R$ 900 contados')
    livre0 = page.evaluate("VIO.teto().livre")

    print('— anotar um gasto pelo +')
    page.click('#vPlus'); page.wait_for_timeout(900)
    ok(page.is_visible('[data-gtnovo]') and 'Novo gasto' in T(page), 'o + mostra "Novo gasto" primeiro')
    shot(page, 'mais')
    page.click('[data-gtnovo]'); page.wait_for_timeout(900)
    ok(page.is_disabled('[data-gtvalor]'), 'sem valor, não continua')
    for k in ['3', '2', ',', '5']: page.click(f'#sheetBody .keys [data-k="{k}"]'); page.wait_for_timeout(120)
    ok('32,5' in T(page, '#kpv'), 'o teclado mostra R$ 32,5: ' + T(page, '#kpv'))
    shot(page, 'teclado')
    page.click('[data-gtvalor]'); page.wait_for_timeout(900)
    ok(page.is_visible('#gtNome') and page.evaluate("+document.querySelector('.gt-v .vmoney').dataset.v") == 32.5, 'o detalhe mostra o valor e pede o que foi')
    page.fill('#gtNome', 'Padaria do Zé'); page.wait_for_timeout(300)
    sel = page.evaluate("[...document.querySelectorAll('[data-gtcat].on')].map(b=>b.dataset.gtcat)")
    ok(sel == ['comida'], 'pelo nome, escolhe Alimentação sozinho: ' + str(sel))
    shot(page, 'detalhe')
    page.click('[data-gtq="hoje"]'); page.wait_for_timeout(300)
    page.click('#gtSalva'); page.wait_for_timeout(2500)
    g = page.evaluate("GWdev.gasto.gastos()")
    ok(len(g) == 1 and g[0]['v'] == 32.5 and g[0]['cat'] == 'comida' and g[0]['pago'] == 'dinheiro' and g[0]['on'] == iso(hoje) and g[0]['nome'] == 'Padaria do Zé', 'guardou o gasto: ' + json.dumps(g))
    t = page.evaluate("GWdev.S.tx.filter(t=>t.manual).map(t=>[t.description,t.amount,t.account_type,t.institution])")
    ok(t == [['Padaria do Zé', 32.5, 'CASH', 'Dinheiro']], 'vira movimentação de dinheiro: ' + str(t))
    ok(abs(page.evaluate("GWdev.S.bank.conta") - 867.5) < .01, 'sai do saldo contado: R$ 867,50')
    ok(page.evaluate("VIO.teto().hoje") == 32.5 and page.evaluate("GWdev.gasto.spent().comida") == 32.5, 'entra no gasto livre de hoje e no teto da comida')
    shot(page, 'inicio')
    page.click('#vBankBox [data-vpage="saldo"]'); page.wait_for_timeout(900)
    ok('Padaria do Zé' in T(page, '#sheetBody'), 'aparece nas movimentações, em Minha conta'); page.keyboard.press('Escape'); page.wait_for_timeout(600)

    print('— editar e apagar')
    page.evaluate("GWdev.PG.movimento('man-'+GWdev.gasto.gastos()[0].id)"); page.wait_for_timeout(900)
    ok(page.is_visible('[data-gted]') and page.is_visible('[data-gtdel]') and 'Categoria: Alimentação' in T(page), 'o gasto anotado abre com Editar, Apagar e a categoria')
    shot(page, 'movimento-anotado')
    page.click('[data-gted]'); page.wait_for_timeout(800)
    ok('Editar gasto' in T(page) and page.input_value('#gtNome') == 'Padaria do Zé', 'Editar abre com o que foi anotado')
    page.click('[data-gtcat="mercado"]'); page.wait_for_timeout(300); page.click('#gtSalva'); page.wait_for_timeout(2500)
    g = page.evaluate("GWdev.gasto.gastos()")
    ok(len(g) == 1 and g[0]['cat'] == 'mercado', 'editou a categoria pra Mercado (sem duplicar)')
    ok(page.evaluate("VIO.teto().hoje") == 0, 'mercado é essencial: sai do gasto livre de hoje')
    page.evaluate("GWdev.PG.movimento('man-'+GWdev.gasto.gastos()[0].id)"); page.wait_for_timeout(800)
    page.click('[data-gtdel]'); page.wait_for_timeout(2500)
    ok(page.evaluate("GWdev.gasto.gastos().length") == 0 and page.evaluate("GWdev.S.bank.conta") == 900 and not page.evaluate("GWdev.S.tx.some(t=>t.manual)"), 'apagou: o saldo volta pra R$ 900')

    print('— Pix anotado e o banco mostrando depois')
    ok(page.evaluate("GWdev.gasto.salva({v:45,nome:'Feira',cat:'mercado',on:new Date().toISOString().slice(0,10),pago:'pix'}).then(()=>1)") == 1, 'anota um Pix de R$ 45')
    page.wait_for_timeout(2000)
    ok(page.evaluate("GWdev.S.tx.filter(t=>t.manual).length") == 1, 'enquanto o banco não mostra, conta o anotado')
    bank = [{'transaction_id': 'b1', 'account_id': 'acc1', 'account_type': 'BANK', 'type': 'OUTFLOW', 'date': iso(hoje), 'amount': 45, 'local_currency_amount': -45, 'description': 'PIX ENVIADO JOAO SILVA'},
            {'transaction_id': 'b2', 'account_id': 'acc1', 'account_type': 'BANK', 'type': 'OUTFLOW', 'date': iso(hoje), 'amount': 60, 'local_currency_amount': -60, 'description': 'UBER TRIP'},
            {'transaction_id': 'b3', 'account_id': 'cc1', 'account_type': 'CREDIT', 'type': 'OUTFLOW', 'date': iso(ontem), 'amount': 89.9, 'local_currency_amount': -89.9, 'description': 'RENNER SHOPPING'},
            {'transaction_id': 'b4', 'account_id': 'cc1', 'account_type': 'CREDIT', 'type': 'OUTFLOW', 'date': iso(ontem), 'amount': 40, 'local_currency_amount': -40, 'description': 'BAR DO CHICO'},
            {'transaction_id': 'b5', 'account_id': 'cc1', 'account_type': 'CREDIT', 'type': 'OUTFLOW', 'date': iso(hoje), 'amount': 25, 'local_currency_amount': -25, 'description': 'BAR DO CHICO'}]
    page.evaluate("t=>{GWdev.S.tx=t;GWdev.renderAll()}", bank); page.wait_for_timeout(800)
    ok(not page.evaluate("GWdev.S.tx.some(t=>t.manual)") and page.evaluate("GWdev.gasto.par()") == {'b1': page.evaluate("GWdev.gasto.gastos()[0].id")}, 'o banco mostrou o Pix: o anotado sai e não conta duas vezes')
    ok(page.evaluate("GWdev.gasto.catx.key(GWdev.S.tx.find(t=>t.transaction_id==='b1'))") == 'mercado', 'a saída do banco fica com a categoria anotada (Mercado)')
    ok(page.evaluate("GWdev.gasto.catx.key(GWdev.S.tx.find(t=>t.transaction_id==='b3'))") == 'compras', 'Renner cai em Compras sozinho')

    print('— trocar a categoria de uma saída do banco')
    page.evaluate("GWdev.PG.movimento('b4')"); page.wait_for_timeout(900)
    ok('Categoria: Cartão' in T(page) or 'Categoria: Outros' in T(page), 'o bar começa sem categoria certa: ' + T(page)[:200].replace('\n', ' | '))
    page.click('[data-gtcatmov]'); page.wait_for_timeout(900)
    ok(page.is_checked('#gtSempre'), '"Sempre que for" já vem ligado pra loja')
    shot(page, 'trocar-categoria')
    page.click('[data-gtpick="lazer"]'); page.wait_for_timeout(2200)
    k4, k5 = page.evaluate("['b4','b5'].map(i=>GWdev.gasto.catx.key(GWdev.S.tx.find(t=>t.transaction_id===i)))")
    ok(k4 == 'lazer' and k5 == 'lazer', 'as duas saídas do Bar do Chico viram Lazer')
    ok('Categoria: Lazer e assinaturas' in T(page) and 'Você escolheu' in T(page), 'volta pra movimentação com a categoria nova')
    page.evaluate("GWdev.PG.movimento('b2')"); page.wait_for_timeout(700); page.click('[data-gtcatmov]'); page.wait_for_timeout(700)
    page.click('#gtSempre'); page.wait_for_timeout(200); page.click('[data-gtpick="outros"]'); page.wait_for_timeout(2200)
    st = page.evaluate("GWdev.S.settings")
    ok(st.get('catTx', {}).get('b2') == 'outros' and not any(v == 'outros' for v in st.get('catLoja', {}).values()), 'só esta: muda só a saída do Uber')
    ok(page.evaluate("GWdev.gasto.spent().transporte") == 0, 'o Uber saiu do teto do transporte')
    page.evaluate("GWdev.PG.movimento('b2')"); page.wait_for_timeout(700); page.click('[data-gtcatmov]'); page.wait_for_timeout(700)
    page.click('[data-gtauto]'); page.wait_for_timeout(2200)
    ok(page.evaluate("GWdev.gasto.spent().transporte") == 60 and 'b2' not in page.evaluate("GWdev.S.settings.catTx||{}"), 'voltar pro automático: o Uber é transporte de novo')

    print('— gastos por categoria e tetos')
    page.evaluate("GWdev.gasto.resumo()"); page.wait_for_timeout(900)
    t = T(page)
    ok('Mercado' in t and 'Lazer e assinaturas' in t and 'Compras' in t and 'Transporte' in t, 'agrupa por categoria')
    shot(page, 'resumo')
    page.click('[data-vpage="tetos"]'); page.wait_for_timeout(900)
    ok('Fazem o teto de hoje' in T(page) and 'Delivery (dentro da comida)' in T(page), 'a página de tetos separa o que faz o teto de hoje')
    shot(page, 'tetos')
    page.click('[data-gtteto="lazer"]'); page.wait_for_timeout(800)
    page.fill('#gtTetoV', '50'); page.click('[data-gttetosalva]'); page.wait_for_timeout(2200)
    ok(page.evaluate("GWdev.gasto.tetos().lazer") == 50, 'teto de lazer salvo: R$ 50')
    page.evaluate("GWdev.gasto.resumo()"); page.wait_for_timeout(900)
    ok('R$ 65,00 de R$ 50,00 · passou R$ 15,00' in T(page), 'o resumo mostra que o lazer passou do teto: ' + T(page)[:400].replace('\n', ' | '))
    shot(page, 'resumo-teto')
    page.click('[data-gtteto="comida"] >> nth=0'); page.wait_for_timeout(800)
    page.fill('#gtTetoV', '900'); page.click('[data-gttetosalva]'); page.wait_for_timeout(2200)
    ok(page.evaluate("GWdev.S.settings.budgets.comida") == 900, 'o teto da comida muda o budget que o teto de hoje usa')
    page.evaluate("GWdev.PG.teto()"); page.wait_for_timeout(900)
    page.click('[data-vcap="transporte"]'); page.wait_for_timeout(800)
    ok('Teto de transporte' in T(page), 'no Teto do mês, tocar na categoria abre o teto dela')
    shot(page, 'teto-transporte')
    br.close()
print('\n'.join(errs) or 'sem erros no console'); print('tudo certo' if not fails and not errs else f'{len(fails)} falhas, {len(errs)} erros')
