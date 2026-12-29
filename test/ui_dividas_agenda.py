# As abas Dívidas e Agenda e as páginas delas: o nó que troca (seta, dedo e teclado), a ordem, a conta que falha sem perder o que
# foi escrito, a quitação só com o pagamento guardado, a volta de cada caminho, o calendário (mês, semana, próximos dias), o painel
# da data e o olhinho. Roda depois de ./test/run.sh.
import calendar, datetime, json, os, time
from zoneinfo import ZoneInfo
from playwright.sync_api import sync_playwright
B = 'http://127.0.0.1:8787'
OUT = '/tmp/ui_dividas_agenda'; os.makedirs(OUT, exist_ok=True)
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
FECHA = open(__file__.replace('ui_dividas_agenda.py', 'ui.py')).read().split('FECHA = """')[1].split('"""')[0]
errs, fails = [], []
def ok(c, m):
    print(('  ok  ' if c else '  FAIL') + ' ' + m)
    if not c: fails.append(m)
hoje = datetime.datetime.now(ZoneInfo('America/Sao_Paulo')).date(); iso = lambda d: d.isoformat(); dia = lambda n: hoje + datetime.timedelta(days=n)
def soma_mes(d, k):
    y, m = d.year, d.month - 1 + k; y += m // 12; m = m % 12 + 1
    return datetime.date(y, m, min(d.day, calendar.monthrange(y, m)[1]))
n = 0
def shot(p, nome):
    global n; n += 1; p.screenshot(path=f'{OUT}/{n:02d}-{nome}.png')
DV = lambda nome, total, paid, fam, i, **k: {'name': nome, 'total': total, 'paid': paid, 'status': 'aberta', 'familia': fam, 'nivel': 3, 'priority': i, 'createdAt': 1766000000000 + i, **k}

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, user_agent=UA, is_mobile=True, has_touch=True, locale='pt-BR', timezone_id='America/Sao_Paulo')
    ctx.add_init_script(FECHA); ctx.add_init_script("try{localStorage.setItem('gestor-cofre-depois','9999999999999')}catch(e){}")
    ctx.add_init_script("document.addEventListener('DOMContentLoaded',()=>{const e=document.createElement('style');e.textContent='#cqPop{display:none!important}';document.head.appendChild(e)})")
    p = ctx.new_page(); cdp = ctx.new_cdp_session(p)
    p.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    p.goto(B + '/?convite=k7q2mz'); p.wait_for_timeout(1500); p.click('#gwGo'); p.wait_for_timeout(300); p.click('#gwNewB'); p.wait_for_timeout(3500)
    tok = p.evaluate("localStorage.getItem('gestor-token')")
    put = lambda path, data: p.evaluate("""([tok,path,d])=>fetch('/api/'+path,{method:'PUT',headers:{authorization:'Bearer '+tok,'content-type':'application/json'},body:JSON.stringify({data:d})}).then(r=>r.status)""", [tok, path, data])
    perfil = {'v': 1, 'tipo': 'recomeco', 'tracos': [], 'tom': 'lata', 'nome': 'Ana', 'nasc': '1994-05-10', 'renda': 3500, 'varia': False, 'sobra': 600,
              'respostas': {'hoje': 'vermelho', 'pega': ['dividas'], 'motivo': ['dividas'], 'entra': ['salario'], 'renda': 3500, 'sobra': 600}, 'at': 1766000000000}
    put('state', {'perfil': perfil})
    js = p.evaluate; w8 = p.wait_for_timeout; txt = lambda s: (p.inner_text(s) if p.query_selector(s) else '').replace('\u00a0', ' ').replace('\n', ' ')
    fecha = lambda: (js("GWdev.divida.fecha()"), w8(500)); aba = lambda t: (js(f"location.hash='#{t}'"), w8(900))
    deb = lambda i: js(f"(GWdev.S.debts||[]).find(d=>d.id==='{i}')")

    print('— sem dívida nenhuma')
    p.reload(); w8(6000); aba('dividas')
    t = txt('#vDebts'); ok('Nenhuma dívida' in t and 'Cada dívida vira um nó' in t and js("document.getElementById('vPalco').hidden"), 'o primeiro cadastro, sem os filtros: ' + t[:90])
    p.click('#vDebts [data-act="debt"]'); w8(1000); ok(js("GWdev.P.key") == 'debtedit:new' and p.is_visible('#dfName'), 'Cadastrar dívida abre o cadastro'); fecha()
    aba('agenda'); ok('Dia livre' in txt('#vDay') and 'Nada marcado em' in txt('#vDay') and js("document.getElementById('vProx').hidden"), 'mês inteiro sem nada diz que está vazio: ' + txt('#vDay'))

    for i, d in {'cartao': DV('Cartão azul', 4200, 900, 'cartao', 2, juros=12.4), 'irmao': DV('Meu primo', 800, 600, 'pessoa', 7), 'moto': DV('Moto', 9000, 4500, 'financiamento', 5, juros=1.9, forma='parcelas', parcN=10, parcV=450, nextDue=iso(dia(12))),
                 'viagem': DV('Viagem', 1300, 0, 'outra', 4, forma='mensal', mesV=130, mesFixo='v', nextDue=iso(dia(9)))}.items(): put('doc/debts/' + i, d)
    for i, a in {'den': ('Dentista', 180, 'pagar', 1), 'fre': ('Freela', 700, 'receber', 2), 'cur': ('Curso', 90, 'pagar', 3), 'pre': ('Presente', 60, 'pagar', 4), 'fut': ('Futebol', 40, 'pagar', 5), 'ont': ('Condomínio', 420, 'pagar', -1)}.items():
        put('doc/agenda/' + i, {'title': a[0], 'amount': a[1], 'kind': a[2], 'date': iso(dia(a[3])), 'recurring': 'none', 'createdAt': 1766000000000})
    p.reload(); w8(6500); aba('dividas')

    print('— o nó da vez')
    vez = lambda: js("[document.querySelector('.da-no .b .da-t').innerText,document.querySelector('.vmon').getAttribute('aria-label'),document.querySelector('.da-pts').getAttribute('aria-label'),document.querySelector('.da-no').dataset.debt]")
    a = vez(); ok(a[2] == '1 de 4' and a[1] == 'Abrir ' + a[0], 'começa no mais perigoso: ' + str(a))
    p.click('[data-vdnav="1"]'); w8(700); b = vez(); ok(b[2] == '2 de 4' and b[0] != a[0] and b[1] == 'Abrir ' + b[0], 'a seta troca a figura, a posição, o nome e o cartão juntos: ' + str(b))
    def arrasta(dx, dy=0):
        c = p.query_selector('#vStage .vmon').bounding_box(); X, Y = c['x'] + c['width'] / 2, c['y'] + c['height'] / 2
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': X, 'y': Y}]})
        for k in range(1, 9): cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': X + dx * k / 8, 'y': Y + dy * k / 8}]}); w8(12)
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); w8(700)
    arrasta(-70); c = vez(); ok(c[2] == '3 de 4' and not js("document.getElementById('sheet').classList.contains('on')"), 'arrastar 70 pro lado troca, sem abrir a dívida')
    arrasta(-30); ok(vez() == c and js("document.querySelector('#vStage .fr').style.transform") == '', 'arrastar 30 volta pro lugar')
    y = js('scrollY'); arrasta(3, -140); ok(js('scrollY') > y and vez() == c, 'pra cima e pra baixo a tela rola como sempre'); js('scrollTo(0,0)'); w8(200)
    p.focus('.da-no'); p.keyboard.press('ArrowRight'); w8(600); ok(vez()[2] == '4 de 4' and js("document.activeElement.classList.contains('da-no')"), 'a seta do teclado troca, e o foco continua no cartão')
    p.click('[data-vdnav="1"]'); w8(600); ok(vez()[2] == '1 de 4', 'depois do último, volta pro primeiro')
    p.click('[data-vdord="1"]'); w8(700); ok(vez()[0] == 'Meu primo' and p.get_attribute('[data-vdord="1"]', 'aria-pressed') == 'true', 'mais perto de cair: o que mais já andou: ' + str(vez()))
    ok('Falta 25% do total' == p.get_attribute('.da-no .da-m', 'aria-label'), 'a barra da lista é o que falta, e diz isso'); shot(p, 'dividas')

    print('— registrar: falhou no servidor, nada de festa')
    p.tap('#vStage .vmon'); w8(1100); ok(js("document.activeElement.classList.contains('ftitle')"), 'a página abre com o foco no nome')
    abre = "(()=>{const d=document.querySelector('.da-d[data-d=pagar]');if(d)d.open=true})()"; js(abre); w8(300)
    p.click('[data-pay]'); w8(300); ok('Diga quanto você pagou' in txt('#payErr') and js("document.activeElement.id") == 'payIn' and p.get_attribute('#payIn', 'aria-invalid') == 'true', 'sem o valor: diz o que falta, com o foco no campo')
    p.route('**/api/doc/debts/**', lambda r: r.fulfill(status=500, body='{}') if r.request.method in ('PUT', 'PATCH', 'POST') else r.continue_())
    p.fill('#payIn', '200'); p.click('[data-pay]'); w8(2500)
    ok(not p.query_selector('.da-golpe') and not p.query_selector('#vDitoF') and 'Não deu pra registrar' in txt('#payErr') and '200' in p.input_value('#payIn') and p.is_enabled('[data-pay]'), 'o servidor caiu: sem "Derrotado!", com o valor ainda escrito e o botão de volta: ' + txt('#payErr'))
    js("GWdev.divida.edit('irmao')"); w8(1000); p.fill('#dfName', 'Meu primo Zeca'); js("document.querySelector('.da-d[data-d=mais]').open=true"); p.fill('#dfNote', 'paga no fim do mês'); p.click('#debtForm [type=submit]'); w8(2200)
    ok(p.is_visible('#debtForm') and p.input_value('#dfName') == 'Meu primo Zeca' and p.input_value('#dfNote') == 'paga no fim do mês' and 'Tenta de novo' in txt('#dfErr') and p.is_enabled('#debtForm [type=submit]'), 'salvar que falha deixa tudo como estava escrito: ' + txt('#dfErr'))
    p.unroute('**/api/doc/debts/**'); p.click('#debtForm [type=submit]'); w8(2200); ok(deb('irmao')['name'] == 'Meu primo Zeca' and not js("document.getElementById('sheet').classList.contains('on')"), 'e na segunda vez salva')
    p.unroute_all() if hasattr(p, 'unroute_all') else None

    print('— registrar e quitar')
    js("GWdev.divida.view('irmao')"); w8(1100); js(abre); p.fill('#payIn', '50'); js("(()=>{const b=document.querySelector('[data-pay]');b.click();b.click()})()"); p.wait_for_selector('.da-golpe', timeout=5000); w8(200)
    ok('50' in txt('.da-golpe') and deb('irmao')['paid'] == 650 and len(deb('irmao')['payments']) == 1, 'dois toques seguidos contam um pagamento só: ' + txt('.da-golpe')); shot(p, 'golpe')
    w8(1800); js(abre); p.fill('#payIn', '150'); p.click('[data-pay]'); p.wait_for_selector('.da-golpe', timeout=5000); w8(300); ok('Derrotado!' in txt('.da-golpe') and 'Desatada' in txt('.da-st'), 'quitou: ' + txt('.da-golpe'))
    p.wait_for_selector('#vDitoF', timeout=5000); w8(700); p.click('[data-dito-ok]'); w8(900)
    ok(js("GWdev.P.key") == 'debt:irmao' and 'Quitada' in txt('.da-st') and not p.query_selector('.da-golpe'), '"Valeu, Dito" fica na dívida já quitada'); fecha(); ok('Desatadas' in txt('#vDes') and 'Zeca' in txt('#vDes'), 'e ela vai pras desatadas')

    print('— pagamento pela agenda')
    js(f"GWdev.PG.pagar('moto','{iso(dia(12))}')"); w8(1000); t = txt('#sheetBody'); ok(t.index('O Desatou só lê o banco') < t.index('Copiar o valor') < t.index('Paguei', t.index('Copiar o valor')), 'a orientação do Pix vem antes de copiar e do Paguei')
    p.click('[data-dvpaguei]'); w8(1500); t = txt('.da-rec') + ' ' + txt('#sheetBody .da-cx'); ok('Pago' in t and 'Moto · Parcela' in t and 'Depois desta, faltam 9' in t and 'A última em' in t, 'o recibo, no lugar: ' + t)
    ok(js("GWdev.P.stack.length") == 0 and js("document.activeElement.innerText") == 'Pago', 'sem empilhar outra página, com o foco no "Pago"'); shot(p, 'recibo')
    p.click('[data-dvver]'); w8(900); ok(js("GWdev.P.key") == 'debt:moto', 'Ver a dívida'); p.click('[data-vback]'); w8(800); ok('Pago' in txt('.da-rec'), 'e a volta é pro recibo'); fecha()
    js("GWdev.S.tx=[...(GWdev.S.tx||[]),{transaction_id:'px1',type:'OUTFLOW',account_type:'BANK',date:'" + iso(dia(0)) + "',local_currency_amount:-130,description:'PIX ENVIADO AGENCIA'}];GWdev.renderAll()"); w8(500)
    js(f"GWdev.PG.pagar('viagem','{iso(dia(9))}')"); w8(1000)
    if p.query_selector('[data-dvnao]'):
        p.click('[data-dvnao]'); w8(1500); ok(not p.query_selector('.da-pix') and p.is_visible('[data-dvpaguei]') and p.is_visible('#dvpV') and (deb('viagem').get('pixNao') or []) == ['px1'] and deb('viagem')['paid'] == 0, '"Não foi" tira a pergunta e deixa o Paguei')
    p.fill('#dvpV', ''); p.click('[data-dvpaguei]'); w8(400); ok('Diga quanto você pagou' in txt('#dvpErr') and deb('viagem')['paid'] == 0, 'sem valor não registra')
    p.fill('#dvpV', '100'); js("(()=>{const b=document.querySelector('[data-dvpaguei]');b.click();b.click()})()"); w8(1800); ok(deb('viagem')['paid'] == 100 and len(deb('viagem')['payments']) == 1 and 'R$100' in txt('.da-rec').replace(' ', ''), 'vale o valor que a pessoa escreveu, uma vez só: ' + txt('.da-rec')); fecha()

    print('— o calendário')
    aba('agenda'); prox = lambda: js("[...document.querySelectorAll('#vNext .da-t')].map(e=>e.innerText)")
    ok(prox() == ['Dentista', 'Freela', 'Curso', 'Presente'], 'até quatro próximos, em ordem, sem o que já passou: ' + str(prox()))
    ok(js("document.querySelector('#vCal small').innerText") == 'Seg' and js("getComputedStyle(document.querySelector('#vCal button')).minHeight") == '46px', 'a semana começa na segunda')
    rot = p.get_attribute(f'[data-day="{iso(hoje)}"]', 'aria-label'); ok('hoje' in rot, 'o rótulo diz o dia: ' + rot)
    if dia(1).month == hoje.month:
        p.click(f'[data-day="{iso(dia(1))}"]'); w8(500); ok('Dentista' in txt('#vDay') and prox()[0] == 'Freela' and 'Dentista' not in prox() and 'conta a pagar' in p.get_attribute(f'[data-day="{iso(dia(1))}"]', 'aria-label'), 'o dia aberto não se repete embaixo: ' + str(prox()))
        sel = js("document.querySelector('#vCal [aria-pressed=true]').dataset.day"); p.click('#vWeek'); w8(500); ok(js("document.querySelectorAll('#vCal [data-day]').length") <= 7 and js("document.querySelector('#vCal [aria-pressed=true]').dataset.day") == sel and 'Ver o mês' in txt('#vWeek'), 'na semana, o dia continua o mesmo')
        p.click('#vWeek'); w8(500); ok(js("document.querySelector('#vCal [aria-pressed=true]').dataset.day") == sel and js("document.querySelectorAll('#vCal [data-day]').length") > 27, 'e de volta ao mês também'); p.click('[data-vtoday]'); w8(500)
    seta = js("(()=>{const b=document.querySelector('[data-vmo=\"1\"]');b.id='seta1';return true})()"); p.click('[data-vmo="1"]'); w8(500); mm = soma_mes(hoje, 1)
    ok(js("document.querySelector('#vCal [aria-pressed=true]').dataset.day") == iso(mm) and js("!!document.getElementById('seta1')") and all(x >= iso(mm) for x in js("[...document.querySelectorAll('#vNext .da-l')].map(e=>e.dataset.on||'9')")), 'mês que vem: mesmo dia, as setas no lugar, e os próximos dias não voltam pro mês que passou')
    p.click('[data-vmo="-1"]'); w8(300); p.click('[data-vmo="-1"]'); w8(400); ok(js("document.querySelector('#vCal [aria-pressed=true]').dataset.day")[:7] == iso(soma_mes(hoje, -1))[:7], 'e dá pra voltar pro mês passado'); p.click('[data-vtoday]'); w8(500); ok(js("document.querySelector('#vCal [aria-pressed=true]').dataset.day") == iso(hoje) and not p.query_selector('[data-vtoday]'), 'Hoje traz de volta'); shot(p, 'agenda')

    print('— um compromisso e o painel da data')
    js("GWdev.da.ag(null)"); w8(1000); p.click('#agForm [type=submit]'); w8(300); ok('Diga o que é' in txt('#afTitleE') and js("document.activeElement.id") == 'afTitle', 'sem o nome: diz o que falta')
    p.fill('#afTitle', 'Vacina do gato'); ok(txt('#afTitleE') == '' or p.is_hidden('#afTitleE'), 'e o aviso sai quando a pessoa escreve'); p.fill('#afAmt', '85,5')
    p.click('[data-dt="afDate"]'); w8(500); ok(js("document.querySelector('.da-pn').open") and p.get_attribute('.da-pn [aria-pressed=true]', 'data-dtd') == iso(hoje), 'a data abre no painel, no dia que está no campo'); shot(p, 'data')
    p.click('.da-pn [data-dtm="1"]'); w8(400); alvo = soma_mes(hoje, 1).replace(day=14); p.click(f'.da-pn [data-dtd="{iso(alvo)}"]'); w8(500)
    ok(p.input_value('#afDate') == iso(alvo) and txt('#afDateT') == alvo.strftime('%d/%m/%Y') and js("document.activeElement.dataset.dt") == 'afDate' and not js("document.querySelector('.da-pn').open"), 'escolheu: o campo mostra ' + txt('#afDateT') + ' e o foco volta pra ele')
    p.click('[data-dt="afUntil"]'); w8(400); p.click('.da-pn [data-dtd] >> nth=3'); w8(400); ok(p.input_value('#afUntil') != '', 'Até, preenchido'); p.click('[data-dt="afUntil"]'); w8(400); p.click('.da-pn [data-dtl]'); w8(400); ok(p.input_value('#afUntil') == '' and txt('#afUntilT') == 'dd/mm/aaaa', 'Limpar data')
    p.click('[data-dt="afDate"]'); w8(400); p.keyboard.press('Escape'); w8(400); ok(not js("document.querySelector('.da-pn').open") and p.is_visible('#agForm') and p.input_value('#afTitle') == 'Vacina do gato', 'Esc fecha só o painel')
    p.click('#afKind [data-k="receber"]'); p.click('#afKind [data-k="pagar"]'); ok(p.get_attribute('#afKind [data-k="pagar"]', 'aria-pressed') == 'true' and p.get_attribute('#afKind', 'data-v') == 'pagar', 'Pagar ou Receber'); p.click('#agForm [type=submit]'); w8(2000)
    v = js("GWdev.S.agenda.find(a=>a.title==='Vacina do gato')"); ok(v and v['amount'] == 85.5 and v['date'] == iso(alvo) and v['kind'] == 'pagar', 'salvou: ' + json.dumps({k: (v or {}).get(k) for k in ('amount', 'date', 'kind', 'recurring')}))
    js(f"GWdev.da.ag('{v['id']}')"); w8(1000); b = js("[...document.querySelectorAll('#agForm button.da-b')].map(b=>b.innerText)"); ok(b == ['Salvar', 'Excluir'], 'na edição, Salvar vem antes de Excluir'); p.click('#afDel'); w8(300); ok(js("!!GWdev.S.agenda.find(a=>a.title==='Vacina do gato')"), 'excluir pede pra confirmar: ' + txt('#afDel')); p.click('#afDel'); w8(1500); ok(not js("!!GWdev.S.agenda.find(a=>a.title==='Vacina do gato')"), 'e no segundo toque exclui'); fecha()

    print('— trocar o jeito de pagar guarda o que já foi escrito')
    js("GWdev.divida.edit(null)"); w8(1000); p.fill('#dfName', 'Notebook'); p.fill('#dfTotal', '5000'); p.click('[data-dvforma="parcelas"]'); w8(200); p.fill('#dfParcN', '10'); p.fill('#dfParcV', '500'); p.click('[data-dvforma="mensal"]'); w8(200); p.fill('#dfMesV', '400'); p.click('[data-dvforma="parcelas"]'); w8(200)
    ok(p.input_value('#dfParcN') == '10' and p.input_value('#dfParcV') == 'R$ 500,00' and p.input_value('#dfTotal') == 'R$ 5.000,00' and '10 parcelas de R$ 500,00' in txt('#dfPagarDica'), 'volta pro parcelado com as parcelas: ' + txt('#dfPagarDica'))
    p.click('[data-dvforma="dito"]'); p.fill('#dfTotal', ''); p.click('#debtForm [type=submit]'); w8(400); ok('Diga o valor da dívida' in txt('#dfTotalE') and js("document.activeElement.id") == 'dfTotal' and p.get_attribute('#dfTotal', 'aria-invalid') == 'true', 'sem o valor, o aviso fica junto do campo: ' + txt('#dfTotalE')); fecha()

    print('— quem ouve a tela, o atalho do teto e a resposta que chega tarde')
    aba('dividas'); js("scrollTo(0,0)"); p.click('[data-vdnav="1"]'); w8(700); fala = js("document.getElementById('vNoA').textContent"); ok(js("document.querySelector('.da-no .b .da-t').innerText") in fala and ' de ' in fala and 'R$' in fala, 'trocou o nó: a tela diz ' + fala)
    js("document.querySelector('#v-dividas .eye').click()"); w8(500); p.click('[data-vdnav="1"]'); w8(700); fala = js("document.getElementById('vNoA').textContent"); ok(fala and 'R$' not in fala, 'com os valores escondidos, sem o valor: ' + fala); js("document.querySelector('#v-dividas .eye').click()"); w8(500)
    js("GWdev.PG.teto()"); w8(1200); at = js("(document.querySelector('[data-vgoag]')||{dataset:{}}).dataset.day||''")
    if at:
        js("document.querySelector('[data-vgoag]').click()"); w8(1300); ok(js("document.body.dataset.tab") == 'agenda' and js("document.querySelector('#vCal [aria-pressed=true]').dataset.day") == at and js("GWdev.da.semana()"), 'do teto pra Agenda: a semana, com o dia ' + at); p.click('#vWeek'); w8(500); p.click('[data-vtoday]') if p.query_selector('[data-vtoday]') else None; w8(400)
    ids = js("GWdev.da.fila()"); fecha(); js(f"GWdev.divida.view('{ids[0]}')"); w8(1000); antes = deb(ids[0])['paid']
    p.route('**/api/**', lambda r: (time.sleep(1.2), r.continue_()) if r.request.method in ('PUT', 'POST', 'PATCH') else r.continue_())
    js("(()=>{const d=document.querySelector('.da-d[data-d=pagar]');if(d)d.open=true})()"); w8(200); p.fill('#payIn', '1'); js("document.querySelector('[data-pay]').click()"); w8(100); js(f"GWdev.divida.view('{ids[1]}')"); w8(3500); p.unroute('**/api/**')
    ok(js("GWdev.P.key") == 'debt:' + ids[1] and deb(ids[0])['paid'] == antes + 1, 'o pagamento que demorou fica guardado e não abre por cima de outra página'); fecha()

    print('— olhinho fechado')
    aba('dividas'); p.click('#v-dividas .eye'); w8(600)
    VAZA = "()=>{const s=document.getElementById('sheet').classList.contains('on')?document.getElementById('sheetBody'):document.querySelector('.view.on'),o=[],re=/\\d{1,3}(\\.\\d{3})*,\\d{2}|R\\$\\s?\\d/,w=document.createTreeWalker(s,NodeFilter.SHOW_TEXT);while(w.nextNode())if(re.test(w.currentNode.data)&&!w.currentNode.parentElement.closest('style,script,textarea'))o.push(w.currentNode.data.trim().slice(0,60));s.querySelectorAll('[aria-label]').forEach(e=>{if(re.test(e.getAttribute('aria-label')))o.push('rótulo '+e.getAttribute('aria-label'))});s.querySelectorAll('input:not([type=hidden]),textarea').forEach(e=>{if(re.test(e.value)&&getComputedStyle(e).webkitTextSecurity==='none')o.push('campo '+e.id)});s.querySelectorAll('.da-m>i').forEach(e=>o.push('barra'));return o}"
    ok(js(VAZA) == [], 'Dívidas não mostra valor nem barra: ' + str(js(VAZA)))
    for nome, abre_ in (('a dívida', "GWdev.divida.view('cartao')"), ('editar', "GWdev.divida.edit('moto')"), ('negociar', 'GWdev.PG.negociar()'), ('a mensagem', "GWdev.negociar.msg('cartao')"), ('o pagamento', f"GWdev.PG.pagar('viagem',GWdev.divida.itens('{iso(dia(-5))}','{iso(dia(70))}').find(i=>i.debt==='viagem'&&!i.done).on)")):
        js(f"void({abre_})"); w8(1000); js("document.querySelectorAll('.da-d').forEach(d=>d.open=true)"); w8(300); ok(js(VAZA) == [], nome + ': ' + str(js(VAZA))[:200]); fecha()
    aba('agenda'); ok(js(VAZA) == [], 'Agenda: ' + str(js(VAZA))); p.click('#v-agenda .eye'); w8(500); ok('R$' in txt('#vNext'), 'abrindo o olhinho, os valores voltam')

    print('— com Reduzir Movimento')
    p.emulate_media(reduced_motion='reduce'); aba('dividas'); N = "document.getAnimations().filter(a=>a.playState==='running'&&a.effect.getTiming().duration>1&&a.effect.getTiming().iterations!==Infinity&&a.effect.target.closest('.da')).length"
    p.click('[data-vdnav="1"]'); w8(40); ok(js(N) == 0, 'trocar de nó não anima'); aba('agenda'); p.click('#vWeek'); w8(40); ok(js(N) == 0, 'semana e mês trocam direto')
    br.close()
print('\n'.join(errs) or 'sem erros no console'); print('tudo certo' if not fails and not errs else f'{len(fails)} falhas, {len(errs)} erros'); raise SystemExit(1 if fails or errs else 0)
