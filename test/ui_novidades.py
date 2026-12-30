# Novidades: o app JÁ ABRE no vídeo, em tela cheia, sem o Início aparecer antes (conferido quadro a quadro, com o app
# rápido, com a internet lenta, com a trava do Face ID e entrando agora na conta); "Pular" e o som pequenos por cima;
# saiu e voltou, continua. Se o servidor não responde a tempo e o aparelho não sabe de nada, abre normal e não joga o vídeo
# por cima do Início. Um vídeo por abertura, o da leva mais nova; a anterior que a pessoa não viu fica no fim da lista.
# Depois: a lista, os atalhos, não volta depois de visto, Meu perfil › Novidades mostra de novo, leva
# sem vídeo, leva "só da dona", Raio-X trancado, reduzir movimento e quem chegou depois da leva.
# Roda depois de ./test/run.sh.
import json, os, re, subprocess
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

# a cada quadro desenhado: o Início está à vista? (nem roxo, nem vídeo, nem tela de entrar por cima)
VIGIA = '''(()=>{window.__home=0;window.__log=[];window.__film=0;const f=()=>{try{const l=document.getElementById('launch'),n=document.getElementById('nvv');
 const cob=l&&!l.classList.contains('off')&&getComputedStyle(l).visibility!=='hidden'&&+getComputedStyle(l).opacity>.99;
 const film=n&&!n.hidden,op=film?+getComputedStyle(n).opacity:0,gw=[...document.querySelectorAll('.gw-ov,.ds-abre')].some(e=>+getComputedStyle(e).opacity>.99);
 if(film)window.__film++;if(l&&!cob&&!gw&&op<.99&&!window.__film)window.__home++;if(l&&!cob&&!gw&&film&&op<.99&&!window.__fechou)window.__home++;if(window.__home&&window.__log.length<4)window.__log.push([Math.round(performance.now()),l&&l.className,l&&l.style.visibility,getComputedStyle(l).opacity,op,gw,window.__film])}catch(e){}requestAnimationFrame(f)};requestAnimationFrame(f)})()'''

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required'])
    def contexto(nome, w=390):
        ctx = br.new_context(viewport={'width': w, 'height': 844}, device_scale_factor=2, service_workers='block', user_agent=UA, is_mobile=True, has_touch=True, locale='pt-BR', timezone_id='America/Sao_Paulo')
        ctx.add_init_script(FECHA); ctx.add_init_script(VIGIA); ctx.add_init_script("try{localStorage.setItem('gestor-cofre-depois','9999999999999');localStorage.setItem('desatou-novidades-teste','1')}catch(e){}")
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
    def entra_chave(p, tk):
        p.evaluate("()=>{const b=document.querySelector('#gwGo');if(b&&b.offsetParent)b.click()}"); p.wait_for_timeout(400)
        p.click('#gwHave'); p.fill('#gwTok', tk); p.click('#gwKeyB')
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

    print('— a leva mais nova (assinaturas e recaps), com o vídeo de verdade, pra todo mundo')
    LV, ARQ = '2026-12-recap', '/novidades/2026-12-recap'
    for p, nome in ((a, 'Ana'), (b, 'Beto')):
        ok(espera(p, ABERTO, 20) and p.evaluate(FASE) == 'filme', nome + ': o aviso abre sozinho, pelo vídeo')
        ok(espera(p, "(()=>{const v=document.querySelector('#nvv video');return v&&v.currentTime>1&&!v.paused&&v.muted&&!v.controls})()", 10), nome + ': o vídeo toca sozinho, sem som e sem tocador')
        ok(p.evaluate("ARQ=>{const v=document.querySelector('#nvv video');return v.src.endsWith(ARQ+'.mp4')&&v.poster.endsWith(ARQ+'.webp')&&v.videoWidth===1080&&v.videoHeight===2340&&v.duration>20&&v.duration<=30.1}", ARQ), nome + ': é o arquivo da leva (1080x2340, até 30 s)')
        shot(p, 'de-verdade-' + nome)
        ok(espera(p, f"GWdev.novidades.vistos().includes('{LV}:v')", 6), nome + ': ficou visto')
    r = b.evaluate("ARQ=>fetch(ARQ+'.mp4',{headers:{range:'bytes=0-99'}}).then(async r=>[r.status,r.headers.get('content-range'),r.headers.get('content-type'),(await r.arrayBuffer()).byteLength])", ARQ)
    ok(r[0] == 206 and r[3] == 100 and 'video/mp4' in (r[2] or ''), 'o servidor manda o vídeo em pedaços (o iPhone precisa): ' + str(r))
    ok(b.evaluate("ARQ=>fetch(ARQ+'.webp').then(r=>r.status)", ARQ) == 200, 'a capa está no lugar')
    b.click('[data-nvv="som"]'); b.wait_for_timeout(300)
    ok(not b.evaluate("document.querySelector('#nvv video').muted"), 'Beto: o botão liga o som')
    ok(espera(b, "document.getElementById('nvv').dataset.fase==='lista'", 40), 'Beto: o vídeo vai até o fim e vem a lista')
    t = nb(b.evaluate(TX)); ok('Só você vê' not in t and 'Gere o seu recap' in t and 'Recaps' in t and 'Assinaturas' in t and 'Extrato antigo' in t, 'Beto: a lista da leva, sem o recado da conta principal')
    b.wait_for_timeout(700); shot(b, 'de-verdade-lista')
    print('— a leva anterior, que ele ainda não viu, entra no fim da lista')
    ok('Você ainda não viu' in t and 'Família, negociação com noção, Raio-X e parcelas.' in t and 'Meu cuidado, pra quem quer mudar um hábito.' in t and 'Compartilhar conquistas e o Seu perfil novo.' in t and 'O Início novo, a aba Sonhos e o tour pelo app.' in t and 'Ver de novo' in t, 'Beto: as de antes aparecem em "Você ainda não viu", e o que ele acabou de ver vira "Ver de novo"')
    b.evaluate("document.querySelector('[data-nvv-outra]').scrollIntoView({block:'center'})"); b.wait_for_timeout(200); shot(b, 'lista-com-a-anterior')
    b.click('[data-nvv-outra="2026-12"]')
    ok(espera(b, "(()=>{const v=document.querySelector('#nvv video');return document.getElementById('nvv').dataset.fase==='filme'&&v.src.endsWith('/novidades/2026-12-tela.mp4')&&v.currentTime>.4&&!v.paused})()", 10), 'o botão toca o vídeo dela')
    b.click('[data-nvv="pula"]'); b.wait_for_timeout(600); t = nb(b.evaluate(TX))
    ok('Família' in t and 'Negociar' in t and 'Raio-X' in t and 'Pontos de novo' not in t, 'depois dele, a lista dela, com o Raio-X')
    b.click('[data-nvv="ok"]'); b.wait_for_timeout(500); a.keyboard.press('Escape'); a.wait_for_timeout(400)
    b.reload(); b.wait_for_timeout(9000)
    ok(not b.evaluate(ABERTO), 'Beto: depois de visto, não volta (nem a leva nova nem a de antes)')
    print('— quem já viu as de antes vê só a nova')
    JA = ['2026-12:v', '2026-12-cuidado:v', '2026-12-compartilhar:v', '2026-12-casa:v']
    for _ in range(6):
        perfil(b, tb, 'Beto', extra={'novidades': {'visto': JA}}); b.wait_for_timeout(500)
        if (estado(b, tb).get('novidades') or {}).get('visto') == JA: break
    b.reload(); ok(espera(b, ABERTO, 20) and b.evaluate("ARQ=>document.querySelector('#nvv video').src.endsWith(ARQ+'.mp4')", ARQ), 'abre na nova')
    b.click('[data-nvv="pula"]'); b.wait_for_timeout(500); ok('Você ainda não viu' not in nb(b.evaluate(TX)), 'sem as de antes na lista')
    b.click('[data-nvv-abre="gerar"]'); b.wait_for_timeout(1500); ok(not b.evaluate(ABERTO) and 'Gere o recap do seu' in nb(b.inner_text('#sheet')), 'o atalho abre o Gere o seu recap'); fecha_folha(b)
    b.evaluate("GWdev.novidades.abre('2026-12-casa')"); b.wait_for_timeout(500); b.evaluate("document.querySelector('[data-nvv=\"pula\"]').click()"); b.wait_for_timeout(500)
    b.click('[data-nvv-abre="irTour"]')
    ok(espera(b, "!document.getElementById('nvv')||document.getElementById('nvv').hidden", 5) and espera(b, "(()=>{const e=GWdev.tour.estado();return e.on&&e.aberto&&e.foco&&e.n===0})()", 9), 'o atalho abre o tour, no primeiro passo'); shot(b, 'atalho-tour')
    b.evaluate("GWdev.tour.sai()"); b.wait_for_timeout(1200); fecha_folha(b)
    for k, tb_ in (('irSonhos', 'sonhos'), ('irDividas', 'dividas'), ('irInicio', 'inicio')):
        b.evaluate("GWdev.novidades.abre('2026-12-casa')"); b.wait_for_timeout(500); b.evaluate("document.querySelector('[data-nvv=\"pula\"]').click()"); b.wait_for_timeout(500)
        b.click(f'[data-nvv-abre="{k}"]'); b.wait_for_timeout(1200); ok(not b.evaluate(ABERTO) and b.evaluate("document.body.dataset.tab") == tb_, f'o atalho {k} leva pra aba')
    for lv, k, q in ((LV, 'recaps', 'Recaps'), (LV, 'assinaturas', 'ssinatura'), (LV, 'extrato', 'xtrato'), ('2026-12-compartilhar', 'conquistas', 'Conquistas'), ('2026-12-compartilhar', 'plano', 'Roteiro'), ('2026-12-cuidado', 'cuidado', 'O que você quer mudar?'), ('2026-12-cuidado', 'cdAjuda', '188'), ('2026-12-cuidado', 'cdFreio', 'Põe um freio no Pix')):
        b.evaluate(f"GWdev.novidades.abre('{lv}')"); b.wait_for_timeout(500); b.evaluate("document.querySelector('[data-nvv=\"pula\"]').click()"); b.wait_for_timeout(500)
        b.click(f'[data-nvv-abre="{k}"]'); b.wait_for_timeout(1500); ok(q in nb(b.inner_text('#sheetBody')), f'o atalho {k} abre a página certa'); fecha_folha(b)

    print('— como ele abre')
    def zera(p, tk, nm): # o app aberto pode estar salvando o visto agora: insiste até valer
        for _ in range(6):
            p.wait_for_timeout(500); perfil(p, tk, nm, extra={'novidades': {'visto': []}}); p.wait_for_timeout(500)
            if (estado(p, tk).get('novidades') or {}).get('visto') == []: return
    tocando = "(()=>{const v=document.querySelector('#nvv video');return !!v&&!document.getElementById('nvv').hidden&&v.currentTime>.4&&!v.paused})()"
    # tamanho: de ponta a ponta, e os controles pequenos por cima
    zera(b, tb, 'Beto'); b.reload(); ok(espera(b, tocando, 20), 'toca sozinho ao abrir')
    q = b.evaluate("(()=>{const r=s=>{const x=document.querySelector(s).getBoundingClientRect();return [x.left,x.top,x.width,x.height]};return {q:r('.nvv-quadro'),v:r('.nvv-v'),p:r('.nvv-pula'),s:r('.nvv-som')}})()")
    ok(q['q'] == [0, 0, 390, 844] and q['v'] == [0, 0, 390, 844], 'o vídeo ocupa a tela inteira: ' + str(q['v']))
    ok(q['p'][3] <= 28 and q['p'][2] <= 64 and q['p'][1] < 40 and q['p'][0] > 300, '"Pular" pequeno, no canto de cima, por cima do vídeo: ' + str(q['p']))
    ok(b.evaluate("window.__home") == 0, 'o Início não aparece em nenhum quadro antes do vídeo ' + str(b.evaluate('window.__log')))
    ok(b.evaluate("!document.getElementById('launch').classList.contains('off')"), 'troféus e avisos esperam o vídeo fechar')
    # saiu do app e voltou
    b.evaluate("(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.querySelector('#nvv video').pause();document.dispatchEvent(new Event('visibilitychange'))})()"); b.wait_for_timeout(500)
    ok(b.evaluate("document.querySelector('#nvv video').paused") and not b.is_visible('.nvv-play'), 'saiu do app: para')
    b.evaluate("(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))})()"); b.wait_for_timeout(700)
    ok(not b.evaluate("document.querySelector('#nvv video').paused"), 'voltou: continua sozinho')
    b.evaluate("window.__fechou=1"); b.click('[data-nvv="pula"]'); b.wait_for_timeout(500); ok(b.evaluate(FASE) == 'lista', '"Pular" leva pra lista')
    b.click('[data-nvv="ok"]'); b.wait_for_timeout(500)
    ok(not b.evaluate(ABERTO) and b.evaluate("document.getElementById('launch').classList.contains('off')&&!document.querySelector('.ds-abre')"), '"Bora" fecha e cai no Início, sem outra abertura')
    # internet lenta, com e sem o que o aparelho guardou
    zera(b, tb, 'Beto'); b.wait_for_timeout(300)
    b.evaluate("GWdev&&claude.web.refresh()"); b.wait_for_timeout(1500)
    atrasa = "(()=>{const f=window.fetch;window.fetch=(u,o)=>/\\/api\\/data/.test(String(u))?new Promise(r=>setTimeout(r,MS)).then(()=>f(u,o)):f(u,o)})()"
    c2 = b.context.new_page(); c2.add_init_script(atrasa.replace('MS', '6000')); c2.goto(B + '/')
    ok(espera(c2, tocando, 8) and not c2.evaluate("GWdev.S.settingsFresh"), 'servidor lento: abre no vídeo pelo que o aparelho lembrava')
    ok(c2.evaluate("window.__home") == 0, 'sem passar pelo Início')
    ok(espera(c2, "GWdev.S.settingsFresh&&GWdev.novidades.vistos().includes('2026-12:v')", 10), 'e marca como visto quando o servidor responde'); c2.close()
    zera(b, tb, 'Beto')
    c3 = b.context.new_page(); c3.add_init_script(atrasa.replace('MS', '6500') + ";try{for(const k of Object.keys(localStorage))if(/cache/.test(k))localStorage.removeItem(k)}catch(e){}"); c3.goto(B + '/')
    ok(espera(c3, tocando, 14) and c3.evaluate("window.__home") == 0, 'servidor lento e aparelho sem nada guardado: segura o roxo e abre no vídeo'); c3.close()
    zera(b, tb, 'Beto')
    c4 = b.context.new_page(); c4.add_init_script(atrasa.replace('MS', '14000') + ";try{for(const k of Object.keys(localStorage))if(/cache/.test(k))localStorage.removeItem(k)}catch(e){}"); c4.goto(B + '/')
    ok(espera(c4, "GWdev.S.settingsFresh", 25), 'servidor muito lento: abre normal'); c4.wait_for_timeout(5000)
    ok(not c4.evaluate(ABERTO), 'e o vídeo não pula por cima do Início: fica pra próxima'); c4.close()
    # com a trava do Face ID por cima
    zera(b, tb, 'Beto')
    c5 = b.context.new_page(); c5.add_init_script("try{localStorage.setItem('desatou-trava',JSON.stringify({on:1,k:'" + tb[-10:] + "',via:'pk',cred:'AAAA',nome:'Face ID'}))}catch(e){}"); c5.goto(B + '/')
    ok(espera(c5, ABERTO, 10) and c5.is_visible('#trGo'), 'com a trava: o vídeo espera por baixo dela'); c5.wait_for_timeout(1200)
    ok(c5.evaluate("document.querySelector('#nvv video').currentTime") == 0, 'parado no começo')
    c5.click('#trKey'); c5.fill('#trTok', tb); c5.click('#trTokB')
    ok(espera(c5, tocando, 6) and c5.evaluate("window.__home") == 0, 'destrancou: toca, sem passar pelo Início'); shot(c5, 'depois-da-trava'); c5.evaluate("localStorage.removeItem('desatou-trava')"); c5.close()
    # modo de pouca energia: o iPhone recusa o "tocar sozinho", e o app desenha o vídeo ele mesmo, sem botão de tocar
    zera(b, tb, 'Beto')
    c6 = b.context.new_page(); c6.add_init_script("(()=>{const P=HTMLMediaElement.prototype,pl=P.play;window.__gesto=0;addEventListener('pointerdown',()=>{window.__gesto=1},true);P.play=function(){return window.__gesto?pl.call(this):Promise.reject(new DOMException('sem gesto','NotAllowedError'))}})()"); c6.goto(B + '/')
    CINE = "(()=>{const c=document.querySelector('#nvv .nvv-c');return !!c&&!c.hidden&&c.width===1080&&c.height===2340&&document.querySelector('#nvv video').paused})()"
    ok(espera(c6, CINE, 20), 'pouca energia: o vídeo roda sozinho, desenhado pelo app'); ok(not c6.is_visible('.nvv-play') and c6.evaluate("window.__home") == 0, 'sem botão de tocar e sem passar pelo Início')
    PR = "+(/scaleX\\(([\\d.]+)\\)/.exec(document.querySelector('.nvv-prog i').style.transform)||[0,0])[1]"
    SOMA = "(()=>{const c=document.querySelector('#nvv .nvv-c'),x=document.createElement('canvas');x.width=54;x.height=117;const g=x.getContext('2d');g.drawImage(c,0,0,54,117);return [...g.getImageData(0,0,54,117).data].reduce((a,b,i)=>(a*31+b)%1000000007,7)})()"
    p0, q0, w0 = c6.evaluate(PR), c6.evaluate(SOMA), c6.evaluate('performance.now()'); c6.wait_for_timeout(2500); p1, q1, w1 = c6.evaluate(PR), c6.evaluate(SOMA), c6.evaluate('performance.now()'); shot(c6, 'pouca-energia')
    ok(q0 != q1 and p1 > p0, f'os quadros mudam e a barrinha anda ({p0:.3f} -> {p1:.3f})'); print(f'     andou {(p1 - p0) * 29.9:.2f} s de vídeo em {(w1 - w0) / 1000:.2f} s')
    c6.mouse.click(195, 600); c6.wait_for_timeout(300); ok(c6.is_visible('.nvv-play') and not c6.evaluate(CINE), 'tocar pausa'); t0 = c6.evaluate("document.querySelector('#nvv video').currentTime")
    c6.click('.nvv-play'); ok(espera(c6, "(()=>{const v=document.querySelector('#nvv video');return !v.paused&&v.currentTime>%f})()" % (t0 + .3), 8) and t0 > 1.5, f'e o play continua de onde estava ({t0:.1f} s), agora pelo tocador'); c6.close()
    zera(b, tb, 'Beto')
    c7 = b.context.new_page(); c7.add_init_script("(()=>{const P=HTMLMediaElement.prototype,pl=P.play;window.__gesto=0;addEventListener('pointerdown',()=>{window.__gesto=1},true);P.play=function(){return window.__gesto?pl.call(this):Promise.reject(new DOMException('sem gesto','NotAllowedError'))}})()"); c7.goto(B + '/')
    ok(espera(c7, CINE, 20), 'pouca energia, de novo'); c7.wait_for_timeout(1500); c7.click('[data-nvv="som"]')
    ok(espera(c7, "(()=>{const v=document.querySelector('#nvv video'),c=document.querySelector('#nvv .nvv-c');return !v.paused&&!v.muted&&v.currentTime>1&&c.hidden})()", 8), 'ligar o som passa pro tocador, com som, do mesmo ponto')
    c7.click('[data-nvv="pula"]'); c7.wait_for_timeout(400); ok(c7.evaluate(FASE) == 'lista', '"Pular" vai pra lista'); c7.close()
    # o cinema vai até o fim sozinho (com um vídeo curto) e, sem como decodificar, aparece o botão de tocar
    c8 = b.context.new_page(); c8.goto(B + '/'); espera(c8, "!!(window.GWdev&&GWdev.novidades)", 15); c8.evaluate("(()=>{HTMLMediaElement.prototype.play=function(){return Promise.reject(new DOMException('x','NotAllowedError'))}})()")
    c8.route('**/novidades/curto.mp4', lambda r: r.fulfill(status=200, body=VID['mp4'], headers={'content-type': 'video/mp4', 'content-length': str(len(VID['mp4']))}))
    c8.evaluate("GWdev.novidades.fecha()"); c8.wait_for_timeout(500); c8.evaluate("(()=>{const L=GWdev.novidades.LEVAS[0];L.video='/novidades/curto.mp4';GWdev.novidades.abre(L.id,{video:true})})()")
    ok(espera(c8, "(()=>{const c=document.querySelector('#nvv .nvv-c');return !c.hidden&&c.width===360})()", 8), 'um vídeo curto, desenhado pelo app'); ok(espera(c8, "document.getElementById('nvv').dataset.fase==='lista'", 8), 'acabou, vem a lista')
    c8.evaluate("GWdev.novidades.fecha()"); c8.wait_for_timeout(500); c8.evaluate("window.VideoDecoder=undefined;GWdev.novidades.abre(GWdev.novidades.LEVAS[0].id,{video:true})")
    ok(espera(c8, "!document.querySelector('.nvv-play').hidden", 5), 'aparelho antigo, sem decodificador: aí sim, o botão de tocar'); c8.close()
    # entrando agora na conta, num aparelho novo
    zera(b, tb, 'Beto')
    d = contexto('Beto2'); d.goto(B + '/'); d.wait_for_timeout(3500); entra_chave(d, tb)
    ok(espera(d, tocando, 12) and d.evaluate("window.__home") == 0, 'entrou agora na conta: cai no vídeo, sem piscar o Início'); d.close()
    # outros tamanhos
    for w, h in ((375, 667), (320, 568), (412, 915), (1280, 800)):
        zera(b, tb, 'Beto'); e = contexto(f'{w}', w); e.set_viewport_size({'width': w, 'height': h}); e.goto(B + '/'); e.evaluate("t=>localStorage.setItem('gestor-token',t)", tb); e.reload()
        ok(espera(e, tocando, 15), f'{w}x{h}: abre no vídeo'); e.wait_for_timeout(1500); shot(e, f'tela-{w}')
        z = e.evaluate("(()=>{const x=document.querySelector('.nvv-quadro').getBoundingClientRect();return [Math.round(x.width),Math.round(x.height)]})()")
        ok(z == ([w, h] if w < 1000 else [450, 800]), f'{w}x{h}: de alto a baixo ' + str(z)); e.close()
    # a conta principal já viu: vê a troca mais uma vez; os outros, não
    for p, tk, nm in ((a, ta, 'Ana'), (b, tb, 'Beto')): perfil(p, tk, nm, extra={'novidades': {'visto': ['2026-12:v', '2026-12-cuidado:v', '2026-12-compartilhar:v', '2026-12-casa:v', '2026-12-recap:v']}}); p.reload()
    ok(espera(a, ABERTO, 12), 'a principal, que já tinha visto, vê a troca uma vez pra conferir')
    ok(espera(a, "GWdev.novidades.vistos().includes('2026-12:v:tela')", 6), 'e fica marcado')
    b.wait_for_timeout(5000); ok(not b.evaluate(ABERTO), 'quem já tinha visto não vê de novo')
    a.reload(); a.wait_for_timeout(7000); ok(not a.evaluate(ABERTO), 'nem a principal, da segunda vez')

    # daqui pra baixo, só a leva de dezembro, que volta a ser só da principal e sem vídeo, pra conferir os outros caminhos
    TROCA = {}
    def pagina(route):
        r_ = route.fetch(); h = r_.text()
        for lv in ('recap', 'casa', 'compartilhar', 'cuidado'):
            h, tirou = re.subn(r"\{id:'2026-12-" + lv + r"'.*?\]\},\n", '', h, flags=re.S); assert tirou == 1, tirou
        for x, y in TROCA.items():
            assert x in h, x
            h = h.replace(x, y)
        route.fulfill(response=r_, body=h)
    TROCA.update({"titulo:'Família, negociação com noção, Raio-X e parcelas',pra:'todos'": "titulo:'Família, negociação com noção, Raio-X e parcelas',pra:'dona'",
                  "video:'/novidades/2026-12-tela.mp4',": "video:'',", "capa:'/novidades/2026-12-tela.webp',confere:'tela',": "capa:'',"})
    for p in (a, b): p.route(B + '/', pagina)
    def recarrega(p): p.reload(); espera(p, "!!(window.GWdev&&GWdev.novidades)", 15)
    for p, tk, nm in ((a, ta, 'Ana'), (b, tb, 'Beto')): perfil(p, tk, nm, extra={'novidades': {'visto': []}}); recarrega(p)

    print('— leva sem vídeo, só pra conta principal')
    ok(espera(a, ABERTO, 20), 'o app abre no aviso')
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
    TROCA["video:'/novidades/2026-12-tela.mp4',"] = f"video:'/novidades/teste.{ext}',"
    recarrega(a)
    ok(espera(a, ABERTO, 8), 'com o vídeo, a leva vista sem vídeo volta a ser novidade (' + ext + '), já na abertura')
    ok(a.evaluate(FASE) == 'filme', 'começa pelo vídeo')
    ok(espera(a, "(()=>{const v=document.querySelector('#nvv video');return v&&v.currentTime>.3&&!v.paused})()", 6), 'o vídeo toca sozinho')
    ok(a.evaluate("document.querySelector('#nvv video').muted") and a.evaluate("document.querySelector('[data-nvv=\"som\"]').getAttribute('aria-pressed')") == 'false', 'sem som')
    ok(a.evaluate("(()=>{const m=/scaleX\\(([\\d.]+)\\)/.exec(document.querySelector('.nvv-prog i').style.transform);return !!m&&+m[1]>0})()"), 'a barrinha de progresso anda')
    shot(a, 'filme')
    a.click('[data-nvv="som"]'); a.wait_for_timeout(300)
    ok(not a.evaluate("document.querySelector('#nvv video').muted") and a.evaluate("document.querySelector('[data-nvv=\"som\"]').getAttribute('aria-label')") == 'Desligar o som', 'liga o som')
    a.mouse.click(195, 600); a.wait_for_timeout(300)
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
    b.route('**/novidades/teste.*', serve)
    TROCA["titulo:'Família, negociação com noção, Raio-X e parcelas',pra:'todos'"] = "titulo:'Família, negociação com noção, Raio-X e parcelas',pra:'todos'"
    TROCA['const PRA_TODOS=true;'] = 'const PRA_TODOS=false;'
    recarrega(b); ok(espera(b, ABERTO, 10), 'com a leva pra todos, o app abre no aviso pro Beto')
    b.click('[data-nvv="pula"]'); b.wait_for_timeout(600)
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
