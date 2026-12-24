# Convite no iPhone: o código chega no app da Tela de Início (cookie, endereço e manifesto), aparece pra copiar no
# Safari, dá pra colar a mensagem inteira, os erros dizem o que fazer e quem entrou pelo Safari entra direto pelo ícone.
# Roda depois de ./test/run.sh.
import os, time
from playwright.sync_api import sync_playwright
B = 'http://localhost:8787'
OUT = '/tmp/ui_convite'
os.makedirs(OUT, exist_ok=True)
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
FECHA = open(__file__.replace('ui_convite.py', 'ui.py')).read().split('FECHA = """')[1].split('"""')[0]
ICONE = "Object.defineProperty(navigator,'standalone',{get:()=>true})"
API = "([p,m,b,t])=>fetch('/api/'+p,{method:m,headers:Object.assign({'content-type':'application/json'},t?{authorization:'Bearer '+t}:{}),body:b?JSON.stringify(b):undefined}).then(async r=>({s:r.status,j:await r.json().catch(()=>null)}))"
errs, n, ok_ = [], [0], [0]
def check(c, msg):
    assert c, msg
    ok_[0] += 1
def shot(page, nome):
    n[0] += 1; page.screenshot(path=f'{OUT}/{n[0]:02d}-{nome}.png')
def until(page, js, timeout=15000):
    t0 = time.time()
    while time.time() - t0 < timeout / 1000:
        try:
            if page.evaluate(js): return True
        except Exception: pass
        page.wait_for_timeout(250)
    raise AssertionError('esperei demais: ' + js[:120])
def novo(br, icone=False, cookies=None):
    ctx = br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, user_agent=UA, is_mobile=True, has_touch=True, locale='pt-BR', timezone_id='America/Sao_Paulo', permissions=['clipboard-read', 'clipboard-write'])
    ctx.add_init_script(FECHA); ctx.add_init_script("try{localStorage.setItem('gestor-cofre-depois','9999999999999')}catch(e){}")
    if icone: ctx.add_init_script(ICONE)
    if cookies: ctx.add_cookies(cookies)
    page = ctx.new_page()
    page.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    page.on('console', lambda m: m.type == 'error' and 'Failed to load resource' not in m.text and errs.append('console: ' + m.text))
    return ctx, page
nomes = lambda ctx: {c['name'] for c in ctx.cookies() if c['value']}
logado = "!!(window.claude&&claude.web.token())"

with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    # conta principal e convites, só pela API
    dona, pd = novo(br)
    pd.goto(B + '/'); pd.wait_for_timeout(800)
    api = lambda path, m='GET', b=None, t=None: pd.evaluate(API, [path, m, b, t])
    A = api('register', 'POST', {})['j']['token']
    c1, c2, c3 = [api('invite', 'POST', None, A)['j']['code'] for _ in range(3)]

    # ---------- servidor ----------
    r = api('manifest?convite=' + c1.lower())
    check(r['s'] == 200 and r['j']['start_url'] == '/?convite=' + c1 and r['j']['scope'] == '/', 'manifesto abre o app já com o convite: ' + str(r))
    check(api('manifest?convite=ab')['j']['start_url'] == '/', 'manifesto sem convite válido abre no começo')
    check(api('a/sessao')['j']['token'] == A, 'o cookie da conta devolve a chave')
    r = api('register', 'POST', {'invite': 'ZZZZZZ'})
    check(r['s'] == 403 and r['j']['error']['code'] == 'invite', 'convite que não existe: ' + str(r))

    # ---------- Safari: pede pra instalar e mostra o código ----------
    s1, ps = novo(br)
    ps.goto(B + '/?convite=' + c1.lower()); ps.wait_for_selector('#gwInstall:not([hidden])'); ps.wait_for_timeout(2600)
    check(ps.inner_text('#gwCv').strip() == c1, 'o código aparece no Safari: ' + ps.inner_text('#gwCv'))
    check(('convite=' + c1).lower() in ps.url.lower(), 'o código fica no endereço: ' + ps.url)
    ck = {c['name']: c['value'] for c in s1.cookies()}
    check(ck.get('desatou-convite') == c1, 'cookie com o convite: ' + str(ck))
    check(ps.evaluate("document.querySelector('link[rel=manifest]').getAttribute('href')") == '/api/manifest?convite=' + c1, 'o manifesto aponta pro convite')
    shot(ps, 'safari-instalar')
    ps.click('#gwCopy'); ps.wait_for_timeout(300)
    check(ps.inner_text('#gwCopy') == 'Código copiado' and ps.evaluate('navigator.clipboard.readText()') == c1, 'copiar o código')

    # ---------- ícone novo, com os cookies que o iPhone copia: código já preenchido ----------
    i1, pi = novo(br, icone=True, cookies=s1.cookies())
    pi.goto(B + '/'); pi.wait_for_selector('#gwNew'); pi.wait_for_timeout(2600)
    check(pi.is_hidden('#gwInstall'), 'no ícone não pede pra instalar')
    check(pi.input_value('#gwInv') == c1, 'código já preenchido no ícone: ' + pi.input_value('#gwInv'))
    check(pi.is_hidden('#gwPaste'), 'sem o Colar quando o código já está lá')
    shot(pi, 'icone-preenchido')
    pi.click('#gwNewB'); until(pi, logado)
    check('desatou-convite' not in nomes(i1), 'cookie do convite apagado depois de entrar')

    # ---------- ícone aberto pelo endereço do manifesto ----------
    ib, pb = novo(br, icone=True)
    pb.goto(B + '/?convite=' + c2); pb.wait_for_selector('#gwNew'); pb.wait_for_timeout(300)
    check(pb.input_value('#gwInv') == c2, 'código vem do endereço do manifesto')
    ib.close()

    # ---------- ícone sem nada: campo vazio, aviso claro, colar a mensagem inteira ----------
    i0, p0 = novo(br, icone=True)
    reqs = []
    p0.on('request', lambda q: '/api/register' in q.url and reqs.append(q.url))
    p0.goto(B + '/'); p0.wait_for_selector('#gwNew'); p0.wait_for_timeout(2600)
    check(p0.input_value('#gwInv') == '' and p0.get_attribute('#gwInv', 'placeholder') == 'Seu código', 'campo vazio, sem exemplo que pareça código')
    check(p0.is_visible('#gwPaste'), 'botão Colar aparece')
    shot(p0, 'icone-vazio')
    p0.click('#gwNewB'); p0.wait_for_timeout(900)
    # o servidor decide (a primeira conta de um app novo entra sem convite); aqui já tem dona, então avisa
    check('Digite o código' in p0.inner_text('#gwErr') and not p0.evaluate("localStorage.getItem('gestor-token')"), 'campo vazio avisa e não cria conta: ' + p0.inner_text('#gwErr'))
    shot(p0, 'icone-vazio-aviso')
    msg = f'Te chamei pra Desatou, um app que organiza o dinheiro com você, sem julgamento. No iPhone, abre no Safari e adiciona à Tela de Início. Seu convite: {c3}\n{B}/?convite={c3}'
    p0.fill('#gwInv', msg)
    check(p0.input_value('#gwInv') == c3, 'mensagem inteira no campo vira o código: ' + p0.input_value('#gwInv'))
    check(p0.is_hidden('#gwPaste'), 'Colar some com o código no campo')
    p0.fill('#gwInv', ''); p0.evaluate("(t)=>navigator.clipboard.writeText(t)", msg)
    p0.click('#gwPaste'); p0.wait_for_timeout(300)
    check(p0.input_value('#gwInv') == c3, 'Colar tira o código da mensagem copiada: ' + p0.input_value('#gwInv'))
    shot(p0, 'icone-colado')

    # convite já usado e convite que não existe
    tmp, pt = novo(br)
    pt.goto(B + '/'); pt.wait_for_timeout(600)
    check(pt.evaluate(API, ['register', 'POST', {'invite': c3}, None])['s'] == 200, 'outra pessoa usa o convite')
    tmp.close()
    r = api('register', 'POST', {'invite': c3})
    check(r['s'] == 403 and r['j']['error']['code'] == 'invite_used', 'convite usado tem erro próprio: ' + str(r))
    p0.click('#gwNewB'); p0.wait_for_timeout(600)
    check('já foi usado' in p0.inner_text('#gwErr'), 'aviso de convite usado: ' + p0.inner_text('#gwErr'))
    shot(p0, 'icone-usado')
    p0.fill('#gwInv', 'ZZZZZZ'); p0.click('#gwNewB'); p0.wait_for_timeout(600)
    check('Não achei esse convite' in p0.inner_text('#gwErr'), 'aviso de convite que não existe: ' + p0.inner_text('#gwErr'))

    # ---------- entrou pelo Safari e depois instalou: o ícone já abre na conta ----------
    s2, ps2 = novo(br)
    ps2.goto(B + '/?convite=' + c2); ps2.wait_for_selector('#gwGo'); ps2.click('#gwGo'); ps2.click('#gwNewB')
    until(ps2, logado); T2 = ps2.evaluate('claude.web.token()')
    check('convite=' not in ps2.url, 'endereço limpo depois de entrar: ' + ps2.url)
    check(ps2.evaluate("document.querySelector('link[rel=manifest]').getAttribute('href')") == '/manifest.webmanifest', 'manifesto normal depois de entrar')
    i2, pi2 = novo(br, icone=True, cookies=s2.cookies())
    pi2.goto(B + '/'); until(pi2, logado); pi2.wait_for_timeout(3500)
    check(pi2.evaluate('claude.web.token()') == T2, 'o ícone abre na mesma conta do Safari')
    check(pi2.evaluate("!document.querySelector('#gwNew')"), 'o ícone não pede convite de novo')
    shot(pi2, 'icone-entrou-direto')
    # sair: a conta não volta sozinha
    pi2.evaluate('claude.web.logout()'); pi2.wait_for_timeout(3000); pi2.wait_for_selector('#gwNew')
    check(pi2.evaluate('claude.web.token()') is None, 'sem chave depois de sair')
    check('gt' not in nomes(i2), 'cookie da conta apagado ao sair')

    check(not errs, 'erros: ' + str(errs))
    br.close()
print(f'{ok_[0]} conferências passaram sem erros no console')
