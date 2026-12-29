# Cofre pra todo mundo: a amiga (não é a dona) também tem o Cofre, recebe o convite pra trancar
# quando o app está parado no Início (nunca no meio do primeiro acesso), tranca sem Face ID
# (celular que não tem chave de acesso), guarda o código e destranca num "celular novo" só com ele.
# Também confere que, se o Face ID falhar, dá pra trancar sem ele. Roda depois de ./test/run.sh.
import re, time, os
from playwright.sync_api import sync_playwright
B = 'http://localhost:8787'
OUT = '/tmp/ui_cofre_todos'
os.makedirs(OUT, exist_ok=True)
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
FECHA = open(__file__.replace('ui_cofre_todos.py', 'ui.py')).read().split('FECHA = """')[1].split('"""')[0]
SEM_PASSKEY = "try{Object.defineProperty(window,'PublicKeyCredential',{value:undefined,configurable:true})}catch(e){}"
RAW = "fetch('/api/data',{headers:{authorization:'Bearer '+claude.web.token()},cache:'no-store'}).then(r=>r.json())"
VAULT = "fetch('/api/vault',{headers:{authorization:'Bearer '+claude.web.token()},cache:'no-store'}).then(r=>r.json())"
GET = "(async()=>{const db=await claude.use('db');const d=await db.collection('debts').doc('divida0001').get();return d.exists?d.data().name:null})()"
errs, fails = [], []
def ok(c, m):
    print(('  ok  ' if c else '  FAIL') + ' ' + m)
    if not c: fails.append(m)
def watch(p):
    p.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    p.on('console', lambda m: m.type == 'error' and 'status of 4' not in m.text and errs.append('console: ' + m.text))
def visivel(p, sel, timeout=15000):
    try: p.wait_for_selector(sel, state='visible', timeout=timeout); return True
    except Exception: return False

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    # a dona cria a conta e um convite
    c = br.new_context(viewport={'width': 390, 'height': 844}, user_agent=UA, is_mobile=True, has_touch=True, locale='pt-BR')
    c.add_init_script(FECHA); c.add_init_script("try{localStorage.setItem('gestor-cofre-depois','9999999999999')}catch(e){}")
    p = c.new_page(); p.goto(B + '/'); p.wait_for_timeout(1500)
    if p.is_visible('#gwGo'): p.click('#gwGo')
    p.click('#gwNewB'); p.wait_for_timeout(2500)
    code = p.evaluate("fetch('/api/invite',{method:'POST',headers:{authorization:'Bearer '+claude.web.token()}}).then(r=>r.json()).then(j=>j.code)")
    code2 = p.evaluate("fetch('/api/invite',{method:'POST',headers:{authorization:'Bearer '+claude.web.token()}}).then(r=>r.json()).then(j=>j.code)")
    ok(bool(code) and bool(code2), 'convites pras amigas: ' + str(code) + ', ' + str(code2)); c.close()

    print('— a amiga entra (celular sem chave de acesso)')
    c = br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, user_agent=UA, is_mobile=True, has_touch=True, locale='pt-BR', timezone_id='America/Sao_Paulo', accept_downloads=True)
    c.add_init_script(FECHA); c.add_init_script(SEM_PASSKEY)
    p = c.new_page(); watch(p)
    p.goto(B + '/?convite=' + code); p.wait_for_timeout(1500)
    if p.is_visible('#gwGo'): p.click('#gwGo')
    p.click('#gwNewB'); p.wait_for_timeout(7000)
    ok(p.evaluate("document.body.classList.contains('onb')") and not p.is_visible('#vgOn'), 'no meio do primeiro acesso, o convite do cofre espera')
    p.evaluate("localStorage.setItem('fin-ob-later', String(Date.now()))"); p.reload(); p.wait_for_timeout(1500)
    p.evaluate("(async()=>{const db=await claude.use('db');await db.collection('debts').doc('divida0001').set({name:'Empréstimo da amiga',total:700,paid:0})})()")
    ok(visivel(p, '#vgOn', 20000), 'parada no Início, a amiga recebe o convite pra trancar')
    t = p.inner_text('.gw-ov')
    ok('Tranque seus dados' in t and 'Agora não' in t and 'Face ID' not in t, 'sem chave de acesso, o convite não fala de Face ID')
    p.screenshot(path=f'{OUT}/1-convite.png')
    p.click('#vgX'); p.wait_for_timeout(500)
    ok(p.evaluate("+localStorage.getItem('gestor-cofre-depois')>Date.now()+20*3600e3"), '"Agora não" espera um dia')

    print('— o Cofre no menu da amiga')
    p.click('[data-vprofile] >> visible=true'); p.wait_for_timeout(700)
    ok(p.is_visible('#mwVault'), 'o Cofre aparece pra quem não é a dona')
    p.click('#mwVault'); ok(visivel(p, '#vgOn'), 'abre o cofre')
    p.click('#vgOn'); ok(visivel(p, '#vgCode'), 'sem Face ID, vai direto pro código')
    rc = p.inner_text('#vgCode').strip()
    ok(re.fullmatch(r'([0-9A-Z]{4}-){7}[0-9A-Z]{4}', rc) is not None, 'código de recuperação: ' + rc[:9] + '…')
    t = p.inner_text('.gw-ov'); ok('só este código abre' in t, 'explica que num celular novo só o código abre')
    p.screenshot(path=f'{OUT}/2-codigo.png')
    with p.expect_download() as d:
        p.click('#vgShare')
    ok(d.value.suggested_filename == 'codigo-cofre-desatou.txt', 'dá pra baixar o código em arquivo')
    p.click('#vgSaved')
    ok(visivel(p, 'text=Cofre ligado', 20000), 'cofre ligado')
    ok('use o código de recuperação' in p.inner_text('.gw-ov'), 'fala do código, não do Face ID')
    p.screenshot(path=f'{OUT}/3-ligado.png')
    p.click('#vgEnd'); p.wait_for_timeout(600)
    raw = p.evaluate(RAW); v = p.evaluate(VAULT)
    ok((raw['state'] is None or raw['state'].get('$c') == 1) and raw['cols']['debts'] and all(x.get('$c') == 1 for x in raw['cols']['debts']), 'no servidor, tudo embaralhado')
    ok('empr' not in str(raw).lower(), 'nem o nome da dívida aparece no servidor')
    ok([w['t'] for w in v['vault']['wraps']] == ['rc'], 'só o código de recuperação abre (sem Face ID): ' + str([w['t'] for w in v['vault']['wraps']]))
    ok(p.evaluate(GET) == 'Empréstimo da amiga', 'no app, tudo igual')
    p.keyboard.press('Escape'); p.wait_for_timeout(400)
    p.click('[data-vprofile] >> visible=true'); p.wait_for_timeout(700)
    ok('Ligado' in p.inner_text('#mwVault'), 'o menu mostra o cofre ligado')
    p.keyboard.press('Escape'); p.wait_for_timeout(500)
    p.click('[data-vprofile] >> visible=true'); p.wait_for_timeout(700); p.click('#mPriv'); p.wait_for_timeout(800)
    ok('Seus dados estão no cofre' in p.inner_text('#sheet'), '"Seus dados são seus" conta que está no cofre')
    p.keyboard.press('Escape'); p.wait_for_timeout(500)

    print('— celular novo: só o código abre')
    p.evaluate("(async()=>{localStorage.removeItem('gestor-cache-v1');await new Promise(r=>{const q=indexedDB.deleteDatabase('gestor-cofre');q.onsuccess=q.onerror=q.onblocked=()=>r()})})()")
    p.reload()
    ok(visivel(p, '#vlCode', 15000) and not p.is_visible('#vlPk'), 'pede o código direto, sem botão de Face ID')
    p.screenshot(path=f'{OUT}/4-trancado.png')
    p.fill('#vlCode', rc.lower()); p.click('#vlRcB')
    p.wait_for_selector('#vlCode', state='detached', timeout=15000); p.wait_for_timeout(800)
    ok(p.evaluate(GET) == 'Empréstimo da amiga', 'destrancou com o código')
    c.close()

    print('— Face ID que falha: tranca sem ele')
    c = br.new_context(viewport={'width': 390, 'height': 844}, user_agent=UA, is_mobile=True, has_touch=True, locale='pt-BR')
    c.add_init_script(FECHA); c.add_init_script("try{localStorage.setItem('gestor-cofre-depois','9999999999999')}catch(e){}")
    p = c.new_page(); watch(p)
    cdp = c.new_cdp_session(p); cdp.send('WebAuthn.enable', {'enableUI': False})
    # aparelho com chave de acesso, mas sem a parte que faz o cadeado (como iPhone antigo): o Face ID não serve pro cofre
    cdp.send('WebAuthn.addVirtualAuthenticator', {'options': {'protocol': 'ctap2', 'ctap2Version': 'ctap2_1', 'transport': 'internal', 'hasResidentKey': True, 'hasUserVerification': True, 'isUserVerified': True, 'automaticPresenceSimulation': True, 'hasPrf': False}})
    p.goto(B + '/?convite=' + code2); p.wait_for_timeout(1500)
    if p.is_visible('#gwGo'): p.click('#gwGo')
    p.click('#gwNewB'); p.wait_for_timeout(2500)
    p.evaluate("localStorage.setItem('fin-ob-later', String(Date.now()))"); p.reload(); p.wait_for_timeout(2500)
    p.click('[data-vprofile] >> visible=true'); p.wait_for_timeout(700); p.click('#mwVault')
    ok(visivel(p, '#vgOn') and 'Face ID' in p.inner_text('.gw-ov'), 'com chave de acesso, o cofre fala do Face ID')
    t0 = time.time(); p.click('#vgOn')
    ok(visivel(p, '#vgNoPk', 20000), 'o Face ID falhou e aparece "Trancar sem Face ID" (%.1f s)' % (time.time() - t0))
    p.screenshot(path=f'{OUT}/5-faceid-falhou.png')
    p.click('#vgNoPk'); ok(visivel(p, '#vgCode'), 'segue pro código')
    p.click('#vgCopy'); p.wait_for_timeout(300); p.click('#vgSaved')
    ok(visivel(p, 'text=Cofre ligado', 20000), 'trancou sem Face ID')
    v = p.evaluate(VAULT); ok([w['t'] for w in v['vault']['wraps']] == ['rc'], 'só com o código')
    c.close(); br.close()

bad = [e for e in errs if 'favicon' not in e]
print('\n'.join(bad) or 'sem erros no console')
print(('\n%d falha(s)' % len(fails)) if fails else '\ntudo certo')
