# Time fundador no app: cartão no Início e página com as 6 etapas, comemoração ao completar, convites do fundador,
# presente de quem entra pelo convite dele e o resumo no painel da conta principal. Roda depois de ./test/run.sh.
import json, os
from playwright.sync_api import sync_playwright
B = 'http://localhost:8787'
OUT = '/tmp/ui_fund'
os.makedirs(OUT, exist_ok=True)
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
FECHA = open(__file__.replace('ui_fundador.py', 'ui.py')).read().split('FECHA = """')[1].split('"""')[0]
API = "([p,m,b])=>fetch('/api/'+p,{method:m||'GET',headers:{authorization:'Bearer '+claude.web.token(),'content-type':'application/json'},body:b?JSON.stringify(b):undefined}).then(r=>r.json())"
PUSH = """async()=>{const k=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']),raw=new Uint8Array(await crypto.subtle.exportKey('raw',k.publicKey)),
 b=u=>btoa(String.fromCharCode(...u)).replace(/\\+/g,'-').replace(/\\//g,'_').replace(/=+$/,''),a=crypto.getRandomValues(new Uint8Array(16));
 return fetch('/api/push/sub',{method:'POST',headers:{authorization:'Bearer '+claude.web.token(),'content-type':'application/json'},body:JSON.stringify({subscription:{endpoint:'https://127.0.0.1:8790/push/ui-fund',keys:{p256dh:b(raw),auth:b(a)}}})}).then(r=>r.json())}"""
errs, n, ok_ = [], [0], [0]
def check(c, msg):
    assert c, msg
    ok_[0] += 1
def shot(page, nome):
    n[0] += 1; page.screenshot(path=f'{OUT}/{n[0]:02d}-{nome}.png')
def until(page, js, timeout=15000):
    import time
    t0 = time.time()
    while time.time() - t0 < timeout / 1000:
        try:
            if page.evaluate(js): return True
        except Exception: pass
        page.wait_for_timeout(250)
    raise AssertionError('esperei demais: ' + js[:120])
def fecha(page): page.evaluate("document.querySelector('#scrim')&&document.querySelector('#scrim').click()"); page.wait_for_timeout(800)
def novo(br, init=''):
    ctx = br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, user_agent=UA, is_mobile=True, has_touch=True, locale='pt-BR', timezone_id='America/Sao_Paulo')
    ctx.add_init_script(FECHA); ctx.add_init_script("try{localStorage.setItem('gestor-cofre-depois','9999999999999')}catch(e){}")
    if init: ctx.add_init_script(init)
    page = ctx.new_page()
    page.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    page.on('console', lambda m: m.type == 'error' and 'Failed to load resource' not in m.text and errs.append('console: ' + m.text))
    return ctx, page
def entra(page, code):
    page.goto(B + '/?convite=' + code); page.wait_for_timeout(1500)
    if page.is_visible('#gwGo'): page.click('#gwGo'); page.wait_for_timeout(300)
    page.click('#gwNewB'); page.wait_for_timeout(3000)
    page.evaluate("localStorage.setItem('fin-ob-later', String(Date.now()))"); page.reload(); page.wait_for_timeout(3500)

with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    # a conta principal, só pela API
    dona, pd = novo(br)
    pd.goto(B + '/'); pd.wait_for_timeout(800)
    A = pd.evaluate("fetch('/api/register',{method:'POST',headers:{'content-type':'application/json'},body:'{}'}).then(r=>r.json()).then(j=>j.token)")
    code = pd.evaluate("(t)=>fetch('/api/invite',{method:'POST',headers:{authorization:'Bearer '+t}}).then(r=>r.json()).then(j=>j.code)", A)

    # ---------- candidato ----------
    ctx, page = novo(br, "document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='#cqPop,#t3{display:none!important}';document.head.appendChild(s)})")
    cdp = ctx.new_cdp_session(page); cdp.send('WebAuthn.enable', {'enableUI': False})
    cdp.send('WebAuthn.addVirtualAuthenticator', {'options': {'protocol': 'ctap2', 'ctap2Version': 'ctap2_1', 'transport': 'internal', 'hasResidentKey': True, 'hasUserVerification': True, 'isUserVerified': True, 'automaticPresenceSimulation': True, 'hasPrf': True}})
    entra(page, code)
    page.wait_for_selector('#vGreet .vfplaca[data-vfund]', timeout=10000)
    t = page.inner_text('#vGreet .vfplaca')
    check('de 6' in t and page.inner_text('#vFund').strip() == '', 'a plaquinha do time fundador, no topo do Início, sem cartão: ' + t)
    page.evaluate("document.querySelector('.vv').scrollTo?0:0"); shot(page, 'inicio-candidato')
    page.click('#vGreet .vfplaca'); page.wait_for_selector('#sheetBody [data-vfundpg]'); page.wait_for_timeout(700)
    t = page.inner_text('#sheetBody')
    check('Entre pro time fundador' in t and '1 ano de Plus' in t and '3 convites' in t and '31 de janeiro' in t, 'página explica o prêmio e o prazo')
    check(page.evaluate("document.querySelectorAll('#sheetBody .vfund-e, #sheetBody [data-vetapa]').length") == 6, 'mostra as 6 etapas')
    shot(page, 'pagina-candidato')
    page.click('#sheetBody [data-vetapa=inst]'); page.wait_for_timeout(900)
    check('Adicionar à Tela de Início' in page.inner_text('#sheetBody'), 'a etapa de instalar ensina o passo a passo')
    page.evaluate("document.querySelector('#sheetBody [data-vback], .vnav [data-vback]')&&document.querySelector('#sheetBody [data-vback], .vnav [data-vback]').click()"); page.wait_for_timeout(700)
    fecha(page)

    # ---------- faz as etapas ----------
    page.evaluate("(async()=>{const db=await claude.use('db');await db.doc().update({perfil:{nome:'Rafa',tom:'lata',respostas:{}}})})()"); page.wait_for_timeout(800)
    page.evaluate(API, ['uso', 'POST', {'s': 60, 't': 3, 'o': 1, 'inst': True, 'perfil': True}])
    page.evaluate(API, ['doc/extrato/conta1', 'PUT', {'data': {'inst': 'Banco', 'tipo': 'conta', 't': []}}])
    check(page.evaluate(PUSH).get('ok') is not None, 'notificação inscrita')
    page.evaluate(API, ['_dev', 'POST', {'dias': 7}])
    page.evaluate("FUND.carrega(true)"); page.wait_for_timeout(900)
    r = page.evaluate("FUND.status()")
    check(r['status'] == 'candidato' and sum(1 for e in r['etapas'] if e['ok']) == 5, 'cinco etapas feitas: %s' % [e['id'] for e in r['etapas'] if not e['ok']])
    # o cofre, pelo caminho de verdade
    page.click('.vavab'); page.wait_for_selector('#mwVault'); page.wait_for_timeout(500)
    check('Time fundador' in page.inner_text('#sheetBody') and '5 de 6 etapas' in page.inner_text('#sheetBody'), 'a linha em Meu perfil mostra o progresso')
    page.click('#mwVault'); page.wait_for_selector('#vgOn'); page.click('#vgOn'); page.wait_for_selector('#vgCode, #vgConf', timeout=15000)
    if page.is_visible('#vgConf'): page.click('#vgConf'); page.wait_for_selector('#vgCode', timeout=15000)
    page.click('#vgCopy'); page.wait_for_timeout(200); page.click('#vgSaved')
    page.wait_for_selector('text=Cofre ligado', timeout=20000); page.click('#vgEnd'); page.wait_for_timeout(800)
    fecha(page)
    # volta pro app: o servidor confere e vira fundador; o troféu de ouro comemora
    page.evaluate("Object.defineProperty(document,'hidden',{configurable:true,get:()=>false});document.dispatchEvent(new Event('visibilitychange'))")
    until(page, "window.FUND&&FUND.status()&&FUND.status().status==='fundador'", timeout=15000)
    check(True, 'completou as 6 etapas: time fundador')
    until(page, "(()=>{const v=document.querySelector('#cqv');return v&&!v.hidden&&/Time fundador/.test(v.innerText)})()", timeout=25000)
    page.wait_for_timeout(1300); shot(page, 'comemoracao')
    check(True, 'comemoração de ouro do time fundador')
    page.evaluate("(()=>{const x=document.querySelector('#cqv [data-cqx], #cqv .cqx, #cqv button[aria-label=Fechar]');x&&x.click()})()"); page.keyboard.press('Escape'); page.wait_for_timeout(1500)
    for _ in range(6):
        if not page.evaluate("(()=>{const v=document.querySelector('#cqv');return v&&!v.hidden})()"): break
        page.keyboard.press('Escape'); page.wait_for_timeout(1200)

    # ---------- fundador: convites ----------
    until(page, "/3 convites/.test((document.querySelector('#vGreet .vfplaca')||{}).innerText||'')", timeout=8000)
    check('3 convites' in page.inner_text('#vGreet .vfplaca') and 'Você é do time fundador' in page.get_attribute('#vGreet .vfplaca', 'aria-label'), 'a plaquinha do Início mostra os convites pra dar')
    page.click('#vGreet .vfplaca'); page.wait_for_selector('#sheetBody [data-vfundpg]'); page.wait_for_timeout(700)
    t = page.inner_text('#sheetBody')
    check('Você é do time fundador' in t and '1 ano de Plus garantido' in t and page.evaluate("document.querySelectorAll('#sheetBody [data-vfnovo]').length") == 3, 'página do fundador com 3 convites pra criar')
    page.click('#sheetBody [data-vfnovo]'); until(page, "document.querySelectorAll('#sheetBody .vfund-code').length===1", timeout=8000); page.wait_for_timeout(600)
    fcode = page.inner_text('#sheetBody .vfund-code')
    check(len(fcode) == 6 and 'Ainda não usado' in page.inner_text('#sheetBody'), 'convite criado: ' + fcode)
    lay = page.evaluate("(()=>{const r=document.querySelector('#sheetBody .vfund-code').getBoundingClientRect(),b=document.querySelector('#sheetBody [data-vfshare]').getBoundingClientRect();return{w:r.width,h:r.height,bw:b.width}})()")
    check(lay['w'] > 60 and lay['h'] < 30 and lay['bw'] < 140, 'o código fica numa linha e o botão Mandar é pequeno: %s' % lay)
    ctx.grant_permissions(['clipboard-read', 'clipboard-write'], origin=B)
    page.click('#sheetBody [data-vfshare]'); page.wait_for_timeout(500)
    clip = page.evaluate("navigator.clipboard.readText().catch(()=>'')")
    check(fcode in clip and '6 meses de Plus' in clip and 'Desatou' in clip, 'mandar o convite copia a mensagem com o código')
    shot(page, 'pagina-fundador')
    page.set_viewport_size({'width': 320, 'height': 700}); page.wait_for_timeout(400)
    check(page.evaluate("[...document.querySelectorAll('#sheetBody [data-vfundpg] *')].every(e=>{const r=e.getBoundingClientRect();return r.width===0||r.right<=innerWidth+1})"), 'a página cabe em 320')
    shot(page, 'pagina-fundador-320')
    page.set_viewport_size({'width': 390, 'height': 844})
    fecha(page)

    # ---------- quem entra pelo convite do fundador ----------
    ctx2, p2 = novo(br, "document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='#cqPop,#cqv,#t3{display:none!important}';document.head.appendChild(s)})")
    entra(p2, fcode)
    until(p2, "[...document.querySelectorAll('#vFund .vped,#vFund .vfaixa')].some(e=>e.offsetParent)", timeout=10000)
    check('Você ganhou 6 meses de Plus' in p2.inner_text('#vFund'), 'quem chega pelo fundador vê o presente no Início')
    shot(p2, 'inicio-convidado')
    p2.click('#vFund [data-vfund]:visible'); p2.wait_for_selector('#sheetBody [data-vfundpg]'); p2.wait_for_timeout(600)
    check('6 meses de Plus' in p2.inner_text('#sheetBody') and 'Começa a contar quando o Plus passar a ser cobrado' in p2.inner_text('#sheetBody'), 'página do presente')
    fecha(p2)
    p2.click('#vFund [data-vfundx]:visible'); p2.wait_for_timeout(500)
    check(p2.inner_text('#vFund').strip() == '', 'o X tira o cartão do presente')
    p2.reload(); p2.wait_for_timeout(3500)
    check(p2.inner_text('#vFund').strip() == '', 'e ele não volta')
    p2.click('.vavab'); p2.wait_for_selector('#mwVault'); p2.wait_for_timeout(400)
    check('Seu presente' in p2.inner_text('#sheetBody') and not p2.evaluate("!!document.querySelector('#sheetBody [data-vpage=convites]')"), 'em Meu perfil fica o presente, sem convidar')
    ctx2.close()

    # o fundador vê o convite usado
    page.evaluate("FUND.carrega(true)"); page.wait_for_timeout(800)
    check(page.evaluate("FUND.status().convites[0].usado>0"), 'o convite aparece como usado pro fundador')

    # ---------- painel da conta principal ----------
    pd.evaluate("(t)=>{localStorage.setItem('gestor-token',t);localStorage.setItem('fin-ob-later',String(Date.now()))}", A)
    pd.reload(); pd.wait_for_timeout(3500)
    pd.evaluate("VIO.PG.convites()"); until(pd, "/Time fundador/.test(document.querySelector('#sheetBody').innerText)", timeout=10000); pd.wait_for_timeout(600)
    t = pd.inner_text('#sheetBody')
    check('Time fundador: 1 de 1' in t and 'Convites dos fundadores: 1 usado de 1' in t, 'o painel resume o time fundador: ' + t[:160])
    shot(pd, 'painel')
    pd.click('#sheetBody [data-pn]'); pd.wait_for_timeout(900)
    t = pd.inner_text('#sheetBody')
    check('Time fundador desde' in t and '1 convite usado, 2 pra dar' in t and 'Usou o app em 7 dias' in t and 'Mandou o extrato' in t, 'a pessoa no painel mostra as etapas e o selo')
    shot(pd, 'painel-pessoa')
    br.close()

print('erros:', errs if errs else 'nenhum')
assert not errs, errs
print(f'{ok_[0]} conferências passaram sem erros no console')
