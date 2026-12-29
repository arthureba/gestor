# Foto de perfil: pôr pela galeria, ajustar no círculo (arrastar e zoom), ver no Início, em Meu perfil e nas outras abas,
# trocar e remover pela folha de ações, continuar depois de recarregar e ficar trancada no servidor com o cofre ligado.
# Usa localhost (o cofre usa passkey, que não aceita endereço de IP). Roda depois de ./test/run.sh.
import base64, io, json, os, re
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright
B = 'http://localhost:8787'
OUT = '/tmp/ui_foto'
os.makedirs(OUT, exist_ok=True)
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
FECHA = open(__file__.replace('ui_foto.py', 'ui.py')).read().split('FECHA = """')[1].split('"""')[0]
RAW = "fetch('/api/data',{headers:{authorization:'Bearer '+claude.web.token()},cache:'no-store'}).then(r=>r.json())"
errs, n, ok_ = [], [0], [0]
def check(c, msg):
    assert c, msg
    ok_[0] += 1
def shot(page, nome):
    n[0] += 1; page.screenshot(path=f'{OUT}/{n[0]:02d}-{nome}.png')
def until(page, js, timeout=15000):
    page.wait_for_function(js, timeout=timeout)

# foto de teste: metade vermelha, metade azul, círculo verde no meio
foto = f'{OUT}/teste.jpg'
im = Image.new('RGB', (1600, 1000), (220, 40, 40)); d = ImageDraw.Draw(im)
d.rectangle([800, 0, 1600, 1000], fill=(40, 60, 220)); d.ellipse([720, 420, 880, 580], fill=(40, 200, 80))
im.save(foto, quality=92)
def centro(url):
    b = base64.b64decode(url.split(',', 1)[1]); i = Image.open(io.BytesIO(b)).convert('RGB')
    return i.size, i.getpixel((i.width // 2, i.height // 2)), len(b)
def cor(px):
    r, g, b = px
    return 'verde' if g > 150 and r < 120 else 'vermelho' if r > 150 and b < 120 else 'azul' if b > 150 and r < 120 else '?'

def escolhe(page, alvo):
    with page.expect_file_chooser() as fc:
        page.click(alvo)
    fc.value.set_files(foto)
    page.wait_for_selector('.crop.cr-ava', timeout=8000); page.wait_for_timeout(500)

with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, user_agent=UA, is_mobile=True, has_touch=True, locale='pt-BR', timezone_id='America/Sao_Paulo')
    ctx.add_init_script(FECHA); ctx.add_init_script("try{localStorage.setItem('gestor-cofre-depois','9999999999999')}catch(e){}")
    ctx.add_init_script("document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='#cqPop,#cqv,#t3{display:none!important}';document.head.appendChild(s)})")
    page = ctx.new_page()
    page.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    page.on('console', lambda m: m.type == 'error' and 'Failed to load resource' not in m.text and errs.append('console: ' + m.text))
    cdp = ctx.new_cdp_session(page); cdp.send('WebAuthn.enable', {'enableUI': False})
    cdp.send('WebAuthn.addVirtualAuthenticator', {'options': {'protocol': 'ctap2', 'ctap2Version': 'ctap2_1', 'transport': 'internal', 'hasResidentKey': True, 'hasUserVerification': True, 'isUserVerified': True, 'automaticPresenceSimulation': True, 'hasPrf': True}})

    page.goto(B + '/?convite=k7q2mz'); page.wait_for_timeout(1500)
    if page.is_visible('#gwGo'): page.click('#gwGo'); page.wait_for_timeout(300)
    page.click('#gwNewB'); page.wait_for_timeout(3000)
    page.evaluate("localStorage.setItem('fin-ob-later', String(Date.now()))"); page.reload(); page.wait_for_timeout(3500)
    page.keyboard.press('Escape'); page.wait_for_timeout(300)
    page.evaluate("(async()=>{const db=await claude.use('db');await db.doc().update({perfil:{nome:'Bia Souza',tom:'lata'}})})()"); page.wait_for_timeout(1200)
    check(page.evaluate("!document.querySelector('.vavab img') && /B/.test(document.querySelector('.vavab').innerText)"), 'sem foto, o Início mostra a inicial')

    # ---------- pôr a foto ----------
    page.click('.vavab'); page.wait_for_selector('#sheetBody [data-vfoto]'); page.wait_for_timeout(700)
    lab = page.get_attribute('#sheetBody [data-vfoto]', 'aria-label')
    check(lab == 'Pôr foto de perfil' and page.is_visible('#sheetBody .vprof-cam'), 'Meu perfil tem o botão da câmera na foto: ' + str(lab))
    shot(page, 'perfil-sem-foto')
    escolhe(page, '#sheetBody [data-vfoto]')
    fr = page.evaluate("(()=>{const f=document.querySelector('.cr-ava .cr-frame'),r=f.getBoundingClientRect();return{w:r.width,h:r.height,br:getComputedStyle(f).borderRadius}})()")
    check(abs(fr['w'] - fr['h']) < 1 and fr['br'] == '50%', 'o ajuste é num círculo: %s' % fr)
    shot(page, 'ajustar')
    page.click('.cr-ava .cr-ok'); page.wait_for_selector('.crop', state='detached'); page.wait_for_timeout(1200)
    src = page.get_attribute('#sheetBody .vprof .vava img', 'src') or ''
    check(src.startswith('data:image/jpeg;base64,'), 'a foto aparece em Meu perfil')
    sz, px, nb = centro(src)
    check(sz == (320, 320) and cor(px) == 'verde' and nb < 60000, f'foto quadrada de 320 px, centrada: {sz} {px} {nb} bytes')
    check(page.get_attribute('#sheetBody [data-vfoto]', 'aria-label') == 'Trocar ou remover a foto de perfil', 'o botão passa a ser trocar ou remover')
    shot(page, 'perfil-com-foto')
    raw = page.evaluate(RAW)
    docs = (raw.get('cols') or {}).get('perfil') or []
    check(len(docs) == 1 and docs[0]['id'] == 'foto' and docs[0]['img'] == src, 'a foto fica nos dados da pessoa no servidor')

    # ---------- aparece no Início e nas outras abas ----------
    page.evaluate("document.querySelector('#scrim')&&document.querySelector('#scrim').click()"); page.wait_for_timeout(800)
    check(page.evaluate("(document.querySelector('.vavab img')||{}).src===%s" % json.dumps(src)), 'a foto aparece no Início')
    page.wait_for_timeout(2500); shot(page, 'inicio-com-foto')
    page.click('.vdock a[data-t=agenda]'); page.wait_for_timeout(900)
    check(page.evaluate("!!document.querySelector('#vTopA .vr-foto img')"), 'a foto aparece na Agenda')
    page.click('.vdock a[data-t=sonhos]'); page.wait_for_timeout(900)
    check(page.evaluate("!!document.querySelector('#vTopS .vr-foto img')"), 'a foto aparece em Sonhos')
    shot(page, 'sonhos-com-foto')
    page.click('.vdock a[data-t=inicio]'); page.wait_for_timeout(900)

    # ---------- continua depois de recarregar ----------
    page.reload(); page.wait_for_timeout(3500)
    check(page.evaluate("(document.querySelector('.vavab img')||{}).src===%s" % json.dumps(src)), 'depois de recarregar a foto continua')

    # ---------- trocar: folha de ações, cancelar, escolher outra ----------
    page.click('.vavab'); page.wait_for_selector('#sheetBody [data-vfoto]'); page.wait_for_timeout(700)
    page.wait_for_timeout(2500); page.click('#sheetBody [data-vfoto]'); page.wait_for_selector('.vas.on'); page.wait_for_timeout(450)
    t = page.inner_text('.vas')
    check(page.evaluate("getComputedStyle(document.querySelector('.vas-x')).backgroundColor") != 'rgba(0, 0, 0, 0)', 'o Cancelar tem fundo próprio')
    check('Escolher outra foto' in t and 'Remover foto' in t and 'Cancelar' in t, 'com foto, abre a folha de trocar ou remover')
    shot(page, 'folha')
    page.click('.vas [data-vasx]'); page.wait_for_selector('.vas', state='detached')
    check(page.get_attribute('#sheetBody .vprof .vava img', 'src') == src, 'cancelar não muda nada')
    page.click('#sheetBody [data-vfoto]'); page.wait_for_selector('.vas.on'); page.wait_for_timeout(400)
    escolhe(page, '.vas [data-vfotonova]')
    check(page.evaluate("!document.querySelector('.vas')"), 'a folha fecha quando abre a galeria')
    st = page.locator('.cr-ava .cr-stage').bounding_box(); cx, cy = st['x'] + st['width'] / 2, st['y'] + st['height'] / 2
    page.mouse.move(cx, cy); page.mouse.down(); page.mouse.move(cx + 60, cy, steps=6); page.mouse.move(cx + 120, cy, steps=6); page.mouse.up(); page.wait_for_timeout(200)
    page.evaluate("(()=>{const z=document.querySelector('.cr-ava input[type=range]');z.value='1.4';z.dispatchEvent(new Event('input'))})()"); page.wait_for_timeout(200)
    page.click('.cr-ava .cr-ok'); page.wait_for_selector('.crop', state='detached'); page.wait_for_timeout(1200)
    src2 = page.get_attribute('#sheetBody .vprof .vava img', 'src') or ''
    sz2, px2, _ = centro(src2)
    check(src2 != src and sz2 == (320, 320) and cor(px2) == 'vermelho', f'arrastar pro lado muda o recorte: {px2}')
    raw = page.evaluate(RAW)
    check([d['img'] for d in raw['cols'].get('perfil', [])] == [src2], 'a foto nova substitui a antiga no servidor')

    # ---------- tela pequena ----------
    page.set_viewport_size({'width': 320, 'height': 700}); page.wait_for_timeout(500)
    check(page.evaluate("[...document.querySelectorAll('#sheetBody .vprof *')].every(e=>{const r=e.getBoundingClientRect();return r.width===0||r.right<=innerWidth+1})"), 'Meu perfil cabe em 320')
    shot(page, 'perfil-320')
    page.wait_for_timeout(2500); page.click('#sheetBody [data-vfoto]'); page.wait_for_selector('.vas.on'); page.wait_for_timeout(450)
    check(page.evaluate("(()=>{const r=document.querySelector('.vas-c').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight})()"), 'a folha cabe em 320')
    shot(page, 'folha-320')
    page.click('.vas [data-vasx]'); page.wait_for_selector('.vas', state='detached')
    page.set_viewport_size({'width': 390, 'height': 844}); page.wait_for_timeout(400)

    # ---------- cofre ligado: a foto vai trancada ----------
    page.click('#mwVault'); page.wait_for_selector('#vgOn')
    check('foto do perfil' in page.inner_text('.gw-ov'), 'o cofre conta que a foto do perfil vai trancada')
    page.click('#vgOn'); page.wait_for_selector('#vgCode, #vgConf', timeout=15000)
    if page.is_visible('#vgConf'): page.click('#vgConf'); page.wait_for_selector('#vgCode', timeout=15000)
    page.click('#vgCopy'); page.wait_for_timeout(200); page.click('#vgSaved')
    page.wait_for_selector('text=Cofre ligado', timeout=20000); page.click('#vgEnd'); page.wait_for_timeout(800)
    raw = page.evaluate(RAW)
    pd = raw['cols'].get('perfil', [])
    check(len(pd) == 1 and pd[0].get('$c') == 1 and 'data:image' not in json.dumps(raw), 'com o cofre, o servidor só guarda a foto embaralhada')
    page.reload(); page.wait_for_timeout(4000)
    check(page.evaluate("(document.querySelector('.vavab img')||{}).src===%s" % json.dumps(src2)), 'com o cofre, a foto abre no aparelho')

    # ---------- remover ----------
    page.click('.vavab'); page.wait_for_selector('#sheetBody [data-vfoto]'); page.wait_for_timeout(700)
    page.click('#sheetBody [data-vfoto]'); page.wait_for_selector('.vas.on'); page.wait_for_timeout(400)
    page.click('.vas [data-vfotofora]'); page.wait_for_selector('.vas', state='detached'); page.wait_for_timeout(1200)
    check(page.evaluate("!document.querySelector('#sheetBody .vprof .vava img') && document.querySelector('#sheetBody [data-vfoto]').getAttribute('aria-label')==='Pôr foto de perfil'"), 'remover volta pra inicial')
    raw = page.evaluate(RAW)
    check(not raw['cols'].get('perfil'), 'removida também no servidor')
    page.evaluate("document.querySelector('#scrim')&&document.querySelector('#scrim').click()"); page.wait_for_timeout(800)
    check(page.evaluate("!document.querySelector('.vavab img')"), 'o Início volta pra inicial')
    br.close()

print('erros:', errs if errs else 'nenhum')
assert not errs, errs
print(f'{ok_[0]} conferências passaram sem erros no console')
