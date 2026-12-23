# Face ID pra abrir o app: ligar e desligar em Minha conta, tela trancada na abertura e ao voltar depois de 2 minutos,
# capa ao sair, chave de acesso como saída, Face ID que falha, e o app do iPhone (plugin Biometria simulado, e o app
# antigo sem o plugin). No Safari, a chave de acesso (passkey) é a do autenticador virtual do Chrome.
import json, time, urllib.request
from playwright.sync_api import sync_playwright
B = 'http://localhost:8787'; M = 'http://127.0.0.1:8790'
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
UAN = UA + ' GestorApp/1'
FECHA = open(__file__.replace('ui_trava.py', 'ui.py')).read().split('FECHA = """')[1].split('"""')[0]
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
    n[0] += 1; page.screenshot(path=f'/tmp/ui/tr-{n[0]:02d}-{nome}.png')
def txt(page, sel): return page.evaluate(f"(document.querySelector({json.dumps(sel)})||{{}}).innerText||''")
def fecha(page): page.evaluate("document.querySelector('#scrim')&&document.querySelector('#scrim').click()"); page.wait_for_timeout(700)
def vis(page, escondido):
    page.evaluate("h=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>h});Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>h?'hidden':'visible'});document.dispatchEvent(new Event('visibilitychange'))}", escondido)
    page.wait_for_timeout(250)
def trancada(page): return page.evaluate("!!document.querySelector('.gw-tr:not(.gw-capa)')")
def pagina(page):
    page.evaluate("document.querySelector('[data-vprofile]').click()"); page.wait_for_timeout(900)
    row = txt(page, '#sheetBody [data-vpage=trava]')
    page.click('#sheetBody [data-vpage=trava]'); until(page, "VIO.P.key==='trava'", 5000); page.wait_for_timeout(700)
    return row
def novo(br, ua, init=''):
    ctx = br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, user_agent=ua, is_mobile=True, has_touch=True, locale='pt-BR', timezone_id='America/Sao_Paulo')
    ctx.add_init_script(FECHA); ctx.add_init_script("try{localStorage.setItem('gestor-cofre-depois','9999999999999')}catch(e){}")
    ctx.add_init_script("document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='#cqPop,#cqv,#t3{display:none!important}';document.head.appendChild(s)})")
    if init: ctx.add_init_script(init)
    page = ctx.new_page()
    page.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    page.on('console', lambda m: m.type == 'error' and 'Failed to load resource' not in m.text and errs.append('console: ' + m.text))
    return ctx, page

with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    # ---------- Safari / ícone da Tela de Início: chave de acesso (passkey) ----------
    ctx, page = novo(br, UA)
    cdp = ctx.new_cdp_session(page); cdp.send('WebAuthn.enable', {'enableUI': False})
    aid = cdp.send('WebAuthn.addVirtualAuthenticator', {'options': {'protocol': 'ctap2', 'transport': 'internal', 'hasResidentKey': True, 'hasUserVerification': True, 'isUserVerified': True, 'automaticPresenceSimulation': True}})['authenticatorId']
    mock('/_set?velho=0&saldo=9000')
    page.goto(B + '/?convite=k7q2mz'); page.wait_for_timeout(1500)
    if page.is_visible('#gwGo'): page.click('#gwGo'); page.wait_for_timeout(300)
    page.click('#gwNewB'); page.wait_for_timeout(3500)
    page.evaluate("localStorage.setItem('fin-ob-later', String(Date.now()))"); page.reload(); page.wait_for_timeout(4000)
    page.click('[data-vact=banco]'); page.wait_for_timeout(800); page.click('[data-vcx=pluggy]'); page.wait_for_timeout(700)
    page.fill('#wbId', 'client-abc-123'); page.fill('#wbSec', 'segredo-bom-123'); page.fill('#wbItem', 'item-123')
    page.click('#wbForm .cap.yel'); until(page, "GWdev.S.bank.status==='ok'&&GWdev.S.txOk", 20000); page.wait_for_timeout(1500)
    fecha(page)
    tok = page.evaluate("localStorage.getItem('gestor-token')")
    check(not trancada(page), 'sem trava, o app abre direto')

    row = pagina(page)
    check('Face ID pra abrir' in row and 'Pede o rosto' in row, 'linha em Minha conta: ' + row)
    t = txt(page, '#sheetBody')
    check('Face ID pra abrir' in t and 'Desligado' in t and '2 minutos' in t and 'chave de acesso' in t, 'página desligada: ' + t[:300])
    page.wait_for_timeout(500); check(not page.is_disabled('#vtrLig'), 'dá pra ligar no Safari')
    shot(page, 'desligado')
    page.click('#vtrLig'); until(page, "!!document.querySelector('#sheetBody [data-vtrdes]')", 8000); page.wait_for_timeout(500)
    cfg = page.evaluate("JSON.parse(localStorage.getItem('desatou-trava')||'null')")
    check(cfg and cfg['on'] and cfg['via'] == 'pk' and len(cfg['cred']) > 10 and cfg['nome'] == 'Face ID', 'trava guardada no aparelho: %s' % cfg)
    creds = cdp.send('WebAuthn.getCredentials', {'authenticatorId': aid})['credentials']
    check(len(creds) == 1, 'uma chave de acesso criada só pra abrir o app')
    check('Ligado neste aparelho' in txt(page, '#sheetBody'), 'página mostra ligado')
    shot(page, 'ligado')
    fecha(page)
    page.evaluate("document.querySelector('[data-vprofile]').click()"); page.wait_for_timeout(900)
    check('Ligado neste aparelho' in txt(page, '#sheetBody [data-vpage=trava]'), 'linha do menu mostra ligado')
    fecha(page)

    # abrir o app de novo: trancado antes de qualquer número aparecer
    page.reload(); page.wait_for_timeout(900)
    check(trancada(page) and 'Só você abre' in txt(page, '.gw-tr') and 'Abrir com Face ID' in txt(page, '.gw-tr'), 'abre trancado')
    check(page.evaluate("!!document.elementFromPoint(innerWidth/2,innerHeight/2).closest('.gw-tr')"), 'a trava cobre a tela inteira')
    lay = page.evaluate("(()=>{const r=s=>document.querySelector(s).getBoundingClientRect();return{lk:r('.gw-tr .gw-hi .gw-lk').top,h:innerHeight,btn:r('#trGo').top}})()")
    check(lay['h'] * .25 < lay['lk'] < lay['h'] * .6 and lay['btn'] > lay['h'] * .7, 'rosto no meio e botão embaixo: %s' % lay)
    shot(page, 'trancada')
    page.click('#trGo'); until(page, "!document.querySelector('.gw-tr')", 8000)
    check(page.evaluate("document.body.dataset.tab") == 'inicio', 'Face ID certo abre no Início')

    # saiu rapidinho: só a capa; voltou em menos de 2 minutos: abre direto
    vis(page, True)
    check(page.evaluate("!!document.querySelector('.gw-capa')"), 'ao sair, a capa esconde a tela')
    cy = page.evaluate("(()=>{const r=document.querySelector('.gw-capa .gw-lk').getBoundingClientRect();return (r.top+r.bottom)/2/innerHeight})()")
    check(.4 < cy < .6, 'cadeado da capa no meio da tela: %.2f' % cy)
    shot(page, 'capa')
    vis(page, False)
    check(not page.evaluate("!!document.querySelector('.gw-tr')"), 'voltou rápido: sem pedir o Face ID')
    # saiu e voltou depois de 2 minutos: pede de novo
    vis(page, True)
    page.evaluate("(()=>{const r=Date.now.bind(Date);Date.now=()=>r()+130000})()")
    vis(page, False)
    check(trancada(page), 'voltou depois de 2 minutos: trancado')

    # Face ID que não confere: continua trancado, dá pra tentar de novo
    cdp.send('WebAuthn.setUserVerified', {'authenticatorId': aid, 'isUserVerified': False})
    page.click('#trGo'); page.wait_for_timeout(1500)
    check(trancada(page) and not page.is_disabled('#trGo'), 'rosto que não confere não abre')
    cdp.send('WebAuthn.setUserVerified', {'authenticatorId': aid, 'isUserVerified': True})

    # chave de acesso como saída
    page.click('#trKey'); page.wait_for_timeout(300)
    page.fill('#trTok', 'chave-errada-1234567890'); page.click('#trTokB'); page.wait_for_timeout(300)
    check('Essa não é a chave desta conta.' in txt(page, '#trErr') and trancada(page), 'chave errada não abre')
    shot(page, 'chave')
    page.fill('#trTok', tok); page.click('#trTokB'); until(page, "!document.querySelector('.gw-tr')", 5000)
    check(True, 'a chave de acesso certa abre')

    # largura de 320
    page.set_viewport_size({'width': 320, 'height': 700}); page.evaluate("claude.web.trava.agora()"); page.wait_for_timeout(500)
    check(page.evaluate("[...document.querySelectorAll('.gw-tr *')].every(e=>{const r=e.getBoundingClientRect();return r.width===0||r.right<=innerWidth+1})"), 'trava cabe em 320')
    shot(page, 'trancada-320')
    page.click('#trGo'); until(page, "!document.querySelector('.gw-tr')", 8000)
    page.set_viewport_size({'width': 390, 'height': 844})

    # desligar
    pagina(page); page.click('#sheetBody [data-vtrdes]'); page.wait_for_timeout(700)
    check(page.evaluate("localStorage.getItem('desatou-trava')") is None and 'Desligado' in txt(page, '#sheetBody'), 'desligou')
    fecha(page); page.reload(); page.wait_for_timeout(1500)
    check(not trancada(page), 'desligado, abre direto')
    ctx.close()

    # ---------- app do iPhone com o plugin (simulado) ----------
    BIO = """window.__bio=[];window.__bioResp={ok:true};window.Capacitor={Plugins:{Biometria:{
      disponivel:async()=>{__bio.push(['disponivel']);return{ok:true,tipo:'faceid'}},
      verificar:async(o)=>{__bio.push(['verificar',o&&o.motivo]);return window.__bioResp},
      privacidade:async(o)=>{__bio.push(['privacidade',!!(o&&o.ligada)])}}}};"""
    LOGA = "try{localStorage.setItem('gestor-token',%s);localStorage.setItem('fin-ob-later',String(Date.now()))}catch(e){}" % json.dumps(tok)
    ctx, page = novo(br, UAN, BIO + LOGA)
    page.goto(B + '/'); page.wait_for_timeout(3500)
    check(not trancada(page), 'app do iPhone abre direto sem a trava')
    pagina(page); page.wait_for_timeout(400)
    check(not page.is_disabled('#vtrLig'), 'dá pra ligar no app do iPhone')
    page.click('#vtrLig'); until(page, "!!document.querySelector('#sheetBody [data-vtrdes]')", 5000)
    bio = page.evaluate("__bio")
    check(['verificar', 'Ligar o Face ID pra abrir a Desatou'] in bio and ['privacidade', True] in bio, 'ligar pede o Face ID e liga a capa: %s' % bio)
    check(page.evaluate("JSON.parse(localStorage.getItem('desatou-trava')).via") == 'nativo', 'guardou que é pelo iPhone')
    fecha(page)
    page.reload(); page.wait_for_timeout(2000)
    bio = page.evaluate("__bio")
    check(['privacidade', True] in bio and ['verificar', 'Abrir a Desatou'] in bio, 'ao abrir, o Face ID vem sozinho: %s' % bio)
    check(not trancada(page), 'Face ID certo, o app abre sem tocar em nada')
    page.evaluate("window.__bioResp={ok:false,motivo:'cancelado'}"); page.evaluate("claude.web.trava.agora()"); page.wait_for_timeout(900)
    check(trancada(page) and txt(page, '#trErr') == '' and not page.is_disabled('#trGo'), 'cancelou: fica trancado, sem bronca')
    shot(page, 'iphone-cancelou')
    page.evaluate("window.__bioResp={ok:false,motivo:'bloqueado'}"); page.click('#trGo'); page.wait_for_timeout(500)
    check('travou' in txt(page, '#trErr'), 'Face ID bloqueado explica o que fazer')
    page.evaluate("window.__bioResp={ok:true}"); page.click('#trGo'); until(page, "!document.querySelector('.gw-tr')", 5000)
    pagina(page); page.click('#sheetBody [data-vtrdes]'); page.wait_for_timeout(500)
    check(['privacidade', False] in page.evaluate("__bio"), 'desligar tira a capa do iPhone')
    ctx.close()

    # ---------- app do iPhone antigo, sem o plugin ----------
    ctx, page = novo(br, UAN, LOGA)
    page.goto(B + '/'); page.wait_for_timeout(3500)
    pagina(page); page.wait_for_timeout(600)
    t = txt(page, '#sheetBody')
    check('Falta atualizar o app do iPhone' in t and page.is_disabled('#vtrLig'), 'app antigo avisa que falta atualizar: ' + t[:300])
    shot(page, 'app-antigo')
    ctx.close()
    br.close()

print('erros:', errs if errs else 'nenhum')
assert not errs, errs
print(f'{ok[0]} conferências passaram sem erros no console')
