# A conta do plano bate: dívida com prazo (o valor por mês sai do prazo), o que não cabe no que sobra
# (quanto falta, o prazo que cabe, deixar o Dito decidir), o dia dos pagamentos pelo dia que o dinheiro cai
# (salário que se repete, não o maior Pix do mês) e "Mudar o dia". Roda depois de ./test/run.sh.
import json, os, datetime, calendar
from zoneinfo import ZoneInfo
from playwright.sync_api import sync_playwright
B = 'http://127.0.0.1:8787'
OUT = '/tmp/ui_conta'; os.makedirs(OUT, exist_ok=True)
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
MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
dia_mes = lambda d: f'{d.day} de {MES[d.month - 1]}' + ('' if d.year == hoje.year else f' de {d.year}')
mesc = lambda d: MES[d.month - 1][:3] + '/' + str(d.year)[2:]
meses = lambda a, b: (b.year - a.year) * 12 + b.month - a.month
n = 0
def shot(p, nome):
    global n; n += 1; p.screenshot(path=f'{OUT}/{n:02d}-{nome}.png')

prazo = soma_mes(hoje.replace(day=10), 6)                     # "quero quitar até o dia 10, daqui a 6 meses"
d7 = hoje.replace(day=7); prox = d7 if d7 >= hoje else soma_mes(d7, 1)   # o salário cai dia 6: o plano paga dia 7
np = meses(prox, prazo) + 1
v = -(-20000 * 100 // np) / 100                                # arredonda pra cima, nos centavos
m2, m1 = soma_mes(hoje.replace(day=1), -2), soma_mes(hoje.replace(day=1), -1)
def mes_banco(m, extra):
    t = [{'transaction_id': f'{m}-sal', 'type': 'INFLOW', 'account_type': 'BANK', 'date': iso(m.replace(day=6)), 'local_currency_amount': 9000, 'description': 'PIX RECEBIDO|PRODUTORA AURORA LTDA'}]
    saidas = [(2, .2), (9, .2), (15, .2), (21, .2), (27, .2)]
    tot = 8000 + (33000 if extra else 0)
    t += [{'transaction_id': f'{m}-s{i}', 'type': 'OUTFLOW', 'account_type': 'BANK', 'date': iso(m.replace(day=d)), 'local_currency_amount': -tot * f, 'description': 'IFOOD *PEDIDO' if i == 1 else 'COMPRA ' + str(i)} for i, (d, f) in enumerate(saidas)]
    if extra: t.append({'transaction_id': f'{m}-freela', 'type': 'INFLOW', 'account_type': 'BANK', 'date': iso(m.replace(day=26)), 'local_currency_amount': 33000, 'description': 'PIX RECEBIDO|CLIENTE GRANDE SA'})
    return t
H2, H1 = mes_banco(m2, False), mes_banco(m1, True)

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
    perfil = {'v': 1, 'tipo': 'recomeco', 'tracos': [], 'tom': 'lata', 'nome': 'Ana', 'nasc': '1994-05-10', 'renda': 10000, 'varia': False, 'sobra': 1000,
              'respostas': {'hoje': 'vermelho', 'pega': ['dividas'], 'motivo': ['dividas'], 'entra': ['salario'], 'renda': 10000, 'sobra': 1000}, 'at': 1766000000000}
    print('state', put('state', {'perfil': perfil}))
    # a dívida de 20 mil com a data do prazo no campo "Vence em" do Dito decide (como ficou guardada na versão de antes)
    g1 = {'name': 'Empréstimo do banco', 'total': 20000, 'paid': 0, 'status': 'aberta', 'familia': 'pessoal', 'forma': 'dito', 'nivel': 3, 'nextDue': iso(prazo), 'priority': 1, 'createdAt': 1766000000001}
    put('doc/debts/g1', g1)
    def abre():
        page.reload(); page.wait_for_timeout(7000)
        page.evaluate("([a,b])=>{GWdev.S.txHist=a;GWdev.S.txPrev=b;GWdev.renderAll()}", [H2, H1]); page.wait_for_timeout(600)
    abre()
    def abre_dia():
        page.click('[data-vpf-dia]'); page.wait_for_timeout(600); return page.inner_text('.vpf-fo')

    print('— o dia que o dinheiro cai')
    r = page.evaluate("PLANO.renda()")
    ok(r and r['dia'] == 6 and r['fonte'] == 'banco' and 'PRODUTORA' in (r.get('nome') or ''), 'acha o salário que se repete (dia 6), não o freela grande do dia 26: ' + json.dumps(r))
    ok(page.evaluate("PLANO.dia()") == 7, 'o plano paga no dia seguinte: dia 7')

    print('— o prazo vira a conta do mês')
    ok(page.evaluate("GWdev.divida.forma('g1')") == 'mensal', 'a data que vence vira o prazo da conta')
    ms = page.evaluate("GWdev.divida.mes('g1')")
    ok(ms and ms['prazo'] and ms['ate'] == iso(prazo) and ms['next'] == iso(prox) and ms['n'] == np and abs(ms['v'] - v) < .005, f'R$ 20.000 até {iso(prazo)}: {np} pagamentos de {v} a partir de {iso(prox)}: ' + json.dumps(ms))
    it = page.evaluate(f"GWdev.divida.itens('{iso(hoje)}','{iso(soma_mes(prazo, 2))}').filter(x=>x.debt==='g1').map(x=>[x.on,x.amount,x.sub])")
    datas = [iso(soma_mes(prox, k)) for k in range(np)]
    ok([x[0] for x in it] == datas and abs(sum(x[1] for x in it) - 20000) < .01, 'a agenda tem cada pagamento no dia 7, somando R$ 20.000: ' + str([x[:2] for x in it]))
    ok(all('pra quitar até ' + dia_mes(prazo) in x[2] for x in it), 'cada pagamento diz pra que é: ' + (it[0][2] if it else ''))
    sm = page.evaluate("(()=>{const s=GWdev.plano.simula();let t=0,ate=0;s.al.forEach((m,i)=>{t+=m.g1||0;if(m.g1)ate=i});return {t,ate,falta:s.faltou.g1||0}})()")
    ok(abs(sm['t'] - 20000) < .01 and sm['ate'] == meses(hoje.replace(day=1), prazo), 'o roteiro paga os mesmos valores da agenda e acaba no mês do prazo: ' + json.dumps(sm))
    ok(abs(sm['falta'] - (v - 1000)) < .01, 'e marca o que não cabe: faltam ' + str(round(v - 1000, 2)) + ' por mês')
    ap = page.evaluate("(()=>{const a=GWdev.plano.agora();return a.ap.map(z=>({id:z.x.id,falta:z.falta,cabe:z.cabe,sem:z.sem,fit:z.fit}))})()")
    ini = meses(hoje.replace(day=1), prox)
    fit_ate = soma_mes(hoje.replace(day=1), ini + 19).replace(day=7)
    ok(len(ap) == 1 and ap[0]['fit'] and ap[0]['fit']['k'] == 20 and ap[0]['fit']['v'] == 1000 and ap[0]['fit']['ate'] == iso(fit_ate), 'o prazo mais perto que cabe: 20 pagamentos de R$ 1.000, até ' + iso(fit_ate) + ': ' + json.dumps(ap))
    ok(ap and ap[0]['sem'] and ap[0]['sem'] > ini + 20, 'sem prazo (o Dito decide, com o colchão junto) ela acaba depois: mês ' + str(ap and ap[0]['sem']))

    print('— a página do roteiro')
    page.evaluate("GWdev.PG.plano()"); page.wait_for_timeout(1500)
    t = page.evaluate("document.querySelector('#sheetBody').textContent")
    reais = lambda x: 'R$ ' + f'{x:,.2f}'.replace(',', '_').replace('.', ',').replace('_', '.')
    for k in ['O prazo não cabe no que sobra',
              f'Pra quitar Empréstimo do banco até {dia_mes(prazo)}, são {reais(v)} por mês, de {mesc(prox)} a {mesc(soma_mes(prox, np - 1))}.',
              f'Hoje sobram {reais(1000)} por mês pro plano: faltam {reais(v - 1000)} por mês.', 'no mês passado foram', f'O prazo mais perto que cabe é {dia_mes(fit_ate)}: 20 pagamentos de {reais(1000)}.',
              f'Mudar o prazo pra {dia_mes(fit_ate)}', f'por mês até {dia_mes(prazo)} · não cabe no que sobra', 'pro plano, que é o que sobra de verdade', 'todo dia 7']:
        ok(k.replace('\u00a0', ' ') in t.replace('\u00a0', ' '), 'roteiro mostra: ' + k.replace('\u00a0', ' '))
    ok('a partir do 3º mês' not in t, 'a conta não usa mais a meta de 10% como se já sobrasse')
    dia = abre_dia(); shot(page, 'mudar-o-dia')
    ok('Você recebe dia 6 (vi no banco: Produtora Aurora Ltda)' in dia and 'Os pagamentos do plano ficam pro dia 7' in dia, 'Mudar o dia diz de onde veio o dia e o dia do plano')
    page.click('.vpf-fo [data-vpf-fecha]'); page.wait_for_timeout(500)
    page.evaluate("document.querySelector('.vpl-ap').scrollIntoView({block:'start'})"); page.wait_for_timeout(400); shot(page, 'roteiro-prazo')
    page.evaluate("GWdev.divida.fecha()"); page.wait_for_timeout(600)

    print('— a dívida e o formulário')
    page.evaluate("GWdev.divida.view('g1')"); page.wait_for_timeout(1200)
    como = page.inner_text('#sheetBody .dvcomo')
    ok(f'R$ 3.333,34 por mês pra quitar até {dia_mes(prazo)}' in como.replace('\u00a0', ' ') and f'{np} pagamentos' in como and 'Não cabe no que sobra: faltam R$' in como.replace('\u00a0', ' ') and 'De onde vem essa conta' in como, 'a dívida mostra a conta: ' + como.replace('\n', ' | '))
    page.click('#sheetBody .dvcomo-d summary'); page.wait_for_timeout(400)
    det = page.inner_text('#sheetBody .dvcomo-d').replace('\u00a0', ' ')
    ok(f'Você quer quitar até {dia_mes(prazo)}: R$ 20.000,00 em {np} pagamentos de R$ 3.333,34' in det and 'no dia 7, logo depois do dia 6' in det and 'faltam R$ 2.333,34 por mês' in det, 'de onde vem essa conta: ' + det.replace('\n', ' | '))
    page.evaluate("document.querySelector('#sheetBody .dvcomo').scrollIntoView({block:'center'})"); page.wait_for_timeout(300); shot(page, 'divida-conta')
    page.evaluate("GWdev.divida.fecha()"); page.wait_for_timeout(500)
    page.evaluate("GWdev.divida.edit('g1')"); page.wait_for_timeout(1200)
    f = page.evaluate("(()=>({fo:document.getElementById('dfForma').dataset.v,ve:document.getElementById('dfVence').value,vl:document.getElementById('dfVenceL').textContent,dica:document.getElementById('dfPagarDica').textContent,lab:[...document.querySelectorAll('[data-dvforma]')].map(b=>b.textContent),pos:!!document.getElementById('dfVence').closest('#dfPagar')&&!!(document.getElementById('dfForma').compareDocumentPosition(document.getElementById('dfVence'))&4)}))()")
    ok(f['fo'] == 'dito' and f['ve'] == iso(prazo) and f['vl'] == 'Vence em' and f['pos'] and f['lab'] == ['Dito decide', 'Parcelado', 'Por mês'], 'o formulário mostra a data em "Vence em", depois do jeito de pagar, com Dito decide: ' + json.dumps({k: f[k] for k in ['fo', 've', 'vl', 'pos', 'lab']}, ensure_ascii=False))
    ok(f'Pra quitar até {dia_mes(prazo)}: R$ 3.333,34 por mês, em {np} pagamentos, de {dia_mes(prox)} a {dia_mes(soma_mes(prox, np - 1))}.' in f['dica'].replace('\u00a0', ' ') and 'vão faltar R$ 2.333,34 por mês' in f['dica'].replace('\u00a0', ' '), 'e explica a conta: ' + f['dica'])
    page.evaluate("document.getElementById('dfPagar').scrollIntoView({block:'center'})"); page.wait_for_timeout(300); shot(page, 'formulario-prazo')
    page.evaluate("GWdev.divida.fecha()"); page.wait_for_timeout(500)

    print('— dívida nova com a data que vence')
    bol = soma_mes(hoje, 1).replace(day=3)                                    # vence dia 3: antes do dia do plano (7)
    page.evaluate("GWdev.divida.edit(null)"); page.wait_for_timeout(900)
    ok(page.is_visible('#dfVence') and page.inner_text('#dfVenceL') == 'Vence em', 'a dívida nova já tem o campo "Vence em", logo depois do valor')
    page.fill('#dfName', 'Boleto da luz'); page.fill('#dfTotal', '300'); page.fill('#dfVence', iso(bol)); page.dispatch_event('#dfVence', 'change'); page.wait_for_timeout(250)
    dica = page.inner_text('#dfPagarDica').replace('\u00a0', ' ')
    ok(f'Pra quitar até {dia_mes(bol)}: R$ 300,00 em 1 pagamento, em {dia_mes(bol)}.' in dica, 'uma data perto: 1 pagamento, no dia que vence: ' + dica)
    ok(page.inner_text('#dfVenceDica').replace('\u00a0', ' ') == 'Vai pra agenda: R$ 300,00 em 1 pagamento.', 'e diz logo embaixo da data: ' + page.inner_text('#dfVenceDica'))
    page.evaluate("document.getElementById('dfVence').scrollIntoView({block:'center'})"); page.wait_for_timeout(300); shot(page, 'formulario-vence-em')
    page.click('[data-dvforma="parcelas"]'); page.wait_for_timeout(200)
    ok(page.inner_text('#dfVenceL') == 'Próxima parcela vence' and page.input_value('#dfVence') != iso(bol), 'Parcelado tem a sua data (a próxima parcela), sem levar a do vencimento')
    page.click('[data-dvforma="dito"]'); page.wait_for_timeout(200)
    ok(page.input_value('#dfVence') == iso(bol), 'voltando pro Dito decide, a data que vence volta')
    page.click('#debtForm [type=submit]'); page.wait_for_timeout(2000)
    bd = page.evaluate("(GWdev.S.debts||[]).find(d=>d.name==='Boleto da luz')")
    ok(bd and bd['forma'] == 'mensal' and bd['mesFixo'] == 'ate' and bd['ate'] == iso(bol) and bd.get('diaAuto') is True, 'salvou a data como prazo: ' + json.dumps({k: (bd or {}).get(k) for k in ['forma', 'mesFixo', 'ate', 'diaAuto', 'nextDue']}))
    it = page.evaluate(f"GWdev.divida.itens('{iso(hoje)}','{iso(soma_mes(bol, 2))}').filter(x=>x.title==='Boleto da luz').map(x=>[x.on,x.amount])")
    ok(it == [[iso(bol), 300]], 'na agenda: R$ 300 no dia que vence: ' + str(it))
    page.evaluate("GWdev.divida.fecha()"); page.wait_for_timeout(500)
    bid = bd and bd['id']
    page.evaluate(f"GWdev.divida.edit('{bid}')"); page.wait_for_timeout(900)
    ok(page.get_attribute('#dfForma', 'data-v') == 'dito' and page.input_value('#dfVence') == iso(bol), 'reabrindo, mostra Dito decide com a data que vence')
    page.evaluate("GWdev.divida.fecha()"); page.wait_for_timeout(500)
    page.evaluate("([tok,id])=>fetch('/api/doc/debts/'+id,{method:'DELETE',headers:{authorization:'Bearer '+tok}}).then(r=>r.status)", [tok, bid]); page.wait_for_timeout(1500)
    ia = page.evaluate("GWdev.divida.ia()")
    ok(any(x and 'com prazo pra quitar até ' + iso(prazo) in x and 'não cabe no que sobra' in x for x in ia), 'o chat recebe o prazo e quanto falta: ' + str(ia))

    print('— Paguei o primeiro: a data fica guardada como prazo de vez')
    page.evaluate(f"GWdev.PG.pagar('g1','{iso(prox)}')"); page.wait_for_timeout(1000)
    tp = page.inner_text('#sheetBody').replace('\u00a0', ' ')
    ok(f'Pra quitar até {dia_mes(prazo)}' in tp and 'não cabe no que sobra' in tp, 'a página do pagamento diz o prazo')
    page.click('[data-dvpaguei]'); page.wait_for_timeout(2200)
    d = page.evaluate("(GWdev.S.debts||[]).find(d=>d.id==='g1')")
    ok(d['forma'] == 'mensal' and d['ate'] == iso(prazo) and d['mesFixo'] == 'ate' and d.get('diaAuto') is True and d['nextDue'] == iso(soma_mes(prox, 1)) and abs(d['paid'] - v) < .01, 'guardou o prazo e andou um mês: ' + json.dumps({k: d.get(k) for k in ['forma', 'ate', 'mesFixo', 'diaAuto', 'nextDue', 'paid']}))
    ms = page.evaluate("GWdev.divida.mes('g1')")
    ok(ms and ms['n'] == np - 1 and ms['ate'] == iso(prazo), 'faltam ' + str(np - 1) + ' pagamentos até o prazo: ' + json.dumps(ms))
    page.evaluate("GWdev.divida.fecha()"); page.wait_for_timeout(500)

    print('— Mudar o prazo pro que cabe')
    page.evaluate("GWdev.PG.plano()"); page.wait_for_timeout(1500)
    alvo = page.evaluate("document.querySelector('[data-vpl-prazo]').dataset.ate")
    page.evaluate("document.querySelector('[data-vpl-prazo]').scrollIntoView({block:'center'})"); page.wait_for_timeout(300)
    page.click('[data-vpl-prazo]'); page.wait_for_timeout(2500)
    d = page.evaluate("(GWdev.S.debts||[]).find(d=>d.id==='g1')")
    ms = page.evaluate("GWdev.divida.mes('g1')")
    ok(d['ate'] == alvo and d['mesFixo'] == 'ate' and d.get('diaAuto') is True and ms and ms['v'] <= 1000, f'o prazo foi pra {alvo}, com {ms and ms["v"]} por mês: cabe no que sobra')
    t = page.evaluate("document.querySelector('#sheetBody').textContent")
    ok('não cabe no que sobra' not in t and 'O prazo não cabe' not in t, 'o aviso de que não cabe some')
    shot(page, 'roteiro-prazo-novo')

    print('— Mudar o dia')
    abre_dia(); page.select_option('[data-vpl-dia]', '15'); page.wait_for_timeout(2200)
    ok(not page.evaluate("PERFIL.aberta()") and page.evaluate("document.querySelector('#toast,.toast').textContent").find('dia 16') > 0, 'escolheu: o painel fecha e o aviso confirma o dia do plano')
    ok(page.evaluate("(GWdev.divida.sett()||{}).diaRenda") == 15 and page.evaluate("PLANO.dia()") == 16, 'guardou "recebo dia 15": o plano paga dia 16')
    ms = page.evaluate("GWdev.divida.mes('g1')")
    ok(ms and ms['next'][8:] == '16' and ms['next'][:7] == iso(soma_mes(prox, 1))[:7], 'o pagamento que o app marcou foi pro dia 16, no mesmo mês: ' + (ms and ms['next']))
    dia = abre_dia(); shot(page, 'mudar-o-dia-15')
    ok('Você recebe dia 15 (você escolheu)' in dia and 'ficam pro dia 16' in dia, 'o painel mostra o dia novo')
    page.select_option('[data-vpl-dia]', ''); page.wait_for_timeout(2200)
    ok(not page.evaluate("(GWdev.divida.sett()||{}).diaRenda") and page.evaluate("PLANO.dia()") == 7, 'volta a achar pelo banco: dia 7')
    page.evaluate("GWdev.divida.fecha()"); page.wait_for_timeout(500)

    print('— nenhum prazo cabe: o que não pode atrasar leva o que sobra')
    put('doc/debts/g1', g1)
    put('doc/debts/g2', {'name': 'Conta atrasada', 'total': 3000, 'paid': 0, 'status': 'aberta', 'familia': 'contas', 'nivel': 1, 'urgent': True, 'priority': 2, 'createdAt': 1766000000002})
    abre()
    ap = page.evaluate("(()=>{const a=GWdev.plano.agora();return a.ap.map(z=>({id:z.x.id,falta:z.falta,cabe:z.cabe,sem:z.sem,fit:z.fit}))})()")
    ok(len(ap) == 1 and ap[0]['fit'] is None and ap[0]['sem'] and ap[0]['cabe'] < 1, 'sem prazo que caiba agora, mas o Dito consegue quitar: ' + json.dumps(ap))
    page.evaluate("GWdev.PG.plano()"); page.wait_for_timeout(1500)
    t = page.evaluate("document.querySelector('#sheetBody').textContent").replace('\u00a0', ' ')
    ok(f'e R$ 1.000,00 já vão pro que vem antes dela: faltam {reais(v)} por mês' in t and 'Nenhum prazo cabe agora' in t and 'Deixar o Dito decidir' in t, 'explica por que não cabe e oferece deixar com o Dito')
    page.evaluate("document.querySelector('.vpl-ap').scrollIntoView({block:'start'})"); page.wait_for_timeout(300); shot(page, 'roteiro-nada-cabe')
    page.click('[data-vpl-solta]'); page.wait_for_timeout(2500)
    d = page.evaluate("(GWdev.S.debts||[]).find(d=>d.id==='g1')")
    ok(d['forma'] == 'dito' and not d.get('nextDue') and page.evaluate("GWdev.divida.forma('g1')") == 'dito', 'virou "Dito decide", sem prazo')
    t = page.evaluate("document.querySelector('#sheetBody').textContent").replace('\u00a0', ' ')
    ok('O Dito decide · R$' in t and 'por mês de' in t, 'cada dívida mostra quanto e de quando a quando: ' + t[t.find('O Dito decide'):][:80])
    page.evaluate("GWdev.divida.fecha()"); page.wait_for_timeout(400)
    page.evaluate("GWdev.divida.view('g1')"); page.wait_for_timeout(1200)
    como = page.inner_text('#sheetBody .dvcomo').replace('\u00a0', ' ')
    ok('por mês de' in como and 'De onde vem essa conta' in como, 'a dívida do Dito mostra o valor de cada mês e de onde vem: ' + como.replace('\n', ' | '))
    page.click('#sheetBody .dvcomo-d summary'); page.wait_for_timeout(300)
    det = page.inner_text('#sheetBody .dvcomo-d').replace('\u00a0', ' ')
    ok('Sobram R$ 1.000,00 por mês pro plano' in det and 'Antes dela, o plano paga Conta atrasada' in det and 'Dá R$ 20.000,00 no total' in det, 'de onde vem: ' + det.replace('\n', ' | '))
    shot(page, 'divida-dito-conta')
    br.close()
print('\n'.join(errs) or 'sem erros no console'); print('tudo certo' if not fails and not errs else f'{len(fails)} falhas, {len(errs)} erros')
