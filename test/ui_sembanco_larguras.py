# As telas novas em 320 e 430 de largura: nada vaza pra fora, nada corta texto.
import json, os, time
from playwright.sync_api import sync_playwright
B = 'http://127.0.0.1:8787'
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1 GestorApp/1'
DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'extratos')
FECHA = open(__file__.replace('ui_sembanco_larguras.py', 'ui.py')).read().split('FECHA = """')[1].split('"""')[0]
errs = []; ok = [0]
def check(c, msg):
    assert c, msg
    ok[0] += 1
def vaza(page, sel):
    """elementos que passam da largura da tela (ou do pai) dentro de sel"""
    return page.evaluate("""(sel)=>{const W=innerWidth,out=[];for(const e of document.querySelectorAll(sel+' *')){const r=e.getBoundingClientRect();if(!r.width||getComputedStyle(e).visibility==='hidden')continue;
      if(r.right>W+1||r.left<-1)out.push((e.className||e.tagName)+':'+Math.round(r.left)+'-'+Math.round(r.right))}return out.slice(0,6)}""", sel)
with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for w in (320, 430):
        ctx = br.new_context(viewport={'width': w, 'height': 760}, device_scale_factor=2, user_agent=UA, is_mobile=True, has_touch=True, locale='pt-BR', timezone_id='America/Sao_Paulo')
        ctx.add_init_script(FECHA); ctx.add_init_script("try{localStorage.setItem('gestor-cofre-depois','9999999999999')}catch(e){}")
        ctx.add_init_script("document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='#cqPop,#cqv,#t3{display:none!important}';document.head.appendChild(s)})")
        page = ctx.new_page()
        page.on('pageerror', lambda e: errs.append(str(w) + ' pageerror: ' + str(e)))
        if w == 320:
            page.goto(B + '/?convite=k7q2mz'); page.wait_for_timeout(1500)
        else:
            page.goto(B + '/?convite=' + convite); page.wait_for_timeout(1500)
        if page.is_visible('#gwGo'): page.click('#gwGo'); page.wait_for_timeout(300)
        page.click('#gwNewB'); page.wait_for_timeout(4000)
        # pula até o banco
        for _ in range(60):
            t = page.evaluate("document.getElementById('ob').dataset.ty"); page.wait_for_timeout(250)
            if t in ('intro', 'trust'): page.click('#obCard [data-obgo]')
            elif t == 'text': page.fill('#obIn', 'Maria Eduarda'); page.click('#obCard [data-obgo]')
            elif t == 'date': page.click('#obCard [data-obgo]')
            elif t == 'money': page.fill('#obIn', '3000'); page.click('#obCard [data-obgo]')
            elif t == 'multi': page.click('#obCard .opt'); page.click('#obCard [data-obgo]')
            elif t in ('tone', 'one'): page.click('#obCard .opt'); page.wait_for_timeout(400)
            elif t == 'dream': page.click('#obSkip')
            elif t == 'debts': page.click('#dvNone')
            elif t == 'bank': break
        page.wait_for_timeout(500); page.screenshot(path=f'/tmp/ui/w{w}-01-escolhas.png')
        check(not vaza(page, '#obCard'), f'{w}: escolhas sem vazar: {vaza(page, "#obCard")}')
        page.click('#obCard [data-bkm=arquivo]'); page.wait_for_timeout(400)
        page.set_input_files('#obExt', os.path.join(DIR, 'itau.ofx')); page.wait_for_selector('#extUsa', timeout=8000); page.wait_for_timeout(300)
        page.screenshot(path=f'/tmp/ui/w{w}-02-extrato-lido.png'); check(not vaza(page, '#obCard'), f'{w}: extrato lido sem vazar: {vaza(page, "#obCard")}')
        page.click('#extUsa'); page.wait_for_selector('#obCard .bkok', timeout=8000); page.click('#obCard [data-obgo]')
        for _ in range(40):
            t = page.evaluate("document.getElementById('ob').dataset.ty"); page.wait_for_timeout(300)
            if t == 'load': page.wait_for_timeout(1500)
            elif t == 'result': page.click('#obCard [data-obdito]'); page.wait_for_timeout(900)
            elif t == 'dito': page.click('#obCard [data-obfim]'); page.wait_for_timeout(2500); page.keyboard.press('Escape'); page.wait_for_timeout(900); break
        page.wait_for_timeout(1500); page.screenshot(path=f'/tmp/ui/w{w}-03-inicio.png')
        check(not vaza(page, '#vBankBox'), f'{w}: cartão do banco e frescor sem vazar: {vaza(page, "#vBankBox")}')
        page.evaluate("VIO.PG.assinaturas()"); page.wait_for_timeout(900); page.screenshot(path=f'/tmp/ui/w{w}-04-caca.png')
        check(not vaza(page, '#sheetBody'), f'{w}: caça sem vazar: {vaza(page, "#sheetBody")}')
        page.evaluate("VIO.PG.conectar()"); page.wait_for_timeout(700); page.screenshot(path=f'/tmp/ui/w{w}-05-conectar.png')
        check(not vaza(page, '#sheetBody'), f'{w}: conectar sem vazar')
        if w == 320:
            convite = page.evaluate("fetch('/api/invite',{method:'POST',headers:{authorization:'Bearer '+claude.web.token()}}).then(r=>r.json()).then(j=>j.code)")
        ctx.close()
    br.close()
print(f'{ok[0]} conferências passaram')
print('\n'.join(errs) or 'sem erros no console')
