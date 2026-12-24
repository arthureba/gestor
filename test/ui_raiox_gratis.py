# Raio-X na conversa de teste (Workers AI): a conta principal pergunta, o aparelho manda a situação com o
# raio_x logo no começo e o modelo recebe tudo inteiro. Roda depois de ./test/run.sh cf
import os, json
from playwright.sync_api import sync_playwright
B = 'http://localhost:8787'
OUT = '/tmp/ui_raiox_gratis'; os.makedirs(OUT, exist_ok=True)
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
FECHA = open(__file__.replace('ui_raiox_gratis.py', 'ui.py')).read().split('FECHA = """')[1].split('"""')[0]
PUT = """([tok,path,d])=>fetch('/api/'+path,{method:'PUT',headers:{authorization:'Bearer '+tok,'content-type':'application/json'},body:JSON.stringify({data:d})}).then(r=>r.status)"""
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
    idas = []
    page.on('request', lambda r: '/api/ai/chat' in r.url and idas.append(r.post_data or ''))
    page.goto(B + '/'); page.wait_for_timeout(1500)
    if page.is_visible('#gwGo'): page.click('#gwGo'); page.wait_for_timeout(300)
    page.click('#gwNewB'); page.wait_for_timeout(3000)
    tok = page.evaluate("localStorage.getItem('gestor-token')")
    put = lambda path, data: page.evaluate(PUT, [tok, path, data])
    put('state', {'perfil': {'v': 1, 'tipo': 'recomeco', 'tracos': [], 'tom': 'lata', 'nome': 'Bia', 'nasc': '1994-05-10', 'renda': 3200, 'varia': False, 'sobra': 480,
                             'respostas': {'hoje': 'vermelho', 'pega': ['dividas'], 'motivo': ['dividas'], 'entra': ['salario'], 'renda': 3200, 'sobra': 480}, 'at': 1766000000000}})
    for i, (nome, tot, fam) in enumerate([('Cartão Nubank', 2400, 'cartao'), ('Conta de luz', 380, 'contas'), ('Empréstimo do banco', 9000, 'pessoal')]):
        put('doc/debts/d' + str(i), {'name': nome, 'total': tot, 'paid': 0, 'status': 'aberta', 'forma': 'dito', 'nivel': 3, 'familia': fam, 'priority': i + 1, 'createdAt': 1766000000000 + i})
    page.reload(); page.wait_for_timeout(6000)
    me = page.evaluate("t=>fetch('/api/me',{headers:{authorization:'Bearer '+t}}).then(r=>r.json())", tok)
    ok(me.get('role') == 'owner' and me.get('iaTeste') is True, 'a conta principal está na versão de teste')
    ok(page.evaluate("!!(GWdev.raiox&&GWdev.raiox.ligado())"), 'e vê o Raio-X')
    page.click('.vorbb'); page.wait_for_timeout(1200)
    page.fill('#chatIn', 'O que eu faço primeiro?'); page.click('#sendBtn')
    t = ''
    for _ in range(60):
        page.wait_for_timeout(250); t = page.inner_text('#chatArea')
        if 'Teste: li' in t: break
    ok('Teste: li 3 dívidas' in t, 'o modelo recebeu a situação inteira, com o raio_x na frente: ' + t[t.find('Teste'):][:80])
    ok(len(idas) == 2, 'duas idas ao servidor: a situação e a resposta (' + str(len(idas)) + ')')
    sit = None
    try:
        for m in json.loads(idas[-1]).get('messages', []):
            if isinstance(m.get('content'), list):
                for c in m['content']:
                    if c.get('type') == 'tool_result':
                        v = c.get('content'); v = v if isinstance(v, str) else ''.join(x.get('text', '') for x in v if isinstance(x, dict))
                        sit = json.loads(v)
    except Exception as e: errs.append('não li o que o aparelho mandou: ' + str(e))
    x = (sit or {}).get('raio_x') or {}
    ok(list((sit or {}).keys())[:2] == ['hoje', 'raio_x'], 'o aparelho manda o raio_x logo depois de hoje')
    ok(x.get('fase') == 'Estancar o juro' and isinstance(x.get('nota'), int) and len(x.get('passos') or []) >= 2, 'com a fase, a nota e os passos: ' + json.dumps({k: x.get(k) for k in ('fase', 'nota', 'faixa')}, ensure_ascii=False))
    tam = len(json.dumps(sit or {}, ensure_ascii=False)); ok(0 < tam < 20000, f'a situação cabe no corte da versão de teste ({tam} de 20000 letras)')
    page.wait_for_timeout(400); page.screenshot(path=f'{OUT}/01-conversa.png')
    br.close()
print('\n'.join(errs) or 'sem erros no console'); print('tudo certo' if not fails and not errs else f'{len(fails)} falhas, {len(errs)} erros')
if fails or errs: raise SystemExit(1)
