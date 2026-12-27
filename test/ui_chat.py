# Conversa com o gestor no app: manda pergunta, o gestor lê a situação (ferramenta no aparelho) e responde.
from playwright.sync_api import sync_playwright
import time
B = 'http://127.0.0.1:8787'
FECHA = open(__file__.replace('ui_chat.py', 'ui.py')).read().split('FECHA = """')[1].split('"""')[0]
errs = []
with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    c = br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, user_agent='Mozilla/5.0 (iPhone) GestorApp/1', is_mobile=True, has_touch=True, locale='pt-BR')
    c.add_init_script(FECHA);c.add_init_script("try{localStorage.setItem('gestor-cofre-depois','9999999999999')}catch(e){}"); pg = c.new_page()
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    pg.on('console', lambda m: m.type == 'error' and errs.append('console: ' + m.text))
    pg.goto(B + '/?convite=k7q2mz'); pg.wait_for_timeout(1500); pg.click('#gwNewB'); pg.wait_for_timeout(3000)
    pg.evaluate("localStorage.setItem('fin-ob-later',String(Date.now()))"); pg.reload(); pg.wait_for_timeout(3500)
    assert pg.is_visible('.vorbb'), 'botão do gestor não aparece'
    pg.click('.vorbb'); pg.wait_for_timeout(1200); pg.screenshot(path='/tmp/ui/ch-1.png')
    assert pg.evaluate("document.body.dataset.tab") == 'gestor'
    tem = pg.evaluate("(()=>{const m=document.querySelector('.composer .cmic');if(m)m.classList.add('rec');return !!m})()"); pg.wait_for_timeout(500)
    cor = tem and pg.evaluate("(()=>{const m=document.querySelector('.composer .cmic'),c=getComputedStyle(m).backgroundColor;m.classList.remove('rec');return c})()")
    assert cor == 'rgb(255, 146, 143)', 'gravando a voz, o microfone tem que acender: ' + str(cor)
    pg.fill('#chatIn', 'Quanto posso gastar hoje?'); pg.click('#sendBtn')
    t0 = time.time()
    while time.time() - t0 < 15:
        txt = pg.evaluate("document.getElementById('msgs')?document.getElementById('msgs').innerText:''")
        if 'R$ 40' in txt: break
        pg.wait_for_timeout(300)
    pg.wait_for_timeout(800); pg.screenshot(path='/tmp/ui/ch-2.png')
    print('conversa:', txt.replace('\n', ' | ')[:300])
    assert 'R$ 40' in txt, 'gestor não respondeu'
    pg.click('#v-gestor .vnav a.vr'); pg.wait_for_timeout(800)
    print('voltou pra:', pg.evaluate("document.body.dataset.tab"))
    print('erros:', errs or 'nenhum')
    br.close()
