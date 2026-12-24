# Conversa na versão de teste (Workers AI) no app: a conta principal abre a conversa de sempre, pergunta,
# o app lê a situação no aparelho e mostra a resposta do modelo. Roda depois de ./test/run.sh cf
import os, json
from playwright.sync_api import sync_playwright
B = 'http://localhost:8787'
OUT = '/tmp/ui_chatgratis'; os.makedirs(OUT, exist_ok=True)
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
FECHA = open(__file__.replace('ui_chat_gratis.py', 'ui.py')).read().split('FECHA = """')[1].split('"""')[0]
errs, fails = [], []
def ok(c, m):
    print(('  ok  ' if c else '  FAIL') + ' ' + m)
    if not c: fails.append(m)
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
    page.goto(B + '/'); page.wait_for_timeout(1500)
    if page.is_visible('#gwGo'): page.click('#gwGo'); page.wait_for_timeout(300)
    page.click('#gwNewB'); page.wait_for_timeout(3000)
    page.evaluate("localStorage.setItem('fin-ob-later', String(Date.now()))"); page.reload(); page.wait_for_timeout(3500)
    tok = page.evaluate("localStorage.getItem('gestor-token')")
    me = page.evaluate("t=>fetch('/api/me',{headers:{authorization:'Bearer '+t}}).then(r=>r.json())", tok)
    ok(me.get('role') == 'owner' and me.get('ia') is True and me.get('iaTeste') is True, 'a conta principal está na versão de teste: ' + json.dumps(me))
    for i, (nome, tot) in enumerate([('Cartão', 3000), ('Empréstimo do banco', 20000)]):
        page.evaluate("([t,i,d])=>fetch('/api/doc/debts/d'+i,{method:'PUT',headers:{authorization:'Bearer '+t,'content-type':'application/json'},body:JSON.stringify({data:d})})", [tok, i, {'name': nome, 'total': tot, 'paid': 0, 'status': 'aberta', 'priority': i + 1, 'createdAt': 1766000000000 + i}])
    page.evaluate("(async()=>{const db=await claude.use('db');await db.doc().update({perfil:{nome:'Rafa Lima',tom:'lata',respostas:{}}})})()")
    page.reload(); page.wait_for_timeout(4500)
    ok(page.evaluate("claude.web.ia()") is True, 'o app abre a conversa de sempre (não a apresentação)')
    page.click('.vorbb'); page.wait_for_timeout(1200)
    t = page.inner_text('#chatArea')
    ok('ainda não tô ligado' not in t, 'sem o aviso de que a IA não ligou')
    page.fill('#chatIn', 'Quanto eu devo?'); page.click('#sendBtn')
    for _ in range(60):
        page.wait_for_timeout(250); t = page.inner_text('#chatArea')
        if 'Teste: li' in t: break
    ok('Teste: li 2 dívidas' in t and '**' not in t and '[cara' not in t, 'mostra a resposta do modelo, com os dados do aparelho: ' + t[t.find('Teste'):][:120])
    ok(len(chamadas) == 2, 'duas idas ao servidor: a situação e a resposta (' + str(len(chamadas)) + ')')
    page.wait_for_timeout(500); page.screenshot(path=f'{OUT}/01-conversa.png')
    br.close()
print('\n'.join(errs) or 'sem erros no console'); print('tudo certo' if not fails and not errs else f'{len(fails)} falhas, {len(errs)} erros')
