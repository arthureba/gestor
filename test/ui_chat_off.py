# Conversa antes de a IA ligar: o Dito se apresenta, conta o que vai fazer e responde na tela, sem chamar o servidor.
# O servidor de teste tem IA de mentira, então o teste finge a IA desligada no próprio app. Roda depois de ./test/run.sh.
import os
from playwright.sync_api import sync_playwright
B = 'http://localhost:8787'
OUT = '/tmp/ui_chatoff'
os.makedirs(OUT, exist_ok=True)
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
FECHA = open(__file__.replace('ui_chat_off.py', 'ui.py')).read().split('FECHA = """')[1].split('"""')[0]
errs, ok_, n = [], [0], [0]
def check(c, msg):
    assert c, msg
    ok_[0] += 1
def shot(page, nome):
    n[0] += 1; page.screenshot(path=f'{OUT}/{n[0]:02d}-{nome}.png', full_page=False)

with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, user_agent=UA, is_mobile=True, has_touch=True, locale='pt-BR', timezone_id='America/Sao_Paulo')
    ctx.add_init_script(FECHA); ctx.add_init_script("try{localStorage.setItem('gestor-cofre-depois','9999999999999')}catch(e){}")
    ctx.add_init_script("document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='#cqPop,#cqv,#t3{display:none!important}';document.head.appendChild(s)})")
    page = ctx.new_page()
    page.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    page.on('console', lambda m: m.type == 'error' and 'Failed to load resource' not in m.text and errs.append('console: ' + m.text))
    chamadas = []
    page.on('request', lambda r: '/api/ai/chat' in r.url and chamadas.append(r.url))
    page.goto(B + '/?convite=k7q2mz'); page.wait_for_timeout(1500)
    if page.is_visible('#gwGo'): page.click('#gwGo'); page.wait_for_timeout(300)
    page.click('#gwNewB'); page.wait_for_timeout(3000)
    page.evaluate("localStorage.setItem('fin-ob-later', String(Date.now()))"); page.reload(); page.wait_for_timeout(3500)
    page.evaluate("(async()=>{const db=await claude.use('db');await db.doc().update({perfil:{nome:'Rafa Lima',tom:'lata',respostas:{}}})})()"); page.wait_for_timeout(800)
    check(page.evaluate("claude.web.ia()") is True, 'o servidor de teste diz que a IA está ligada')
    page.evaluate("claude.web.ia=()=>false;dispatchEvent(new Event('gw-ia'))")
    page.click('.vorbb'); page.wait_for_timeout(1200)
    t = page.inner_text('#chatArea')
    check('Oi, Rafa! Tudo bem?' in t and 'ainda não tô ligado' in t and 'IA de verdade' in t, 'o Dito dá oi e conta que ainda não ligou')
    check(('Em janeiro eu chego' in t) or ('Logo eu chego' in t), 'diz quando chega')
    check(page.evaluate('scrollY') < 5, 'a apresentação abre do começo, com o Dito em cima')
    for item in ['Tirar dúvida na hora', 'Planejar com você', 'Anotar por você', 'Ler uma foto', 'Explicar sem enrolação']:
        check(item in t, 'conta o que vai fazer: ' + item)
    check('Não faço Pix nem pagamento' in t and 'não indico investimento' in t, 'deixa claro o que não faz')
    check(page.evaluate("!document.getElementById('vPrompts')||document.getElementById('vPrompts').hidden"), 'as sugestões somem enquanto a IA não liga')
    shot(page, 'apresentacao')
    page.evaluate("scrollTo(0,document.body.scrollHeight)"); page.wait_for_timeout(400); shot(page, 'apresentacao-fim')
    page.fill('#chatIn', 'Posso pedir um iFood hoje?'); page.click('#sendBtn'); page.wait_for_timeout(900)
    t = page.inner_text('#chatArea')
    check('Posso pedir um iFood hoje?' in t and 'eu chego e respondo isso direitinho' in t, 'responde na tela, no tom do Dito')
    check(not chamadas, 'não chama a IA no servidor')
    check(page.evaluate("document.getElementById('chatIn').value") == '', 'limpa o campo')
    shot(page, 'resposta')
    page.set_viewport_size({'width': 320, 'height': 700}); page.wait_for_timeout(400)
    check(page.evaluate("[...document.querySelectorAll('#chatArea *')].every(e=>{const r=e.getBoundingClientRect();return r.width===0||r.right<=innerWidth+1})"), 'cabe em 320')
    page.evaluate("scrollTo(0,0)"); page.wait_for_timeout(300); shot(page, 'apresentacao-320')
    # com a IA ligada de novo, volta a conversa de sempre
    page.set_viewport_size({'width': 390, 'height': 844})
    page.evaluate("claude.web.ia=()=>true;dispatchEvent(new Event('gw-ia'))"); page.wait_for_timeout(500)
    check('Eu sou o Dito' in page.inner_text('#chatArea') and page.evaluate("!document.getElementById('vPrompts').hidden"), 'com a IA ligada, volta a conversa de sempre')
    br.close()

print('erros:', errs if errs else 'nenhum')
assert not errs, errs
print(f'{ok_[0]} conferências passaram sem erros no console')
