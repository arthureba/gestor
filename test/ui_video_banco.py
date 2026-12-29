# O vídeo que ensina a conectar o banco (web/conecta_video.js): abre no primeiro toque, com som, pula, volta 10 s, não abre
# sozinho de novo, e o cartão aparece em cima do guia (web/itemid.js) nas três telas. Roda depois de ./test/run.sh.
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
B = 'http://127.0.0.1:8787'
FECHA = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ui.py')).read().split('FECHA = """')[1].split('"""')[0]
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1 GestorApp/1'
os.makedirs('/tmp/ui', exist_ok=True); errs = []; ok = [0]
def check(c, m):
    assert c, m
    ok[0] += 1; print('  ok  ' + m)
def ate_o_banco(page):
    ty = lambda: page.evaluate("document.getElementById('ob').dataset.ty")
    for _ in range(40):
        t = ty(); page.wait_for_timeout(300)
        if t == 'bank': return
        if t in ('intro', 'trust', 'date'): page.click('#obCard [data-obgo]')
        elif t == 'text': page.fill('#obIn', 'Bia'); page.click('#obCard [data-obgo]')
        elif t == 'money': page.fill('#obIn', '3000'); page.click('#obCard [data-obgo]')
        elif t == 'multi': page.click('#obCard .opt'); page.click('#obCard [data-obgo]')
        elif t in ('tone', 'one'): page.click('#obCard .opt'); page.wait_for_timeout(450)
        elif t == 'dream': page.click('#obSkip')
        elif t == 'debts': page.click('#dvNone')
    page.screenshot(path='/tmp/ui/preso.png'); raise AssertionError('não cheguei no banco')
V = "document.querySelector('#cvd video')"
with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--autoplay-policy=user-gesture-required'])
    ctx = br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, user_agent=UA, is_mobile=True, has_touch=True, locale='pt-BR', timezone_id='America/Sao_Paulo')
    ctx.add_init_script(FECHA); ctx.add_init_script("try{localStorage.setItem('gestor-cofre-depois','9999999999999');localStorage.setItem('desatou-video-banco-teste','1')}catch(e){}")
    page = ctx.new_page(); page.on('pageerror', lambda e: errs.append(str(e))); page.on('console', lambda m: m.type == 'error' and 'Failed to load resource' not in m.text and errs.append(m.text))
    page.goto(B + '/?convite=k7q2mz')
    for _ in range(40):
        if page.locator('.gw-ov button').count(): break
        page.wait_for_timeout(250)
    page.wait_for_timeout(600); page.click('#gwJoin') if page.locator('#gwJoin').count() else page.click('.gw-ov button:has-text("Criar meu acesso")')
    for _ in range(80):
        if page.evaluate("!!(document.getElementById('ob')&&document.getElementById('ob').dataset.ty)"): break
        page.wait_for_timeout(250)
    ate_o_banco(page)
    check(not page.evaluate("GWdev.videoBanco.on"), 'antes de tocar em conectar, nada de vídeo')
    page.click('#obCard [data-bkm=pluggy]'); page.wait_for_timeout(1500)
    check(page.evaluate("GWdev.videoBanco.on") and page.evaluate(f"!{V}.paused&&!{V}.muted&&{V}.currentTime>.4"), 'tocou em Conectar o banco: o vídeo abre tocando, com som')
    check(page.is_hidden('#cvd .nvv-play'), 'sem botão de tocar por cima'); page.screenshot(path='/tmp/ui/vb-1-video.png')
    q = page.evaluate("(()=>{const r=document.querySelector('#cvd .nvv-quadro').getBoundingClientRect();return [r.left,r.top,r.width,r.height]})()"); check(q == [0, 0, 390, 844], 'tela cheia: ' + str(q))
    page.mouse.click(195, 420); page.wait_for_timeout(300); check(page.evaluate(f"{V}.paused") and page.is_visible('#cvd .nvv-play'), 'toque pausa')
    page.click('#cvd [data-cvd=play]'); page.wait_for_timeout(400); check(page.evaluate(f"!{V}.paused"), 'e toca de novo')
    page.evaluate(f"{V}.currentTime=30"); page.wait_for_timeout(500); page.click('#cvd [data-cvd=volta]'); page.wait_for_timeout(500); t = page.evaluate("GWdev.videoBanco.t"); check(19.5 < t < 22, f'10 s volta dez segundos: {t:.1f}')
    page.click('#cvd [data-cvd=fecha]'); page.wait_for_timeout(500); check(page.is_hidden('#cvd') and page.is_visible('#obBkId'), 'Pular leva pro guia')
    check(page.locator('#obCard .gb>.cvb').count() == 1 and 'Eu te mostro como faz' in page.inner_text('#obCard .cvb'), 'o cartão do vídeo fica em cima do guia'); page.screenshot(path='/tmp/ui/vb-2-campos.png')
    page.click('#bkGo'); page.wait_for_timeout(900)
    check(page.locator('#obCard .cvb').count() == 1 and page.is_visible('#obBkItem'), 'faltou código: o guia e o cartão continuam, um só')
    page.click('#obCard [data-bkm=""]'); page.wait_for_timeout(400); page.click('#obCard [data-bkm=pluggy]'); page.wait_for_timeout(700); check(not page.evaluate("GWdev.videoBanco.on"), 'da segunda vez não abre sozinho')
    page.click('#obCard [data-cvabre]'); page.wait_for_timeout(800); check(page.evaluate(f"GWdev.videoBanco.on&&!{V}.paused&&{V}.currentTime<3"), 'mas o cartão abre do começo')
    page.evaluate(f"{V}.currentTime={V}.duration-.4"); page.wait_for_timeout(1500); check(page.is_hidden('#cvd'), 'acabou, fecha sozinho')
    # as duas folhas do app, sem passar pelo resto da entrada
    page.evaluate("document.getElementById('ob').style.display='none';GWdev.PG.bancoNovo()"); page.wait_for_timeout(900)
    check(page.locator('#wbForm .gb>.cvb').count() == 1, 'Conectar o banco, pelo menu: cartão em cima do guia'); page.screenshot(path='/tmp/ui/vb-3-menu.png')
    page.evaluate("GWdev.S.bank={...GWdev.S.bank,status:'ok',fonte:'pluggy',bancos:[{id:'a',inst:'Banco',cartoes:[]}]};GWdev.PG.bancoNovo()"); page.wait_for_timeout(900)
    if page.locator('#vbItem').count():
        check(page.inner_text('.gb[data-gb=vb]>.cvb strong') == 'Onde fica o Item ID?', 'Outro banco: o cartão fala do Item ID'); page.screenshot(path='/tmp/ui/vb-4-outro.png')
        page.click('.gb[data-gb=vb]>.cvb'); page.wait_for_timeout(1300); t = page.evaluate("GWdev.videoBanco.t"); check(46.7 < t < 50.7, f'e o vídeo começa nele: {t:.1f} s')
        page.keyboard.press('Escape'); page.wait_for_timeout(400); check(page.is_hidden('#cvd'), 'Esc fecha')
    else: print('   (Outro banco não abriu: limite do plano)')
    check(not errs, 'sem erro no console: ' + str(errs[:3])); br.close()
print(f'TUDO CERTO: {ok[0]}')
