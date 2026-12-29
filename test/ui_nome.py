# Meu nome: a quarta aba. Score anotado (arco, faixa, linha do tempo), o que mexe nele, empréstimos do banco
# (pôr nas dívidas e ignorar), dívida no nome, propostas de acordo com o plano do Dito (quitar, parcelar,
# contrapropor), fechar acordo, pagar, recado do Dito no Início, troféus, olhinho e larguras.
import json, os, time, urllib.request
from datetime import datetime, timedelta, timezone
from playwright.sync_api import sync_playwright
B = 'http://127.0.0.1:8787'; M = 'http://127.0.0.1:8790'
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
FECHA = open(__file__.replace('ui_nome.py', 'ui.py')).read().split('FECHA = """')[1].split('"""')[0]
HOJE = (datetime.now(timezone.utc) - timedelta(hours=3)).date()
dia = lambda n: (HOJE + timedelta(days=n)).isoformat()
errs = []; n = [0]; ok = [0]
def check(c, msg):
    assert c, msg
    ok[0] += 1
def mock(q): return json.loads(urllib.request.urlopen(M + q).read())
def until(page, js, timeout=15000):
    t0 = time.time()
    while time.time() - t0 < timeout / 1000:
        if page.evaluate(js): return True
        page.wait_for_timeout(200)
    raise AssertionError('esperei demais: ' + js)
def shot(page, nome):
    n[0] += 1; page.screenshot(path=f'/tmp/ui/nm-{n[0]:02d}-{nome}.png')
def txt(page, sel): return page.evaluate(f"(document.querySelector({json.dumps(sel)})||{{}}).innerText||''")
def fecha(page): page.evaluate("document.querySelector('#scrim')&&document.querySelector('#scrim').click()"); page.wait_for_timeout(700)
def rele(page):
    page.evaluate("GWdev.banco.ler()"); page.wait_for_timeout(300); until(page, "GWdev.S.bank.status==='ok'&&GWdev.S.txOk", 15000); page.wait_for_timeout(600)
def aba(page):
    if page.evaluate("document.body.dataset.tab") != 'nome': page.evaluate("void(location.hash='#nome')")
    page.wait_for_timeout(900)
def divida(page, nome): return page.evaluate(f"GWdev.S.debts.find(d=>d.name==={json.dumps(nome)})||null")
def proposta(page, ok_debt=None, nova=None, devia=None, forma='vista', vista=None, n_=None, parc=None, ent=None, vale=None, onde=None, neg=None):
    page.evaluate("GWdev.PG.ofNova({d:''})"); page.wait_for_timeout(700)
    if nova: page.click('#sheetBody [data-vnfd=""]'); page.wait_for_timeout(350); page.fill('#vnfNome', nova)
    else:
        d = divida(page, ok_debt); page.click(f'#sheetBody [data-vnfd="{d["id"]}"]'); page.wait_for_timeout(350)
    if devia is not None: page.fill('#vnfDevia', devia)
    if forma != 'vista': page.click(f'#sheetBody [data-vnfm={forma}]'); page.wait_for_timeout(350)
    if vista is not None: page.fill('#vnfVista', vista)
    if n_ is not None: page.fill('#vnfN', n_); page.fill('#vnfParc', parc)
    if ent is not None: page.fill('#vnfEnt', ent)
    if vale: page.fill('#vnfVale', vale)
    if onde: page.click(f'#sheetBody [data-vnfo={onde}]'); page.wait_for_timeout(300)
    if neg: page.click(f'#sheetBody [data-vnfn={neg}]'); page.wait_for_timeout(300)
    page.click('#vnfGo'); until(page, "VIO.P.key==='ofVer'&&!!document.querySelector('#sheetBody .vnres')", 8000); page.wait_for_timeout(700)
    return txt(page, '#sheetBody')
def trofeu(page, id_, i): return page.evaluate(f"(()=>{{const r=cqEval().rows.find(r=>r.d.id==={json.dumps(id_)});return !!(r&&r.lv[{i}]&&(r.lv[{i}].ok||r.lv[{i}].got))}})()")
def sem_rolagem_lateral(page): return page.evaluate("document.scrollingElement.scrollWidth<=innerWidth+1&&[...document.querySelectorAll('#sheetBody *')].every(e=>{const r=e.getBoundingClientRect();return r.width===0||r.right<=innerWidth+1})")

with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, user_agent=UA, is_mobile=True, has_touch=True, locale='pt-BR', timezone_id='America/Sao_Paulo')
    ctx.add_init_script(FECHA); ctx.add_init_script("try{localStorage.setItem('gestor-cofre-depois','9999999999999')}catch(e){}")
    ctx.add_init_script("document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='#cqPop,#cqv,#t3{display:none!important}';document.head.appendChild(s)})")
    page = ctx.new_page()
    page.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    page.on('console', lambda m: m.type == 'error' and 'Failed to load resource' not in m.text and errs.append('console: ' + m.text))
    mock('/_set?velho=0&saldo=9000&vence=-7&empr=1')
    page.goto(B + '/?convite=k7q2mz'); page.wait_for_timeout(1500)
    if page.is_visible('#gwGo'): page.click('#gwGo'); page.wait_for_timeout(300)
    page.click('#gwNewB'); page.wait_for_timeout(3500)
    page.evaluate("localStorage.setItem('fin-ob-later', String(Date.now()))"); page.reload(); page.wait_for_timeout(4000)
    page.click('[data-vact=banco]'); page.wait_for_timeout(800); page.click('[data-vcx=pluggy]'); page.wait_for_timeout(700)
    page.fill('#wbId', 'client-abc-123'); page.fill('#wbSec', 'segredo-bom-123'); page.fill('#wbItem', 'item-123')
    page.click('#wbForm .cap.yel'); until(page, "GWdev.S.bank.status==='ok'&&GWdev.S.txOk", 20000); page.wait_for_timeout(1500)
    fecha(page)

    # ---------- a aba ----------
    tabs = page.evaluate("[...document.querySelectorAll('.vdock nav a')].map(a=>a.innerText.trim())")
    check(tabs == ['Início', 'Agenda', 'Dívidas', 'Sonhos'], 'quatro abas: %s' % tabs)
    aba(page); check(page.evaluate("document.body.dataset.tab") == 'nome' and txt(page, '#vTopN strong') == 'Score', 'abre a tela do score')
    check(page.evaluate("document.querySelector('.vdock nav a.on,.vdock nav a[aria-current]').dataset.t") == 'dividas' and page.evaluate("!!document.querySelector('#vTopN a.vr[href=\"#dividas\"]')"), 'o score mora em Dívidas: o menu marca Dívidas e o voltar leva pra lá')
    shot(page, 'aba-vazia')
    nm = txt(page, '#vNome')
    check('Qual é o seu score hoje?' in nm and 'Como o score é feito' in nm and 'Mitos e verdades' in nm, 'score vazio, pesos e mitos')
    check('Pagamentos em dia' in nm and '29%' in nm and 'Contratos ativos' in nm, 'os seis pesos')
    check(page.evaluate("[...document.querySelectorAll('#vNome .vnpd b')].reduce((a,b)=>a+parseInt(b.textContent),0)") == 100, 'os pesos somam 100%')
    check('Fatura maior sobe mais o score.' in nm and 'Sem base' in nm, 'o mito da fatura maior, como sem base')

    # ---------- score ----------
    check(page.evaluate("document.getElementById('vnScoreGo').disabled"), 'guardar desligado sem número')
    page.type('#vnScore', '1200'); check(page.input_value('#vnScore') == '1200' and page.evaluate("document.getElementById('vnScoreGo').disabled"), 'mais de 1000 não vale')
    page.fill('#vnScore', ''); page.type('#vnScore', '548')
    check(not page.evaluate("document.getElementById('vnScoreGo').disabled"), 'guardar liga com 548')
    page.click('#vnScoreGo'); until(page, "((GWdev.S.settings||{}).score||[]).length===1&&!!document.querySelector('#vNome .vnga')", 8000); page.wait_for_timeout(1300)
    shot(page, 'score-548')
    sc = txt(page, '#vNome .vnsc')
    check('548' in sc and 'Bom' in sc and 'Faltam 153 pontos pra faixa Excelente.' in sc, 'arco com 548, faixa Bom e o que falta: ' + sc)
    check(page.evaluate("document.querySelectorAll('#vNome .vnga line.on').length") == 32, 'acende os risquinhos até 548')
    check(trofeu(page, 'scoreolho', 0), 'troféu De olho no score')
    mx = txt(page, '#vNome .vnmexe')
    check('Nenhuma conta vencida' in mx and 'Nenhuma dívida aberta' in mx, 'o que mexe: sem conta vencida e sem dívida: ' + mx)
    check('A última fatura não foi paga inteira' not in mx, 'fatura que ainda vai vencer não conta como paga pela metade')
    page.click('#vNome [data-vncad]'); until(page, "!!((GWdev.S.settings||{}).nomeChk||{}).cad", 6000); page.wait_for_timeout(500)
    check('Dados conferidos' in txt(page, '#vNome .vnmexe'), 'já conferi o cadastro')

    # ---------- empréstimos do banco ----------
    until(page, "!!(GWdev.S.loans&&GWdev.S.loans.items.length===3)", 15000); page.wait_for_timeout(700)
    bn = txt(page, '#vNome')
    check('Achei no seu banco' in bn and 'Empréstimo pessoal' in bn and 'Financiamento de veículo' in bn, 'os empréstimos do banco aparecem')
    check('Crédito pessoal antigo' not in bn, 'empréstimo já quitado não aparece')
    check('2 parcelas atrasadas' in bn, 'mostra parcela atrasada')
    shot(page, 'achei-no-banco')
    page.click('#vNome [data-vnemp="loan-pessoal"]'); page.wait_for_timeout(900); shot(page, 'emprestimo')
    ep = txt(page, '#sheetBody')
    check('falta pra quitar' in ep and '10 de 24 pagas' in ep and 'Juros' in ep and 'CET' in ep, 'página do empréstimo: ' + ep[:200])
    page.click('[data-vnemppor="loan-pessoal"]'); until(page, "GWdev.S.debts.some(d=>d.loanId==='loan-pessoal')", 8000); page.wait_for_timeout(800)
    d = page.evaluate("GWdev.S.debts.find(d=>d.loanId==='loan-pessoal')")
    check(d['total'] == 3480.5 and d['familia'] == 'pessoal' and abs(d['juros'] - 6.79) < 0.01, 'vira dívida com saldo, tipo e juros do banco: %s' % {k: d.get(k) for k in ('name', 'total', 'familia', 'juros')})
    aba(page); page.click('#vNome [data-vnemp="loan-carro"]'); page.wait_for_timeout(800); page.click('[data-vnempig="loan-carro"]')
    until(page, "((GWdev.S.settings||{}).emprIgn||[]).includes('loan-carro')", 6000); page.wait_for_timeout(700)
    check('Achei no seu banco' not in txt(page, '#vNome'), 'ignorado some, e o que virou dívida também')

    # ---------- dívida no nome ----------
    mx = txt(page, '#vNome .vnmexe'); check('Alguma dívida está no seu nome?' in mx, 'pergunta se alguma dívida está no nome')
    page.click('#vNome .vnmexe [data-vpage=negativadas]'); page.wait_for_timeout(800); shot(page, 'no-seu-nome')
    page.click(f'#sheetBody [data-vnneg="{d["id"]}:negativada"]'); until(page, f"GWdev.S.debts.find(x=>x.id==='{d['id']}').neg==='negativada'", 6000)
    fecha(page); aba(page)
    check('1 dívida no seu nome' in txt(page, '#vNome .vnmexe'), 'a negativada aparece no que mexe')
    check('Uma dívida está no seu nome' in txt(page, '#vNome .vndito'), 'próximo passo fala da dívida no nome')
    shot(page, 'aba-com-negativada')

    # ---------- proposta A: dá pra quitar hoje ----------
    nome_emp = d['name']
    t = proposta(page, ok_debt=nome_emp, vista='1.500', vale=dia(20), onde='serasa')
    shot(page, 'proposta-quitar')
    check('Dá pra quitar hoje.' in t and 'Desconto de 57%' in t, 'quitar hoje com 57% de desconto: ' + t[:400])
    check('Você devia R$\u00a03.480,50' in t, 'mostra quanto devia (o saldo do banco)')
    check('app ou o site da Serasa' in t and 'validador da Serasa' in t, 'canal oficial e validador')
    check('cheque especial nem no cartão' in t, 'avisa pra não pagar acordo com crédito')
    check('Abra o app ou o site da Serasa e ache essa proposta.' in t and ' por o ' not in t, 'passo do canal sem "por o"')
    check('5 dias úteis' in t, 'nota da negativação')
    check(page.is_visible('[data-vnpaguei]'), 'botão Paguei')
    page.click('[data-vnpaguei]')
    until(page, "!!document.getElementById('vDitoF')", 8000); page.wait_for_timeout(1200); shot(page, 'dito-e-feito')
    page.click('#vDitoF [data-dito-ok]'); page.wait_for_timeout(700)
    dq = divida(page, nome_emp)
    check(dq['status'] == 'quitada' and dq['acordo']['forma'] == 'vista' and dq['acordo']['valor'] == 1500, 'quitada com o acordo à vista')
    check('Acordo fechado' in txt(page, '#sheetBody') and 'Já está quitada.' in txt(page, '#sheetBody'), 'a proposta mostra o acordo fechado')
    check(not page.evaluate("(GWdev.S.agenda||[]).some(a=>a.title==='Acordo · '+%s)" % json.dumps(nome_emp)), 'pago na hora não vira conta na agenda')
    check(trofeu(page, 'acordo', 0) and trofeu(page, 'acordo', 1), 'troféus Acordo fechado e Acordo cumprido')
    check(trofeu(page, 'nomelimpo', 0), 'troféu Nome limpo')
    fecha(page)

    # ---------- proposta B: dinheiro curto, o parcelado cabe ----------
    mock('/_set?saldo=500'); rele(page); aba(page)
    t = proposta(page, nova='Loja Centro', devia='3.000', forma='parcelas', n_='12', parc='80', vale=dia(40), onde='credor', neg='nao')
    shot(page, 'proposta-parcelar')
    check('Aceite o parcelado: 12× de R$\u00a080.' in t, 'parcelado cabe: ' + t[:300])
    check('Feche pelo app, pelo site ou pela central do credor.' in t, 'feche pelo canal do credor')
    check('a dívida volta inteira' in t, 'avisa que atrasar parcela pode cancelar o acordo')
    page.click('[data-vnac]'); page.wait_for_timeout(800); shot(page, 'fechei-o-acordo')
    check(page.evaluate("document.querySelector('#sheetBody [data-vnam=parcelas]').getAttribute('aria-pressed')") == 'true', 'o acordo já vem parcelado')
    check(page.input_value('#vnaN') == '12' and page.input_value('#vnaP') == 'R$ 80' and page.input_value('#vnaD') == dia(40), 'e com os números da proposta')
    page.click('#vnaGo'); until(page, "(()=>{const d=GWdev.S.debts.find(x=>x.name==='Loja Centro');return !!(d&&d.acordo)})()", 8000); page.wait_for_timeout(900)
    lc = divida(page, 'Loja Centro')
    check(lc['total'] == 960 and lc['juros'] == 0 and lc['nextDue'] == dia(40), 'a dívida vira o acordo: R$ 960, sem juros, primeira parcela na data')
    ag = page.evaluate("(GWdev.S.agenda||[]).find(a=>a.title==='Parcela do acordo · Loja Centro')")
    check(ag and ag['recurring'] == 'monthly' and ag['amount'] == 80 and ag['date'] == dia(40), 'parcelas na agenda todo mês')
    check(ag['until'] > ag['date'], 'até a última parcela')
    check('Acordo fechado' in txt(page, '#sheetBody') and '12× de R$\u00a080' in txt(page, '#sheetBody'), 'volta pra proposta com o acordo')
    fecha(page)

    # ---------- proposta C: nada cabe, contraproposta ----------
    t = proposta(page, nova='Banco X', devia='8.000', vista='4.000', onde='msg')
    shot(page, 'proposta-contra')
    check('Faça uma contraproposta.' in t and '48 parcelas de R$\u00a080' in t, 'contraproposta parcelada do tamanho do bolso: ' + t[:400])
    check('mensagem ou ligação é onde mais tem golpe' in t, 'alerta de golpe pra proposta por mensagem')
    page.click('[data-vncopy]'); page.wait_for_timeout(500)
    check('copiada' in txt(page, '#toast') or 'Selecionei' in txt(page, '#toast'), 'copiar a mensagem')
    page.click('[data-vnrec]'); until(page, "(()=>{const d=GWdev.S.debts.find(x=>x.name==='Banco X');return (d.ofertas||[]).some(o=>o.st==='recusada')})()", 6000); page.wait_for_timeout(600)
    check('Você não fechou essa' in txt(page, '#sheetBody'), 'recusada fica guardada')
    fecha(page)

    # ---------- recado do Dito no Início: proposta vencendo ----------
    mock('/_set?saldo=9000'); rele(page)
    page.evaluate("GWdev.PG.ofNova({d:''})"); page.wait_for_timeout(600)
    bx = divida(page, 'Banco X'); page.click(f'#sheetBody [data-vnfd="{bx["id"]}"]'); page.wait_for_timeout(300)
    page.fill('#vnfVista', '2500'); page.fill('#vnfVale', dia(2)); page.click('#vnfGo'); until(page, "VIO.P.key==='ofVer'", 6000); page.wait_for_timeout(500)
    fecha(page); page.click('.vdock a[data-t=inicio]'); page.wait_for_timeout(800)
    page.evaluate("localStorage.removeItem('vio-dito-x');GWdev.dito.home()"); page.wait_for_timeout(900); shot(page, 'inicio-dito-proposta')
    dt = txt(page, '#vDito'); check('A proposta de Banco X vence em 2 dias' in dt, 'Dito avisa a proposta vencendo: ' + dt)
    page.click('#vDito [data-dito-go]'); page.wait_for_timeout(900)
    check(page.evaluate("VIO.P.key") == 'ofVer' and 'Banco X' in txt(page, '#sheetBody'), 'o recado abre o plano')
    fecha(page)

    # ---------- linha do tempo do score ----------
    aba(page)
    page.evaluate("GWdev.nome.scoreSet([{v:480,em:%s,at:1},{v:612,em:%s,at:2}])" % (json.dumps(dia(-40)), json.dumps(dia(0))))
    until(page, "((GWdev.S.settings||{}).score||[]).length===2", 6000); page.wait_for_timeout(1300)
    sc = txt(page, '#vNome .vnsc'); shot(page, 'score-subiu')
    check('612' in sc and '+132' in sc, 'mostra a subida desde a última anotação: ' + sc)
    check(trofeu(page, 'scorefaixa', 0), 'troféu Subiu de faixa (Regular pra Bom)')
    page.click('#vNome .vnsc [data-vpage=score]'); page.wait_for_timeout(900); shot(page, 'pagina-score')
    check(page.evaluate("!!document.querySelector('#sheetBody .vnline')"), 'linha do tempo com o gráfico')
    page.fill('#vnsIn', '640'); page.click('#vnsGo'); until(page, "((GWdev.S.settings||{}).score||[]).slice(-1)[0].v===640", 6000); page.wait_for_timeout(900)
    check(page.evaluate("((GWdev.S.settings||{}).score||[]).length") == 2, 'anotar de novo no mesmo dia troca o de hoje')

    # ---------- conquistas: a família nova ----------
    check(page.evaluate("cqEval().rows.filter(r=>r.d.f==='nome').length") == 5, 'cinco conquistas de nome limpo')

    # ---------- olhinho ----------
    aba(page); page.click('#vTopN .eye'); page.wait_for_timeout(700)
    check('•••' in txt(page, '#vNome .vnsc') and '612' not in txt(page, '#vNome .vnsc') and '640' not in txt(page, '#vNome .vnsc'), 'olhinho esconde o score')
    page.click('#vTopN .eye'); page.wait_for_timeout(700)

    # ---------- larguras ----------
    for w, h in ((320, 700), (430, 932)):
        page.set_viewport_size({'width': w, 'height': h}); page.wait_for_timeout(700); aba(page)
        page.evaluate("scrollTo(0,0)"); page.wait_for_timeout(300); shot(page, f'aba-{w}')
        check(page.evaluate("document.scrollingElement.scrollWidth<=innerWidth+1"), f'aba sem rolagem lateral em {w}')
        check(page.evaluate("[...document.querySelectorAll('.vdock nav a')].every(a=>a.scrollWidth<=a.clientWidth+1)"), f'rótulos das abas cabem em {w}')
        page.evaluate("GWdev.PG.ofNova({d:''})"); page.wait_for_timeout(700); page.click('#sheetBody [data-vnfm=ambos]'); page.wait_for_timeout(400); shot(page, f'proposta-form-{w}')
        check(sem_rolagem_lateral(page), f'formulário da proposta cabe em {w}')
        fecha(page)
    check(not errs, 'sem erros no console: %s' % errs)
    print(f'{ok[0]} conferências passaram sem erros no console')
