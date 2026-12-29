# Troca da chave de acesso de ponta a ponta no navegador, com dois "aparelhos" (dois navegadores separados):
# o botão só aparece no aparelho principal da conta, a chave antiga morre na hora, o outro aparelho sai,
# o cofre continua abrindo sozinho no aparelho que trocou, e uma troca que ficou pela metade (a resposta do
# servidor se perdeu) não deixa a pessoa de fora.
# Usa localhost (passkey não aceita endereço de IP). Roda depois de ./test/run.sh.
import os, re, time
from playwright.sync_api import sync_playwright
B = 'http://localhost:8787'
OUT = '/tmp/ui_chave'
os.makedirs(OUT, exist_ok=True)
errs, fails = [], []
def ok(c, msg):
    print(('  ok  ' if c else '  FAIL') + ' ' + msg)
    if not c: fails.append(msg)
def ate(page, js, timeout=15000):
    t0 = time.time()
    while time.time() - t0 < timeout / 1000:
        try:
            if page.evaluate(js): return True
        except Exception: pass  # a página pode estar recarregando
        page.wait_for_timeout(250)
    return False

FECHA = open(__file__.replace('ui_chave.py', 'ui.py')).read().split('FECHA = """')[1].split('"""')[0]
TOK = 'claude.web.token()'
ME = "(t)=>fetch('/api/me',{headers:{authorization:'Bearer '+t},cache:'no-store'}).then(r=>r.status)"
RAW = "fetch('/api/data',{headers:{authorization:'Bearer '+claude.web.token()},cache:'no-store'}).then(r=>r.json())"
GET = "(async()=>{const db=await claude.use('db');const d=await db.collection('debts').doc('teste0001').get();return d.exists?d.data().paid:null})()"
PEND = "localStorage.getItem('gestor-token-novo')"
PENDK = "((localStorage.getItem('gestor-token-novo')||'').split('.')[0]||null)"  # só a chave pendente, sem a hora do pedido
TOAST = "(document.getElementById('toast')||{}).textContent||''"
# o que a pessoa contou no Meu cuidado (web/cuidado.js): mora só neste aparelho, numa gaveta com o nome tirado da chave de acesso
CUI = "(()=>{const d=(window.GWdev&&GWdev.cuidado&&GWdev.cuidado.local())||{};return [d.pq||'',d.cn||'',d.ct||''].join('|')})()"

def novo_aparelho(br, nome):
    ctx = br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='pt-BR', timezone_id='America/Sao_Paulo')
    ctx.add_init_script(FECHA); ctx.add_init_script("try{localStorage.setItem('gestor-cofre-depois','9999999999999')}catch(e){}")
    page = ctx.new_page()
    page.on('pageerror', lambda e: errs.append(nome + ' pageerror: ' + str(e)))
    page.on('console', lambda m: m.type == 'error' and errs.append(nome + ' console: ' + m.text))
    return ctx, page
ABERTO = "(()=>{const s=document.getElementById('sheet');return !!s&&s.classList.contains('on')})()"
def fecha(page):  # o painel da chave é uma segunda página do menu: um Esc volta pro menu, o outro fecha
    for _ in range(4):
        if not page.evaluate(ABERTO): break
        page.keyboard.press('Escape'); page.wait_for_timeout(450)
def abre_chave(page):
    fecha(page)
    page.click('[data-vprofile] >> visible=true'); page.wait_for_selector('#mwKey', timeout=8000); page.wait_for_timeout(450)
    page.click('#mwKey'); page.wait_for_selector('#wkOut', timeout=8000)
    page.wait_for_selector('#wkTrocaTx', timeout=8000); page.wait_for_timeout(500)
def troca_pela_tela(page):
    page.click('#wkTroca'); page.wait_for_timeout(200)
    aviso = page.inner_text('#wkTroca')
    page.click('#wkTroca')
    return aviso
def entra_com(page, chave):
    page.goto(B + '/'); page.wait_for_timeout(1500)
    if page.is_visible('#gwGo'): page.click('#gwGo')
    page.click('#gwHave'); page.fill('#gwTok', chave); page.click('#gwKeyB'); page.wait_for_timeout(2500)

with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx1, a1 = novo_aparelho(br, 'aparelho 1')
    cdp = ctx1.new_cdp_session(a1)
    cdp.send('WebAuthn.enable', {'enableUI': False})
    cdp.send('WebAuthn.addVirtualAuthenticator', {'options': {'protocol': 'ctap2', 'ctap2Version': 'ctap2_1', 'transport': 'internal', 'hasResidentKey': True, 'hasUserVerification': True, 'isUserVerified': True, 'automaticPresenceSimulation': True, 'hasPrf': True}})

    print('— aparelho 1 cria a conta (é o principal)')
    a1.goto(B + '/'); a1.wait_for_timeout(1500)
    if a1.is_visible('#gwGo'): a1.click('#gwGo')
    a1.click('#gwNewB'); a1.wait_for_timeout(2500)
    a1.evaluate("localStorage.setItem('fin-ob-later', String(Date.now()))")
    a1.reload(); a1.wait_for_timeout(2500)
    a1.keyboard.press('Escape'); a1.wait_for_timeout(400)
    a1.evaluate("""(async()=>{const db=await claude.use('db');
      await db.doc().update({perfil:{nome:'Dona da chave'},budgets:{comida:1200}});
      await db.collection('debts').doc('teste0001').set({name:'Cartão teste',total:900,paid:100});})()""")
    a1.wait_for_timeout(1200)
    k0 = a1.evaluate(TOK)
    ck = [c for c in ctx1.cookies() if c['name'] == 'ga']
    ok(len(ck) == 1 and ck[0]['httpOnly'] and ck[0]['secure'] and ck[0]['sameSite'] == 'Strict' and ck[0]['path'] == '/api/', 'o navegador guardou o cookie do aparelho (HttpOnly, Secure, SameSite=Strict, só em /api/)')
    ok('ga=' not in a1.evaluate('document.cookie') and k0 not in ck[0]['value'], 'o app não enxerga esse cookie, e a chave não está nele')
    abre_chave(a1); a1.screenshot(path=f'{OUT}/1-principal.png')
    ok(a1.is_visible('#wkTroca') and a1.inner_text('#wkTroca') == 'Trocar a chave', 'no aparelho principal, o painel da chave mostra "Trocar a chave"')
    ok(a1.evaluate("(()=>{const t=document.getElementById('wkTroca'),o=document.getElementById('wkOut');return !!(t.compareDocumentPosition(o)&Node.DOCUMENT_POSITION_FOLLOWING)})()"), 'o botão fica antes do "Sair deste aparelho"')
    fecha(a1)

    print('— aparelho 2 entra com a mesma chave (é o que faria quem pegou a chave de alguém)')
    ctx2, a2 = novo_aparelho(br, 'aparelho 2')
    entra_com(a2, k0)
    a2.evaluate("localStorage.setItem('fin-ob-later', String(Date.now()))"); a2.reload(); a2.wait_for_timeout(2500)
    ok(a2.evaluate(TOK) == k0 and a2.evaluate(GET) == 100, 'entrou e vê os dados da conta')
    abre_chave(a2); a2.screenshot(path=f'{OUT}/2-outro-aparelho.png')
    ok(not a2.is_visible('#wkTroca') and 'aparelho principal' in a2.inner_text('#wkTrocaTx'), 'lá não tem botão de trocar: só o aviso de que a troca é no aparelho principal')
    r = a2.evaluate("claude.web.chave.trocar().then(()=>'TROCOU',e=>e.status+' '+e.message)")
    ok(r.startswith('403') and 'aparelho principal' in r, 'e chamando direto, o servidor recusa: ' + r)
    ok(a2.evaluate(PEND) is None and a2.evaluate(TOK) == k0 and a1.evaluate(f"({ME})('{k0}')") == 200, 'a tentativa não deixa resto: a chave de sempre continua valendo')
    fecha(a2)

    print('— aparelho 1 liga o cofre')
    a1.click('[data-vprofile] >> visible=true'); a1.wait_for_selector('#mwVault'); a1.wait_for_timeout(450)
    a1.click('#mwVault'); a1.wait_for_selector('#vgOn'); a1.click('#vgOn')
    a1.wait_for_selector('#vgCode, #vgConf', timeout=15000)
    if a1.is_visible('#vgConf'): a1.click('#vgConf'); a1.wait_for_selector('#vgCode', timeout=15000)
    a1.click('#vgCopy'); a1.wait_for_timeout(300); a1.click('#vgSaved')
    a1.wait_for_selector('text=Cofre ligado', timeout=20000); a1.click('#vgEnd'); a1.wait_for_timeout(800)
    raw = a1.evaluate(RAW); ok(raw['state'].get('$c') == 1, 'cofre ligado: o servidor só guarda embaralhado')
    a1.evaluate("localStorage.setItem('desatou-trava', JSON.stringify({on:0,k:claude.web.token().slice(-10),at:1}))")  # trava desligada, só pra ver a etiqueta acompanhar a chave

    a1.evaluate("GWdev.cuidado.poeLocal({tipo:'nd',pq:'quero parar',cn:'Fulana de Tal'})")
    ok(a1.evaluate(CUI) == 'quero parar|Fulana de Tal|', 'antes da troca, a pessoa contou uma coisa no Meu cuidado (fica só neste aparelho)')

    print('— aparelho 1 troca a chave pela tela')
    abre_chave(a1)
    aviso = troca_pela_tela(a1)
    ok('Toque de novo' in aviso, 'o primeiro toque só pede confirmação: "' + aviso + '"')
    ok(ate(a1, f"({TOAST}).includes('Chave trocada')"), 'o segundo toque troca e avisa: "' + a1.evaluate(TOAST) + '"')
    a1.wait_for_timeout(600); a1.screenshot(path=f'{OUT}/3-trocada.png')
    k1 = a1.evaluate(TOK)
    ok(k1 != k0 and re.fullmatch(r'[A-Za-z0-9_-]{43}', k1) is not None, 'a chave do app agora é outra (43 letras e números sorteados no aparelho)')
    ok(a1.evaluate("localStorage.getItem('gestor-token')") == k1 and a1.evaluate(PEND) is None, 'guardada no aparelho, sem resto da troca')
    a1.evaluate("GWdev.cuidado.poeLocal({ct:'11912345678'})")  # e anota mais uma coisa no Meu cuidado, já com a chave nova
    ok(a1.evaluate(f"({ME})('{k0}')") == 401 and a1.evaluate(f"({ME})('{k1}')") == 200, 'a chave antiga morreu, a nova vale')
    ok(a1.is_visible('#wkOut') and a1.is_visible('#wkTroca') and k1 not in a1.inner_text('#sheetBody'), 'o painel da chave volta, com a chave nova escondida até pedir pra mostrar')
    a1.click('#wkShow'); a1.wait_for_timeout(200)
    ok(a1.inner_text('#wkBox').strip() == k1, '"Mostrar a chave" mostra a nova')
    fecha(a1)
    ok(a1.evaluate(GET) == 100, 'os dados continuam abertos no app')
    ok(a1.evaluate(f"(()=>{{const c=JSON.parse(localStorage.getItem('gestor-cache-v1')||'null'),t=JSON.parse(localStorage.getItem('desatou-trava')||'null');return !!c&&c.k==='{k1[-10:]}'&&!!t&&t.k==='{k1[-10:]}'}})()"), 'o que o aparelho guarda (cópia dos dados e trava) acompanha a chave nova')
    a1.reload(); a1.wait_for_timeout(3000)
    ok(not a1.is_visible('#vlPk') and not a1.is_visible('#gwHave') and a1.evaluate(GET) == 100, 'ao reabrir, o cofre abre sozinho e nada pede chave de novo')
    ok(a1.evaluate("fetch('/api/a/sessao',{cache:'no-store'}).then(r=>r.json()).then(j=>j.token)") == k1, 'o cookie da conta também já é o da chave nova')
    ok(ate(a1, f"{CUI}==='quero parar|Fulana de Tal|11912345678'", 8000), 'o que a pessoa contou no Meu cuidado continua no aparelho: o de antes da troca e o que anotou depois')

    print('— aparelho 2, com a chave antiga, sai sozinho')
    a2.evaluate('claude.web.refresh().catch(()=>0)')
    ok(ate(a2, "!!document.getElementById('gwHave')&&!localStorage.getItem('gestor-token')", 12000), 'no primeiro pedido recusado ele volta pra tela de entrada')
    a2.screenshot(path=f'{OUT}/4-outro-saiu.png')
    entra_com(a2, k0)
    ok('Não achei essa chave' in a2.inner_text('#gwErr'), 'a chave antiga não entra mais: "' + a2.inner_text('#gwErr') + '"')
    a2.fill('#gwTok', k1); a2.click('#gwKeyB'); a2.wait_for_timeout(2500)
    ok(a2.evaluate(TOK) == k1 and a2.evaluate(f"({ME})('{k1}')") == 200, 'com a chave nova, entra de novo')

    print('— a resposta da troca se perde no caminho (o servidor trocou, o app não ficou sabendo)')
    def perde(route):
        try: route.fetch()   # o pedido chega no servidor…
        finally: route.abort()  # …e a resposta não volta
    a1.route('**/api/chave', perde)
    abre_chave(a1); troca_pela_tela(a1)
    ok(ate(a1, f"({TOAST}).includes('Sem internet')"), 'o app avisa que não deu: "' + a1.evaluate(TOAST) + '"')
    pend = a1.evaluate(PENDK)
    ok(bool(pend) and pend != k1 and a1.evaluate(TOK) == k1, 'a chave nova fica guardada como pendente; o app segue com a de antes')
    ok(a1.is_visible('#wkTroca') and a1.inner_text('#wkTroca') == 'Trocar a chave' and a1.is_enabled('#wkTroca'), 'o botão volta ao normal')
    a1.unroute('**/api/chave')
    ok(a1.evaluate(f"({ME})('{k1}')") == 401 and a1.evaluate(f"({ME})('{pend}')") == 200, 'no servidor, quem vale é a pendente')
    # a internet continua ruim: o pedido seguinte é recusado e a conferência da pendente também não passa
    a1.route('**/api/me', lambda route: route.abort())
    a1.evaluate('claude.web.refresh().catch(()=>0)'); a1.wait_for_timeout(2500)
    ok(a1.evaluate("localStorage.getItem('gestor-token')") == k1 and a1.evaluate(PENDK) == pend and not a1.is_visible('#gwHave'), 'com a internet ruim, o pedido recusado não tira a conta do aparelho: as duas chaves continuam guardadas')
    a1.unroute('**/api/me')
    a1.evaluate('claude.web.refresh().catch(()=>0)')
    ok(ate(a1, f"{TOK}==='{pend}'&&!{PEND}", 12000), 'quando a internet volta, o app assume a pendente sozinho')
    fecha(a1)
    ok(not a1.is_visible('#gwHave') and a1.evaluate(GET) == 100, 'ninguém foi posto pra fora e os dados seguem abertos')
    k2 = pend
    a1.reload(); a1.wait_for_timeout(3000)
    ok(not a1.is_visible('#vlPk') and not a1.is_visible('#gwHave') and a1.evaluate(TOK) == k2 and a1.evaluate(GET) == 100, 'reabrindo: mesma conta, cofre aberto')

    print('— a resposta se perde e a pessoa fecha o app em seguida')
    a1.route('**/api/chave', perde)
    abre_chave(a1); troca_pela_tela(a1)
    ok(ate(a1, f"({TOAST}).includes('Sem internet')"), 'o app avisa que não deu')
    pend = a1.evaluate(PENDK); a1.unroute('**/api/chave')
    a1.reload(); a1.wait_for_timeout(3500)
    ok(bool(pend) and a1.evaluate(TOK) == pend and a1.evaluate(PEND) is None and not a1.is_visible('#gwHave'), 'na abertura seguinte o app confere e já entra com a chave certa')
    ok(not a1.is_visible('#vlPk') and a1.evaluate(GET) == 100, 'e o cofre abre sozinho')
    ok(ate(a1, f"{CUI}==='quero parar|Fulana de Tal|11912345678'", 8000), 'e o Meu cuidado continua lá (a troca fechou na abertura, antes de ele ler o aparelho)')
    k3 = pend

    print('— o pedido nem chega no servidor (sem internet de verdade)')
    a1.route('**/api/chave', lambda route: route.abort())
    abre_chave(a1); troca_pela_tela(a1)
    ok(ate(a1, f"({TOAST}).includes('Sem internet')"), 'o app avisa que não deu')
    pend = a1.evaluate(PENDK); a1.unroute('**/api/chave')
    ok(bool(pend) and a1.evaluate(f"({ME})('{k3}')") == 200 and a1.evaluate(f"({ME})('{pend}')") == 401, 'no servidor nada mudou')
    a1.wait_for_timeout(2600); troca_pela_tela(a1)
    ok(ate(a1, f"({TOAST}).includes('troca anterior')"), 'tentar de novo na hora: o app espera a anterior se resolver: "' + a1.evaluate(TOAST) + '"')
    ok(a1.evaluate(PENDK) == pend and a1.evaluate(TOK) == k3 and a1.evaluate(f"({ME})('{k3}')") == 200, 'a pendente fica onde estava e nada muda no servidor')
    a1.wait_for_timeout(2600); a1.click('#wkOut'); a1.wait_for_timeout(200); a1.click('#wkOut')
    ok(ate(a1, f"({TOAST}).includes('troca da chave ainda')") and a1.evaluate("localStorage.getItem('gestor-token')") == k3 and not a1.is_visible('#gwHave'), '"Sair deste aparelho" com a troca pendente não sai (sair jogava fora a única cópia da chave nova)')
    a1.reload(); a1.wait_for_timeout(3500)
    ok(a1.evaluate(TOK) == k3 and a1.evaluate(PENDK) == pend and not a1.is_visible('#gwHave') and a1.evaluate(GET) == 100, 'reabrindo antes de 2 minutos: segue com a chave de sempre e ainda guarda a pendente (o pedido pode estar a caminho)')
    a1.evaluate("localStorage.setItem('gestor-token-novo', localStorage.getItem('gestor-token-novo').replace(/\\.\\d+$/, '.' + (Date.now() - 180000)))")  # como se tivessem passado 3 minutos
    a1.reload(); a1.wait_for_timeout(3500)
    ok(a1.evaluate(TOK) == k3 and a1.evaluate(PEND) is None and not a1.is_visible('#gwHave') and a1.evaluate(GET) == 100, 'passados 2 minutos sem o servidor aceitar, a pendente some e fica a chave de sempre')

    print('— o pedido chega atrasado no servidor (internet ruim entrega depois)')
    guardado = {}
    def segura(route):
        guardado['dados'] = route.request.post_data; guardado['auth'] = route.request.headers.get('authorization'); route.abort()
    a1.route('**/api/chave', segura)
    abre_chave(a1); troca_pela_tela(a1)
    ok(ate(a1, f"({TOAST}).includes('Sem internet')"), 'o app avisa que não deu')
    pend = a1.evaluate(PENDK); a1.unroute('**/api/chave')
    a1.wait_for_timeout(2600); troca_pela_tela(a1)
    ok(ate(a1, f"({TOAST}).includes('troca anterior')") and a1.evaluate(PENDK) == pend, 'tentar de novo na hora não faz outra troca por cima da primeira')
    ga = [c['value'] for c in ctx1.cookies() if c['name'] == 'ga'][0]
    r = ctx1.request.post(B + '/api/chave', data=guardado['dados'], headers={'authorization': guardado['auth'], 'content-type': 'application/json', 'cookie': 'ga=' + ga})
    ok(r.status == 200 and a1.evaluate(f"({ME})('{k3}')") == 401 and a1.evaluate(f"({ME})('{pend}')") == 200, 'o pedido atrasado chega e o servidor troca pra chave pendente')
    a1.evaluate('claude.web.refresh().catch(()=>0)')
    ok(ate(a1, f"{TOK}==='{pend}'&&!{PEND}", 12000) and not a1.is_visible('#gwHave'), 'o app assume a pendente: ninguém ficou de fora')
    fecha(a1); k4 = pend
    ok(a1.evaluate(GET) == 100, 'e os dados seguem abertos')
    a1.reload(); a1.wait_for_timeout(3500)
    ok(a1.evaluate(TOK) == k4 and ate(a1, f"{CUI}==='quero parar|Fulana de Tal|11912345678'", 8000), 'reabrindo depois de a troca fechar no meio do uso, o Meu cuidado continua lá')

    print('— duas abas do app no mesmo navegador')
    a3 = ctx1.new_page()
    a3.on('pageerror', lambda e: errs.append('aba 2 pageerror: ' + str(e)))
    a3.add_init_script("addEventListener('storage',e=>e.stopImmediatePropagation(),true)")  # como uma aba parada, que não recebeu o aviso da outra
    a3.goto(B + '/'); a3.wait_for_timeout(3500)
    ok(a3.evaluate(TOK) == k4 and a3.evaluate(GET) == 100, 'a segunda aba abre na mesma conta')
    # nesta troca a cópia da gaveta do Meu cuidado é impedida de propósito (como um banco do navegador travado):
    # a cópia do shim abre o banco sem número de versão, o cuidado abre com; só a primeira é barrada
    a1.evaluate("(()=>{const o=IDBFactory.prototype.open;window.__semCopia=0;IDBFactory.prototype.open=function(n,v){if(n==='desatou-cuidado'&&v===undefined){window.__semCopia++;throw new Error('teste: a cópia não abre o banco')}return o.apply(this,arguments)}})()")
    r = a1.evaluate("Promise.all([claude.web.chave.trocar(),claude.web.chave.trocar()]).then(()=>'ok',e=>e.status+' '+e.message)")
    k5 = a1.evaluate(TOK)
    ok(r == 'ok' and k5 != k4 and a1.evaluate(f"({ME})('{k5}')") == 200, 'a primeira aba troca a chave (dois pedidos ao mesmo tempo viram uma troca só)')
    ok(a1.evaluate('window.__semCopia') >= 1, 'nesta troca, a cópia da gaveta do Meu cuidado foi impedida de propósito')
    # e a pessoa muda uma coisa no Meu cuidado depois da troca, na aba em que trocou (a outra aba ficou com o texto antigo na memória)
    a1.evaluate("GWdev.cuidado.poeLocal({cn:'Beltrana'}).then(()=>1)")
    ok(a3.evaluate(TOK) == k4, 'a segunda aba ainda está com a chave antiga na memória')
    a3.evaluate('claude.web.refresh().catch(()=>0)')
    ok(ate(a3, f"{TOK}==='{k5}'", 12000), 'no primeiro pedido recusado, ela passa a usar a chave nova em vez de sair da conta')
    a3.wait_for_timeout(1800)
    ok(not a3.is_visible('#gwHave') and a1.evaluate("localStorage.getItem('gestor-token')") == k5 and a3.evaluate(GET) == 100, 'ninguém saiu e a chave nova continua guardada no navegador')
    a3.close()
    a1.reload(); a1.wait_for_timeout(3500)
    ok(a1.evaluate(TOK) == k5 and ate(a1, f"{CUI}==='quero parar|Beltrana|11912345678'", 8000), 'o Meu cuidado continua lá mesmo sem a cópia (a aba que estava com ele aberto gravou de novo), e a outra aba não passou o texto antigo por cima do novo: ' + a1.evaluate(CUI))

    print('— limite do dia')
    abre_chave(a1); troca_pela_tela(a1)
    ok(ate(a1, f"({TOAST}).includes('Muitas trocas')"), 'a sexta troca do dia é recusada com aviso: "' + a1.evaluate(TOAST) + '"')
    a1.screenshot(path=f'{OUT}/5-limite.png')
    ok(a1.evaluate(TOK) == k5 and a1.evaluate(PEND) is None and a1.evaluate(f"({ME})('{k5}')") == 200 and a1.inner_text('#wkTroca') == 'Trocar a chave', 'a chave atual continua valendo e o botão volta ao normal')

    print('— sair e entrar de novo no aparelho principal')
    a1.click('#wkOut'); a1.wait_for_timeout(200); a1.click('#wkOut')
    ok(ate(a1, "!!document.getElementById('gwHave')&&!localStorage.getItem('gestor-token')", 12000), 'saiu')
    entra_com(a1, k5)
    ok(a1.evaluate(TOK) == k5, 'entrou de novo com a chave')
    a1.reload(); a1.wait_for_timeout(3000)
    if a1.is_visible('#vlPk'): a1.click('#vlPk'); a1.wait_for_selector('#vlPk', state='detached', timeout=15000); a1.wait_for_timeout(800)
    abre_chave(a1)
    ok(a1.is_visible('#wkTroca'), 'continua sendo o aparelho principal (o cookie do aparelho não sai junto)')
    a1.screenshot(path=f'{OUT}/6-de-volta.png')
    br.close()

bad = [e for e in errs if 'favicon' not in e and '401' not in e and '403' not in e and '429' not in e and 'ERR_FAILED' not in e and 'net::ERR' not in e]
print('\n'.join(bad) or 'sem erros no console')
print(('\n%d falha(s)' % len(fails)) if fails else '\ntudo certo')
