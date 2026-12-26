# Novidades: o aviso das atualizações grandes. A conta principal vê a leva de dezembro uma vez, no Início, com o app
# quieto (não abre com página aberta); os atalhos abrem as páginas; não volta depois de visto; Meu perfil › Novidades
# mostra de novo. Com o vídeo: começa sem som, liga o som, pula pra lista, toca de novo até o fim, e sem o arquivo vai
# direto pra lista. A leva vista sem vídeo volta uma vez quando o vídeo chega. Outra conta não vê leva "só da dona";
# com "pra todos", vê, e o Raio-X sai da lista se a trava dele estiver fechada. Quem fez o primeiro acesso depois da leva não vê.
# Roda depois de ./test/run.sh.
import json, os, subprocess
from playwright.sync_api import sync_playwright
B = 'http://127.0.0.1:8787'
OUT = '/tmp/ui_novidades'; os.makedirs(OUT, exist_ok=True)
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
FECHA = open('/home/claude/gestorweb/test/ui.py').read().split('FECHA = """')[1].split('"""')[0]
errs, fails = [], []
def ok(c, m):
    print(('  ok  ' if c else '  FAIL') + ' ' + m)
    if not c: fails.append(m)
n = 0
def shot(p, nome):
    global n; n += 1; p.screenshot(path=f'{OUT}/{n:02d}-{nome}.png')
nb = lambda t: (t or '').replace('\u00a0', ' ')
def espera(p, cond, s=12):
    for _ in range(int(s * 10)):
        if p.evaluate(cond): return True
        p.wait_for_timeout(100)
    return False

# vídeo de teste: 3 segundos, vertical, com som (H.264 e, se o navegador não tocar, VP8)
VID = {}
for ext, args in (('mp4', ['-c:v', 'libx264', '-profile:v', 'baseline', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-movflags', '+faststart']),
                  ('webm', ['-c:v', 'libvpx', '-b:v', '300k', '-c:a', 'libvorbis'])):
    f = f'{OUT}/teste.{ext}'
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'testsrc2=size=360x640:rate=30:duration=3', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=3', '-shortest', *args, f], check=True)
    VID[ext] = open(f, 'rb').read()

ABERTO = "(()=>{const e=document.getElementById('nvv');return !!e&&!e.hidden})()"
FASE = "(()=>{const e=document.getElementById('nvv');return e&&!e.hidden?e.dataset.fase:''})()"
TX = "(()=>{const e=document.getElementById('nvv');return e?e.innerText:''})()"

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required'])
    def contexto(nome, w=390):
        ctx = br.new_context(viewport={'width': w, 'height': 844}, device_scale_factor=2, user_agent=UA, is_mobile=True, has_touch=True, locale='pt-BR', timezone_id='America/Sao_Paulo')
        ctx.add_init_script(FECHA); ctx.add_init_script("try{localStorage.setItem('gestor-cofre-depois','9999999999999');localStorage.setItem('desatou-novidades-teste','1')}catch(e){}")
        p = ctx.new_page()
        p.on('pageerror', lambda e: errs.append(nome + ' pageerror: ' + str(e)))
        p.on('console', lambda m: m.type == 'error' and 'status of 4' not in m.text and errs.append(nome + ' console: ' + m.text))
        return p
    def entra(p, convite):
        p.goto(B + '/?convite=' + convite); p.wait_for_timeout(1500)
        if p.is_visible('#gwGo'): p.click('#gwGo'); p.wait_for_timeout(300)
        p.click('#gwNewB'); p.wait_for_timeout(3500)
        return p.evaluate("localStorage.getItem('gestor-token')")
    def api(p, tok, path, method='GET', body=None):
        return p.evaluate("""([tok,path,m,b])=>fetch('/api/'+path,{method:m,headers:{authorization:'Bearer '+tok,'content-type':'application/json'},body:b===null?undefined:JSON.stringify(b)}).then(async r=>({s:r.status,j:await r.json().catch(()=>null)}))""", [tok, path, method, body])
    def perfil(p, tok, nome, at=1766000000000, extra=None):
        pf = {'v': 1, 'tipo': 'recomeco', 'tracos': [], 'tom': 'lata', 'nome': nome, 'nasc': '1993-05-10', 'renda': 5000, 'varia': False, 'sobra': 900,
              'respostas': {'hoje': 'vermelho', 'pega': ['dividas'], 'motivo': ['dividas'], 'entra': ['salario'], 'renda': 5000, 'sobra': 900}, 'at': at}
        d = {'perfil': pf}
        if extra: d.update(extra)
        api(p, tok, 'state', 'PUT', {'data': d})
    def estado(p, tok):
        r = api(p, tok, 'data'); j = r['j'] or {}
        return j.get('state') or {}
    def menu(p):
        p.click('#vTopI [data-vprofile]'); p.wait_for_timeout(900)
    def fecha_folha(p):
        p.evaluate("closeSheet()"); p.wait_for_timeout(500)
        p.evaluate("location.hash='#inicio'"); p.wait_for_timeout(400)

    a = contexto('Ana'); ta = entra(a, 'k7q2mz')
    cb = api(a, ta, 'invite', 'POST')['j']['code']
    b = contexto('Beto'); tb = entra(b, cb)
    ok(ta and tb, 'duas contas: Ana (a principal) e Beto (convidado)')
    perfil(a, ta, 'Ana'); perfil(b, tb, 'Beto')
    a.reload(); b.reload()

    print('— a leva de dezembro, com o vídeo de verdade, pra todo mundo')
    for p, nome in ((a, 'Ana'), (b, 'Beto')):
        ok(espera(p, ABERTO, 20) and p.evaluate(FASE) == 'filme', nome + ': o aviso abre sozinho, pelo vídeo')
        ok(espera(p, "(()=>{const v=document.querySelector('#nvv video');return v&&v.currentTime>1&&!v.paused&&v.muted})()", 10), nome + ': o vídeo toca sozinho, sem som')
        ok(p.evaluate("(()=>{const v=document.querySelector('#nvv video');return v.src.endsWith('/novidades/2026-12.mp4')&&v.poster.endsWith('/novidades/2026-12.webp')&&v.videoWidth===1080&&v.videoHeight===1920&&v.duration>20&&v.duration<=30.1})()"), nome + ': é o arquivo da leva (1080x1920, até 30 s)')
        shot(p, 'de-verdade-' + nome)
        ok(espera(p, "GWdev.novidades.vistos().includes('2026-12:v')", 6), nome + ': ficou visto')
    r = b.evaluate("fetch('/novidades/2026-12.mp4',{headers:{range:'bytes=0-99'}}).then(async r=>[r.status,r.headers.get('content-range'),r.headers.get('content-type'),(await r.arrayBuffer()).byteLength])")
    ok(r[0] == 206 and r[3] == 100 and 'video/mp4' in (r[2] or ''), 'o servidor manda o vídeo em pedaços (o iPhone precisa): ' + str(r))
    ok(b.evaluate("fetch('/novidades/2026-12.webp').then(r=>r.status)") == 200, 'a capa está no lugar')
    b.click('[data-nvv="som"]'); b.wait_for_timeout(300)
    ok(not b.evaluate("document.querySelector('#nvv video').muted"), 'Beto: o botão liga o som')
    ok(espera(b, "document.getElementById('nvv').dataset.fase==='lista'", 40), 'Beto: o vídeo vai até o fim e vem a lista')
    t = nb(b.evaluate(TX)); ok('Só você vê' not in t and 'Família' in t and 'Negociar' in t and 'Raio-X' in t, 'Beto: a lista com o Raio-X, sem o recado da conta principal')
    b.wait_for_timeout(700); shot(b, 'de-verdade-lista')
    b.click('[data-nvv="ok"]'); b.wait_for_timeout(500); a.keyboard.press('Escape'); a.wait_for_timeout(400)
    b.reload(); b.wait_for_timeout(9000)
    ok(not b.evaluate(ABERTO), 'Beto: depois de visto, não volta')

    # daqui pra baixo, a leva volta a ser só da principal e sem vídeo, pra conferir os outros caminhos
    def recarrega(p):
        p.reload(); espera(p, "!!(window.GWdev&&GWdev.novidades)", 15); p.evaluate("Object.assign(GWdev.novidades.LEVAS[0],{video:'',capa:'',pra:'dona'})")
    for p, tk, nm in ((a, ta, 'Ana'), (b, tb, 'Beto')): perfil(p, tk, nm, extra={'novidades': {'visto': []}}); recarrega(p)

    print('— a conta principal vê a leva uma vez, com o app quieto')
    ok(espera(a, ABERTO, 20), 'o aviso abre sozinho no Início')
    t = nb(a.evaluate(TX))
    for k in ['Novidades', 'Dezembro de 2026', 'Tem coisa nova', 'Família', 'Negociar', 'Raio-X', 'Parcelas no cartão', 'Só você vê este aviso por enquanto. O vídeo entra aqui quando ficar pronto.', 'Bora']:
        ok(k in t, 'mostra: ' + k)
    ok(a.evaluate(FASE) == 'lista' and not a.is_visible('[data-nvv="video"]'), 'sem vídeo, vai direto pra lista (e não tem "Ver o vídeo")')
    ok(a.evaluate("document.activeElement&&document.activeElement.id")=='nvv', 'o foco fica no aviso (o leitor de tela anuncia; o Tab entra nos botões)')
    a.wait_for_timeout(700); shot(a, 'lista-sem-video')
    ok(espera(a, "GWdev.novidades.vistos().includes('2026-12')", 5), 'abriu, ficou visto (nas configurações)')
    s = estado(a, ta)
    ok('2026-12' in json.dumps(s.get('novidades') or s), 'o servidor guardou o visto: ' + json.dumps(s.get('novidades')))
    a.click('[data-nvv-abre="familia"]'); a.wait_for_timeout(1200)
    ok(not a.evaluate(ABERTO) and 'Família' in nb(a.inner_text('#sheetBody')), 'o atalho fecha o aviso e abre a Família')
    fecha_folha(a)
    recarrega(a); a.wait_for_timeout(9000)
    ok(not a.evaluate(ABERTO), 'depois de visto, não volta')

    print('— outra conta')
    ok(not b.evaluate(ABERTO) and b.evaluate("GWdev.novidades.proxima()") is None, 'o Beto não vê a leva que é só da conta principal')
    menu(b)
    ok(not b.query_selector('#sheetBody [data-vpage="novidades"]'), 'nem a linha Novidades no Meu perfil dele')
    fecha_folha(b)

    print('— Meu perfil › Novidades')
    menu(a)
    lin = a.query_selector('#sheetBody [data-vpage="novidades"]')
    ok(lin is not None and 'Nova' not in nb(lin.inner_text()), 'a linha Novidades aparece (sem o "Nova", já vista)')
    a.click('#sheetBody [data-vpage="novidades"]'); a.wait_for_timeout(900)
    t = nb(a.inner_text('#sheetBody'))
    for k in ['Novidades', 'Dezembro de 2026', 'Família, negociação com noção, Raio-X e parcelas.', 'Ver o aviso', 'Negociar', 'Parcelas no cartão']:
        ok(k in t, 'a página mostra: ' + k)
    shot(a, 'perfil-novidades')
    a.click('#sheetBody [data-vpage="negociar"]'); a.wait_for_timeout(900)
    ok('Negociar' in nb(a.inner_text('#sheetBody')) and 'Ver o aviso' not in nb(a.inner_text('#sheetBody')), 'o atalho abre a Negociar')
    a.click('#sheetBody .vnav .vr'); a.wait_for_timeout(900)
    ok('Ver o aviso' in nb(a.inner_text('#sheetBody')), 'voltar volta pras Novidades')
    a.click('[data-nvver="2026-12"]'); a.wait_for_timeout(700)
    ok(a.evaluate(ABERTO) and a.evaluate(FASE) == 'lista', '"Ver o aviso" abre o aviso de novo')
    a.keyboard.press('Escape'); a.wait_for_timeout(500)
    ok(not a.evaluate(ABERTO) and 'Ver o aviso' in nb(a.inner_text('#sheetBody')), 'Esc fecha e volta pra página')
    fecha_folha(a)

    print('— o vídeo chega')
    ext = 'mp4' if a.evaluate("document.createElement('video').canPlayType('video/mp4; codecs=\"avc1.42E01E, mp4a.40.2\"')") else 'webm'
    pedidos = []
    def serve(route):
        pedidos.append(route.request.url)
        route.fulfill(status=200, body=VID[ext], headers={'content-type': 'video/' + ext, 'accept-ranges': 'bytes', 'cache-control': 'no-store'})
    a.route('**/novidades/teste.*', serve)
    a.evaluate(f"GWdev.novidades.LEVAS[0].video='/novidades/teste.{ext}'")
    ok(a.evaluate("GWdev.novidades.proxima()") == '2026-12', 'com o vídeo, a leva vista sem vídeo volta a ser novidade (' + ext + ')')
    menu(a); a.evaluate("localStorage.setItem('desatou-novidades-teste','1')"); a.wait_for_timeout(4500)
    ok(not a.evaluate(ABERTO), 'com uma página aberta, o aviso espera')
    fecha_folha(a)
    ok(espera(a, ABERTO, 8), 'fechou a página, o aviso abre')
    ok(a.evaluate(FASE) == 'filme', 'começa pelo vídeo')
    ok(espera(a, "(()=>{const v=document.querySelector('#nvv video');return v&&v.currentTime>.3&&!v.paused})()", 6), 'o vídeo toca sozinho')
    ok(a.evaluate("document.querySelector('#nvv video').muted") and a.evaluate("document.querySelector('[data-nvv=\"som\"]').getAttribute('aria-pressed')") == 'false', 'sem som')
    ok(a.evaluate("(()=>{const m=/scaleX\\(([\\d.]+)\\)/.exec(document.querySelector('.nvv-prog i').style.transform);return !!m&&+m[1]>0})()"), 'a barrinha de progresso anda')
    shot(a, 'filme')
    a.click('[data-nvv="som"]'); a.wait_for_timeout(300)
    ok(not a.evaluate("document.querySelector('#nvv video').muted") and a.evaluate("document.querySelector('[data-nvv=\"som\"]').getAttribute('aria-label')") == 'Desligar o som', 'liga o som')
    a.click('.nvv-quadro'); a.wait_for_timeout(300)
    ok(a.evaluate("document.querySelector('#nvv video').paused") and a.is_visible('[data-nvv="play"]'), 'tocar no vídeo pausa (e mostra o play)')
    a.click('[data-nvv="play"]'); a.wait_for_timeout(400)
    ok(not a.evaluate("document.querySelector('#nvv video').paused"), 'o play volta a tocar')
    a.click('[data-nvv="pula"]'); a.wait_for_timeout(700)
    ok(a.evaluate(FASE) == 'lista' and a.is_visible('[data-nvv="video"]') and a.evaluate("document.querySelector('#nvv video').paused"), '"Pular" para o vídeo e mostra a lista, com "Ver o vídeo"')
    ok('O vídeo entra aqui' not in nb(a.evaluate(TX)) and 'Só você vê este aviso por enquanto.' in nb(a.evaluate(TX)), 'com vídeo, o recado da conta principal fica curto')
    shot(a, 'lista-com-video')
    a.click('[data-nvv="video"]'); a.wait_for_timeout(300)
    ok(a.evaluate(FASE) == 'filme', '"Ver o vídeo" volta pro vídeo')
    ok(espera(a, "document.getElementById('nvv').dataset.fase==='lista'", 8), 'quando o vídeo acaba, vem a lista')
    ok(len(pedidos) > 0, 'o vídeo veio do endereço da leva')
    a.click('[data-nvv="ok"]'); a.wait_for_timeout(600)
    ok(not a.evaluate(ABERTO) and a.evaluate("GWdev.novidades.vistos().includes('2026-12:v')"), '"Bora" fecha, e a leva com vídeo fica vista')
    ok(a.evaluate("!document.querySelector('#nvv video').getAttribute('src')"), 'fechou, o vídeo sai da memória')

    print('— sem o arquivo do vídeo')
    a.evaluate("GWdev.novidades.LEVAS[0].video='/novidades/nada.mp4'")
    r = a.evaluate("fetch('/novidades/nada.mp4',{headers:{range:'bytes=0-9'}}).then(r=>r.status)")
    ok(r == 404, 'o servidor responde 404 pro vídeo que não existe (' + str(r) + ')')
    a.evaluate("GWdev.novidades.abre('2026-12',{video:true})")
    ok(espera(a, "document.getElementById('nvv').dataset.fase==='lista'", 6), 'sem o arquivo, vai direto pra lista')
    a.keyboard.press('Escape'); a.wait_for_timeout(400)

    print('— reduzir movimento')
    a.emulate_media(reduced_motion='reduce')
    a.evaluate(f"GWdev.novidades.LEVAS[0].video='/novidades/teste.{ext}'")
    a.evaluate("GWdev.novidades.abre('2026-12')"); a.wait_for_timeout(400)
    ok(a.evaluate(FASE) == 'lista' and a.is_visible('[data-nvv="video"]'), 'com "reduzir movimento", vai pra lista e o vídeo fica no botão')
    a.keyboard.press('Escape'); a.wait_for_timeout(300); a.emulate_media(reduced_motion='no-preference')

    print('— pra todos, com o Raio-X trancado')
    b.evaluate("GWdev.raiox.liga(false)")
    b.route('**/novidades/teste.*', serve)
    b.evaluate("GWdev.novidades.LEVAS[0].pra='todos'")
    ok(espera(b, ABERTO, 10), 'com a leva pra todos, o aviso abre pro Beto')
    t = nb(b.evaluate(TX))
    ok('Família' in t and 'Raio-X' not in t and 'Só você vê' not in t, 'sem o Raio-X (trancado) e sem o recado da principal')
    b.keyboard.press('Escape'); b.wait_for_timeout(400)

    print('— quem chega depois da leva não vê')
    perfil(a, ta, 'Ana', at=1798761600000, extra={'novidades': {'visto': []}})  # 01/01/2027
    a.reload(); a.wait_for_timeout(9000)
    ok(not a.evaluate(ABERTO) and a.evaluate("GWdev.novidades.proxima()") is None, 'primeiro acesso depois da leva: sem aviso')
    menu(a)
    lin = a.query_selector('#sheetBody [data-vpage="novidades"]')
    ok(lin is not None and 'Nova' not in nb(lin.inner_text()), 'a linha continua lá, sem o "Nova"')
    fecha_folha(a)

    print('— 320 de largura')
    c = contexto('Ana320', 320); c.goto(B + '/'); c.wait_for_timeout(500)
    c.evaluate("localStorage.setItem('gestor-token',%s)" % json.dumps(ta)); c.reload(); c.wait_for_timeout(6000)
    c.evaluate("GWdev.novidades.abre('2026-12')"); c.wait_for_timeout(900)
    ok(c.evaluate("document.getElementById('nvv').scrollWidth<=document.getElementById('nvv').clientWidth+1"), 'cabe em 320 sem rolar de lado')
    shot(c, 'lista-320')
    c.keyboard.press('Escape')

    print('console:', 'sem erros' if not errs else errs[:6])
    if errs: fails.append('erros no console')
    print('tudo certo' if not fails else f'falhas: {len(fails)}')
    br.close()
