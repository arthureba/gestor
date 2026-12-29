# A casa: o Início enxuto com um próximo passo só (e as variações dele), a aba Sonhos com o Dito, a página de um sonho, o
# score dentro de Dívidas, o voltar do Android e a tela em larguras de celular, tablet e computador. Dados inventados. Rodar depois de ./test/run.sh.
# Fotos em /tmp/ui/ca-*.png.
import json, os, re, time, datetime, urllib.request
from zoneinfo import ZoneInfo
from playwright.sync_api import sync_playwright
B, M = 'http://127.0.0.1:8787', 'http://127.0.0.1:8790'
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
AND = 'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36'
MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36'
FECHA = open(__file__.replace('ui_casa.py', 'ui.py')).read().split('FECHA = """')[1].split('"""')[0]
SEM_TROFEU = "document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='#cqPop,#cqv,#t3,.toast{display:none!important}';document.head.appendChild(s)})"
errs, fails, n = [], [], [0]
hoje = datetime.datetime.now(ZoneInfo('America/Sao_Paulo')).date()
iso = lambda k=0: (hoje + datetime.timedelta(days=k)).isoformat()
def ym(k):
    m = hoje.month - 1 + k; return '%04d-%02d' % (hoje.year + m // 12, m % 12 + 1)
def ok(c, m):
    print(('  ok  ' if c else '  FAIL') + ' ' + m)
    if not c: fails.append(m)
def ate(p, expr, timeout=12000):
    t = time.time() + timeout / 1000
    while time.time() < t:
        try:
            if p.evaluate(expr): return True
        except Exception: pass
        p.wait_for_timeout(120)
    return False
def mock(path, body=None):
    urllib.request.urlopen(urllib.request.Request(M + path, data=json.dumps(body).encode() if body is not None else None, method='POST' if body is not None else 'GET'), timeout=5).read()
def api(tok, path, method='GET', body=None):
    r = urllib.request.Request(B + path, data=json.dumps(body).encode() if body is not None else None, method=method, headers={'authorization': 'Bearer ' + tok, 'content-type': 'application/json'})
    return json.loads(urllib.request.urlopen(r, timeout=8).read() or b'null')
def doc(tok, col, id, data): api(tok, f'/api/doc/{col}/{id}', 'PUT', {'data': data})
def ctx_new(br, tok=None, ua=UA, w=390, h=844, mobile=True, app=True):
    c = br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2 if w < 700 else 1, user_agent=ua, is_mobile=mobile, has_touch=mobile, locale='pt-BR', timezone_id='America/Sao_Paulo')
    c.add_init_script(FECHA); c.add_init_script(SEM_TROFEU); c.add_init_script("try{localStorage.setItem('gestor-cofre-depois','9999999999999')}catch(e){}")
    if app: c.add_init_script("try{Object.defineProperty(Navigator.prototype,'standalone',{get:()=>true,configurable:true})}catch(e){}")
    if tok: c.add_init_script("try{localStorage.setItem('gestor-token','%s');localStorage.setItem('fin-ob-later',String(Date.now()));sessionStorage.setItem('ds-aberto','1')}catch(e){}" % tok)
    p = c.new_page(); p.set_default_timeout(9000)
    p.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    p.on('console', lambda m: m.type == 'error' and 'status of 4' not in m.text and 'status of 5' not in m.text and 'Failed to load resource' not in m.text and errs.append('console: ' + m.text))
    return c, p
def entra(p, convite):
    p.goto(B + '/?convite=' + convite); p.wait_for_timeout(1500)
    if p.is_visible('#gwGo'): p.click('#gwGo'); p.wait_for_timeout(300)
    p.click('#gwNewB'); p.wait_for_timeout(3500); return p.evaluate("localStorage.getItem('gestor-token')")
def abre(p, hash=''):
    p.goto(B + '/' + hash); ate(p, "GWdev.S.bank.status==='ok'&&GWdev.S.txOk&&GWdev.S.loaded.debts&&GWdev.S.loaded.dreams", 20000); p.wait_for_timeout(1500)
def aba(p, t): p.evaluate("t=>{location.hash='#'+t}", t); p.wait_for_timeout(900)
def fecha(p):
    for _ in range(5):
        if not p.evaluate("document.getElementById('sheet').classList.contains('on')"): break
        p.keyboard.press('Escape'); p.wait_for_timeout(450)
def txt(p, s): return p.evaluate("s=>((document.querySelector(s)||{}).innerText||'').replace(/\\s+/g,' ').trim()", s)
def tit(p): return p.evaluate("(()=>{const s=document.getElementById('sheet');return s.classList.contains('on')?((s.querySelector('.vnav strong')||{}).textContent||'?'):''})()")
def foto(p, nome): n[0] += 1; p.screenshot(path=f'/tmp/ui/ca-{n[0]:02d}-{nome}.png')
def tom(p, t): p.evaluate("t=>{const s=GWdev.S.settings;s.perfil={...(s.perfil||{}),tom:t}}", t)
passo = lambda p, sem=False: p.evaluate("s=>{const r=GWdev.casa.passo(s);return r&&{txt:r.txt||'',urg:!!r.urg,ask:!!r.ask,at:r.at||'',cta:r.cta||''}}", sem)
CABE = """()=>{const W=innerWidth,r=[],v=document.querySelector('.view.on')||document.body,dentro=(document.getElementById('sheet').classList.contains('on')?document.getElementById('sheet'):v);
 for(const e of dentro.querySelectorAll('*')){const b=e.getBoundingClientRect();if(!b.width||!b.height)continue;const c=getComputedStyle(e);if(c.visibility==='hidden'||e.closest('.vrail,.vchips,.vweek,[data-rola],.vdtrack,.vdrail,svg'))continue;
  let a=e.parentElement,rola=false;while(a&&a!==document.body){const s=getComputedStyle(a);if(/auto|scroll|hidden|clip/.test(s.overflowX)&&a!==dentro){rola=true;break}a=a.parentElement}
  if(!rola&&(b.right>W+1||b.left<-1))r.push((e.id||e.className||e.tagName)+' '+Math.round(b.left)+'..'+Math.round(b.right))}
 return {lado:Math.max(0,document.scrollingElement.scrollWidth-W),r:r.slice(0,4)}}"""

os.makedirs('/tmp/ui', exist_ok=True)
from PIL import Image as _I; _I.new('RGB', (1200, 1500), (214, 120, 96)).save('/tmp/ui/ca-foto.png')
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    # ---------- conta nova, sem nada ----------
    c, p = ctx_new(br); tok = entra(p, 'k7q2mz'); api(tok, '/api/state', 'PATCH', {'patch': {'perfil': {'nome': 'Bia', 'tom': 'lata', 'renda': 4000}}}); c.close()
    print('— conta nova, ainda vazia')
    c, p = ctx_new(br, tok); p.goto(B + '/'); ate(p, "GWdev.S.loaded.debts&&GWdev.S.loaded.dreams&&GWdev.S.loaded.agenda"); p.wait_for_timeout(2500)
    ok(p.evaluate("[...document.querySelectorAll('.vdock nav a')].map(a=>a.innerText.trim())") == ['Início', 'Agenda', 'Dívidas', 'Sonhos'], 'quatro abas: Início, Agenda, Dívidas e Sonhos')
    ok('Seu primeiro sonho' in txt(p, '#vSonhoI'), 'no Início, o convite pro primeiro sonho'); foto(p, 'vazio-inicio')
    ok('Conecte o banco, mande o extrato ou conte o saldo' in txt(p, '#vBankBox') and 'Começar' in txt(p, '#vBankBox') and txt(p, '#vDuo').count('—') == 2, 'o saldo vira o convite pra começar, sem número inventado')
    ok('Me conta a próxima conta que vence.' in txt(p, '#vDito') and 'Anotar uma conta' in txt(p, '#vDito') and p.evaluate("document.querySelector('#vDito .vface').dataset.expression") == '04-ideia', 'o próximo passo é anotar a primeira conta')
    alt = p.evaluate("document.scrollingElement.scrollHeight"); ok(alt <= 844, f'a conta nova cabe numa tela só ({alt} de 844)')
    p.click('.vbank .vb-all'); p.wait_for_timeout(900); t = txt(p, '#sheetBody'); ok('extrato' in t.lower() and 'saldo' in t.lower(), 'Começar abre os três caminhos: ' + tit(p)); fecha(p)
    api(tok, '/api/state', 'PATCH', {'patch': {'saldoManual': {'v': 900, 'at': int(time.time() * 1000)}}}); p.reload(); ate(p, "GWdev.S.bank.status==='ok'&&GWdev.S.loaded.dreams"); p.wait_for_timeout(2500); t = txt(p, '#vBankBox')
    ok('Saldo que você contou' in t and 'Você contou agora' in t and 'Sem banco conectado' in t and 'Conectar ou mandar extrato' in t, 'saldo contado: diz de onde veio, sem fingir banco: ' + t); foto(p, 'contado')
    alt = p.evaluate("document.scrollingElement.scrollHeight"); ok(alt <= 844, f'com o saldo contado também ({alt} de 844)')
    p.click('.vbank .vb-sel'); p.wait_for_timeout(900); a1 = tit(p); fecha(p); p.click('.vbank .vb-liga button'); p.wait_for_timeout(900); a2 = tit(p); fecha(p); ok(a1 == 'Saldo de hoje' and a2 not in ('', a1), f'Atualizar e Conectar são dois botões: {a1} e {a2}')
    api(tok, '/api/state', 'PATCH', {'patch': {'saldoManual': None}})
    aba(p, 'sonhos'); t = txt(p, '#vSonhos'); ok('O que você quer realizar?' in t and 'Pôr meu primeiro sonho' in t and '%' not in t and 'R$' not in t, 'Sonhos vazia explica e convida, sem meta de mentira: ' + t[:90]); foto(p, 'vazio-sonhos')
    p.click('#vSonhos [data-dnew]'); p.wait_for_timeout(900); ok(tit(p) != '', 'o botão abre o formulário do sonho'); fecha(p); c.close()

    # ---------- conta cheia ----------
    api(tok, '/api/bank/config', 'POST', {'clientId': 'client-abc-123', 'clientSecret': 'segredo-bom-123', 'itemId': 'item-123'})
    mock('/_set?saldo=6000&vence=-7')
    doc(tok, 'debts', 'luz', {'name': 'Conta de luz', 'total': 236, 'paid': 0, 'status': 'aberta', 'familia': 'contas', 'nivel': 1, 'priority': 1, 'urgent': True, 'nextDue': iso(-9), 'forma': 'parcelas', 'parcN': 1, 'parcV': 236, 'createdAt': 1766000000001})
    doc(tok, 'debts', 'loja', {'name': 'Carnê da loja', 'total': 1140, 'paid': 380, 'status': 'aberta', 'familia': 'carne', 'nivel': 3, 'priority': 2, 'forma': 'parcelas', 'parcN': 8, 'parcV': 95, 'nextDue': iso(20), 'juros': 7.5, 'createdAt': 1766000000002})
    doc(tok, 'dreams', 'praia', {'name': 'Férias na praia', 'cost': 6000, 'saved': 1500, 'when': ym(10), 'target': ym(10), 'createdAt': 1766000000003})
    doc(tok, 'dreams', 'curso', {'name': 'Curso de inglês', 'cost': 2400, 'saved': 240, 'when': ym(14), 'target': ym(14), 'createdAt': 1766000000004})
    api(tok, '/api/state', 'PATCH', {'patch': {'score': [{'v': 431, 'em': iso(-50), 'at': 1766000000005}, {'v': 503, 'em': iso(-3), 'at': 1766000000006}]}})
    c, p = ctx_new(br, tok); abre(p)
    p.evaluate("(()=>{for(const a of GWdev.S.alerts)a.read=true;GWdev.dito.home()})()"); p.wait_for_timeout(900)

    print('— o Início')
    foto(p, 'inicio')
    alt = p.evaluate("document.scrollingElement.scrollHeight"); ok(alt <= 844, f'o Início cabe numa tela só ({alt} de 844)')
    v = p.evaluate("(()=>{const t=document.querySelector('#v-inicio').innerText.replace(/\\s+/g,'');return (t.match(/R\\$/g)||[]).length})()"); ok(v <= 5, f'no máximo 5 valores em dinheiro na tela: {v}')
    tq = p.evaluate("[...document.querySelectorAll('#v-inicio button,#v-inicio a')].filter(e=>e.offsetParent).length"); ok(tq <= 12, f'no máximo 12 lugares pra tocar: {tq}')
    ok(not p.evaluate("['#vTx','#vNext','#vDreams','#vCq','#trustBtn'].some(s=>{const e=document.querySelector('#v-inicio '+s);return e&&e.innerText.trim()})"), 'movimentações, próximos dias, quadro e conquistas saíram do Início')
    ok(p.evaluate("[...document.querySelectorAll('#v-inicio button,#v-inicio a')].filter(e=>e.offsetParent).every(e=>{const b=e.getBoundingClientRect();return Math.max(b.height,e.classList.contains('vfplaca')?46:0)>=40||e.closest('.vbank')})"), 'todo toque do Início tem altura de dedo')
    p.click('.vbank .vb-all', position={'x': 60, 'y': 90}); p.wait_for_timeout(900); ok(tit(p) == 'Movimentações', 'tocar no saldo abre as movimentações: ' + tit(p)); fecha(p)
    p.click('.vbank .vb-sel'); p.wait_for_timeout(900); ok(tit(p) == 'Minha conta', 'tocar no nome do banco abre a conta: ' + tit(p)); fecha(p)
    p.click('#vSonhoI .vsi'); p.wait_for_timeout(900); ok(tit(p) == 'Meu sonho' and 'Férias na praia' in txt(p, '#sheetBody'), 'o sonho do Início abre a página dele'); fecha(p)
    aba(p, 'agenda'); ok('Próximos dias' in txt(p, '#v-agenda'), 'os próximos dias ficam na Agenda'); aba(p, 'inicio')

    print('— um próximo passo só, na ordem certa')
    r = passo(p); ok(re.match(r'Conta de luz · R\$\s236,00\. Venceu ', r['txt']) and 'Paga essa antes de tudo.' in r['txt'] and r['urg'] and r['cta'] == 'Ver o pagamento', 'conta de casa atrasada vem primeiro: ' + r['txt'])
    ok(p.evaluate("document.querySelectorAll('#v-inicio .vdito').length") == 1 and 'Próximo passo' in p.evaluate("document.querySelector('#vDito').textContent"), 'um cartão só, com o nome "Próximo passo"')
    p.click('#vDito .vdito-a'); p.wait_for_timeout(900); ok(tit(p) != '' and 'luz' in txt(p, '#sheetBody').lower(), 'o botão abre o pagamento dela: ' + tit(p)); fecha(p)
    # dinheiro que caiu passa na frente, até do Dia Zero: é ele que resolve
    mock('/_add', {'id': 'casa-caiu-1', 'accountId': 'acc-bank', 'type': 'CREDIT', 'amount': 1200, 'description': 'Transferência recebida', 'paymentData': {'payer': {'name': 'Cliente Novo'}}, 'date': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%S.000Z'), 'category': 'Transfers'})
    p.evaluate("document.getElementById('dsAtualizar').click()"); ate(p, "/1\\.200/.test(document.getElementById('vDito').innerText)", 20000); p.wait_for_timeout(600)
    ok('1.200' in txt(p, '#vDito') and 'Dividir agora' in txt(p, '#vDito'), 'caiu dinheiro: o passo vira dividir, assim que o aviso chega: ' + txt(p, '#vDito'))
    p.click('#vDito .vdito-a'); p.wait_for_timeout(1000); ok('Conta de luz' in txt(p, '#sheetBody'), 'dividir abre com o valor e a conta atrasada: ' + tit(p)); fecha(p); p.wait_for_timeout(500)
    ok(txt(p, '#vDito').find('Conta de luz') >= 0, 'depois de aberto, o passo volta pra conta atrasada')
    for t, pal in (('firme', 'Essa vem antes de tudo.'), ('calmo', 'Uma de cada vez'), ('pistola', 'porra')):
        tom(p, t); r = passo(p); ok(pal in r['txt'], f'no tom {t}: ' + r['txt'])
    tom(p, 'lata')
    teste = lambda dias, nome='Conta de luz': p.evaluate("([i,d])=>{const x=GWdev.S.debts.find(x=>x.id===i);x.nextDue=d}", ['luz', iso(dias)])
    teste(0); r = passo(p); ok('Vence hoje' in r['txt'] and r['urg'], 'vence hoje: ' + r['txt'])
    teste(1); r = passo(p); ok('Vence amanhã' in r['txt'] and 'Deixa separado hoje.' in r['txt'], 'vence amanhã: ' + r['txt'])
    teste(12); r = passo(p, True); ok(any(x in r['txt'] for x in ('Nada vencendo agora.', 'Nada vence amanhã.')) and not r['urg'], 'sem urgência, o próximo pagamento (ou, à noite, o fim do dia): ' + r['txt']); calma = not r['urg']
    ok(r['cta'] != '', 'sempre tem um botão: ' + r['cta'])

    print('— um assunto por vez')
    lugar = "['vDito','vAvs','vCui','vOpi','vFund'].filter(i=>{const e=document.getElementById(i);return e&&!e.hidden&&e.firstElementChild})"
    p.evaluate("localStorage.setItem('desatou-avisos-teste','1')"); p.evaluate("GWdev.avisos.poe(false)"); p.evaluate("GWdev.dito.home()"); p.wait_for_timeout(900)
    vis = p.evaluate(lugar); ok(not calma or vis == ['vAvs'], 'sem nada urgente, o pedido de avisos entra no lugar do passo: ' + str(vis)); foto(p, 'pedido-no-lugar')
    teste(-9); p.evaluate("GWdev.dito.home()"); p.wait_for_timeout(700)
    vis = p.evaluate(lugar); y = p.evaluate("['vDito','vSonhoI','vAvs'].map(i=>Math.round(document.getElementById(i).getBoundingClientRect().top))")
    ok(vis == ['vDito', 'vAvs'] and y == sorted(y), 'com conta atrasada, o passo fica e o pedido desce pra baixo do sonho: ' + str(y)); foto(p, 'pedido-embaixo')
    ok(p.evaluate("[...document.querySelectorAll('#vAvs .vfaixa,#vAvs .vdito')].map(e=>!!e.offsetParent)") == [False, True] and p.evaluate("document.scrollingElement.scrollHeight") <= 844, 'embaixo do sonho o pedido é uma faixa, e a tela continua inteira')
    p.click('#vAvs .vfaixa-b'); p.wait_for_timeout(600); t = p.evaluate("(()=>{const d=document.querySelector('dialog.vfolha');return d&&d.open?d.innerText.replace(/\\s+/g,' '):''})()"); foto(p, 'folha')
    ok('mesmo com o app fechado' in t and 'Ligar os avisos' in t, 'a faixa abre a explicação inteira numa folha: ' + t)
    p.click('dialog.vfolha [data-vfolhax]'); p.wait_for_timeout(500); ok(not p.evaluate("document.querySelector('dialog.vfolha').open") and p.evaluate("document.activeElement.className") == 'vfaixa-b' and p.is_visible('#vAvs .vfaixa'), 'o X da folha volta pra faixa')
    p.click('#vAvs .vfaixa-b'); p.wait_for_timeout(400); p.keyboard.press('Escape'); p.wait_for_timeout(400); ok(not p.evaluate("document.querySelector('dialog.vfolha').open"), 'e o Esc (ou o voltar do Android) também')
    p.click('#vAvs .vfaixa .vdito-x'); p.wait_for_timeout(500); ok(p.evaluate(lugar) == ['vDito'] and not p.evaluate("document.getElementById('v-inicio').classList.contains('vfino')") and p.evaluate("+localStorage.getItem('desatou-avisos-depois')>Date.now()+6*864e5"), 'o X da faixa dispensa por uma semana, e os espaços voltam')
    p.evaluate("localStorage.removeItem('desatou-avisos-depois');GWdev.avisos.poe(true)"); p.wait_for_timeout(400)

    print('— o score, dentro de Dívidas')
    aba(p, 'dividas'); t = txt(p, '#vDsc'); ok('503' in t and 'Seu score' in t and '+72' in t, 'o cartão do score em Dívidas: ' + t); foto(p, 'dividas')
    p.click('#vDsc .da-l'); p.wait_for_timeout(1000)
    ok(p.evaluate("document.body.dataset.tab") == 'nome' and txt(p, '#vTopN strong') == 'Score' and p.evaluate("document.querySelector('.vdock nav a.on').dataset.t") == 'dividas', 'abre a tela do score, com o menu em Dívidas')
    p.click('#vTopN a.vr'); p.wait_for_timeout(800); ok(p.evaluate("document.body.dataset.tab") == 'dividas', 'o voltar leva pra Dívidas')
    aba(p, 'inicio'); p.click('[data-vprofile]'); p.wait_for_timeout(900); ok('Seu score' in txt(p, '#sheetBody'), 'e o score também está em Meu perfil'); fecha(p)

    print('— a aba Sonhos')
    aba(p, 'sonhos'); p.wait_for_timeout(1200); foto(p, 'sonhos'); t = txt(p, '#vSonhos')
    ok(p.evaluate("document.querySelector('.vsh .nm').textContent") == 'Férias na praia' and '1.500' in t and '25%' in t, 'o primeiro sonho, grande, com quanto falta')
    ok('O que tá te afastando desse sonho? Posso te ajudar.' in t and p.evaluate("[...document.querySelectorAll('.vsp-o button')].map(b=>b.innerText.trim())") == ['As dívidas', 'Falta dinheiro', 'Um hábito', 'O prazo'], 'o Dito pergunta, com quatro respostas')
    ok('Curso de inglês' in t and 'Novo sonho' in t, 'os outros sonhos e o botão de pôr mais um')
    ate(p, "!!document.querySelector('#vSonhos .vcam')||!(GWdev.sonhos.roteiro()||{}).G", 9000); rt = p.evaluate("GWdev.sonhos.roteiro()"); tem = p.evaluate("!!document.querySelector('#vSonhos .vcam')")
    ok(tem == bool(rt and rt['G'] > 0 and not rt['lendo']), 'o caminho aparece quando o roteiro tem conta pra mostrar: ' + json.dumps(rt))
    pediu = []; p.on('request', lambda q: q.method in ('POST', 'PUT', 'PATCH') and '/api/' in q.url and 'sinal' not in q.url and 'uso' not in q.url and pediu.append(q.method + ' ' + q.url.split('/api/')[1]))
    for k, titulo in (('dividas', 'Primeiro a gente desata'), ('sobra', 'Bora achar esse dinheiro'), ('prazo', 'Dá pra mexer na data')):
        p.click(f'.vsp-o [data-safasta={k}]'); p.wait_for_timeout(1000); t = txt(p, '#sheetBody'); ok(tit(p) == 'Conta pro Dito' and titulo in t, f'{k}: ' + t[:120]); foto(p, 'resposta-' + k); fecha(p)
    p.click('.vsp-o [data-safasta=habito]'); p.wait_for_timeout(1000); t = txt(p, '#sheetBody'); ok('aparelho' in t or 'celular' in t, 'um hábito: abre o cuidado, que fica só no aparelho: ' + tit(p)); foto(p, 'resposta-habito'); fecha(p)
    ok(not pediu, 'responder não guarda nem manda nada: ' + str(pediu))
    p.click('.vsp-o [data-safasta=prazo]'); p.wait_for_timeout(900); alvo = p.evaluate("(()=>{const b=[...document.querySelectorAll('input[name=vafPrazo]')].pop();b.click();return b.value})()"); p.wait_for_timeout(500)
    ok(p.evaluate("[...document.querySelectorAll('input[name=vafPrazo]:checked')].length") == 1, 'uma data marcada por vez')
    p.click('[data-sprazogo]'); ok(ate(p, f"GWdev.S.dreams.find(d=>d.id==='praia').target==='{alvo}'", 6000), 'a data nova fica guardada: ' + alvo); p.wait_for_timeout(700)
    ok(alvo[:4] in txt(p, '.vsh') and p.evaluate("GWdev.S.dreams.find(d=>d.id==='praia').saved") == 1500, 'e aparece no cartão, sem mexer no que já guardou')
    print('— a página de um sonho')
    p.click('.vso[data-dream=curso]'); p.wait_for_timeout(1200); t = txt(p, '#sheetBody'); foto(p, 'sonho')
    ok(tit(p) == 'Meu sonho' and 'Curso de inglês' in t and re.search(r'R\$ 2\.400,00 R\$ 240,00 guardados · faltam R\$ 2\.160,00', t) and '/mês' in t and 'até ' + p.evaluate("(()=>{const d=GWdev.S.dreams.find(d=>d.id==='curso').target.split('-');return ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'][d[1]-1]+'/'+d[0]})()") in t, 'quanto custa, quanto tem, quanto falta e quanto por mês: ' + t[:230])
    ok('Ver cálculo' in t and 'inflação' not in t, 'a conta inteira fica recolhida'); p.click('.vsd-c summary'); p.wait_for_timeout(700); t = txt(p, '#sheetBody'); ok('Ocultar cálculo' in t and 'inflação de uns 5% ao ano' in t and 'uns 10% ao ano' in t, 'e abre no lugar'); p.click('.vsd-c summary'); p.wait_for_timeout(500)
    p.fill('#dsIn', '0'); p.click('#dsForm button'); p.wait_for_timeout(500); ok(p.evaluate("GWdev.S.dreams.find(d=>d.id==='curso').saved") == 240, 'zero não guarda')
    p.fill('#dsIn', '1.060,50'); p.evaluate("(()=>{const b=document.querySelector('#dsForm button');b.click();b.click();document.getElementById('dsForm').requestSubmit()})()"); ate(p, "GWdev.S.dreams.find(d=>d.id==='curso').saved>240"); p.wait_for_timeout(900)
    ok(p.evaluate("(()=>{const d=GWdev.S.dreams.find(d=>d.id==='curso');return [d.saved,(d.deposits||[]).length]})()") == [1300.5, 1], 'três toques seguidos guardam uma vez só: ' + str(p.evaluate("GWdev.S.dreams.find(d=>d.id==='curso').saved")))
    t = txt(p, '#sheetBody'); ok('R$ 1.300,50 guardados' in t and p.evaluate("document.getElementById('dsIn').value") == '' and tit(p) == 'Meu sonho', 'a página se atualiza no lugar, com os centavos: ' + t[:150]); foto(p, 'sonho-guardou')
    p.set_input_files('#dvPhotoIn', '/tmp/ui/ca-foto.png'); ate(p, "!!document.querySelector('.crop .cr-ok')", 6000); p.wait_for_timeout(700)
    p.screenshot(path='/tmp/ui/ca-recorte.png'); p.click('.cr-ok'); ok(ate(p, "!!document.querySelector('.vsd-s.vph img.vph')&&/Trocar foto/.test(document.querySelector('.vsd-p').innerText)", 9000), 'a foto da galeria vira o fundo da página, sem sair dela'); p.wait_for_timeout(500); foto(p, 'sonho-foto')
    p.click('.vnav [data-dedit]'); p.wait_for_timeout(900); ok(tit(p) == 'Editar sonho', 'Editar fica no alto: ' + tit(p)); p.keyboard.press('Escape'); p.wait_for_timeout(800); ok(tit(p) == 'Meu sonho', 'e o voltar traz de volta pra página')
    p.click('[data-sprimeiro=curso]'); ok(ate(p, "(document.querySelector('.vsh .nm')||{}).textContent==='Curso de inglês'", 6000), 'pôr em primeiro troca o sonho da frente'); p.wait_for_timeout(600)
    p.click('.vso[data-dream=praia]'); p.wait_for_timeout(1000); p.click('[data-ddone=praia]'); p.wait_for_timeout(1200); ok('Realizado' in txt(p, '#sheetBody') or 'realizado' in txt(p, '#sheetBody').lower(), 'realizar comemora'); fecha(p); aba(p, 'sonhos'); t = txt(p, '.vso.ok')
    ok(t == 'Férias na praia Realizado' and p.evaluate("document.querySelector('.vso.ok .vso-p')") is None, 'o realizado vira uma linha, sem andamento: ' + t); foto(p, 'realizado')
    p.click('.vso.ok'); p.wait_for_timeout(1000); t = txt(p, '#sheetBody'); ok('Realizado em' in t and 'Guardar' not in t and '/mês' not in t, 'e abre a página dele, sem pedir pra guardar: ' + t[:120]); fecha(p)
    aba(p, 'inicio'); ok('Curso de inglês' in txt(p, '#vSonhoI'), 'e troca também no Início')
    p.evaluate("document.querySelector('#v-inicio .eye').click()"); p.wait_for_timeout(600); ti = txt(p, '#v-inicio'); aba(p, 'sonhos'); ts = txt(p, '#vSonhos'); aba(p, 'dividas'); td = txt(p, '#vDsc')
    ok(not re.search(r'\d+,\d\d|\d+%', ti + ts) and '503' not in td and '••' in td, 'com os valores ocultos, nenhum número aparece no Início, em Sonhos nem no score')
    aba(p, 'sonhos'); p.click('.vsh-b'); p.wait_for_timeout(1000); t = txt(p, '#sheetBody'); ok(not re.search(r'R\$|\d+,\d\d', t.replace('5%', '').replace('10%', '')) and p.evaluate("[...document.querySelectorAll('.vsd-b')].every(e=>!e.children.length)"), 'nem na página do sonho: ' + t[:140]); fecha(p); aba(p, 'inicio'); p.evaluate("document.querySelector('#v-inicio .eye').click()"); c.close()

    print('— Android: o voltar do celular')
    c, p = ctx_new(br, tok, AND, 412, 915); abre(p); p.evaluate("(()=>{for(const a of GWdev.S.alerts)a.read=true;GWdev.dito.home()})()"); p.wait_for_timeout(600)
    volta = lambda: (p.evaluate("GWdev.aparelho.volta()"), p.wait_for_timeout(700))
    p.click('[data-vprofile]'); p.wait_for_timeout(900); a1 = tit(p); p.click('[data-vpage=tom]'); p.wait_for_timeout(900); n2 = p.evaluate("[GWdev.aparelho.n(),GWdev.aparelho.camadas()]"); volta(); a3 = tit(p); volta(); a4 = tit(p)
    ok(a1 and n2 == [2, 2] and a3 == a1 and a4 == '', f'cada voltar fecha uma página: {n2}, {a1} → {a3} → fechado')
    p.click('[data-vprofile]'); p.wait_for_timeout(900); fecha(p); ok(p.evaluate("GWdev.aparelho.n()") == 0, 'fechou pelo botão: não sobra voltar preso')
    for t in ('agenda', 'dividas', 'sonhos'): p.click(f'.vdock a[data-t={t}]'); p.wait_for_timeout(500)
    p.go_back(); p.wait_for_timeout(800); ok(p.evaluate("document.body.dataset.tab") == 'inicio', 'das abas, o voltar leva pro Início')
    p.evaluate("void GWdev.PG.instalar()"); p.wait_for_timeout(900); t = txt(p, '#sheetBody'); ok('Chrome' in t and 'Safari' not in t and 'iPhone' not in t, 'instalar explica no Chrome: ' + t[:120]); fecha(p)
    p.evaluate("void GWdev.PG.trava()"); p.wait_for_timeout(900); t = txt(p, '#sheetBody'); ok('Face ID' not in t and 'iPhone' not in t, 'a trava fala de biometria, não de Face ID'); fecha(p); c.close()

    print('— larguras')
    for nome, w, h, ua, mob in (('300 (texto 130%)', 300, 650, UA, True), ('320', 320, 640, AND, True), ('360', 360, 740, AND, True), ('430', 430, 932, UA, True), ('768', 768, 1024, UA, True), ('1440', 1440, 900, MAC, False)):
        c, p = ctx_new(br, tok, ua, w, h, mob); abre(p); ruim = []
        for t in ('inicio', 'agenda', 'dividas', 'sonhos', 'nome'):
            aba(p, t); r = p.evaluate(CABE)
            if r['lado'] or r['r']: ruim.append([t, r])
        for k in ('dividas', 'sobra', 'prazo'):
            p.evaluate("k=>void GWdev.PG.afasta(k)", k); p.wait_for_timeout(700); r = p.evaluate(CABE)
            if r['lado'] or r['r']: ruim.append([k, r])
            fecha(p)
        aba(p, 'sonhos'); p.click('.vsh-b'); p.wait_for_timeout(900); p.evaluate("(()=>{const c=document.querySelector('.vsd-c');if(c)c.open=true})()"); p.wait_for_timeout(500); r = p.evaluate(CABE)
        if r['lado'] or r['r']: ruim.append(['sonho', r])
        fecha(p)
        ok(not ruim, f'nada passa da tela em {nome}px ' + (json.dumps(ruim, ensure_ascii=False) if ruim else '')); c.close()
    mock('/_set?saldo=1234&vence=-7'); br.close()
print('\n'.join(errs) or 'sem erros no console'); print('tudo certo' if not fails and not errs else '%d falhas, %d erros' % (len(fails), len(errs)))
