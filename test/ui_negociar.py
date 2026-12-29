# Negociar: quanto oferecer pra cada dívida, com noção (em degraus: o que cabe agora e quando sobe; mais de 2 anos
# vira acordo de 12 meses com o mês de rever), pra todo mundo ou do jeito do roteiro; a mensagem pronta (propor acordo,
# voltar a falar, pedir fôlego), copiar e mandar, "Já mandei", "Fechou acordo?" (assim, em degraus, ou outro valor),
# o acordo em degraus na agenda e na dívida, o cuidado com a cabeça e os atalhos. Roda depois de ./test/run.sh.
import json, os, datetime, calendar, urllib.parse
from zoneinfo import ZoneInfo
from playwright.sync_api import sync_playwright
B = 'http://127.0.0.1:8787'
OUT = '/tmp/ui_negociar'; os.makedirs(OUT, exist_ok=True)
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
n = 0
def shot(p, nome):
    global n; n += 1; p.screenshot(path=f'{OUT}/{n:02d}-{nome}.png')
nbsp = lambda t: t.replace('\u00a0', ' ')

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, user_agent=UA, is_mobile=True, has_touch=True, locale='pt-BR', timezone_id='America/Sao_Paulo')
    ctx.grant_permissions(['clipboard-read', 'clipboard-write'], origin=B)
    ctx.add_init_script(FECHA); ctx.add_init_script("try{localStorage.setItem('gestor-cofre-depois','9999999999999')}catch(e){}")
    # sem a folha de compartilhar do celular aqui: o "Mandar" cai no WhatsApp, que o teste só anota
    ctx.add_init_script("try{Object.defineProperty(Navigator.prototype,'share',{value:undefined,configurable:true})}catch(e){};window.open=(u)=>{window.__aberto=String(u);return null}")
    page = ctx.new_page()
    page.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    page.on('console', lambda m: m.type == 'error' and 'status of 4' not in m.text and errs.append('console: ' + m.text))
    page.goto(B + '/?convite=k7q2mz'); page.wait_for_timeout(1500); page.click('#gwGo'); page.wait_for_timeout(300); page.click('#gwNewB'); page.wait_for_timeout(3500)
    tok = page.evaluate("localStorage.getItem('gestor-token')")
    put = lambda path, data: page.evaluate("""([tok,path,d])=>fetch('/api/'+path,{method:'PUT',headers:{authorization:'Bearer '+tok,'content-type':'application/json'},body:JSON.stringify({data:d})}).then(r=>r.status)""", [tok, path, data])
    perfil = {'v': 1, 'tipo': 'recomeco', 'tracos': [], 'tom': 'lata', 'nome': 'Ana', 'nasc': '1994-05-10', 'renda': 10000, 'varia': False, 'sobra': 1000,
              'respostas': {'hoje': 'vermelho', 'pega': ['dividas'], 'motivo': ['dividas'], 'entra': ['salario'], 'renda': 10000, 'sobra': 1000}, 'at': 1766000000000}
    put('state', {'perfil': perfil})
    put('doc/debts/a1', {'name': 'Advogado', 'total': 24000, 'paid': 0, 'status': 'aberta', 'familia': 'pessoal', 'nivel': 2, 'priority': 2, 'createdAt': 1766000000001})
    put('doc/debts/a2', {'name': 'Cartão de crédito', 'total': 9000, 'paid': 0, 'status': 'aberta', 'familia': 'cartao', 'nivel': 1, 'urgent': True, 'priority': 1, 'createdAt': 1766000000002})
    put('doc/debts/a3', {'name': 'Financiamento', 'total': 8000, 'paid': 0, 'status': 'aberta', 'familia': 'financiamento', 'nivel': 3, 'forma': 'parcelas', 'parcN': 10, 'parcV': 800, 'nextDue': iso(soma_mes(hoje, 1).replace(day=15)), 'priority': 3, 'createdAt': 1766000000003})
    put('doc/debts/a4', {'name': 'Empréstimo do amigo', 'total': 600, 'paid': 0, 'status': 'aberta', 'familia': 'pessoal', 'nivel': 4, 'priority': 4, 'createdAt': 1766000000004})
    page.reload(); page.wait_for_timeout(7000)
    dia = page.evaluate("dvProxPlano()") if page.evaluate("typeof dvProxPlano") == 'function' else None

    MESC = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
    MESL = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
    ym = lambda d: d.strftime('%Y-%m')
    curto = lambda d: MESC[d.month - 1] + '/' + str(d.year)[2:]
    longo_ = lambda d: MESL[d.month - 1] + ' de ' + str(d.year)
    sobe = soma_mes(hoje, 11).replace(day=1)   # a parcela do financiamento acaba (10 parcelas a partir do mês que vem): sobra mais

    print('— quanto oferecer pra cada um, em degraus e com noção')
    pr = page.evaluate("GWdev.negociar.propostas('todos')")
    info = page.evaluate("GWdev.negociar.info('todos')")
    by = {p['id']: p for p in pr}
    t1 = info.get('t0') == 1  # os valores exatos abaixo valem quando o plano começa no mês que vem
    ini = datetime.date.fromisoformat(by['a2']['ini']).replace(day=1)
    ok([p['id'] for p in pr] == ['a2', 'a1', 'a4'] and 'a3' not in by, 'parcelado fica de fora; primeiro o que não pode atrasar: ' + str([p['id'] for p in pr]))
    ok(info['G'] == 1000 and info['pote'] == 800, 'sobram R$ 1.000, e a proposta usa até R$ 800 (20% de folga): ' + json.dumps(info))
    ok(sum(p['agora'] for p in pr) <= 800 and len({p['ini'] for p in pr}) == 1, 'tudo cabe na folga e começa no mesmo dia do plano')
    ok(all(all(b['v'] > a['v'] for a, b in zip(p['passos'], p['passos'][1:])) for p in pr), 'os degraus só sobem')
    a2, a1, a4 = by['a2'], by['a1'], by['a4']
    ok(len(a2['passos']) == 2 and a2['passos'][1]['de'] == ym(sobe) and not a2['longo'] and a2['n'] <= 24, 'o cartão sobe no mês em que a parcela do financiamento acaba e quita em menos de 2 anos: ' + json.dumps(a2['passos']))
    ok(a1['longo'] and a1['rever'] == ym(soma_mes(ini, 11)) and a1['maior'] and a1['n'] > 24 and all(g['ate'] <= a1['rever'] for g in a1['passos']), 'o advogado passaria de 2 anos: vira acordo de 12 meses, com o mês de rever e valor maior depois: ' + json.dumps(a1))
    ok(a4['tipo'] == 'todos' and a4['v'] == 50 and a4['n'] == 12 and not a4['longo'], 'a dívida pequena também recebe (R$ 50, o mínimo que vale a mensagem) e quita em 1 ano: ' + json.dumps(a4))
    if t1:
        ok([(g['v']) for g in a2['passos']] == [470, 850] and a2['n'] == 16, 'cartão: R$ 470, depois R$ 850 (metade pra todos pelo tamanho, o resto na ordem do plano)')
        ok([(g['v']) for g in a1['passos']] == [280, 540] and a1['n'] == 29, 'advogado: R$ 280, depois R$ 540 nos 12 meses (sem o acordo, levaria 29 meses)')
    pl = page.evaluate("GWdev.negociar.propostas('plano')"); bp = {p['id']: p for p in pl}
    ok(bp['a2']['agora'] > 0 and bp['a1']['adia'] and bp['a1']['agora'] == 0 and bp['a1']['passos'][0]['de'] > bp['a2']['passos'][-1]['ate'] and bp['a4']['tipo'] == 'avisar',
       'do jeito do roteiro: o cartão primeiro; o advogado começa quando o cartão acaba; o amigo fica pra depois (avisar): ' + json.dumps([[p['id'], p['tipo'], p['passos']] for p in pl]))
    ok(all(all(b['v'] > a['v'] for a, b in zip(p['passos'], p['passos'][1:])) for p in pl), 'no roteiro, os degraus também só sobem (o resto do último mês não vira degrau)')
    t = nbsp(page.evaluate("GWdev.negociar.texto('a2','acordo')"))
    ok('consigo pagar R$ 470,00 por mês a partir de' in t and 'e R$ 850,00 por mês a partir de ' + MESL[sobe.month - 1] in t and 'Assim eu quito os R$ 9.000,00 em 16 meses' in t and 'Pode ser?' in t if t1 else 'Assim eu quito os R$ 9.000,00' in t, 'a mensagem tem os degraus e quando quita: ' + t)
    t = nbsp(page.evaluate("GWdev.negociar.texto('a1','acordo')"))
    ok('Fiz as contas e, por enquanto, consigo pagar' in t and 'eu volto a falar com você pra combinar o resto, já com um valor maior' in t and 'quito' not in t, 'a de mais de 2 anos: acordo por enquanto e a data de voltar a falar, sem prazo sem noção: ' + t)
    page.evaluate("GWdev.negociar.modo('plano')")
    t = page.evaluate("GWdev.negociar.texto('a1','acordo')")
    ok('hoje ainda não consigo pagar, mas a partir de' in t, 'no roteiro, a que começa depois diz o mês em que começa: ' + t)
    t = page.evaluate("GWdev.negociar.texto('a4','voltar')")
    ok('Sei que sumi' in t and 'Hoje ainda não consigo pagar' in t and 'volto a falar até' in t, 'sem dinheiro agora: avisa, pede desculpa pelo silêncio e diz quando volta: ' + t)
    page.evaluate("GWdev.negociar.modo('todos')")
    if page.evaluate("typeof snapshot") == 'function':
        sp = page.evaluate("(snapshot().plano_do_dito||{}).propostas_pra_negociar||[]")
        sa1 = next((x for x in sp if x['divida'] == 'Advogado'), {})
        ok(len(sp) == 3 and sa1.get('acordo_de_12_meses', {}).get('rever_em') == a1['rever'] and len(sa1.get('degraus') or []) == 2, 'o Dito recebe as mesmas propostas, com os degraus e o mês de rever: ' + json.dumps(sa1, ensure_ascii=False))

    print('— a aba Dívidas e a página')
    page.evaluate("location.hash='#dividas'"); page.wait_for_timeout(1500)
    card = page.inner_text('#vNeg') if page.query_selector('#vNeg') else ''
    ok('Falar com quem você deve' in card and '3 dívidas' in card, 'a aba Dívidas tem o atalho: ' + card.replace('\n', ' | '))
    page.click('#vNeg .da-l'); page.wait_for_timeout(1200)
    fechada = 'Uso até 80% disso' not in nbsp(page.inner_text('#sheetBody'))
    ok(fechada and page.evaluate("document.querySelectorAll('#sheetBody .da-d').length") == 2, 'a conta e o cuidado com a cabeça ficam fechados, a um toque')
    page.evaluate("document.querySelectorAll('#sheetBody .da-d').forEach(d=>{d.open=true})"); page.wait_for_timeout(400)
    tx = nbsp(page.inner_text('#sheetBody'))
    ks = ['Sumir é o que mais pesa', 'Sobram R$ 1.000,00 por mês pro plano. Uso até 80% disso', 'Prazo com noção', 'uma dívida passaria de 2 anos',
          'sobe pra R$ 850,00 em ' + curto(sobe), 'R$ 280,00/mês', 'Acordo de 12 meses · sobe pra R$ 540,00 em ' + curto(sobe) + ' · rever em ' + curto(soma_mes(ini, 11)),
          'R$ 50,00/mês', '12 meses', 'Agora: 3 propostas', 'R$ 800,00 por mês', 'Cuidar da cabeça', 'art. 42', 'Lei 14.181/2021', '188']
    for k in ks if t1 else ks[:4] + ks[11:]:
        ok(k in tx, 'a página mostra: ' + k)
    ok('Financiamento' not in tx, 'sem o parcelado')
    shot(page, 'negociar')
    page.evaluate("document.querySelector('.da-d[data-d=cabeca]').scrollIntoView({block:'center'})"); page.wait_for_timeout(300); shot(page, 'cuidar-da-cabeca')
    page.click('[data-ngmodo="plano"]'); page.wait_for_timeout(700)
    ok('Do jeito do roteiro' in page.inner_text('#sheetBody') and page.get_attribute('[data-ngmodo="plano"]', 'aria-pressed') == 'true', 'troca pro jeito do roteiro')
    page.click('[data-ngmodo="todos"]'); page.wait_for_timeout(700)

    print('— a mensagem')
    page.click('[data-ngver="a1"]'); page.wait_for_timeout(900)
    msg = nbsp(page.input_value('#ngTxt'))
    ok('R$ 280,00 por mês' in msg and 'Quero acertar a minha dívida' in msg, 'abre com a proposta de acordo: ' + msg[:90])
    res = nbsp(page.inner_text('.ng-res'))
    ok('Acordo de 12 meses' in res and 'R$ 280' in res and 'rever em' in res, 'e o resumo em cima, em degraus, com o mês de rever: ' + res.replace('\n', ' | '))
    noc = nbsp(page.inner_text('.nocao')) if page.query_selector('.nocao') else ''
    ok('Prazo com noção' in noc and 'levaria ' in noc and 'desconto pra quitar' in noc and ('2 anos e 5 meses' in noc if t1 else True), 'e o porquê do acordo de 12 meses: ' + noc[:120])
    shot(page, 'mensagem')
    page.click('[data-ngk="voltar"]'); page.wait_for_timeout(500)
    ok('Sei que fiquei um tempo sem dar notícia' in page.input_value('#ngTxt'), 'troca pra "voltar a falar"')
    page.fill('#ngTxt', 'Oi! Sumi, mas voltei. Consigo R$ 500 por mês.'); page.wait_for_timeout(200)
    page.click('[data-ngk="acordo"]'); page.wait_for_timeout(400); page.click('[data-ngk="voltar"]'); page.wait_for_timeout(400)
    ok(page.input_value('#ngTxt') == 'Oi! Sumi, mas voltei. Consigo R$ 500 por mês.', 'o texto que a pessoa mudou continua lá')
    page.click('[data-ngcopia="a1"]'); page.wait_for_timeout(500)
    ok(page.evaluate("navigator.clipboard.readText()") == 'Oi! Sumi, mas voltei. Consigo R$ 500 por mês.', 'copia a mensagem')
    page.click('[data-ngenvia="a1"]'); page.wait_for_timeout(400)
    ab = page.evaluate("window.__aberto||''")
    ok(ab.startswith('https://wa.me/?text=') and urllib.parse.unquote(ab.split('text=')[1]) == 'Oi! Sumi, mas voltei. Consigo R$ 500 por mês.', 'sem a folha de compartilhar, abre o WhatsApp com o texto')

    print('— Já mandei e Fechou acordo (assim, em degraus)')
    page.click('[data-ngmandei="a1"]'); page.wait_for_timeout(2000)
    d = page.evaluate("(GWdev.S.debts||[]).find(d=>d.id==='a1')")
    ok(len(d.get('contatos') or []) == 1 and d['contatos'][0]['tipo'] == 'voltar', 'guarda o contato na dívida: ' + json.dumps(d.get('contatos')))
    ok('Você falou em' in page.inner_text('#sheetBody') and 'Isso é coragem' in page.inner_text('#sheetBody'), 'e diz que você falou')
    page.click('[data-ngfechou="a1"]'); page.wait_for_timeout(700)
    fe = nbsp(page.inner_text('.ng-fech'))
    ok('Do jeito que você propôs:' in fe and 'Fechou assim' in fe and 'rever' in fe and 'Ou combinou outro valor?' in fe, 'o "Fechou?" mostra o combinado em degraus: ' + fe.replace('\n', ' | ')[:200])
    ok(nbsp(page.input_value('#ngV')).replace('R$', '').strip() == str(a1['v']) + ',00' and page.input_value('#ngD') != '', 'e o outro valor já vem com o primeiro degrau: ' + page.input_value('#ngV'))
    page.evaluate("document.querySelector('.ng-fech').scrollIntoView({block:'center'})"); page.wait_for_timeout(300); shot(page, 'fechou')
    page.click('[data-ngassim="a1"]'); page.wait_for_timeout(2500)
    d = page.evaluate("(GWdev.S.debts||[]).find(d=>d.id==='a1')")
    deg = [{'de': g['de'], 'v': g['v']} for g in a1['passos']]
    ok(d['forma'] == 'mensal' and d['mesFixo'] == 'v' and d['mesV'] == a1['v'] and d.get('degraus') == deg and d['negociado'].get('rever') == a1['rever'] and d['negociado'].get('degraus') == len(deg),
       'pôs o combinado em degraus no plano: ' + json.dumps({k: d.get(k) for k in ['forma', 'mesFixo', 'mesV', 'degraus', 'nextDue', 'negociado']}))
    it = page.evaluate(f"GWdev.divida.itens('{iso(hoje)}','{iso(soma_mes(hoje, 3))}').filter(x=>x.debt==='a1').map(x=>[x.on,x.amount])")
    ok(len(it) >= 2 and all(x[1] == a1['v'] for x in it), 'na agenda, o primeiro degrau todo mês: ' + str(it))
    de2 = datetime.date.fromisoformat(a1['passos'][1]['de'] + '-01')
    it = page.evaluate(f"GWdev.divida.itens('{iso(soma_mes(de2, -1))}','{iso(soma_mes(de2, 1))}').filter(x=>x.debt==='a1').map(x=>[x.on.slice(0,7),x.amount])")
    ok([x[1] for x in it if x[0] in (ym(soma_mes(de2, -1)), ym(de2))] == [a1['passos'][0]['v'], a1['passos'][1]['v']], 'e sobe no mês combinado: ' + str(it))
    pr = page.evaluate("GWdev.negociar.propostas('todos')"); by = {p['id']: p for p in pr}; info = page.evaluate("GWdev.negociar.info('todos')")
    ok(by['a1']['tipo'] == 'mes' and by['a1']['longo'] and by['a1']['passos'] == a1['passos'], 'a combinada entra como está, ainda com o mês de rever: ' + json.dumps(by['a1']))
    ok(info['pote'] == round((1000 - a1['v']) * .8, 2) and sum(p['agora'] for p in pr if p['tipo'] != 'mes') <= info['pote'] + .01, 'as outras se ajustam ao que ficou combinado: ' + json.dumps(info))
    tx = nbsp(page.inner_text('#sheetBody'))
    ok('Já escolhido · sobe pra R$ 540,00' in tx and 'falou em' in tx if t1 else 'Já escolhido' in tx, 'a lista mostra o combinado e o dia do contato')
    page.evaluate("GWdev.divida.fecha()"); page.wait_for_timeout(500)
    page.evaluate("GWdev.divida.view('a1')"); page.wait_for_timeout(1200)
    co = nbsp(page.inner_text('.dvcomo')) if page.query_selector('.dvcomo') else ''
    ok(f"R$ {a1['v']},00 por mês agora" in co and f"Sobe pra R$ {a1['passos'][1]['v']},00 em {longo_(de2)}" in co and 'rever o acordo em ' + longo_(datetime.date.fromisoformat(a1['rever'] + '-01')) in co, 'a dívida diz quanto agora, quando sobe e o mês de rever: ' + co.replace('\n', ' | ')[:200])
    ok(', em degraus' in nbsp(page.inner_text('#sheetBody')), 'e o prazo diz que é em degraus')

    print('— Fechou com outro valor')
    page.evaluate("GWdev.divida.fecha()"); page.wait_for_timeout(500)
    page.evaluate("GWdev.negociar.msg('a2')"); page.wait_for_timeout(900)
    page.click('[data-ngfechou="a2"]'); page.wait_for_timeout(700)
    page.fill('#ngV', '450'); page.click('[data-ngsalva="a2"]'); page.wait_for_timeout(2500)
    d = page.evaluate("(GWdev.S.debts||[]).find(d=>d.id==='a2')")
    ok(d['forma'] == 'mensal' and d['mesV'] == 450 and not d.get('degraus') and d['negociado']['v'] == 450, 'outro valor: um valor só por mês: ' + json.dumps({k: d.get(k) for k in ['forma', 'mesFixo', 'mesV', 'degraus', 'negociado']}))
    it = page.evaluate(f"GWdev.divida.itens('{iso(hoje)}','{iso(soma_mes(hoje, 3))}').filter(x=>x.debt==='a2').map(x=>[x.on,x.amount])")
    ok(len(it) >= 2 and all(x[1] == 450 for x in it), 'e na agenda, todo mês: ' + str(it))

    print('— na página da dívida')
    page.evaluate("GWdev.divida.fecha()"); page.wait_for_timeout(500)
    page.evaluate("GWdev.divida.view('a2')"); page.wait_for_timeout(1200)
    ok(page.is_visible('.da-ng [data-ngdebt="a2"]') and 'Negociar com quem cobra' in page.inner_text('.da-ng'), 'a dívida tem o botão de negociar')
    page.evaluate("document.querySelector('.da-ng').scrollIntoView({block:'center'})"); page.wait_for_timeout(300); shot(page, 'divida-botao')
    page.click('.da-ng [data-ngdebt="a2"]'); page.wait_for_timeout(900)
    ok('R$ 450,00 por mês' in nbsp(page.input_value('#ngTxt')), 'e abre a mensagem dela')
    page.evaluate("GWdev.divida.fecha()"); page.wait_for_timeout(500)
    page.evaluate("GWdev.divida.view('a3')"); page.wait_for_timeout(1200)
    ok(not page.query_selector('.da-ng'), 'o parcelado não tem o botão (já tem combinado)')
    page.set_viewport_size({'width': 320, 'height': 700}); page.evaluate("GWdev.divida.fecha()"); page.wait_for_timeout(400)
    for i in ['a1', 'a4']:
        page.evaluate(f"GWdev.negociar.msg('{i}')"); page.wait_for_timeout(900)
        ok(page.evaluate("[...document.querySelectorAll('#sheetBody *')].every(e=>{const r=e.getBoundingClientRect();return r.width===0||r.right<=innerWidth+1})"), f'cabe em 320 ({i})')
    shot(page, 'mensagem-320')
    br.close()
print('\n'.join(errs) or 'sem erros no console'); print('tudo certo' if not fails and not errs else f'{len(fails)} falhas, {len(errs)} erros')
