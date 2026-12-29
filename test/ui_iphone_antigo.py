# iPhone 7 com iOS 15.8: o app reconhece o aparelho pela identificação do Safari e pela tela, e fala a verdade sobre o que ele
# não tem: notificação (só do iOS 16.4 pra cima), Face ID (ele tem Touch ID) e a chave do cofre pelo rosto (só do iOS 18).
# Isto roda no Chrome fingindo o aparelho. O que quebrava no Safari antigo está no test/velhos.mjs e no test/ios15/.
# Roda depois de ./test/run.sh.
import os, json
from playwright.sync_api import sync_playwright
B = 'http://127.0.0.1:8787'
OUT = '/tmp/ui_iphone_antigo'; os.makedirs(OUT, exist_ok=True)
UA15 = 'Mozilla/5.0 (iPhone; CPU iPhone OS 15_8_8 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.6.8 Mobile/15E148 Safari/604.1'
UA17 = UA15.replace('15_8_8', '17_6_1').replace('15.6.8', '17.6')
UA18 = UA15.replace('15_8_8', '18_1').replace('15.6.8', '18.1')
FECHA = open(os.path.dirname(os.path.abspath(__file__)) + '/ui.py').read().split('FECHA = """')[1].split('"""')[0]
SEMPOP = "document.addEventListener('DOMContentLoaded',()=>{const e=document.createElement('style');e.textContent='#cqPop,#cqv,#t3{display:none!important}';document.head.appendChild(e)})"
# o Safari 15 tem chave de acesso (passkey), mas não o PRF: a chave nasce e não entrega o segredo. Conta quantas vezes o app pediu
CHAVE = """window.__pk=0;window.PublicKeyCredential=window.PublicKeyCredential||function(){};
{const c={create:async()=>{window.__pk++;return {rawId:new Uint8Array(16).buffer,getClientExtensionResults:()=>({})}},get:async()=>{window.__pk++;return {rawId:new Uint8Array(16).buffer,getClientExtensionResults:()=>({})}}};
 Object.defineProperty(navigator,'credentials',{value:c,configurable:true})}"""
# e nada de notificação de site
SEMPUSH = "for(const k of ['PushManager','Notification'])try{delete window[k]}catch(e){}"
erros, falhas, n = [], [], [0]
def ok(c, m):
    print(('  ok  ' if c else '  FAIL') + ' ' + m)
    if not c: falhas.append(m)
def foto(p, nome): n[0] += 1; p.screenshot(path=f'{OUT}/{n[0]:02d}-{nome}.png')

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    def novo(ua, w, h, *ini, instalado=True):
        c = br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, user_agent=ua, is_mobile=True, has_touch=True, locale='pt-BR', timezone_id='America/Sao_Paulo')
        for s in (FECHA, SEMPOP, "try{localStorage.setItem('gestor-cofre-depois','9999999999999')}catch(e){}", *ini): c.add_init_script(s)
        if instalado: c.add_init_script("Object.defineProperty(navigator,'standalone',{value:true})")
        p = c.new_page(); p.on('pageerror', lambda e: erros.append(str(e)))
        p.on('console', lambda m: m.type == 'error' and 'fonts.g' not in m.text and 'ERR_' not in m.text and 'status of 4' not in m.text and erros.append(m.text))
        return p
    txt = lambda p, s: (p.inner_text(s) if p.query_selector(s) else '').replace('\u00a0', ' ').replace('\n', ' ')
    def api(p, path, metodo='GET', corpo=None, tok=None):
        return p.evaluate("([t,p,m,b])=>fetch('/api/'+p,{method:m,headers:{...(t?{authorization:'Bearer '+t}:{}),'content-type':'application/json'},body:b==null?undefined:JSON.stringify(b)}).then(r=>r.json())", [tok, path, metodo, corpo])

    print('— a entrada, no Safari')
    p0 = novo(UA18, 390, 844); p0.goto(B + '/'); p0.wait_for_timeout(900)
    dona = api(p0, 'register', 'POST', {})['token']; cod = api(p0, 'invite', 'POST', tok=dona)['code']; p0.context.close()
    p = novo(UA15, 375, 667, SEMPUSH, CHAVE, instalado=False); p.goto(B + '/?convite=' + cod); p.wait_for_timeout(1500); t = txt(p, '#gwInstall')
    ok('Primeiro, instale no iPhone' in t and 'notifica' not in t, 'pede pra instalar sem prometer notificação: ' + t[:90]); foto(p, 'entrada')
    p2 = novo(UA18, 390, 844, instalado=False); p2.goto(B + '/?convite=' + cod); p2.wait_for_timeout(1500)
    ok('É pelo ícone que as notificações funcionam' in txt(p2, '#gwInstall'), 'num iPhone novo, a frase continua'); p2.context.close(); p.context.close()

    print('— o convidado, com o app instalado')
    p = novo(UA15, 375, 667, SEMPUSH, CHAVE); p.goto(B + '/?convite=' + cod); p.wait_for_timeout(1500)
    if p.is_visible('#gwGo'): p.click('#gwGo'); p.wait_for_timeout(300)
    p.click('#gwNewB'); p.wait_for_timeout(3000); tok = p.evaluate("localStorage.getItem('gestor-token')")
    perfil = {'v': 1, 'tipo': 'recomeco', 'tracos': [], 'tom': 'lata', 'nome': 'Rafa', 'nasc': '1994-05-10', 'renda': 3500, 'varia': False, 'sobra': 600, 'respostas': {'hoje': 'vermelho', 'pega': ['dividas'], 'motivo': ['dividas'], 'entra': ['salario'], 'renda': 3500, 'sobra': 600}, 'at': 1766000000000}
    api(p, 'state', 'PUT', {'data': {'perfil': perfil}}, tok); p.evaluate("localStorage.setItem('desatou-avisos-teste','1')"); p.reload(); p.wait_for_timeout(9000)
    ok(p.evaluate("claude.web.semAviso()") is True and p.evaluate("claude.web.isStandalone()") is True, 'reconhece o iPhone que não recebe notificação')
    ok(txt(p, '#vAvs').strip() == '', 'o Início não oferece ligar os avisos')
    abre = lambda js, ms=900: (p.evaluate(js), p.wait_for_timeout(ms))
    abre("GWdev.avisos.pagina()"); t = txt(p, '#sheetBody')
    ok('não recebe notificação' in t and 'iOS 16.4' in t and 'sino do Início' in t and not p.query_selector('#wpOn') and not p.query_selector('[data-avinst]'), 'Notificações explica, sem botão que não funciona: ' + t[:120]); foto(p, 'notificacoes')
    abre("GWdev.PG.instalar()"); t = txt(p, '#sheetBody'); ok('abre como app, sem a barra' in t and 'notifica' not in t, 'Instalar o app não promete notificação')

    print('— Time fundador')
    p.wait_for_timeout(6000) # a medição de uso sai sozinha
    r = api(p, 'fundador', tok=tok); e = next(x for x in r['etapas'] if x['id'] == 'avisos')
    ok(r['status'] == 'candidato' and e['ok'] and e.get('nao') is True, 'a etapa das notificações já conta: ' + json.dumps(e))
    abre("GWdev.PG.fundador()", 2200); t = txt(p, '#sheetBody')
    ok('O seu iPhone não recebe notificação de site. Já conta como feita' in t and not p.query_selector('[data-vetapa=avisos]'), 'a página diz por quê e não manda fazer'); foto(p, 'fundador')

    print('— Touch ID')
    p.evaluate("document.querySelector('#scrim')&&document.querySelector('#scrim').click()"); p.wait_for_timeout(700); abre("document.querySelector('[data-vprofile]').click()", 1200)
    t = txt(p, '#sheetBody [data-vpage=trava]'); ok('Touch ID pra abrir' in t and 'Pede a sua digital' in t, 'iPhone com botão: ' + t)
    abre("GWdev.PG.trava()"); t = txt(p, '#sheetBody'); ok('Touch ID pra abrir' in t and 'A sua digital fica no iPhone' in t and 'Se o Touch ID falhar' in t and 'Ligar o Touch ID' in t and 'Face ID' not in t, 'a página inteira fala em Touch ID'); foto(p, 'trava')

    print('— cofre')
    ok(p.evaluate("window.__pk") == 0, 'até aqui, nenhum pedido de digital')
    abre("claude.web.vault.open()"); t = txt(p, '.gw-ov'); ok('Face ID' not in t and 'Touch ID' not in t and 'código de recuperação' in t, 'o convite do cofre fala só do código')
    p.click('#vgOn'); p.wait_for_selector('#vgCode', timeout=8000)
    ok(p.evaluate("window.__pk") == 0, 'vai direto pro código, sem pedir a digital à toa'); foto(p, 'codigo')
    p.wait_for_timeout(6300); p.click('#vgSaved'); p.wait_for_selector('#vgEnd', timeout=20000); t = txt(p, '.gw-ov')
    ok('Cofre ligado' in t and 'use o código de recuperação' in t and p.evaluate("claude.web.vault.status().on") is True, 'tranca e confere: ' + t[:80]); p.context.close()

    print('— outros iPhones')
    for nome, ua, w, h, bio, aviso, pede in (('SE novo, iOS 18', UA18, 375, 667, 'Touch ID', False, True), ('com ilha, iOS 18', UA18, 393, 852, 'Face ID', False, True), ('iOS 17', UA17, 390, 844, 'Face ID', False, False)):
        q = novo(ua, w, h, CHAVE); q.goto(B + '/'); q.wait_for_timeout(700); q.evaluate("t=>localStorage.setItem('gestor-token',t)", tok); q.reload(); q.wait_for_timeout(4000)
        s = q.evaluate("[claude.web.trava.status().nome,claude.web.semAviso()]"); ok(s == [bio, aviso], f'{nome}: {s}'); q.context.close()
        # conta nova, pra ver o convite do cofre
        q = novo(ua, w, h, CHAVE); q.goto(B + '/'); q.wait_for_timeout(700); k = api(q, 'invite', 'POST', tok=dona)['code']; nt = api(q, 'register', 'POST', {'invite': k})['token']
        q.evaluate("t=>localStorage.setItem('gestor-token',t)", nt); q.evaluate("localStorage.setItem('fin-ob-later',String(Date.now()))"); q.reload(); q.wait_for_timeout(4500); q.evaluate("claude.web.vault.open()"); q.wait_for_timeout(600)
        q.click('#vgOn'); q.wait_for_timeout(1200); ok((q.evaluate("window.__pk") > 0) == pede, f'{nome}: o cofre ' + ('pede o rosto ou a digital' if pede else 'vai direto pro código')); q.context.close()
    br.close()
print('erros no console:', len(erros), erros[:3]); print(f'{len(falhas)} falhas' if falhas or erros else 'tudo certo'); raise SystemExit(1 if falhas or erros else 0)
