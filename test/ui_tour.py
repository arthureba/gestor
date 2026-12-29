# Tour pelo app (web/tour.js): depois do primeiro acesso de verdade ele começa sozinho, com o app parado; passa pelos
# cinco lugares (cofre, troféus, sonho, roteiro, próximo passo) com o foco no lugar certo e o cartão fora do caminho;
# segura o convite do cofre e a fila dos troféus enquanto roda; dá pra pular, rever em Meu perfil e retomar; nunca
# prende a pessoa; e é pra todo mundo (PRA_TODOS = true): a conta convidada tem a linha em Meu perfil e o começo sozinho
# no primeiro acesso dela. Só o primeiro acesso chama o tour: quem já tinha perfil e refaz as perguntas não é interrompido.
# uso: ./test/run.sh && python3 test/ui_tour.py
import os, json, time
from playwright.sync_api import sync_playwright
B = 'http://127.0.0.1:8787'
OUT = '/tmp/ui_tour'; os.makedirs(OUT, exist_ok=True)
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1 GestorApp/1'
UA_ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
LIGA = "try{localStorage.setItem('desatou-tour-teste','1')}catch(e){}"               # nos testes o tour só começa sozinho com isto
SEM_COFRE = "try{localStorage.setItem('gestor-cofre-depois','9999999999999')}catch(e){}"
# o troféu de teste da conta principal entra sozinho ao abrir o app: fecha pelo botão dele (não por Esc, que no tour é Pular)
FESTA = """(()=>{const go=()=>new MutationObserver(()=>{for(const [id,b] of [['cqv','[data-cqv="x"]'],['t3','.t3-x']]){const t=document.getElementById(id);if(t&&!t.hidden&&!t.dataset.auto){t.dataset.auto='1';setTimeout(()=>{const x=t.querySelector(b);if(x)x.click();setTimeout(()=>{t.dataset.auto=''},600)},350)}}}).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','class']});if(document.documentElement)go();else document.addEventListener('DOMContentLoaded',go)})()"""
PUT = """([tok,path,d])=>fetch('/api/'+path,{method:'PUT',headers:{authorization:'Bearer '+tok,'content-type':'application/json'},body:JSON.stringify({data:d})}).then(r=>r.status)"""
EST = "GWdev.tour.estado()"
TEM = "(()=>{const t=document.getElementById('tour');return !!t&&!t.hidden})()"  # o tour na tela (escondido, ele é só a marca que segura o convite do cofre)
# o alvo (um seletor, ou vários com | pra juntar), o foco, o furo da máscara e o cartão, em px da tela
GEO = """(sel)=>{const r=e=>{const b=e.getBoundingClientRect();return {l:b.left,t:b.top,r:b.right,b:b.bottom}},g=i=>document.getElementById(i);
 const els=sel.split('|').map(s=>document.querySelector(s)).filter(Boolean);let a=null;
 for(const e of els){const x=r(e);a=a?{l:Math.min(a.l,x.l),t:Math.min(a.t,x.t),r:Math.max(a.r,x.r),b:Math.max(a.b,x.b)}:x}
 const m=g('tourFuro'),go=g('tourGo').getBoundingClientRect(),x=g('tourX').getBoundingClientRect(),dk=document.querySelector('.vdock'),meio=document.elementFromPoint(innerWidth/2,innerHeight/2);
 return {a,f:r(g('tourFoco')),c:r(g('tourC')),go:[go.width,go.height],x:[x.width,x.height],W:innerWidth,H:innerHeight,
  furo:['x','y','width','height'].map(k=>+m.getAttribute(k)),op:[+m.getAttribute('fill-opacity'),+getComputedStyle(g('tourFoco')).opacity,+getComputedStyle(g('tourC')).opacity],
  ativo:document.activeElement?document.activeElement.id:'',cobre:!!(meio&&meio.closest('#tour')),dock:dk?dk.getBoundingClientRect().top:null,
  onda:getComputedStyle(document.querySelector('.tour-onda')).animationName,cima:g('tourC').classList.contains('cima')}}"""
NA_TELA = "(()=>{const v=i=>{const e=document.getElementById(i);return !!e&&!e.hidden},p=document.getElementById('cqPop');return v('t3')||v('cqv')||!!(p&&p.classList.contains('on'))})()"
errs, fails = [], []
def ok(c, m):
    print(('  ok  ' if c else '  FAIL') + ' ' + m)
    if not c: fails.append(m)
def until(page, js, timeout=10000, passo=100):
    t0 = time.time()
    while time.time() - t0 < timeout / 1000:
        if page.evaluate(js): return True
        page.wait_for_timeout(passo)
    return False
def ouve(page, nome):
    page.on('pageerror', lambda e: errs.append(f'{nome} pageerror: {e}'))
    page.on('console', lambda m: m.type == 'error' and 'Failed to load resource' not in m.text and errs.append(f'{nome} console: {m.text}'))
    page.on('console', lambda m: m.type == 'warning' and m.text.startswith('tour') and errs.append(f'{nome} aviso: {m.text}'))
def fecha_festa(page):  # o troféu de teste da conta principal: fecha se estiver na tela
    return page.evaluate("""(()=>{let n=0;const c=document.getElementById('cqv');if(c&&!c.hidden){const b=c.querySelector('[data-cqv="x"]');if(b){b.click();n++}}
      const t=document.getElementById('t3');if(t&&!t.hidden){const b=t.querySelector('.t3-x');if(b){b.click();n++}}return n})()""")
def passo(page, i, timeout=7000):  # espera o passo i abrir de vez
    if not until(page, f"(()=>{{const e={EST};return e.on&&e.aberto&&!e.trans&&e.n==={i}}})()", timeout, 50): return None
    page.wait_for_timeout(520); return page.evaluate(EST)
def confere(page, i, sel, lugar, titulo, nome, folga=False, ultimo=False):
    e = passo(page, i)
    if not e: ok(False, f'{nome}: o passo {i + 1} não abriu ({page.evaluate(EST)})'); return None
    g = page.evaluate(GEO, sel); a, f, c = g['a'], g['f'], g['c']
    ok(e['lugar'] == lugar and e['titulo'] == titulo, f'{nome}: passo {i + 1} em {e["lugar"]}, "{e["titulo"]}"')
    if not a: ok(False, f'{nome}: passo {i + 1} sem o alvo na tela ({sel})'); return g
    if folga:  # tela pequena: o foco pode ser cortado pelo cartão, mas mostra a maior parte do alvo
        dentro = max(0, min(a['r'], f['r']) - max(a['l'], f['l'])) * max(0, min(a['b'], f['b']) - max(a['t'], f['t'])); area = (a['r'] - a['l']) * (a['b'] - a['t'])
        ok(e['foco'] and dentro >= .7 * area, f'{nome}: passo {i + 1} com o foco em cima do alvo ({round(100 * dentro / area)}% dele)')
    else:
        ok(e['foco'] and f['l'] <= a['l'] + 1 and f['t'] <= a['t'] + 1 and f['r'] >= a['r'] - 1 and f['b'] >= a['b'] - 1 and f['r'] - f['l'] <= a['r'] - a['l'] + 18 and f['b'] - f['t'] <= a['b'] - a['t'] + 18,
           f'{nome}: passo {i + 1} com o foco justo no alvo ({[round(f[k]) for k in "ltrb"]} em volta de {[round(a[k]) for k in "ltrb"]})')
    ok(all(abs(x - y) <= 1 for x, y in zip(g['furo'], [f['l'], f['t'], f['r'] - f['l'], f['b'] - f['t']])), f'{nome}: passo {i + 1} com o furo do escuro no mesmo lugar do foco')
    ok(g['op'] == [1, 1, 1], f'{nome}: passo {i + 1} com furo, foco e cartão acesos {g["op"]}')
    ok(c['t'] >= f['b'] - 1 or c['b'] <= f['t'] + 1, f'{nome}: passo {i + 1} com o cartão fora do foco')
    ok(c['l'] >= 0 and c['r'] <= g['W'] and c['t'] >= 0 and c['b'] <= g['H'], f'{nome}: passo {i + 1} com o cartão inteiro na tela')
    ok(g['go'][0] >= 44 and g['go'][1] >= 44 and (ultimo or (g['x'][0] >= 44 and g['x'][1] >= 44)), f'{nome}: passo {i + 1} com botões de 44 pra cima ({g["go"]}, {g["x"]})')
    ok(g['ativo'] == 'tourGo' and g['cobre'], f'{nome}: passo {i + 1} com o foco do teclado no botão e o app coberto')
    return g
def perguntas(pg, nome):  # responde as perguntas do primeiro acesso (ou de quem refaz) até o botão do fim
    for _ in range(45):
        t = pg.evaluate("document.getElementById('ob').dataset.ty"); pg.wait_for_timeout(450)
        if t in ('intro', 'trust'): pg.click('#obCard [data-obgo]')
        elif t == 'text': pg.fill('#obIn', nome); pg.click('#obCard [data-obgo]')
        elif t == 'date': pg.fill('#obIn', '1994-05-12'); pg.click('#obCard [data-obgo]')
        elif t == 'money': pg.fill('#obIn', '4800'); pg.click('#obCard [data-obgo]')
        elif t == 'multi':
            if not pg.evaluate("!!document.querySelector('#obCard .opt.on')"): pg.click('#obCard .opt'); pg.wait_for_timeout(250)
            pg.click('#obCard [data-obgo]')
        elif t in ('one', 'tone'): pg.click('#obCard .opt'); pg.wait_for_timeout(600)
        elif t == 'dream':
            pg.fill('#obDn', 'Viagem pro Japão'); pg.fill('#obDc', '18000'); pg.click('#obCard [data-k=prazo] .opt'); pg.wait_for_timeout(200); pg.click('#obCard [data-obgo]')
        elif t == 'debts':
            pg.fill('#dvTxt', 'Devo uns 3 mil no cartão do Nubank, 800 pro meu irmão, 18 parcelas de 450 da moto e a luz tá atrasada, 230.')
            pg.click('#dvGo'); pg.wait_for_selector('#obCard .dvi', timeout=15000); pg.wait_for_timeout(300); pg.click('#obCard [data-obgo]')
        elif t == 'bank':
            pg.wait_for_timeout(500); pg.click('#obCard [data-bkm=pluggy]'); pg.wait_for_timeout(500)
            pg.fill('#obBkId', 'client-abc-123'); pg.fill('#obBkSec', 'segredo-bom-123'); pg.fill('#obBkItem', 'item-123')
            pg.click('#bkGo'); pg.wait_for_selector('#obCard .bkok', timeout=15000); pg.click('#obCard [data-obgo]')
        elif t == 'load': until(pg, "document.getElementById('ob').dataset.ty!=='load'", 60000, 250)
        elif t == 'result': pg.click('#obCard [data-obdito]'); pg.wait_for_timeout(1200); pg.click('#obCard [data-obfim]'); return True
    return False
def entra(pg, convite, espera=4000):  # conta nova, pelo convite
    pg.goto(B + '/?convite=' + convite); pg.wait_for_timeout(1500)
    if pg.is_visible('#gwGo'): pg.click('#gwGo'); pg.wait_for_timeout(300)
    pg.click('#gwNewB'); pg.wait_for_timeout(espera)
CONVITE = "(t)=>fetch('/api/invite',{method:'POST',headers:{authorization:'Bearer '+t}}).then(r=>r.json()).then(j=>j.code)"
LINHA = "(()=>{const b=document.querySelector('#sheetBody [data-tour]');return b?b.innerText.replace(/\\n+/g,' | '):''})()"
VELHA = {'perfil': {'v': 1, 'tipo': 'recomeco', 'tracos': [], 'tom': 'lata', 'nome': 'Bia', 'nasc': '1994-05-10', 'renda': 3200, 'varia': False, 'sobra': 480,
                    'respostas': {'hoje': 'vermelho', 'pega': ['dividas'], 'motivo': ['dividas'], 'entra': ['salario'], 'renda': 3200, 'sobra': 480}, 'at': 1766000000000}}
ALVOS = [('#mwVault', 'Meu perfil', 'Seus dados são seus'), ('#mConq', 'Meu perfil', 'Cada passo vira troféu'), ('#vSonhos .vsh', 'Sonhos', 'Aqui mora o seu sonho'),
         ('#vSonhos .vhead:has(+ .vcam)|#vSonhos .vcam', 'Sonhos', 'Esse é o seu roteiro'), ('#vDito .vdito', 'Início', 'Um passo por vez')]

with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
    novo = lambda ua=UA, w=390, h=844, **kw: br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, user_agent=ua, is_mobile=True, has_touch=True, locale='pt-BR', timezone_id='America/Sao_Paulo', **kw)

    # ---------- 1. o primeiro acesso de verdade: as perguntas, o "Seu perfil", e o tour começa sozinho ----------
    print('1. primeiro acesso')
    ctx = novo(permissions=['microphone']); ctx.add_init_script(LIGA); ctx.add_init_script(FESTA)  # sem calar o cofre: o convite dele tem que esperar o tour
    page = ctx.new_page(); ouve(page, 'dona')
    entra(page, 'k7q2mz')
    ok(perguntas(page, 'Ana'), 'as perguntas do primeiro acesso vão até o fim')
    ok(until(page, "document.getElementById('sheet').classList.contains('on')&&GWdev.P.key==='plano'", 8000), 'o "Seu perfil" abre no fim das perguntas')
    page.wait_for_timeout(1500)
    g0 = page.evaluate("({g:GWdev.tour.guardado(),e:GWdev.tour.estado(),m:(()=>{const t=document.getElementById('tour');return t?t.hidden:null})()})")
    ok(g0['g'] and g0['g']['st'] == 'pendente' and not g0['e']['on'] and g0['m'] is True, f'com o perfil aberto o tour fica na fila, sem aparecer ({g0["g"]})')
    for _ in range(30):  # o troféu de teste da conta principal pode entrar aqui: ele vem antes do tour
        if fecha_festa(page): page.wait_for_timeout(900)
        elif not page.evaluate(NA_TELA): break
        else: page.wait_for_timeout(300)
    ok(not page.evaluate(EST)['on'], 'e continua na fila enquanto a página está aberta')
    page.click('#sheetBody [data-vback]'); t0 = time.time()
    comecou = False
    for _ in range(200):
        if page.evaluate(EST)['on']: comecou = True; break
        if fecha_festa(page): page.wait_for_timeout(600)
        page.wait_for_timeout(100)
    dt = time.time() - t0
    ok(comecou and dt >= 1.0, f'fechou o perfil, o app parou e o tour começou sozinho ({dt:.1f}s depois)')
    ok(page.evaluate("!document.querySelector('.gw-ov')"), 'o convite do cofre não entrou na frente')
    ok(page.evaluate("(()=>{const t=document.getElementById('tour');return t.getAttribute('role')==='dialog'&&t.getAttribute('aria-modal')==='true'&&!!t.getAttribute('aria-label')})()"), 'o tour é um diálogo com nome, pra leitor de tela')
    textos = []
    for i, (sel, lugar, titulo) in enumerate(ALVOS):
        g = confere(page, i, sel, lugar, titulo, 'sozinho', ultimo=i == 4)
        e = page.evaluate(EST); textos.append(e['texto']); page.screenshot(path=f'{OUT}/1-passo{i + 1}.png')
        if i == 0:
            y0 = page.evaluate("document.getElementById('sheet').scrollTop"); page.mouse.move(195, 300); page.mouse.wheel(0, 500); page.wait_for_timeout(250)
            ok(page.evaluate("document.getElementById('sheet').scrollTop") == y0, 'com o tour aberto a página de baixo não rola')
            ok('1 de 5' in page.inner_text('#tourC') and page.inner_text('#tourX') == 'Pular' and 'Próximo' in page.inner_text('#tourGo'), 'o cartão diz em que passo está e tem Pular e Próximo')
            ok(page.evaluate("document.getElementById('tourVoz').textContent").startswith('Passo 1 de 5'), 'e o leitor de tela ouve o passo')
        if i == 4 and g:
            ok(g['cima'] and g['dock'] is not None and g['dock'] >= g['f']['b'] and 'Começar' in page.inner_text('#tourGo') and not page.is_visible('#tourX'), 'no último o cartão sobe, o menu de baixo fica à vista e o botão é Começar')
        ok(page.evaluate("!document.querySelector('.gw-ov')") and not page.evaluate(NA_TELA), f'sozinho: passo {i + 1} sem convite do cofre nem troféu por cima')
        if i < 4: page.tap('#tourFoco' if i % 2 else '#tourGo')  # anda ora pelo botão, ora tocando no foco
    ok('cofre' in textos[0] and 'Nem quem faz o app consegue ler' in textos[0] and 'saem do celular trancados' in textos[0], 'a fala do cofre é a que a página de privacidade já diz')
    ok('programa de benefícios' in textos[1] and not any(x in textos[1].lower() for x in ('prêmio', 'premio', 'desconto', 'r$', 'cashback', 'sorteio', 'ganha ', 'grátis')), 'a dos troféus fala do programa de benefícios sem prometer prêmio, valor ou data')
    ok('dívidas' in textos[3] and 'previsão' in textos[3], 'a do roteiro diz dívidas primeiro e que a data é previsão')
    page.tap('#tourGo'); t_fim = time.time(); page.wait_for_timeout(700)
    fim = page.evaluate("({tem:" + TEM + ",on:GWdev.tour.estado().on,aba:document.body.dataset.tab,pagina:document.getElementById('sheet').classList.contains('on'),g:GWdev.tour.guardado(),toast:document.getElementById('toast').textContent})")
    ok(not fim['tem'] and not fim['on'] and fim['aba'] == 'inicio' and not fim['pagina'], 'Começar fecha o tour e deixa a pessoa no Início')
    ok(fim['g']['st'] == 'feito' and 'Meu perfil' in fim['toast'], f'fica guardado que ela viu, e o aviso diz onde rever ("{fim["toast"]}")')
    ok(until(page, "!!(GWdev.S.settings&&GWdev.S.settings.tour&&GWdev.S.settings.tour.st==='feito')", 5000), 'e vai pra conta dela, pra não repetir em outro aparelho')
    veio = until(page, "(()=>{const o=document.querySelector('.gw-ov');return !!o&&/Tranque seus dados/.test(o.textContent)})()", 10000, 50); dt = time.time() - t_fim
    ok(veio and dt >= 2.8, f'o convite do cofre chega depois do tour, com o cofre já explicado, e dá um respiro antes ({dt:.1f}s)')
    ok(page.evaluate("!document.getElementById('tour')"), 'a marca que segurava o convite saiu')
    page.click('#vgX'); page.wait_for_timeout(500)
    page.reload(); page.wait_for_timeout(6500)
    for _ in range(10):
        if fecha_festa(page): page.wait_for_timeout(700)
        else: break
    ok(not page.evaluate(EST)['on'] and page.evaluate("!document.getElementById('tour')") and page.evaluate("GWdev.tour.guardado().st") == 'feito', 'abrindo o app de novo o tour não volta')
    tok = page.evaluate("localStorage.getItem('gestor-token')")

    # ---------- 2. rever em Meu perfil, pular, Esc e teclado ----------
    print('2. rever, pular e teclado')
    page.click('[data-vprofile]'); page.wait_for_timeout(1200)
    linha = page.evaluate(LINHA)
    ok('Tour pelo app' in linha and 'cinco toques' in linha and 'só você' not in linha, f'Meu perfil tem a linha do tour, já sem o aviso de teste ("{linha}")')
    page.click('#sheetBody [data-vpage="tom"]'); page.wait_for_timeout(900); page.click('#sheetBody [data-vback]'); page.wait_for_timeout(900)
    ok(page.evaluate("document.querySelectorAll('#sheetBody [data-tour]').length") == 1, 'e ela continua lá, uma vez só, na volta de outra página')
    page.evaluate("document.querySelector('#sheetBody [data-tour]').scrollIntoView({block:'center'})"); page.wait_for_timeout(250); page.tap('#sheetBody [data-tour]')
    confere(page, 0, '#mwVault', 'Meu perfil', 'Seus dados são seus', 'de novo')
    page.tap('#tourX'); page.wait_for_timeout(700)
    r = page.evaluate("({on:GWdev.tour.estado().on,tem:" + TEM + ",key:GWdev.P.key,pagina:document.getElementById('sheet').classList.contains('on'),st:GWdev.tour.guardado().st,toast:document.getElementById('toast').textContent})")
    ok(not r['on'] and not r['tem'] and r['pagina'] and r['key'] == 'perfil-menu', 'Pular fecha e deixa a pessoa onde estava, em Meu perfil')
    ok(r['st'] == 'feito' and 'fica em Meu perfil' in r['toast'], f'quem já viu continua como visto, e o aviso diz onde ele fica ("{r["toast"]}")')
    page.wait_for_timeout(2600)
    page.evaluate("document.querySelector('#sheetBody [data-tour]').click()")
    passo(page, 0); page.keyboard.press('ArrowRight'); passo(page, 1); page.keyboard.press('Tab')
    ok(page.evaluate("document.getElementById('tour').classList.contains('tecla')&&document.activeElement.id") == 'tourX', 'no teclado, a seta anda e o Tab gira entre Pular e Próximo, com o anel de foco')
    page.keyboard.press('Tab'); page.keyboard.press('Enter'); e = passo(page, 2)
    ok(bool(e) and e['lugar'] == 'Sonhos' and not page.evaluate("document.getElementById('sheet').classList.contains('on')"), 'Enter no Próximo leva pro passo do sonho, na aba Sonhos')
    page.keyboard.press('Escape'); page.wait_for_timeout(1200)
    r = page.evaluate("({on:GWdev.tour.estado().on,key:GWdev.P.key,pagina:document.getElementById('sheet').classList.contains('on')})")
    ok(not r['on'] and r['pagina'] and r['key'] == 'perfil-menu', 'Esc pula e devolve a pessoa pro Meu perfil, de onde ela começou')

    # ---------- 3. nunca prende: o lugar some debaixo do foco ----------
    print('3. o lugar some')
    page.wait_for_timeout(2600); page.evaluate("document.querySelector('#sheetBody [data-tour]').click()"); passo(page, 0)
    page.evaluate("VIO.back()")  # o app fecha a página por conta própria
    ok(until(page, f"(()=>{{const e={EST};return e.aberto&&e.foco&&document.getElementById('sheet').classList.contains('on')}})()", 5000), 'a página fechou debaixo do foco: o tour reabre e põe o foco de volta')
    page.wait_for_timeout(700); page.evaluate("VIO.back()")
    ok(until(page, f"(()=>{{const e={EST};return e.aberto&&e.foco&&document.getElementById('sheet').classList.contains('on')}})()", 5000), 'de novo, e ele refaz')
    page.wait_for_timeout(700); page.evaluate("VIO.back()"); page.wait_for_timeout(2500)
    e = page.evaluate(EST)
    ok(e['on'] and e['aberto'] and not e['foco'] and page.evaluate("+getComputedStyle(document.getElementById('tourC')).opacity") == 1, 'na terceira ele para de insistir: fica só o cartão, sem foco')
    page.tap('#tourGo'); e = passo(page, 1)
    ok(bool(e) and e['foco'] and e['titulo'] == 'Cada passo vira troféu', 'e o Próximo continua andando')

    # ---------- 4. os troféus esperam o tour acabar ----------
    print('4. troféus na fila')
    d = page.evaluate("(()=>{const d=GWdev.S.dreams[0];return d?JSON.parse(JSON.stringify(d)):null})()")
    if d:
        did = d.pop('id'); d.update(saved=50, deposits=[{'v': 50, 'at': int(time.time() * 1000)}], updatedAt=int(time.time() * 1000))
        ok(page.evaluate(PUT, [tok, 'doc/dreams/' + did, d]) == 200, 'um depósito no sonho chega pelo servidor no meio do tour')
        page.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); page.wait_for_timeout(4000)
        ok(page.evaluate("(GWdev.S.dreams[0]||{}).saved") == 50 and not page.evaluate(NA_TELA) and page.evaluate(EST)['on'], 'o app recebeu, mas o troféu do primeiro depósito não entra por cima do tour')
        page.keyboard.press('Escape')
        ok(until(page, NA_TELA, 8000), 'fechou o tour, o troféu aparece')
        for _ in range(12):
            if fecha_festa(page): page.wait_for_timeout(700)
            elif not page.evaluate(NA_TELA): break
            else: page.wait_for_timeout(500)
    else: ok(False, 'a conta de teste ficou sem sonho')

    # ---------- 5. retomar depois que o app fecha no meio, e desistir ----------
    print('5. retomar')
    page.evaluate("localStorage.setItem('desatou-tour',JSON.stringify({v:1,st:'andando',n:2,at:Date.now(),vezes:0}))")
    page.reload()
    ok(until(page, f"(()=>{{if(!window.GWdev||!GWdev.tour)return false;const e={EST};return e.on&&e.aberto&&e.n===2&&e.lugar==='Sonhos'}})()", 20000), 'fechou o app no passo 3: na próxima abertura ele retoma do passo 3')
    ok(page.evaluate("GWdev.tour.guardado().vezes") == 1, 'e conta a tentativa')
    for k in (2, 3): page.reload(); until(page, f"!!window.GWdev&&!!GWdev.tour&&{EST}.on", 20000)
    ok(page.evaluate("GWdev.tour.guardado().vezes") == 3, 'três aberturas com ele no meio')
    page.reload(); page.wait_for_timeout(8000)
    ok(not page.evaluate(EST)['on'] and page.evaluate("GWdev.tour.guardado().st") == 'pulou' and page.evaluate("!document.getElementById('tour')"), 'na quarta ele desiste sozinho e não aparece mais')
    page.evaluate("localStorage.setItem('desatou-tour',JSON.stringify({v:1,st:'pendente',n:0,at:Date.now()-8*864e5,vezes:0}))")
    page.reload(); page.wait_for_timeout(7000)
    ok(not page.evaluate(EST)['on'] and page.evaluate("GWdev.tour.guardado().st") == 'pulou', 'e fila com mais de sete dias também não volta')
    estado = ctx.storage_state()

    # ---------- 6. o voltar do Android fecha o tour ----------
    print('6. Android')
    ctxA = novo(UA_ANDROID, 412, 915, storage_state=estado); ctxA.add_init_script(SEM_COFRE); ctxA.add_init_script(FESTA)
    pa = ctxA.new_page(); ouve(pa, 'android'); pa.goto(B + '/'); pa.wait_for_timeout(6000)
    for _ in range(10):
        if fecha_festa(pa): pa.wait_for_timeout(700)
        else: break
    pa.evaluate("GWdev.tour.abre()"); e = passo(pa, 0)
    ok(bool(e) and e['foco'], 'no Android o tour abre igual')
    if pa.evaluate("!!(GWdev.aparelho&&GWdev.aparelho.camadas)"):
        n = pa.evaluate("GWdev.aparelho.camadas()"); pa.evaluate("GWdev.aparelho.volta()"); pa.wait_for_timeout(900)
        ok(n >= 2 and not pa.evaluate(EST)['on'] and pa.evaluate("document.getElementById('sheet').classList.contains('on')") is False, f'o voltar do celular fecha o tour primeiro ({n} camadas) e devolve o Início')
    else: ok(False, 'este Chrome não tem o vigia do voltar (CloseWatcher)')
    ctxA.close()

    # ---------- 7. conta convidada: tem a linha, a trava de emergência desliga, e tela pequena, movimento reduzido e os lugares reserva ----------
    print('7. conta convidada')
    ctx2 = novo(UA, 320, 568, reduced_motion='reduce'); ctx2.add_init_script(LIGA); ctx2.add_init_script(SEM_COFRE)
    p2 = ctx2.new_page(); ouve(p2, 'convidada'); entra(p2, page.evaluate(CONVITE, tok), 3000)
    tok2 = p2.evaluate("localStorage.getItem('gestor-token')")
    p2.evaluate(PUT, [tok2, 'state', VELHA])
    p2.reload(); p2.wait_for_timeout(6000)
    me = p2.evaluate("t=>fetch('/api/me',{headers:{authorization:'Bearer '+t}}).then(r=>r.json())", tok2)
    ok(me.get('role') != 'owner' and p2.evaluate("GWdev.tour.ligado()") is True, f'a convidada não é a conta principal ({me.get("role")}) e o tour vale pra ela também')
    ok(p2.evaluate("!document.getElementById('tour')") and p2.evaluate("GWdev.tour.guardado()") is None, 'ela já tinha perfil: abrir o app não põe o tour na fila')
    p2.click('[data-vprofile]'); p2.wait_for_timeout(1200)
    linha2 = p2.evaluate(LINHA)
    ok('Tour pelo app' in linha2 and 'cinco toques' in linha2, f'Meu perfil dela tem a linha do tour ("{linha2}")')
    p2.evaluate("VIO.back()"); p2.wait_for_timeout(700)
    p2.evaluate("GWdev.tour.forca(false)")
    ok(p2.evaluate("GWdev.tour.abre()") is False and p2.evaluate("GWdev.tour.agenda()") is False and p2.evaluate("!document.getElementById('tour')"), 'desligado à força (como fica com PRA_TODOS = false), não abre nem entra na fila')
    p2.evaluate("GWdev.tour.forca(null)"); ok(p2.evaluate("GWdev.tour.abre()") is True, 'sem forçar nada, abre')
    RES = [('#mwVault', 'Meu perfil', 'Seus dados são seus'), ('#mConq', 'Meu perfil', 'Cada passo vira troféu'), ('#vSonhos .vsv', 'Sonhos', 'Aqui mora o seu sonho'),
           ('#sheetBody [data-vpage="plano"].vrow', 'Meu perfil', 'Seu plano mora aqui'), ('#vDito .vdito', 'Início', 'Um passo por vez')]
    for i, (sel, lugar, titulo) in enumerate(RES):
        g = confere(p2, i, sel, lugar, titulo, 'pequena', folga=True, ultimo=i == 4); p2.screenshot(path=f'{OUT}/7-passo{i + 1}.png')
        if g and i == 0: ok(g['onda'] == 'none', 'com Reduzir Movimento o foco não pulsa')
        p2.tap('#tourGo')
    p2.wait_for_timeout(700)
    ok(not p2.evaluate(EST)['on'] and p2.evaluate("document.body.dataset.tab") == 'inicio', 'sem sonho e sem roteiro ele usa os lugares reserva e termina no Início')
    ctx2.close()

    # ---------- 8. conta convidada, primeiro acesso de verdade: o tour começa sozinho pra ela também ----------
    print('8. convidada, primeiro acesso')
    ctx3 = novo(permissions=['microphone']); ctx3.add_init_script(LIGA)  # sem calar o cofre: o convite dele espera o tour
    p3 = ctx3.new_page(); ouve(p3, 'convidada nova'); entra(p3, page.evaluate(CONVITE, tok))
    ok(perguntas(p3, 'Bia'), 'a convidada responde as perguntas até o fim')
    ok(until(p3, "document.getElementById('sheet').classList.contains('on')&&GWdev.P.key==='plano'", 8000), 'o "Seu perfil" dela abre no fim das perguntas')
    p3.wait_for_timeout(1500)
    ok(p3.evaluate("(GWdev.tour.guardado()||{}).st") == 'pendente' and not p3.evaluate(EST)['on'], 'com o perfil aberto o tour dela fica na fila')
    p3.click('#sheetBody [data-vback]')
    ok(until(p3, EST + '.on', 15000), 'fechou o perfil e o tour começou sozinho, sem ela ser a conta principal')
    for i, (sel, lugar, titulo) in enumerate(ALVOS):
        confere(p3, i, sel, lugar, titulo, 'convidada', ultimo=i == 4); p3.screenshot(path=f'{OUT}/8-passo{i + 1}.png')
        ok(p3.evaluate("!document.querySelector('.gw-ov')") and not p3.evaluate(NA_TELA), f'convidada: passo {i + 1} sem convite do cofre nem troféu por cima')
        if i < 4: p3.tap('#tourGo' if i % 2 else '#tourFoco')
    p3.tap('#tourGo'); t_fim = time.time(); p3.wait_for_timeout(700)
    ok(not p3.evaluate(EST)['on'] and p3.evaluate("document.body.dataset.tab") == 'inicio', 'ela termina no Início')
    ok(until(p3, "!!(GWdev.S.settings&&GWdev.S.settings.tour&&GWdev.S.settings.tour.st==='feito')", 5000), 'e o visto vai pra conta dela')
    veio = until(p3, "(()=>{const o=document.querySelector('.gw-ov');return !!o&&/Tranque seus dados/.test(o.textContent)})()", 10000, 50); dt = time.time() - t_fim
    ok(veio and dt >= 2.8, f'o convite do cofre dela também chega depois do tour ({dt:.1f}s)')
    ctx3.close()

    # ---------- 9. quem já tinha perfil e refaz as perguntas: o tour não interrompe, fica em Meu perfil ----------
    print('9. refazer as perguntas')
    ctx4 = novo(permissions=['microphone']); ctx4.add_init_script(LIGA); ctx4.add_init_script(SEM_COFRE)
    p4 = ctx4.new_page(); ouve(p4, 'antiga'); entra(p4, page.evaluate(CONVITE, tok), 3000)
    p4.evaluate(PUT, [p4.evaluate("localStorage.getItem('gestor-token')"), 'state', VELHA])
    p4.reload(); p4.wait_for_timeout(6000)
    at0 = p4.evaluate("GWdev.S.settings.perfil.at")
    p4.click('[data-vprofile]'); p4.wait_for_timeout(1200)
    p4.evaluate("document.getElementById('mDados').scrollIntoView({block:'center'})"); p4.wait_for_timeout(300); p4.click('#mDados'); p4.wait_for_timeout(1500)
    ok(perguntas(p4, 'Bia'), 'quem já usava o app refaz as perguntas até o fim')
    ok(until(p4, "document.getElementById('sheet').classList.contains('on')&&GWdev.P.key==='plano'", 8000) and p4.evaluate("GWdev.S.settings.perfil.at") != at0, 'o perfil novo foi gravado e o "Seu perfil" abriu, como no primeiro acesso')
    p4.wait_for_timeout(1500)
    ok(p4.evaluate("GWdev.tour.guardado()") is None and p4.evaluate("!document.getElementById('tour')"), 'mas o tour não entrou na fila')
    p4.click('#sheetBody [data-vback]'); p4.wait_for_timeout(7000)
    ok(not p4.evaluate(EST)['on'] and p4.evaluate("!document.getElementById('tour')"), 'fechou o perfil e o tour não apareceu')
    p4.click('[data-vprofile]'); p4.wait_for_timeout(1200)
    ok('Tour pelo app' in p4.evaluate(LINHA), 'ele continua em Meu perfil, pra quando ela quiser')
    ctx4.close(); br.close()
print('\n'.join(errs) or 'sem erros no console'); print('tudo certo' if not fails and not errs else f'{len(fails)} falhas, {len(errs)} erros')
