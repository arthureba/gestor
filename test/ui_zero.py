# Dia Zero: saldo de R$ 3 e fatura atrasada. O teto vira zero, a página diz por quê (a causa real),
# o Dito pergunta do gasto livre que saiu e a resposta vale só pra aquela saída; quando cai dinheiro, o teto volta.
# Também confere: toque duplo travado, falha ao salvar com tentar de novo, aviso de troféu sem cobrir o Voltar.
# Rodar depois de ./test/run.sh. Fotos dos oito estados em /tmp/ui/z-0*.png.
import time, json, urllib.request
from playwright.sync_api import sync_playwright
B = 'http://127.0.0.1:8787'; M = 'http://127.0.0.1:8790'
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
FECHA = open(__file__.replace('ui_zero.py', 'ui.py')).read().split('FECHA = """')[1].split('"""')[0]
errs, fails = [], []
SEM_TROFEU = "document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.id='semtrofeu';s.textContent='#cqPop,#cqv,#t3{visibility:hidden!important}';document.head.appendChild(s)})"  # fotos sem o aviso de troféu (passageiro, dos dados de teste)
def ok(c, m):
    print(('  ok  ' if c else '  FAIL') + ' ' + m)
    if not c: fails.append(m)
def ate(p, expr, timeout=8000):
    t = time.time() + timeout / 1000
    while time.time() < t:
        if p.evaluate(expr): return True
        time.sleep(0.05)
    return False
def mock(path, body=None):
    req = urllib.request.Request(M + path, data=json.dumps(body).encode() if body is not None else None, method='POST' if body is not None else 'GET')
    return urllib.request.urlopen(req, timeout=5).read()
def api(tok, path, method, body):
    req = urllib.request.Request(B + path, data=json.dumps(body).encode(), method=method, headers={'authorization': 'Bearer ' + tok, 'content-type': 'application/json'})
    return json.loads(urllib.request.urlopen(req, timeout=5).read() or b'null')
def ctx_new(br, tok=None):
    c = br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, user_agent=UA, is_mobile=True, has_touch=True, locale='pt-BR', timezone_id='America/Sao_Paulo')
    c.add_init_script(FECHA);c.add_init_script("try{localStorage.setItem('gestor-cofre-depois','9999999999999')}catch(e){}");c.add_init_script(SEM_TROFEU)
    if tok: c.add_init_script("try{localStorage.setItem('gestor-token','%s');localStorage.setItem('fin-ob-later',String(Date.now()));sessionStorage.setItem('ds-aberto','1')}catch(e){}" % tok)
    return c
def watch(p):
    p.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    p.on('console', lambda m: m.type == 'error' and 'status of 4' not in m.text and 'status of 5' not in m.text and 'Failed to load resource' not in m.text and errs.append('console: ' + m.text))
def atualiza(p):
    p.evaluate("document.getElementById('dsAtualizar').click()"); time.sleep(0.4)
    ate(p, "GWdev.mov.puxa.state==='idle'&&GWdev.S.bank.status==='ok'&&GWdev.S.billsOk", 20000); time.sleep(0.6)
def sem_trofeu(p):  # o aviso de troféu (dados de teste) é passageiro: espera sair antes da foto
    for _ in range(3):
        ate(p, "(()=>{const v=document.getElementById('cqv'),t3=document.getElementById('t3');return !document.querySelector('#cqPop.on')&&!document.getElementById('vDitoF')&&!(typeof CQ!=='undefined'&&(CQ.busy||CQ.q.length))&&!(v&&!v.hidden)&&!(t3&&!t3.hidden)})()", 15000); time.sleep(0.7)
txt = lambda p, sel: p.evaluate("(document.querySelector(%r)||{}).innerText||''" % sel)
now = lambda: time.strftime('%Y-%m-%dT%H:%M:%S.000Z', time.gmtime())
# o rosto fica no centro do bloco de texto e inteiro dentro do cartão (sem cortar a touca)
FACE = """(sel)=>{const c=document.querySelector(sel);if(!c)return 'sem cartão';const f=c.querySelector('.vface'),b=f&&f.nextElementSibling,i=f&&f.querySelector('img');if(!f||!b||!i)return 'sem rosto';
 const rf=f.getBoundingClientRect(),rb=b.getBoundingClientRect(),rc=c.getBoundingClientRect(),cs=getComputedStyle(f),ci=getComputedStyle(i);
 const meio=Math.abs((rf.top+rf.bottom)/2-(rb.top+rb.bottom)/2),dentro=rf.top>=rc.top-.5&&rf.bottom<=rc.bottom+.5&&rf.left>=rc.left-.5;
 const luz=cs.backgroundImage!=='none'||cs.boxShadow!=='none'||cs.filter!=='none'||ci.filter!=='none'||ci.boxShadow!=='none'||getComputedStyle(f,'::before').backgroundImage!=='none';
 return JSON.stringify({w:Math.round(rf.width),meio:+meio.toFixed(1),dentro,luz,toque:cs.pointerEvents})}"""

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    c = ctx_new(br); p = c.new_page(); watch(p)
    p.goto(B + '/?convite=k7q2mz'); p.wait_for_timeout(3200); p.click('#gwGo'); p.wait_for_timeout(300); p.click('#gwNewB'); p.wait_for_timeout(3500)
    tok = p.evaluate("localStorage.getItem('gestor-token')")
    p.evaluate("""(t)=>fetch('/api/bank/config',{method:'POST',headers:{authorization:'Bearer '+t,'content-type':'application/json'},body:JSON.stringify({clientId:'client-abc-123',clientSecret:'segredo-bom-123',itemId:'item-123'})})""", tok)
    c.close()
    api(tok, '/api/state', 'PATCH', {'patch': {'perfil': {'nome': 'Carla Teste', 'tom': 'lata'}}})
    mock('/_set?saldo=3&vence=5')

    # ---------- 01 · Início no Dia Zero ----------
    c = ctx_new(br, tok); p = c.new_page(); watch(p); p.goto(B + '/')
    ok(ate(p, "document.querySelector('.vw.today')&&/Lendo o banco|Aguardando o banco/.test(document.querySelector('.vw.today').innerText)||GWdev.S.bank.status==='ok'", 8000), 'enquanto carrega, o teto não é Dia Zero')
    ate(p, "GWdev.S.bank.status==='ok'&&GWdev.S.billsOk", 20000); p.wait_for_timeout(1200)
    card = txt(p, '.vw.today')
    ok('R$0,00' in card.replace('\xa0', '').replace(' ', '') and 'Dia Zero' in card, 'teto de hoje: R$ 0,00 e Dia Zero (' + card.replace('\n', ' | ') + ')')
    fat = txt(p, '.vw.due')
    ok('1.850,40' in fat.replace('\n', '') and 'Venceu há' in fat, 'fatura com centavos, sem arredondar: ' + fat.replace('\n', ' | '))
    bal = txt(p, '#vBankBox')
    ok('2.100,00' not in bal and '3.200,00' not in bal and 'Movimentações' in bal, 'o saldo tem um número só: ' + bal.replace('\n', ' | '))
    p.click('#vBankBox [data-vpage="saldo"]'); p.wait_for_timeout(900); mc = txt(p, '#sheet')
    ok('Cartão de crédito' in mc and 'Caixinhas' in mc and '3.200' in mc, 'cartão e caixinhas ficam em Minha conta: ' + mc.replace('\n', ' ')[:260])
    p.keyboard.press('Escape'); p.wait_for_timeout(700)
    ok(p.evaluate("getComputedStyle(document.querySelector('.vw.today')).backgroundImage==='none'&&getComputedStyle(document.querySelector('.vw.due')).backgroundImage==='none'"), 'cartões lisos, sem luz')
    ok(p.evaluate("getComputedStyle(document.body).backgroundImage==='none'&&!document.querySelector('.vglow')"), 'fundo liso, sem a luz roxa atrás da tela')
    ok(ate(p, "!!(GWdev.S.settings&&GWdev.S.settings.zero&&GWdev.S.settings.zero.on)", 6000), 'o Dia Zero fica guardado (pro Dito e pro aviso no celular)')
    dito = txt(p, '#vDito')
    ok('A fatura venceu.' in dito and 'Hoje, só o essencial.' in dito and 'Ver por quê' in dito, 'o Dito explica no Início, pela causa real: ' + dito.replace('\n', ' | '))
    ok(p.evaluate("document.querySelector('#vDito .vp-n').innerText==='Hoje, só o essencial.'&&document.querySelector('#vDito .vp-o').innerText==='A fatura venceu.'"), 'o essencial em destaque, a causa embaixo')
    f = json.loads(p.evaluate(FACE, '#vDito .vdito'))
    ok(f['w'] == 71 and f['meio'] <= 2 and f['dentro'] and not f['luz'] and f['toque'] == 'none', 'rosto de 71 no centro do texto, inteiro, sem luz e sem pegar toque: ' + json.dumps(f))
    ok(p.evaluate("!document.querySelector('#vDito .vdito-x')&&document.querySelector('#vDito .vdito').classList.contains('passo')"), 'o Dia Zero é o próximo passo: não tem X, só o botão')
    b = p.evaluate("(()=>{const b=document.querySelector('#vDito [data-dito-go]').getBoundingClientRect(),c=document.querySelector('#vDito .vdito').getBoundingClientRect();return [Math.round(b.height),Math.round(c.width-b.width)]})()")
    ok(b[0] >= 44 and b[1] <= 30, 'botão na largura do cartão, com toque de 44 ou mais: ' + str(b))
    sem_trofeu(p)
    p.screenshot(path='/tmp/ui/z-01-inicio.png')

    # ---------- 02 · Teto no Dia Zero ----------
    p.click('.vw.today'); p.wait_for_timeout(900)
    pg = txt(p, '#sheet')
    ok('Livre hoje' in pg and 'Dia Zero' in pg and 'Saldo em conta' in pg and 'Gasto livre hoje' in pg, 'Livre hoje em zero, Dia Zero e saldo separado do gasto livre')
    ok(not p.evaluate("!!document.querySelector('#sheet [data-vadj]')"), 'no Dia Zero o ajuste do limite some')
    ok('Hoje, só o essencial.' in pg and 'O saldo não cobre a fatura vencida.' in pg and 'Ver cálculo' in pg, 'a nota do Dito diz a causa')
    order = p.evaluate("(()=>{const t=document.getElementById('sheet').innerText;return [t.indexOf('Por que o teto zerou?'),t.indexOf('Prioridades de hoje'),t.indexOf('Por categoria')]})()")
    ok(-1 not in order and order == sorted(order), 'por que zerou vem antes das prioridades: ' + str(order))
    ok('Falta cobrir' in pg and '1.847,40' in pg and 'Venceu em' in pg and 'Sem entrada prevista' in pg and 'Anotar na Agenda' in pg, 'R$ 3,00 menos R$ 1.850,40 vencida, sem entrada: falta R$ 1.847,40')
    ok('Mercado, remédios' in pg and 'Delivery' in pg, 'prioridades de hoje (exemplos)')
    ok(p.evaluate("!!document.querySelector('#sheet #splitBtn')"), 'dividir entrada continua lá')
    f = json.loads(p.evaluate(FACE, '#sheet .vzn'))
    ok(f['w'] == 80 and f['meio'] <= 2 and f['dentro'] and not f['luz'], 'rosto de 80 na página do teto: ' + json.dumps(f))
    ok(p.evaluate("getComputedStyle(document.getElementById('sheet'),'::before').content==='none'"), 'a página também sem luz atrás')
    ok(p.evaluate("getComputedStyle(document.querySelector('#sheet .vgauge .vmoney')).color") == 'rgb(250, 249, 255)', 'o valor do mostrador fica branco (o coral é só do marcador e do selo)')
    sem_trofeu(p)
    p.screenshot(path='/tmp/ui/z-02-teto.png')
    # ver cálculo leva à explicação
    p.click('#sheet [data-vzcalc]'); p.wait_for_timeout(900)
    y = p.evaluate("(()=>{const h=document.querySelector('#vtMath'),n=document.querySelector('#sheet .vnav');return Math.round(h.getBoundingClientRect().top-n.getBoundingClientRect().bottom)})()")
    ok(-12 <= y <= 12, 'Ver cálculo rola até "Por que o teto zerou?" (%s px do título)' % y)
    # anotar na agenda abre a entrada (Receber) e volta pro mesmo lugar
    yy = p.evaluate("document.getElementById('sheet').scrollTop")
    p.click('#sheet [data-vagrec]'); p.wait_for_timeout(800)
    ok(p.evaluate("!!document.querySelector('#agForm')&&document.querySelector('#afKind').dataset.v==='receber'"), 'Anotar na Agenda abre uma entrada a receber')
    p.click('#sheet [data-vback]'); p.wait_for_timeout(900)
    ok(abs(p.evaluate("document.getElementById('sheet').scrollTop") - yy) <= 2 and 'Por que o teto zerou?' in txt(p, '#sheet'), 'Voltar volta pra mesma posição da página')
    # o aviso de troféu não cobre o Voltar
    p.evaluate("document.getElementById('semtrofeu').disabled=true")
    p.evaluate("(()=>{const e=document.getElementById('cqPop');e.innerHTML='<span class=\"cq-pt\"><small>Troféu desbloqueado</small><b>Teste</b></span><em>+5</em>';e.classList.add('on')})()"); p.wait_for_timeout(800)
    hit = p.evaluate("(()=>{const b=document.querySelector('#sheet .vnav [data-vback]').getBoundingClientRect();const e=document.elementFromPoint(b.left+b.width/2,b.top+b.height/2);return !!(e&&e.closest('[data-vback]'))})()")
    ok(hit, 'com o aviso de troféu na tela, o Voltar continua livre')
    p.evaluate("document.getElementById('cqPop').classList.remove('on')"); p.wait_for_timeout(600); p.evaluate("document.getElementById('semtrofeu').disabled=false")
    p.keyboard.press('Escape'); p.wait_for_timeout(700)

    # ---------- 03 · "Ver por quê" leva direto à explicação ----------
    p.evaluate("document.querySelector('#vDito [data-dito-go]').scrollIntoView({block:'center'})"); p.wait_for_timeout(200)
    p.click('#vDito [data-dito-go]'); p.wait_for_timeout(1000)
    y = p.evaluate("(()=>{const h=document.querySelector('#vtMath'),n=document.querySelector('#sheet .vnav');return Math.round(h.getBoundingClientRect().top-n.getBoundingClientRect().bottom)})()")
    ok(-12 <= y <= 12, 'Ver por quê abre a página já na explicação (%s px do título)' % y)
    sem_trofeu(p)
    p.screenshot(path='/tmp/ui/z-03-teto-porque.png')
    p.keyboard.press('Escape'); p.wait_for_timeout(700)
    p.evaluate("window.scrollTo(0,0);document.scrollingElement.scrollTop=0"); p.wait_for_timeout(200)

    # ---------- 04 · gastou no Dia Zero: a pergunta ----------
    mock('/_add', {'id': 't-z-aluguel', 'accountId': 'acc-bank', 'type': 'DEBIT', 'amount': 300, 'description': 'Transferência enviada', 'paymentData': {'receiver': {'name': 'Dono do Ap'}}, 'date': now(), 'category': 'Transfers'})
    mock('/_add', {'id': 't-z-ifood01', 'accountId': 'acc-cc', 'type': 'DEBIT', 'amount': 32.9, 'description': 'IFD*LANCHONETE DA ESQUINA', 'date': now(), 'category': 'Food delivery'})
    mock('/_add', {'id': 't-z-mercado', 'accountId': 'acc-bank', 'type': 'DEBIT', 'amount': 87, 'description': 'SUPERMERCADO DIA', 'date': now(), 'category': 'Groceries'})
    atualiza(p)
    pend = p.evaluate("GWdev.dito.zero.pend()")
    ok(len(pend) == 2 and not any('SUPERMERC' in x['d'] for x in pend), 'mercado não entra na pergunta: ' + json.dumps([x['d'] for x in pend], ensure_ascii=False))
    ok(ate(p, "/Era essencial\\?/.test(document.getElementById('vDito').innerText)", 5000), 'o Dito pergunta')
    dito = txt(p, '#vDito')
    ok('300,00' in dito and 'pra Dono do Ap' in dito and 'Era essencial?' in dito, 'valor e destinatário de verdade, numa frase: ' + dito.replace('\n', ' | '))
    btns = p.evaluate("[...document.querySelectorAll('#vDito .vdito-a')].map(b=>[b.innerText,b.classList.contains('on'),b.disabled,Math.round(b.getBoundingClientRect().height),Math.round(b.getBoundingClientRect().width)])")
    ok([b[0] for b in btns] == ['Era essencial', 'Não precisava'] and not any(b[1] or b[2] for b in btns), 'duas respostas, nenhuma marcada: ' + str(btns))
    ok(all(b[3] >= 44 for b in btns) and abs(btns[0][4] - btns[1][4]) <= 1, 'respostas de mesmo peso, com toque de 44 ou mais')
    row = p.evaluate("(()=>{const q=document.querySelector('#vDito .vdito-q').getBoundingClientRect(),c=document.querySelector('#vDito .vdito').getBoundingClientRect(),f=document.querySelector('#vDito .vface').getBoundingClientRect();return [Math.round(q.width),Math.round(c.width),q.top>=f.bottom-1]})()")
    ok(row[0] >= row[1] - 30 and row[2], 'respostas na largura do cartão, embaixo do rosto: ' + str(row))
    ok(p.evaluate("document.querySelector('#vDito .vface').dataset.expression") == '02-escuta', 'cara de quem escuta na pergunta')
    sem_trofeu(p)
    p.screenshot(path='/tmp/ui/z-04-pergunta.png')

    # falha ao salvar: a pergunta fica, dá pra tentar de novo
    patches = []
    p.on('request', lambda r: r.method == 'PATCH' and r.url.endswith('/api/state') and 'zeroResp' in (r.post_data or '') and patches.append(r.post_data))
    falha = {'n': 1}
    def rota(route):
        if route.request.method == 'PATCH' and 'zeroResp' in (route.request.post_data or '') and falha['n'] > 0:
            falha['n'] -= 1; route.abort('failed')
        else: route.continue_()
    p.route('**/api/state', rota)
    p.click('#vDito [data-zr="ess"]')
    ok(ate(p, "/Não deu pra salvar/.test(document.getElementById('vDito').innerText)", 6000), 'falhou: avisa no cartão')
    dito = txt(p, '#vDito')
    ok('Dono do Ap' in dito and 'Era essencial?' in dito and p.evaluate("[...document.querySelectorAll('#vDito .vdito-a')].every(b=>!b.disabled)"), 'a pergunta continua, com os botões de volta')
    # tentar de novo, com dois toques seguidos: grava uma vez só
    n0 = len(patches)
    p.evaluate("(()=>{const b=document.querySelector('#vDito [data-zr=\"ess\"]');b.click();b.click();b.click()})()")
    ok(p.evaluate("(()=>{const q=[...document.querySelectorAll('#vDito .vdito-a')];return q.length===0||q.every(b=>b.disabled)})()"), 'durante a gravação, os botões travam')
    ok(ate(p, "/Ficou fora do teto\\./.test(document.getElementById('vDito').innerText)", 6000), 'depois de gravar, o mesmo cartão responde')
    p.wait_for_timeout(300)
    ok(len(patches) - n0 == 1, 'três toques seguidos: uma gravação só (%d)' % (len(patches) - n0))
    p.unroute('**/api/state')

    # ---------- 05 · "Era essencial" ----------
    dito = txt(p, '#vDito')
    ok('Ficou fora do teto.' in dito and 'Não vou perguntar de novo sobre essa saída.' in dito, 'resposta do essencial: ' + dito.replace('\n', ' | '))
    ok(p.evaluate("document.querySelector('#vDito .vface').dataset.expression") == '09-piscada' and p.evaluate("!document.querySelector('#vDito .vdito-q')"), 'troca a cara e tira as respostas')
    p.screenshot(path='/tmp/ui/z-05-resposta.png')
    tipo = p.evaluate("(()=>{const t=GWdev.S.tx.find(x=>(x.transaction_id||x.id)==='t-z-aluguel');return [VIO.gastoTipo(t),!!t]})()")
    ok(tipo == ['ess', True], 'a saída continua no extrato e fica fora do teto: ' + str(tipo))

    # ---------- 06 · "Não precisava" ----------
    ok(ate(p, "/Lanchonete/i.test(document.getElementById('vDito').innerText)", 7000), 'depois de ler, vem a próxima pergunta')
    p.click('#vDito [data-zr="nao"]')
    ok(ate(p, "/Entrou no teto\\./.test(document.getElementById('vDito').innerText)", 6000), 'responde "Não precisava"')
    dito = txt(p, '#vDito')
    ok('Se der, deixa a próxima compra pra depois.' in dito and p.evaluate("document.querySelector('#vDito .vface').dataset.expression") == '06-direto', 'resposta e cara do "não precisava": ' + dito.replace('\n', ' | '))
    p.wait_for_timeout(500)
    p.screenshot(path='/tmp/ui/z-06-nao-precisava.png')
    st = p.evaluate("(()=>{const s=GWdev.S.settings||{};return [Object.keys(s.zeroResp||{}).length,'essenciais' in s]})()")
    ok(st == [2, False], 'respostas guardadas por saída, sem regra pro favorecido: ' + str(st))
    al = p.evaluate("(GWdev.S.alerts||[]).filter(a=>/lanchonete/i.test(a.desc||a.title||'')).map(a=>a.msg)")
    ok(any('gasto zero' in m for m in al), 'o aviso do app também fala do Dia Zero: ' + json.dumps(al, ensure_ascii=False))
    ok('R$0,00' in txt(p, '.vw.today').replace('\xa0', '').replace(' ', ''), 'continua zero depois dos gastos')
    # o tom escolhido vale: Pistola
    p.evaluate("GWdev.S.settings={...GWdev.S.settings,perfil:{...(GWdev.S.settings.perfil||{}),tom:'pistola'}}")
    r = p.evaluate("(GWdev.dito.recado()||{}).txt||''")
    ok(r.startswith('Hoje é zero, porra.') and 'A fatura venceu.' in r, 'no Pistola, a mesma causa no tom dele: ' + r)
    p.evaluate("GWdev.S.settings={...GWdev.S.settings,perfil:{...(GWdev.S.settings.perfil||{}),tom:'lata'}}")

    # ---------- 07 e 08 · caiu dinheiro: o teto volta ----------
    mock('/_set?saldo=5000&vence=-7')
    atualiza(p)
    p.wait_for_timeout(800)
    card = txt(p, '.vw.today')
    ok('Dia Zero' not in card and 'R$0,00' not in card.replace('\xa0', '').replace(' ', ''), 'com dinheiro na conta, o teto volta: ' + card.replace('\n', ' | '))
    ok(ate(p, "!!(GWdev.S.settings.zero&&GWdev.S.settings.zero.on===false&&GWdev.S.settings.zero.ate)", 6000), 'o fim do Dia Zero fica guardado')
    p.click('.vw.today'); p.wait_for_timeout(900)
    pg = txt(p, '#sheet')
    ok('Dinheiro de verdade' in pg and 'Sobra pra 30 dias' in pg and 'Média diária projetada' in pg and 'Vence em' in pg, 'a página mostra o dinheiro de verdade, a sobra e a média')
    ok(p.evaluate("!!document.querySelector('#sheet [data-vadj]')") and 'Ajustar limite de hoje' in pg, 'com dinheiro, o ajuste volta')
    vals = p.evaluate("(()=>{const t=VIO.teto(),g=t.g;return {livre:+t.livre.toFixed(2),hoje:+t.hoje.toFixed(2),disp:+t.disp.toFixed(2),media:+g.porDia.toFixed(2),sobra:+g.livre.toFixed(2)}})()")
    print('       valores:', vals)
    ok(vals['media'] != vals['livre'] and vals['disp'] != vals['livre'], 'livre hoje, gasto hoje, disponível no mês e média são campos diferentes')
    pin = p.evaluate("!!document.querySelector('#sheet .vgauge .pin')&&!document.querySelector('#sheet .vgauge.c')")
    ok(pin and any(w in pg for w in ('No ritmo', 'Acima do ritmo', 'Passou do teto')), 'mostrador com o marcador no ponto de hoje e o estado por escrito')
    wk = p.evaluate("[...document.querySelectorAll('#sheet .vseven button')].map(b=>b.getAttribute('aria-label'))")
    ok(len(wk) == 7 and all(('teto' in w or 'sem gasto' in w) for w in wk), 'semana: o estado de cada dia também por escrito: ' + wk[-1])
    sem_trofeu(p)
    p.screenshot(path='/tmp/ui/z-07-teto-normal.png')
    p.click('#sheet [data-vzcalc]') if p.evaluate("!!document.querySelector('#sheet [data-vzcalc]')") else p.evaluate("VIO.tetoVai(false)")
    p.wait_for_timeout(900)
    p.screenshot(path='/tmp/ui/z-08-teto-normal-dinheiro.png')
    fim = p.evaluate("(()=>{const s=document.getElementById('sheet');s.scrollTop=s.scrollHeight;const w=[...s.querySelectorAll('.vseven button')].pop().getBoundingClientRect(),b=s.querySelector('.vbottom .vbtn').getBoundingClientRect();return Math.round(b.top-w.bottom)})()")
    ok(fim >= 0, 'no fim da rolagem, a semana fica inteira acima do botão fixo (%s px)' % fim)
    # valores ocultos: nada de valor na página, nem nos rótulos
    p.evaluate("document.querySelector('#sheet .vnav .eye')&&document.querySelector('#sheet .vnav .eye').click()"); p.wait_for_timeout(700)
    hid = p.evaluate("(()=>{const s=document.getElementById('sheet');const t=s.innerText+' '+[...s.querySelectorAll('[aria-label]')].map(e=>e.getAttribute('aria-label')).join(' ');return [/\\d+,\\d\\d/.test(t),!!s.querySelector('.vgauge .pin')]})()")
    ok(hid == [False, False], 'com valores ocultos: nenhum valor no texto, nos rótulos nem no marcador: ' + str(hid))
    p.evaluate("document.querySelector('#sheet .vnav .eye').click()"); p.wait_for_timeout(500)
    p.keyboard.press('Escape'); p.wait_for_timeout(600)

    # outra saída pro mesmo favorecido continua sendo perguntada (a resposta não virou regra)
    mock('/_set?saldo=3&vence=5')
    mock('/_add', {'id': 't-z-aluguel2', 'accountId': 'acc-bank', 'type': 'DEBIT', 'amount': 50, 'description': 'Transferência enviada', 'paymentData': {'receiver': {'name': 'Dono do Ap'}}, 'date': now(), 'category': 'Transfers'})
    atualiza(p)
    ok(ate(p, "GWdev.dito.zero.pend().some(x=>x.id==='t-z-aluguel2')", 8000), 'nova saída pro mesmo favorecido: o Dito pergunta de novo')
    c.close(); br.close()
print('\n'.join(errs) or 'sem erros no console'); print('tudo certo' if not fails and not errs else '%d falhas, %d erros' % (len(fails), len(errs)))
