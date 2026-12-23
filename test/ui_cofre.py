# Cofre de ponta a ponta no navegador, com uma chave de acesso de mentira (passkey com PRF):
# liga, confere que o servidor só guarda embaralhado, abre sozinho no mesmo aparelho,
# destranca num "aparelho novo" com a chave e com o código de recuperação, e desliga.
# Usa localhost (passkey não aceita endereço de IP). Roda depois de ./test/run.sh.
import os, re
from playwright.sync_api import sync_playwright
B = 'http://localhost:8787'
OUT = '/tmp/ui_cofre'
os.makedirs(OUT, exist_ok=True)
errs, fails = [], []
def ok(c, msg):
    print(('  ok  ' if c else '  FAIL') + ' ' + msg)
    if not c: fails.append(msg)

RAW = "fetch('/api/data',{headers:{authorization:'Bearer '+claude.web.token()},cache:'no-store'}).then(r=>r.json())"
GET = "(async()=>{const db=await claude.use('db');const d=await db.collection('debts').doc('teste0001').get();const s=await db.doc().get();return {paid:d.exists?d.data().paid:null,busca:s.exists&&s.data().cuidado?s.data().cuidado.busca:null}})()"

FECHA = """(()=>{const go=()=>new MutationObserver(()=>{for(const id of ['t3','cqv']){const t=document.getElementById(id);if(t&&!t.hidden&&!t.dataset.auto){t.dataset.auto='1';setTimeout(()=>{document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));setTimeout(()=>{t.dataset.auto=''},500)},300)}}}).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','class']});if(document.documentElement)go();else document.addEventListener('DOMContentLoaded',go)})()"""  # fecha sozinho a comemoração dos troféus de teste (só a dona vê)
with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='pt-BR', timezone_id='America/Sao_Paulo')
    ctx.add_init_script(FECHA);ctx.add_init_script("try{localStorage.setItem('gestor-cofre-depois','9999999999999')}catch(e){}")
    page = ctx.new_page()
    page.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    page.on('console', lambda m: m.type == 'error' and errs.append('console: ' + m.text))
    cdp = ctx.new_cdp_session(page)
    cdp.send('WebAuthn.enable', {'enableUI': False})
    auth = cdp.send('WebAuthn.addVirtualAuthenticator', {'options': {'protocol': 'ctap2', 'ctap2Version': 'ctap2_1', 'transport': 'internal', 'hasResidentKey': True, 'hasUserVerification': True, 'isUserVerified': True, 'automaticPresenceSimulation': True, 'hasPrf': True}})

    print('— conta e dados')
    page.goto(B + '/'); page.wait_for_timeout(1500)
    if page.is_visible('#gwGo'): page.click('#gwGo')
    page.click('#gwNewB'); page.wait_for_timeout(2500)
    page.evaluate("localStorage.setItem('fin-ob-later', String(Date.now()))")
    page.reload(); page.wait_for_timeout(2500)
    page.keyboard.press('Escape'); page.wait_for_timeout(400)
    page.evaluate("""(async()=>{const db=await claude.use('db');
      await db.doc().update({cuidado:{nome:'Fulano',busca:'FULANO',desc:'Pix pro Fulano'},budgets:{comida:1200,transporte:800,cuid:1000},perfil:{tom:'pistola'}});
      await db.collection('debts').doc('teste0001').set({name:'Cartão teste',total:900,paid:100});
      await db.collection('notes').doc('nota000001').set({text:'anotação secreta'});})()""")
    page.wait_for_timeout(1500)
    raw = page.evaluate(RAW)
    ok(raw['state']['cuidado']['busca'] == 'FULANO', 'antes do cofre o servidor guarda aberto')

    print('— ligar o cofre')
    page.click('[data-vprofile] >> visible=true'); page.wait_for_timeout(600)
    ok(page.is_visible('#mwVault'), 'o Cofre aparece no menu da dona'); page.screenshot(path=f'{OUT}/0-menu.png')
    page.click('#mwVault')
    page.wait_for_selector('#vgOn'); page.screenshot(path=f'{OUT}/1-cofre.png')
    page.click('#vgOn')
    page.wait_for_selector('#vgCode, #vgConf', timeout=15000)
    if page.is_visible('#vgConf'):
        print('       ↳ este aparelho pediu o segundo toque')
        page.click('#vgConf'); page.wait_for_selector('#vgCode', timeout=15000)
    code = page.inner_text('#vgCode').strip()
    ok(re.fullmatch(r'([0-9A-Z]{4}-){7}[0-9A-Z]{4}', code) is not None, 'código de recuperação: ' + code[:9] + '…')
    page.screenshot(path=f'{OUT}/2-codigo.png')
    page.click('#vgCopy'); page.wait_for_timeout(300)
    page.click('#vgSaved')
    page.wait_for_selector('text=Cofre ligado', timeout=20000); page.screenshot(path=f'{OUT}/3-ligado.png')
    page.click('#vgEnd'); page.wait_for_timeout(600)
    raw = page.evaluate(RAW)
    ok(raw['state'].get('$c') == 1 and all(d.get('$c') == 1 for d in raw['cols']['debts'] + raw['cols']['notes']), 'no servidor, tudo embaralhado')
    ok(not re.search(r'FULANO|Cart|secreta|pistola', str(raw)), 'nem nome, nem dívida, nem anotação aparecem no servidor')
    g = page.evaluate(GET); ok(g == {'paid': 100, 'busca': 'FULANO'}, 'no app continua tudo igual: ' + str(g))
    ok(page.evaluate("(()=>{const c=localStorage.getItem('gestor-cache-v1')||'';return c.includes('\"enc\"')&&!/FULANO|secreta/.test(c)})()"), 'o que fica guardado no aparelho também está trancado')

    print('— usar com o cofre ligado')
    page.evaluate("(async()=>{const db=await claude.use('db');await db.collection('debts').doc('teste0001').update({paid:300});await db.collection('debts').doc('teste0002').set({name:'Nova',total:50,paid:0});await db.doc().update({perfil:{tom:'calmo'}});})()")
    page.wait_for_timeout(2500)
    raw = page.evaluate(RAW)
    ok(all(d.get('$c') == 1 for d in raw['cols']['debts']) and len(raw['cols']['debts']) == 2, 'escritas novas saem trancadas')
    g = page.evaluate(GET); ok(g['paid'] == 300, 'remendo virou documento inteiro trancado: pago ' + str(g['paid']))

    print('— mesmo aparelho: abre sozinho')
    page.reload(); page.wait_for_timeout(3000)
    ok(not page.is_visible('#vlPk'), 'não pede chave no aparelho de sempre')
    g = page.evaluate(GET); ok(g['paid'] == 300, 'dados abertos depois de recarregar')

    print('— aparelho novo: destranca com a chave (Face ID)')
    page.evaluate("(async()=>{localStorage.removeItem('gestor-cache-v1');await new Promise(r=>{const q=indexedDB.deleteDatabase('gestor-cofre');q.onsuccess=q.onerror=q.onblocked=()=>r()})})()")
    page.reload()
    page.wait_for_selector('#vlPk', timeout=15000); page.screenshot(path=f'{OUT}/4-trancado.png')
    page.click('#vlPk'); page.wait_for_selector('#vlPk', state='detached', timeout=15000); page.wait_for_timeout(800)
    g = page.evaluate(GET); ok(g['paid'] == 300 and g['busca'] == 'FULANO', 'destrancou com a chave')

    print('— aparelho novo: destranca com o código')
    page.evaluate("(async()=>{localStorage.removeItem('gestor-cache-v1');await new Promise(r=>{const q=indexedDB.deleteDatabase('gestor-cofre');q.onsuccess=q.onerror=q.onblocked=()=>r()})})()")
    page.reload(); page.wait_for_selector('#vlRc', timeout=15000)
    page.click('#vlRc'); page.fill('#vlCode', 'AAAA-BBBB-CCCC-DDDD-EEEE-FFFF-GGGG-HHHH'); page.click('#vlRcB'); page.wait_for_timeout(1200)
    ok('não abre' in page.inner_text('#vlErr'), 'código errado não abre: ' + page.inner_text('#vlErr'))
    page.fill('#vlCode', code.lower().replace('-', ' ')); page.click('#vlRcB')
    page.wait_for_selector('#vlRc', state='detached', timeout=15000); page.wait_for_timeout(800)
    g = page.evaluate(GET); ok(g['paid'] == 300, 'destrancou com o código (minúsculo e com espaço também vale)')

    print('— cópia dos dados')
    ex = page.evaluate('claude.web.exportData()')
    ok(ex['state'].get('cuidado', {}).get('busca') == 'FULANO' and any(d.get('paid') == 300 for d in ex['cols']['debts']), 'a cópia sai aberta pra pessoa')
    page.evaluate("claude.web.importData({cols:{notes:[{id:'nota000002',text:'trazida'}]}})")
    raw = page.evaluate(RAW)
    ok(all(d.get('$c') == 1 for d in raw['cols']['notes']) and len(raw['cols']['notes']) == 2, 'cópia trazida entra trancada')

    print('— desligar')
    page.evaluate('claude.web.vault.open()'); page.wait_for_selector('#vgOff')
    page.screenshot(path=f'{OUT}/5-status.png')
    page.click('#vgOff'); page.click('#vgOff')
    page.wait_for_selector('text=Cofre desligado', timeout=20000); page.click('#vgEnd'); page.wait_for_timeout(600)
    raw = page.evaluate(RAW)
    ok(raw['state']['cuidado']['busca'] == 'FULANO' and not any('$c' in d for d in raw['cols']['debts']) and len(raw['cols']['notes']) == 2, 'servidor aberto de novo, nada perdido')
    g = page.evaluate(GET); ok(g['paid'] == 300, 'app segue igual')
    br.close()

bad = [e for e in errs if 'favicon' not in e]
print('\n'.join(bad) or 'sem erros no console')
print(('\n%d falha(s)' % len(fails)) if fails else '\ntudo certo')
