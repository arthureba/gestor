# Troféus 3D: ao abrir o app, o troféu de ouro entra sozinho como um vídeo, depois o verde; no fim a tela de Conquistas com os troféus 3D.
import os
from playwright.sync_api import sync_playwright
B = 'http://127.0.0.1:8787'
UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
OUT = '/tmp/ui_trofeus'
os.makedirs(OUT, exist_ok=True)
errs = []
with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    ctx = br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, user_agent=UA, is_mobile=True, has_touch=True, locale='pt-BR', timezone_id='America/Sao_Paulo')
    page = ctx.new_page()
    page.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    page.on('console', lambda m: m.type in ('error', 'warning') and errs.append(m.type + ': ' + m.text))
    page.goto(B + '/?convite=k7q2mz'); page.wait_for_timeout(1500)
    (page.click('#gwGo') if page.is_visible('#gwGo') else None); page.wait_for_timeout(300); page.click('#gwNewB'); page.wait_for_timeout(3000)
    page.evaluate("localStorage.setItem('fin-ob-later', String(Date.now()))")
    page.reload()
    page.wait_for_selector('#t3:not([hidden])', timeout=20000)
    page.wait_for_timeout(700); page.screenshot(path=f'{OUT}/1-abertura.png')
    page.wait_for_timeout(1700); page.screenshot(path=f'{OUT}/2-girando.png')
    page.wait_for_timeout(2600); page.screenshot(path=f'{OUT}/3-pousou.png')
    print('comemoração 1:', page.evaluate("document.querySelector('#t3 .t3-info').innerText.replace(/\\n+/g,' | ')"))
    page.click('#t3 .t3-x'); page.wait_for_timeout(900)
    page.wait_for_selector('#t3:not([hidden])', timeout=15000)
    page.wait_for_timeout(2400); page.screenshot(path=f'{OUT}/5-verde-girando.png')
    page.wait_for_timeout(2600); page.screenshot(path=f'{OUT}/6-verde-pousou.png')
    print('comemoração 2:', page.evaluate("document.querySelector('#t3 .t3-info').innerText.replace(/\\n+/g,' | ')"))
    page.click('#t3 .t3-main'); page.wait_for_timeout(1500); page.screenshot(path=f'{OUT}/4-conquistas.png')
    print('ícones 3D:', page.evaluate("[...document.querySelectorAll('#sheetBody .tro')].map(e=>e.dataset.t3).join(',')"))
    br.close()
print('\n'.join(errs) or 'sem erros no console')
