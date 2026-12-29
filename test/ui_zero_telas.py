# Dia Zero em várias telas: 320, 360, 390 e 430 de largura, texto ampliado (zoom de 130% e 150% num iPhone de 390),
# valores ocultos, nome comprido, valores de milhar, saldo negativo e sem dados do banco.
# Confere que nada vaza do cartão, que o rosto do Dito fica no centro do texto e inteiro, e que as respostas cabem.
# Rodar depois de ./test/run.sh. Fotos em /tmp/ui/zt-*.png.
import time, json, urllib.request
from playwright.sync_api import sync_playwright
B = 'http://127.0.0.1:8787'; M = 'http://127.0.0.1:8790'
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
FECHA = open(__file__.replace('ui_zero_telas.py', 'ui.py')).read().split('FECHA = """')[1].split('"""')[0]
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
now = lambda: time.strftime('%Y-%m-%dT%H:%M:%S.000Z', time.gmtime())
ALT = {320: 568, 360: 780, 390: 844, 430: 932, 300: 649, 260: 563}
def abre(br, tok, w, dsf=2, hide=False):
    c = br.new_context(viewport={'width': w, 'height': ALT.get(w, 844)}, device_scale_factor=dsf, user_agent=UA, is_mobile=True, has_touch=True, locale='pt-BR', timezone_id='America/Sao_Paulo')
    c.add_init_script(FECHA); c.add_init_script("try{localStorage.setItem('gestor-cofre-depois','9999999999999')}catch(e){}"); c.add_init_script(SEM_TROFEU)
    c.add_init_script("try{localStorage.setItem('gestor-token','%s');localStorage.setItem('fin-ob-later',String(Date.now()));sessionStorage.setItem('ds-aberto','1');localStorage.setItem('fin-hide','%s')}catch(e){}" % (tok, '1' if hide else '0'))
    p = c.new_page()
    p.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    p.on('console', lambda m: m.type == 'error' and 'status of 4' not in m.text and 'status of 5' not in m.text and 'Failed to load resource' not in m.text and errs.append('console: ' + m.text))
    p.goto(B + '/')
    return c, p
def pronto(p):
    ate(p, "GWdev.S.bank.status==='ok'&&GWdev.S.billsOk", 20000)
    ate(p, "(()=>{const e=document.getElementById('cqPop'),v=document.getElementById('cqv'),t3=document.getElementById('t3');return !(e&&e.classList.contains('on'))&&!(typeof CQ!=='undefined'&&(CQ.busy||CQ.q.length))&&!(v&&!v.hidden)&&!(t3&&!t3.hidden)})()", 20000)
    p.wait_for_timeout(1300)
VAZA = """(sel)=>{const out=[],W=innerWidth,de=document.scrollingElement;if(de.scrollWidth>W+1)out.push('página larga: '+de.scrollWidth+' > '+W);
 const sh=document.getElementById('sheet');if(sh&&sh.classList.contains('on')&&sh.scrollWidth>sh.clientWidth+1)out.push('página do teto larga');
 for(const c of document.querySelectorAll(sel)){const r=c.getBoundingClientRect();if(!r.width||!r.height)continue;
  const tw=document.createTreeWalker(c,NodeFilter.SHOW_TEXT);let n;while((n=tw.nextNode())){if(!n.textContent.trim())continue;const g=document.createRange();g.selectNodeContents(n);
   for(const q of g.getClientRects())if(q.width&&(q.right>r.right+.5||q.left<r.left-.5)){out.push((c.className||c.id)+' · '+n.textContent.trim().slice(0,28));break}}}
 return out}"""
FACE = """(sel)=>{const c=document.querySelector(sel);if(!c)return null;const f=c.querySelector('.vface'),b=f&&f.nextElementSibling;if(!f||!b)return null;
 const rf=f.getBoundingClientRect(),rb=b.getBoundingClientRect(),rc=c.getBoundingClientRect();
 return {w:Math.round(rf.width),meio:Math.round(Math.abs((rf.top+rf.bottom)/2-(rb.top+rb.bottom)/2)),dentro:rf.top>=rc.top-.5&&rf.bottom<=rc.bottom+.5&&rf.left>=rc.left-.5&&rf.right<=rc.right+.5}}"""
RESP = """(()=>{const b=[...document.querySelectorAll('#vDito .vdito-a')].map(x=>x.getBoundingClientRect());if(b.length<2)return null;
 return {lado:Math.abs(b[0].top-b[1].top)<1,alt:Math.round(Math.min(b[0].height,b[1].height)),cabe:[...document.querySelectorAll('#vDito .vdito-a')].every(x=>x.scrollWidth<=x.clientWidth+1)}})()"""
HOME = '.vw, .vdito, #vBankBox .vbank, .vdream.add, .vgreet'
TETO = '#sheet .vgauge, #sheet .vtst>div, #sheet .vzn, #sheet .vpanel .vrow, #sheet .vztot, #sheet .vzmed, #sheet .vadj, #sheet .vseven button, #sheet .vbar'

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    # conta de teste com banco
    c = br.new_context(viewport={'width': 390, 'height': 844}, user_agent=UA, is_mobile=True, has_touch=True, locale='pt-BR', timezone_id='America/Sao_Paulo')
    c.add_init_script(FECHA); p = c.new_page()
    p.goto(B + '/?convite=k7q2mz'); p.wait_for_timeout(3200); p.click('#gwGo'); p.wait_for_timeout(300); p.click('#gwNewB'); p.wait_for_timeout(3500)
    tok = p.evaluate("localStorage.getItem('gestor-token')")
    p.evaluate("""(t)=>fetch('/api/bank/config',{method:'POST',headers:{authorization:'Bearer '+t,'content-type':'application/json'},body:JSON.stringify({clientId:'client-abc-123',clientSecret:'segredo-bom-123',itemId:'item-123'})})""", tok)
    p.wait_for_timeout(500); c.close()
    api(tok, '/api/state', 'PATCH', {'patch': {'perfil': {'nome': 'Carla Teste', 'tom': 'lata'}}})
    mock('/_set?saldo=3&vence=5&fatura=1850.4')
    mock('/_add', {'id': 't-zt-aluguel', 'accountId': 'acc-bank', 'type': 'DEBIT', 'amount': 300, 'description': 'Transferência enviada', 'paymentData': {'receiver': {'name': 'Dono do Ap'}}, 'date': now(), 'category': 'Transfers'})

    # ---------- larguras e texto ampliado: Início com a pergunta, Teto no Dia Zero ----------
    TAM = [('320', 320, 2, (58, 66)), ('360', 360, 3, (58, 72)), ('390', 390, 3, (71, 80)), ('430', 430, 3, (71, 80)),
           ('390-texto-130', 300, 3.9, (58, 66)), ('390-texto-150', 260, 4.5, (58, 66))]
    for nome, w, dsf, (hh, ht) in TAM:
        print('— %s' % nome)
        c, p = abre(br, tok, w, dsf); pronto(p)
        ok(ate(p, "/Era essencial\\?/.test(document.getElementById('vDito').innerText)", 8000), 'a pergunta aparece')
        v = p.evaluate(VAZA, HOME); ok(not v, 'Início: nada vaza dos cartões ' + json.dumps(v, ensure_ascii=False))
        f = p.evaluate(FACE, '#vDito .vdito'); ok(f and f['w'] == hh and f['meio'] <= 2 and f['dentro'], 'rosto do Início %s: %s' % (hh, f))
        r = p.evaluate(RESP); ok(r and r['alt'] >= 44 and r['cabe'], 'respostas cabem e têm toque de 44: %s' % r)
        if w <= 260: ok(r and not r['lado'], 'em tela muito estreita, as respostas empilham')
        p.evaluate("document.getElementById('vDito').scrollIntoView({block:'center'})"); p.wait_for_timeout(250)
        p.screenshot(path='/tmp/ui/zt-%s-inicio.png' % nome)
        p.evaluate("window.scrollTo(0,0)"); p.click('.vw.today'); p.wait_for_timeout(1000)
        v = p.evaluate(VAZA, TETO); ok(not v, 'Teto: nada vaza ' + json.dumps(v, ensure_ascii=False))
        f = p.evaluate(FACE, '#sheet .vzn'); ok(f and f['w'] == ht and f['meio'] <= 2 and f['dentro'], 'rosto do Teto %s: %s' % (ht, f))
        p.screenshot(path='/tmp/ui/zt-%s-teto.png' % nome)
        c.close()

    # ---------- valores ocultos ----------
    print('— valores ocultos')
    c, p = abre(br, tok, 390, 3, hide=True); pronto(p)
    ok(ate(p, "/Era essencial\\?/.test(document.getElementById('vDito').innerText)", 8000), 'a pergunta aparece')
    tx = p.evaluate("(()=>{const q=['#vBankBox','#vDuo','#vDito'].map(s=>document.querySelector(s));const t=q.map(e=>e.innerText).join(' ')+' '+q.flatMap(e=>[...e.querySelectorAll('[aria-label]')]).map(e=>e.getAttribute('aria-label')).join(' ');return t})()")
    ok(not __import__('re').search(r'\d+,\d\d|R\$\s?\d', tx.replace('\xa0', ' ')), 'Início sem nenhum valor (texto, fala e rótulos)')
    ok('pra Dono do Ap' in tx and 'valor oculto' in tx and p.evaluate("document.querySelector('#vDito .cob').getAttribute('aria-hidden')==='true'"), 'a fala cobre o valor, e quem ouve a tela escuta "valor oculto"')
    ok(p.evaluate("[...document.querySelectorAll('#vBankBox .vtrack i')].every(i=>parseFloat(getComputedStyle(i).width)===0)"), 'barra do banco vazia')
    p.screenshot(path='/tmp/ui/zt-oculto-inicio.png')
    p.click('.vw.today'); p.wait_for_timeout(1000)
    tt = p.evaluate("(()=>{const s=document.getElementById('sheet');return s.innerText+' '+[...s.querySelectorAll('[aria-label]')].map(e=>e.getAttribute('aria-label')).join(' ')})()")
    ok(not __import__('re').search(r'\d+,\d\d', tt), 'Teto sem valores (texto e rótulos)')
    ok(p.evaluate("!document.querySelector('#sheet .vgauge .pin')&&[...document.querySelectorAll('#sheet .vtrack i')].every(i=>parseFloat(getComputedStyle(i).width)===0)"), 'mostrador e barras sem progresso')
    p.screenshot(path='/tmp/ui/zt-oculto-teto.png')
    c.close()

    # ---------- nome comprido, milhares e saldo negativo ----------
    print('— nome comprido, milhares, saldo negativo')
    mock('/_set?saldo=-1234.56&vence=5&fatura=12345.67')
    mock('/_add', {'id': 't-zt-longo', 'accountId': 'acc-bank', 'type': 'DEBIT', 'amount': 1234.56, 'description': 'Transferência enviada', 'paymentData': {'receiver': {'name': 'Loja de Presentes e Decoração Casa Bonita do Centro Ltda'}}, 'date': now(), 'category': 'Transfers'})
    for nome, w, dsf in [('320', 320, 2), ('390', 390, 3)]:
        c, p = abre(br, tok, w, dsf); pronto(p)
        ok(ate(p, "/Casa Bonita/.test(document.getElementById('vDito').innerText)", 8000), 'pergunta do maior gasto: nome comprido')
        d = p.evaluate("document.getElementById('vDito').innerText")
        ok('1.234,56' in d and 'Era essencial?' in d, 'valor de milhar na fala')
        v = p.evaluate(VAZA, HOME); ok(not v, 'Início %s: nada vaza ' % nome + json.dumps(v, ensure_ascii=False))
        ok('−R$' in p.evaluate("document.getElementById('vBankBox').innerText").replace('\xa0', '') or '−' in p.evaluate("document.getElementById('vBankBox').innerText"), 'saldo negativo com sinal')
        ok('12.345,67' in p.evaluate("document.querySelector('.vw.due').innerText"), 'fatura de milhar inteira, com centavos')
        p.evaluate("document.getElementById('vDito').scrollIntoView({block:'center'})"); p.wait_for_timeout(250)
        p.screenshot(path='/tmp/ui/zt-extremos-%s-inicio.png' % nome)
        p.evaluate("window.scrollTo(0,0)"); p.click('.vw.today'); p.wait_for_timeout(1000)
        t = p.evaluate("document.getElementById('sheet').innerText")
        ok('−R$\xa01.234,56' in t and 'Falta cobrir' in t and '13.580,23' in t, 'saldo negativo na conta do dia e o quanto falta (R$ 13.580,23)')
        v = p.evaluate(VAZA, TETO); ok(not v, 'Teto %s: nada vaza ' % nome + json.dumps(v, ensure_ascii=False))
        p.evaluate("VIO.tetoVai(false)"); p.wait_for_timeout(300)
        p.screenshot(path='/tmp/ui/zt-extremos-%s-teto.png' % nome)
        c.close()

    # ---------- dia normal: o ajuste volta, a média e a semana ----------
    print('— dia normal')
    mock('/_set?saldo=5000&vence=-7&fatura=1850.4')
    for nome, w, dsf in [('320', 320, 2), ('430', 430, 3)]:
        c, p = abre(br, tok, w, dsf); pronto(p)
        p.click('.vw.today'); p.wait_for_timeout(1000)
        ok(p.evaluate("!!document.querySelector('#sheet [data-vadj]')"), 'ajuste do limite de volta')
        hs = p.evaluate("[...document.querySelectorAll('#sheet .vadj .vr')].map(b=>Math.round(b.getBoundingClientRect().height))")
        ok(hs and min(hs) >= 44, 'botões do ajuste com 44 ou mais: %s' % hs)
        v = p.evaluate(VAZA, TETO); ok(not v, 'Teto normal %s: nada vaza ' % nome + json.dumps(v, ensure_ascii=False))
        p.screenshot(path='/tmp/ui/zt-normal-%s-teto.png' % nome)
        c.close()

    # ---------- carregando e sem dados do banco: não é Dia Zero ----------
    print('— carregando e sem dados do banco')
    mock('/_set?saldo=3&vence=5&fatura=1850.4')
    c = br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, user_agent=UA, is_mobile=True, has_touch=True, locale='pt-BR', timezone_id='America/Sao_Paulo')
    c.add_init_script(FECHA); c.add_init_script("try{localStorage.setItem('gestor-cofre-depois','9999999999999');localStorage.setItem('gestor-token','%s');localStorage.setItem('fin-ob-later',String(Date.now()));sessionStorage.setItem('ds-aberto','1')}catch(e){}" % tok)
    c.add_init_script("""window.__teto=[];const go=()=>new MutationObserver(()=>{const e=document.querySelector('.vw.today');if(!e)return;const t=e.innerText,st=(window.GWdev&&GWdev.S&&GWdev.S.bank&&GWdev.S.bank.status)||'?',l=window.__teto;if(!l.length||l[l.length-1][1]!==t)l.push([st,t])}).observe(document.documentElement,{subtree:true,childList:true,characterData:true});if(document.documentElement)go();else document.addEventListener('DOMContentLoaded',go)""")
    p = c.new_page(); p.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    p.goto(B + '/'); pronto(p)
    log = p.evaluate("window.__teto")
    antes = [t for st, t in log if st != 'ok']
    ok(antes and not any('Dia Zero' in t for t in antes), 'enquanto o banco carrega, o teto não mostra Dia Zero: ' + json.dumps([t.replace('\n', ' | ') for t in antes][:3], ensure_ascii=False))
    ok(any('Dia Zero' in t for st, t in log if st == 'ok'), 'com o banco lido, vira Dia Zero')
    c.close()
    mock('/_down?item=item-123')
    c, p = abre(br, tok, 390, 2); p.wait_for_timeout(6000)
    card = p.evaluate("(document.querySelector('.vw.today')||{}).innerText||''")
    ok('Dia Zero' not in card and ('Aguardando o banco' in card or 'Lendo o banco' in card), 'banco fora do ar: o teto fica neutro (%s)' % card.replace('\n', ' | '))
    ok(not __import__('re').search('essencial|venceu', p.evaluate("document.getElementById('vDito').innerText")), 'sem dados, o Dito não fala de Dia Zero')
    p.evaluate("document.querySelector('.vw.today').click()"); p.wait_for_timeout(1000)
    t = p.evaluate("document.getElementById('sheet').innerText")
    ok('Dia Zero' not in t and '—' in t and 'Por que o teto zerou?' not in t, 'página do teto sem dados: traço no lugar do valor, sem Dia Zero')
    p.screenshot(path='/tmp/ui/zt-sem-banco-teto.png')
    c.close(); mock('/_down?item=item-123&off=1'); br.close()
print('\n'.join(errs) or 'sem erros no console'); print('tudo certo' if not fails and not errs else '%d falhas, %d erros' % (len(fails), len(errs)))
