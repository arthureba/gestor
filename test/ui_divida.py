# Dívida: prioridade por níveis, como vai pagar (parcelado, por mês, Dito decide), a agenda que se monta
# sozinha, a página do pagamento com o "Paguei" e o Pix reconhecido, e o roteiro com o prazo real de cada dívida.
# Roda depois de ./test/run.sh.
import json, os, datetime
from zoneinfo import ZoneInfo
from playwright.sync_api import sync_playwright
B = 'http://127.0.0.1:8787'
OUT = '/tmp/ui_divida'; os.makedirs(OUT, exist_ok=True)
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
    import calendar
    return datetime.date(y, m, min(d.day, calendar.monthrange(y, m)[1]))
ym = lambda d: d.isoformat()[:7]
cam_next = hoje + datetime.timedelta(days=4)
emp_next = hoje - datetime.timedelta(days=2)
n = 0
def shot(p, nome):
    global n; n += 1; p.screenshot(path=f'{OUT}/{n:02d}-{nome}.png')

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, user_agent=UA, is_mobile=True, has_touch=True, locale='pt-BR', timezone_id='America/Sao_Paulo')
    ctx.add_init_script(FECHA); ctx.add_init_script("try{localStorage.setItem('gestor-cofre-depois','9999999999999')}catch(e){}")
    ctx.grant_permissions(['clipboard-read', 'clipboard-write'], origin=B)
    page = ctx.new_page()
    page.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    page.on('console', lambda m: m.type == 'error' and 'status of 4' not in m.text and errs.append('console: ' + m.text))
    page.goto(B + '/?convite=k7q2mz'); page.wait_for_timeout(1500); page.click('#gwGo'); page.wait_for_timeout(300); page.click('#gwNewB'); page.wait_for_timeout(3500)
    tok = page.evaluate("localStorage.getItem('gestor-token')")
    put = lambda path, data: page.evaluate("""([tok,path,d])=>fetch('/api/'+path,{method:'PUT',headers:{authorization:'Bearer '+tok,'content-type':'application/json'},body:JSON.stringify({data:d})}).then(r=>r.status)""", [tok, path, data])
    perfil = {'v': 1, 'tipo': 'recomeco', 'tracos': [], 'tom': 'lata', 'nome': 'Ana', 'nasc': '1994-05-10', 'renda': 3500, 'varia': False, 'sobra': 600,
              'respostas': {'hoje': 'vermelho', 'pega': ['dividas'], 'motivo': ['dividas'], 'entra': ['salario'], 'renda': 3500, 'sobra': 600}, 'at': 1766000000000}
    # um roteiro guardado de antes, pra conferir o "o que mudou"
    velho = {'em': iso(hoje - datetime.timedelta(days=20)), 'R': 3500, 'G': 600, 'livre': '2031-11', 'fim': {'p1': '2031-11'}, 'nomes': {'p1': 'Câmera'}}
    print('state', put('state', {'perfil': perfil, 'roteiro': velho}))
    put('doc/debts/p1', {'name': 'Câmera', 'total': 3000, 'paid': 0, 'status': 'aberta', 'familia': 'carne', 'due': '6x de R$\u00a0500', 'nextDue': iso(cam_next), 'priority': 1, 'createdAt': 1766000000001})
    put('doc/debts/p2', {'name': 'Cartão Nubank', 'total': 2400, 'paid': 0, 'status': 'aberta', 'familia': 'cartao', 'priority': 2, 'createdAt': 1766000000002})
    put('doc/debts/p3', {'name': 'Empréstimo da loja', 'total': 3000, 'paid': 0, 'status': 'aberta', 'familia': 'pessoal', 'forma': 'mensal', 'mesV': 1000, 'mesFixo': 'v', 'nextDue': iso(emp_next), 'priority': 3, 'createdAt': 1766000000003})
    put('doc/debts/p4', {'name': 'Conta de luz atrasada', 'total': 400, 'paid': 0, 'status': 'aberta', 'familia': 'contas', 'urgent': True, 'priority': 4, 'createdAt': 1766000000004})
    page.reload(); page.wait_for_timeout(7000)

    print('— como cada dívida é paga')
    f = page.evaluate("['p1','p2','p3','p4'].map(id=>GWdev.divida.forma(id))")
    ok(f == ['parcelas', 'dito', 'mensal', 'dito'], 'formas: ' + str(f))
    pc = page.evaluate("GWdev.divida.parc('p1')")
    ok(pc and pc['n'] == 6 and pc['v'] == 500 and pc['next'] == iso(cam_next) and pc['fim'] == ym(soma_mes(cam_next, 5)), 'câmera do "6x de R$ 500": ' + json.dumps(pc))
    ms = page.evaluate("GWdev.divida.mes('p3')")
    ok(ms and ms['v'] == 1000 and ms['n'] == 3 and ms['fim'] == ym(soma_mes(emp_next, 2)), 'empréstimo a R$ 1.000 por mês: ' + json.dumps(ms))
    niv = page.evaluate("(GWdev.S.debts||[]).map(d=>[d.id,GWdev.divida.nivel(d.id)]).sort().map(x=>x[1])")
    ok(niv == [3, 3, 3, 1], 'níveis (a conta marcada como urgente vira "não pode atrasar"): ' + str(niv))

    print('— a agenda')
    it = page.evaluate(f"GWdev.divida.itens('{iso(hoje - datetime.timedelta(days=10))}','{iso(soma_mes(hoje, 8))}').map(x=>({{d:x.debt,on:x.on,v:x.amount,pg:x.pg,sub:x.sub,plano:!!x.plano,done:x.done}}))")
    cam = [x for x in it if x['d'] == 'p1']
    ok(len(cam) == 6 and all(x['v'] == 500 for x in cam) and cam[0]['on'] == iso(cam_next) and cam[-1]['sub'] == 'Última parcela' and cam[0]['sub'] == 'Parcela · faltam 6', 'câmera: 6 parcelas na agenda, até a última: ' + str([(x['on'], x['sub']) for x in cam]))
    emp = [x for x in it if x['d'] == 'p3']
    ok(len(emp) == 3 and emp[0]['on'] == iso(emp_next) and emp[-1]['sub'] == 'Último pagamento', 'empréstimo: 3 pagamentos do mês: ' + str([(x['on'], x['v']) for x in emp]))
    pl = [x for x in it if x['plano']]
    ok(len(pl) >= 1 and all(x['d'] in ('p2', 'p4') for x in pl), 'o plano do Dito põe as outras na agenda: ' + str([(x['d'], x['on'], x['v']) for x in pl]))
    ok(all(x['on'] >= iso(hoje) for x in pl), 'o plano nunca aparece como atrasado')
    ag = page.evaluate("GWdev.plano.agora().fim")
    ok(ag.get('p1') == ym(soma_mes(cam_next, 5)), 'roteiro: a câmera acaba no mês da última parcela, não em 5 anos: ' + str(ag.get('p1')))
    print('   fim de cada uma:', ag)
    pri = page.evaluate("(()=>{const a=GWdev.plano.agora();return a.b.caras.map(x=>x.id)})()")
    ok(pri and pri[0] == 'p4', 'no plano, a que não pode atrasar vem primeiro: ' + str(pri))
    al1 = page.evaluate("GWdev.plano.agora().al[1]")
    ok(al1.get('p4', 0) >= 399, 'a conta que não pode atrasar sai antes do valor por mês escolhido: ' + str(al1))

    print('— o formulário')
    page.evaluate("GWdev.divida.edit('p1')"); page.wait_for_timeout(900)
    ok(page.is_visible('#dfNivel') and not page.is_visible('#dfPrio') and not page.is_visible('#dfUrg') and not page.is_visible('#dfDue'), 'prioridade em lista; número, "não pode atrasar" e o prazo em texto saem')
    fv = [page.get_attribute('#dfForma', 'data-v'), page.input_value('#dfParcN'), page.input_value('#dfParcV')]
    ok(fv[:2] == ['parcelas', '6'] and fv[2].replace('R$', '').replace('\u00a0', '').strip() == '500,00', 'o formulário já mostra a câmera como parcelada (6 de R$ 500): ' + str(fv))
    dica = page.inner_text('#dfPagarDica'); ok('6 parcelas de R$' in dica and 'A última vence em' in dica, 'explica o que vai acontecer: ' + dica)
    ok(page.inner_text('#dfVenceL') == 'Próxima parcela vence' and page.input_value('#dfVence') == iso(cam_next), 'o campo de data, logo depois do valor, diz "próxima parcela vence": ' + page.input_value('#dfVence'))
    page.evaluate("document.querySelector('#dfPagar').scrollIntoView({block:'center'})"); page.wait_for_timeout(300)
    shot(page, 'form-parcelado')
    page.click('[data-dvforma="mensal"]'); page.wait_for_timeout(200); page.fill('#dfMesV', '1000'); page.wait_for_timeout(200)
    dica = page.inner_text('#dfPagarDica'); ok('por mês: quita em' in dica, 'por mês: diz quando quita: ' + dica)
    ok(page.inner_text('#dfVenceL') == 'Primeiro pagamento', 'por mês: a data é a do primeiro pagamento')
    page.evaluate("document.querySelector('#dfPagar').scrollIntoView({block:'center'})"); page.wait_for_timeout(300)
    shot(page, 'form-por-mes')
    page.click('[data-dvforma="dito"]'); page.wait_for_timeout(200)
    ok('eu decido quanto vai pra ela' in page.inner_text('#dfPagarDica') and page.input_value('#dfVence') == '' and page.inner_text('#dfVenceL') == 'Vence em', 'Dito decide: a data da parcela não vai junto, e explica o "Vence em": ' + page.inner_text('#dfPagarDica'))
    page.fill('#dfVence', iso(soma_mes(hoje.replace(day=10), 5))); page.dispatch_event('#dfVence', 'change'); page.wait_for_timeout(200)
    dica = page.inner_text('#dfPagarDica'); ok('Pra quitar até' in dica and 'por mês' in dica, 'com a data que vence: calcula o valor do mês: ' + dica)
    page.click('[data-dvforma="parcelas"]'); page.wait_for_timeout(200)
    page.select_option('#dfNivel', '2'); page.wait_for_timeout(100)
    page.click('#debtForm [type=submit]'); page.wait_for_timeout(1800)
    d1 = page.evaluate("(GWdev.S.debts||[]).find(d=>d.id==='p1')")
    ok(d1['forma'] == 'parcelas' and d1['parcN'] == 6 and d1['parcV'] == 500 and d1['nivel'] == 2 and d1['nextDue'] == iso(cam_next) and d1['total'] == 3000 and d1['paid'] == 0, 'salvou parcelado e o nível: ' + json.dumps({k: d1.get(k) for k in ['forma', 'parcN', 'parcV', 'nivel', 'nextDue', 'total', 'paid', 'due']}, ensure_ascii=False))

    print('— dívida nova, parcelada, com o valor total diferente das parcelas')
    page.evaluate("GWdev.divida.fecha()"); page.wait_for_timeout(500)
    page.evaluate("GWdev.divida.edit(null)"); page.wait_for_timeout(900)
    page.fill('#dfName', 'Notebook'); page.fill('#dfTotal', '5000')
    page.click('[data-dvforma="parcelas"]'); page.fill('#dfParcN', '8'); page.fill('#dfParcV', '500'); page.wait_for_timeout(200)
    dica = page.inner_text('#dfPagarDica'); ok('Vou deixar faltando R$' in dica, 'avisa que ajusta o que falta: ' + dica)
    ok(page.input_value('#dfVence') != '', 'já sugere a data da próxima parcela: ' + page.input_value('#dfVence'))
    page.select_option('#dfNivel', '1')
    page.click('#debtForm [type=submit]'); page.wait_for_timeout(1800)
    nb = page.evaluate("(GWdev.S.debts||[]).find(d=>d.name==='Notebook')")
    ok(nb and nb['forma'] == 'parcelas' and nb['parcN'] == 8 and nb['total'] == 5000 and nb['paid'] == 1000 and nb['nivel'] == 1 and nb['urgent'] is True, 'notebook: 8 de R$ 500 faltando, já pago ajustado pra R$ 1.000, não pode atrasar: ' + json.dumps({k: nb.get(k) for k in ['forma', 'parcN', 'total', 'paid', 'nivel', 'urgent']} if nb else None))
    page.evaluate("GWdev.divida.fecha()"); page.wait_for_timeout(500)
    page.evaluate("GWdev.divida.edit(null)"); page.wait_for_timeout(900)
    page.fill('#dfName', 'Teste'); page.click('[data-dvforma="parcelas"]'); page.click('#debtForm [type=submit]'); page.wait_for_timeout(600)
    ok('Diga quantas parcelas faltam' in page.inner_text('#dfPagarDica') and page.evaluate("!(GWdev.S.debts||[]).some(d=>d.name==='Teste')"), 'sem as parcelas, não salva e explica')
    ok(page.evaluate("GWdev.divida.extra()==null"), 'nada fica pendurado pro próximo pagamento')
    page.evaluate("GWdev.divida.fecha()"); page.wait_for_timeout(500)

    print('— a página da dívida')
    page.evaluate("GWdev.divida.view('p1')"); page.wait_for_timeout(1000)
    como = page.inner_text('#sheetBody .dvcomo') if page.is_visible('#sheetBody .dvcomo') else ''
    ok('Faltam 6 parcelas de R$' in como and 'Pagar a parcela' in como, 'mostra como está sendo paga: ' + como.replace('\n', ' | '))
    shot(page, 'divida-pagina')
    page.click('#sheetBody .dvcomo [data-vpg]'); page.wait_for_timeout(1000)
    t = page.inner_text('#sheetBody')
    ok('Parcela · faltam 6' in t and 'Copiar o valor' in t and 'Paguei' in t and 'Depois desta, faltam 5' in t, 'página do pagamento: quanto, quando, copiar e Paguei')
    shot(page, 'pagar-parcela')
    page.click('[data-dvcopy="v"]'); page.wait_for_timeout(300)
    ok(page.evaluate("navigator.clipboard.readText()") == '500,00', 'copia o valor pro Pix')
    page.click('[data-dvpaguei]'); page.wait_for_timeout(2000)
    d1 = page.evaluate("(GWdev.S.debts||[]).find(d=>d.id==='p1')")
    pay = (d1.get('payments') or [{}])[-1]
    ok(d1['paid'] == 500 and d1['parcN'] == 5 and d1['nextDue'] == iso(soma_mes(cam_next, 1)) and pay.get('k') == 'parc' and pay.get('on') == iso(cam_next), 'Paguei: registrou, faltam 5, a próxima é no mês que vem: ' + json.dumps({k: d1.get(k) for k in ['paid', 'parcN', 'nextDue']}))
    it = page.evaluate(f"GWdev.divida.itens('{iso(hoje - datetime.timedelta(days=10))}','{iso(soma_mes(hoje, 8))}').filter(x=>x.debt==='p1').map(x=>[x.on,x.done])")
    ok(len(it) == 6 and it[0] == [iso(cam_next), True] and not any(x[1] for x in it[1:]), 'a parcela paga fica na agenda como feita; as outras 5 seguem: ' + str(it))
    page.evaluate("GWdev.divida.fecha()"); page.wait_for_timeout(600)

    print('— o Pix que aparece no banco')
    page.evaluate(f"GWdev.S.tx=[...(GWdev.S.tx||[]),{{transaction_id:'txpix1',type:'OUTFLOW',account_type:'BANK',date:'{iso(hoje - datetime.timedelta(days=1))}',local_currency_amount:-1000,description:'PIX ENVIADO LOJA DO BAIRRO'}}];GWdev.renderAll()")
    page.wait_for_timeout(600)
    px = page.evaluate(f"GWdev.divida.pix('p3','{iso(emp_next)}')")
    ok(px and px['id'] == 'txpix1' and px['v'] == 1000, 'reconhece o Pix do mesmo valor perto do vencimento: ' + json.dumps(px))
    page.evaluate(f"GWdev.PG.pagar('p3','{iso(emp_next)}')"); page.wait_for_timeout(1000)
    t = page.inner_text('#sheetBody')
    ok('Vi um Pix de R$' in t and 'Foi esse pagamento?' in t, 'pergunta se o Pix foi esse pagamento')
    shot(page, 'pagar-pix')
    page.click('[data-dvfoi]'); page.wait_for_timeout(2000)
    d3 = page.evaluate("(GWdev.S.debts||[]).find(d=>d.id==='p3')")
    ok(d3['paid'] == 1000 and (d3['payments'] or [{}])[-1].get('tx') == 'txpix1' and d3['nextDue'] == iso(soma_mes(emp_next, 1)), 'Foi sim: marcou pago, guardou o Pix e andou o mês')
    ok(page.evaluate(f"GWdev.divida.pix('p3','{iso(soma_mes(emp_next,1))}')") is None, 'o mesmo Pix não serve pra outro pagamento')
    page.evaluate("GWdev.divida.fecha()"); page.wait_for_timeout(600)

    print('— a agenda na tela')
    page.evaluate("location.hash='#agenda'"); page.wait_for_timeout(900)
    if ym(cam_next) != ym(hoje): page.click('[data-vmo="1"]'); page.wait_for_timeout(600)
    page.click(f'[data-day="{iso(cam_next)}"]'); page.wait_for_timeout(600)
    dia = page.inner_text('#vDay')
    ok('Câmera' in dia and 'feito' in dia, 'o dia da parcela mostra a câmera como feita: ' + dia.replace('\n', ' | '))
    page.click(f'[data-day="{iso(soma_mes(cam_next,1))}"]') if ym(soma_mes(cam_next, 1)) == ym(cam_next) else None
    shot(page, 'agenda-dia')
    page.evaluate("location.hash='#inicio'"); page.wait_for_timeout(800)

    print('— o roteiro')
    prev = soma_mes(hoje.replace(day=1), -1)
    txs = [{'transaction_id': f'p{i}', 'type': 'OUTFLOW', 'account_type': 'BANK', 'date': iso(prev.replace(day=d)), 'local_currency_amount': -v, 'description': 'COMPRA ' + str(i)} for i, (d, v) in enumerate([(2, 900), (8, 1200), (14, 800), (21, 1100), (27, 1000)])]
    txs.append({'transaction_id': 'sal', 'type': 'INFLOW', 'account_type': 'BANK', 'date': iso(prev.replace(day=5)), 'local_currency_amount': 9000, 'description': 'SALARIO'})
    page.evaluate("t=>{GWdev.S.txPrev=t;GWdev.renderAll()}", txs); page.wait_for_timeout(500)
    me = page.evaluate("GWdev.plano.mede()")
    ok(me and me['n'] == 1 and me['R'] == 9000 and me['G'] == 4000 and me['dia'] == 5, 'mede o mês passado no banco: ' + json.dumps(me))
    b = page.evaluate("(()=>{const b=GWdev.plano.base();return {R:b.R,G0:b.G0,w:b.w}})()")
    ok(abs(b['R'] - 6250) < 1 and abs(b['G0'] - 2300) < 1 and b['w'] == .5, 'mistura o que a pessoa contou com o que o banco mostrou: ' + json.dumps(b))
    ok(page.evaluate("PLANO.dia()") == 6, 'o dia do plano é o dia seguinte ao salário')
    page.evaluate("GWdev.PG.plano()"); page.wait_for_timeout(1500)
    t = page.evaluate("document.querySelector('#sheetBody').textContent")
    for k in ['O que mudou', 'Câmera: acaba em', 'O que pagar', 'Cada dívida', 'Seu roteiro', 'Livre das dívidas', 'Pelo banco: no mês passado entrou', 'Você faz o Pix, eu marco', '3 meses', '5 anos', 'Onde investir', 'não indica investimento']:
        ok(k in t, 'roteiro mostra: ' + k)
    page.evaluate("document.querySelector('[data-vpf-ajuda]').click()"); page.wait_for_timeout(500); aj = page.inner_text('.vpf-fo'); page.click('.vpf-fo [data-vpf-fecha]'); page.wait_for_timeout(400)
    ok('No mês passado entrou' in aj and 'do que você me contou' in aj, 'a ajuda diz a diferença entre o que entrou e o que a pessoa contou')
    ok(('mai/27' if ym(soma_mes(cam_next, 5)) == '2027-05' else '') in t, 'a câmera acaba em ' + ym(soma_mes(cam_next, 5)))
    st = page.evaluate("(GWdev.divida.sett()||{}).roteiro")
    ok(st and st.get('em') != iso(hoje), 'enquanto a pessoa não abre o Roteiro, a foto de antes fica (o que mudou ainda não foi lido)')
    page.click('#vpf-t-roteiro'); page.wait_for_timeout(700)
    hs = page.evaluate("document.querySelector('#sheet').scrollHeight"); y = 0; k = 0
    while y < hs and k < 10:
        page.evaluate(f"document.querySelector('#sheet').scrollTop={y}"); page.wait_for_timeout(350); k += 1; shot(page, f'roteiro-{k}'); y += 760
    st = page.evaluate("(GWdev.divida.sett()||{}).roteiro")
    ok(st and st.get('em') == iso(hoje) and st['fim'].get('p1') == ym(soma_mes(cam_next, 5)), 'guarda a foto do roteiro pra próxima comparação')
    page.evaluate("GWdev.divida.fecha()"); page.wait_for_timeout(500)
    print('— dívida grande: o atalho pra sair em 2 anos')
    put('doc/debts/p9', {'name': 'Empréstimo grande', 'total': 90000, 'paid': 0, 'status': 'aberta', 'familia': 'pessoal', 'priority': 9, 'createdAt': 1766000000009})
    page.reload(); page.wait_for_timeout(7000)
    mt = page.evaluate("GWdev.plano.meta()")
    ok(mt and mt.get('falta') and mt['falta'] > 0, 'calcula quanto falta por mês pra sair em 2 anos: ' + json.dumps(mt))
    page.evaluate("GWdev.PG.plano()"); page.wait_for_timeout(1500)
    t = page.evaluate("document.querySelector('#sheetBody').textContent")
    ok('Pra sair em até 2 anos' in t and 'faltam R$' in t, 'mostra o atalho de 2 anos')
    page.evaluate("GWdev.perfil.vai('roteiro');document.querySelector('.vpf-rap').scrollIntoView({block:'center'})"); page.wait_for_timeout(400); shot(page, 'roteiro-2-anos')
    page.evaluate("GWdev.divida.fecha()"); page.wait_for_timeout(500)
    print('— a última parcela vencida: uma frase só, e a prioridade sem repetir')
    put('doc/debts/p10', {'name': 'Conta de água', 'total': 120, 'paid': 0, 'status': 'aberta', 'familia': 'contas', 'nivel': 1, 'urgent': True, 'forma': 'parcelas', 'parcN': 1, 'parcV': 120, 'nextDue': iso(hoje - datetime.timedelta(days=5)), 'priority': 10, 'createdAt': 1766000000010})
    page.reload(); page.wait_for_timeout(7000)
    sb = page.evaluate("getComputedStyle(document.querySelector('#sheet')).boxShadow")
    ok('rgba(0, 0, 0, 0)' in sb, 'página fechada não faz sombra na borda das abas: ' + sb)
    page.evaluate("(()=>{const b=document.createElement('button');b.dataset.dvver='p10';document.body.appendChild(b);b.click();b.remove()})()"); page.wait_for_timeout(900)
    t = page.inner_text('#sheetBody'); ve = hoje - datetime.timedelta(days=5)
    ok(f'Venceu dia {ve.day} de ' in t and 'Vence ve' not in t, 'a frase da parcela vencida: ' + str([l for l in t.split(chr(10)) if 'enceu' in l]))
    sol = page.evaluate("[...document.querySelectorAll('#sheetBody p')].filter(p=>p.textContent.trim()==='Não pode atrasar').length")
    ok(sol == 0 and t.count('Não pode atrasar') == 1, f"a prioridade aparece uma vez, na etiqueta junto do progresso: {t.count('Não pode atrasar')} vezes, {sol} solta")
    sb = page.evaluate("getComputedStyle(document.querySelector('#sheet')).boxShadow")
    ok('rgba(0, 0, 0, 0.5' in sb, 'página aberta tem a sombra dela: ' + sb)
    shot(page, 'parcela-vencida'); page.evaluate("GWdev.divida.fecha()"); page.wait_for_timeout(500)
    ia = page.evaluate("GWdev.divida.ia()")
    ok(any(x and 'parcela' in x for x in ia) and any(x and 'Dito decide' in x for x in ia), 'o chat recebe como cada dívida está sendo paga')
    print('   pro chat:', ia)
    br.close()
print('\n'.join(errs) or 'sem erros no console'); print('tudo certo' if not fails and not errs else f'{len(fails)} falhas, {len(errs)} erros')
