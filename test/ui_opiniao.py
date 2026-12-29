# Sua opinião: os três passos (caras, o nó de 0 a 10, o que melhorar), o que sai do aparelho, o pedido na hora certa e a
# leitura, que é só da conta principal. Roda depois de ./test/run.sh.
import json, os, datetime
from playwright.sync_api import sync_playwright
B = 'http://127.0.0.1:8787'
OUT = '/tmp/ui_opiniao'; os.makedirs(OUT, exist_ok=True)
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
FECHA = open(os.path.dirname(os.path.abspath(__file__)) + '/ui.py').read().split('FECHA = """')[1].split('"""')[0]
errs, fails, n = [], [], 0
def ok(c, m):
    print(('  ok  ' if c else '  FAIL') + ' ' + m)
    if not c: fails.append(m)
hoje = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=-3))).date(); atras = lambda d: (hoje - datetime.timedelta(days=d)).isoformat()
PERFIL = {'v': 1, 'tipo': 'recomeco', 'tracos': [], 'tom': 'lata', 'nome': 'Ana Lima', 'nasc': '1994-05-10', 'renda': 3500, 'varia': False, 'sobra': 600,
          'respostas': {'hoje': 'vermelho', 'pega': ['dividas'], 'motivo': ['dividas'], 'entra': ['salario'], 'renda': 3500, 'sobra': 600}, 'at': 1766000000000}
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    def aba(w=390, h=844, estado=None, extra='', **k):
        ctx = br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, user_agent=UA, is_mobile=True, has_touch=True, locale='pt-BR', timezone_id='America/Sao_Paulo', storage_state=estado, **k)
        ctx.grant_permissions(['clipboard-read', 'clipboard-write'], origin=B); ctx.add_init_script(FECHA)
        ctx.add_init_script("try{localStorage.setItem('gestor-cofre-depois','9999999999999')}catch(e){};Object.defineProperty(Navigator.prototype,'share',{value:undefined,configurable:true});" + extra)
        p = ctx.new_page(); p.set_default_timeout(12000)
        p.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
        p.on('console', lambda m: m.type == 'error' and 'status of 4' not in m.text and 'fonts.g' not in m.text and 'ERR_' not in m.text and errs.append('console: ' + m.text))
        return ctx, p
    def shot(p, nome):
        global n; n += 1; p.screenshot(path=f'{OUT}/{n:02d}-{nome}.png')
    def ate(p, cond, t=20):
        for _ in range(t * 10):
            if p.evaluate(cond): return True
            p.wait_for_timeout(100)
        return False
    def entra(convite, nome):
        ctx, p = aba(); p.goto(B + '/?convite=' + convite); p.wait_for_timeout(1500)
        if p.is_visible('#gwGo'): p.click('#gwGo'); p.wait_for_timeout(300)
        p.click('#gwNewB'); p.wait_for_timeout(3500); tok = p.evaluate("localStorage.getItem('gestor-token')")
        api(p, tok, 'state', 'PUT', {'data': {'perfil': {**PERFIL, 'nome': nome}}}); p.reload(); p.wait_for_timeout(6500); est = ctx.storage_state(); ctx.close(); return tok, est
    def api(p, tok, path, m='GET', b=None): return p.evaluate("([t,p,m,b])=>fetch('/api/'+p,{method:m,headers:{authorization:'Bearer '+t,'content-type':'application/json'},body:b==null?undefined:JSON.stringify(b)}).then(async r=>({s:r.status,j:await r.json().catch(()=>null)}))", [tok, path, m, b])
    tokD, estD = entra('k7q2mz', 'Lia'); c0, p0 = aba(estado=estD); p0.goto(B + '/'); p0.wait_for_timeout(1200); conv = api(p0, tokD, 'invite', 'POST')['j']['code']; c0.close()
    tok, est = entra(conv, 'Ana Lima')
    tela = "GWdev.P.key"; menu = lambda p: (p.evaluate("()=>{document.querySelector('[data-vprofile]').click()}"), p.wait_for_timeout(900))
    linhas = lambda p: p.evaluate("[...document.querySelectorAll('#sheetBody .vrow strong')].map(x=>x.textContent)")
    diz = lambda p, i: p.inner_text(f'#opDiz{i}')

    print('— passo 1: a cara')
    c, p = aba(estado=est); pedidos = []; p.on('request', lambda r: r.url.endswith('/api/opiniao') and pedidos.append(json.loads(r.post_data or '{}'))); p.goto(B + '/'); p.wait_for_timeout(6500)
    menu(p); l = linhas(p); ok('Dar minha opinião' in l and 'Opiniões' not in l and 'Seus convites' not in l, 'em Meu perfil tem "Dar minha opinião", sem a leitura')
    p.click('#sheetBody [data-opabre]'); p.wait_for_timeout(900); shot(p, 'passo1')
    ok(p.is_disabled('[data-opv="2"]') and diz(p, 1) == 'Escolhe a que combina', 'Continuar só acende depois de escolher')
    r = p.evaluate("(()=>{const r=document.getElementById('opCaras').getBoundingClientRect();return [r.left,r.top,r.width,r.height]})()"); y = r[1] + r[3] / 2
    p.touchscreen.tap(r[0] + r[2] * .1, y); p.wait_for_timeout(400); ok(diz(p, 1) == 'Não curti' and p.is_enabled('[data-opv="2"]'), 'tocar na primeira: não curti')
    p.mouse.move(r[0] + r[2] * .1, y); p.mouse.down(); vistos = []
    for k in range(1, 30): p.mouse.move(r[0] + r[2] * (.1 + .8 * k / 29), y); vistos.append(diz(p, 1))
    p.mouse.up(); ok(diz(p, 1) == 'Amei' and {'Não curti', 'Meio fraco', 'Tá ok', 'Curti', 'Amei'} <= set(vistos), 'passar o dedo por cima troca de cara em cara')
    p.focus('#opCaras [tabindex="0"]'); p.keyboard.press('ArrowLeft'); p.wait_for_timeout(200); ok(diz(p, 1) == 'Curti' and p.evaluate("document.activeElement.getAttribute('aria-checked')") == 'true', 'as setas do teclado também escolhem')
    ok('/dito/01-oi.webp' in p.get_attribute('.op-cara img', 'src'), 'a cara grande acompanha')

    print('— passo 2: o nó')
    p.click('[data-opv="2"]'); p.wait_for_timeout(700); ok(p.is_disabled('[data-opv="3"]') and p.inner_text('#opNum') == '0 a 10', 'começa sem nota')
    ok(ate(p, "GWdev.opiniao.NO.n===101"), 'as 101 poses do nó carregam'); shot(p, 'passo2')
    t = p.evaluate("(()=>{const r=document.querySelector('.op-tri').getBoundingClientRect();return [r.left,r.top,r.width,r.height]})()"); y = t[1] + t[3] / 2; X = lambda v: t[0] + t[2] * v / 10
    quadro = "document.querySelector('.op-cv')._i"
    p.mouse.move(X(1), y); p.mouse.down(); qs = []
    for k in range(1, 40): p.mouse.move(X(1 + 6.4 * k / 39), y); p.wait_for_timeout(16); qs.append(p.evaluate(quadro))
    p.wait_for_timeout(350); no_dedo = p.evaluate("GWdev.opiniao.O.v"); ok(qs == sorted(qs) and len(set(qs)) > 15 and abs(no_dedo - 7.4) < .06, f'o nó desata junto com o dedo ({len(set(qs))} poses no caminho)')
    p.mouse.up(); p.wait_for_timeout(700); ok(p.evaluate("GWdev.opiniao.O.v") == 7 and p.evaluate(quadro) == 70 and p.inner_text('#opNum') == '7' and diz(p, 2) == 'Acho que sim', 'ao soltar, assenta na nota inteira')
    p.focus('.op-reg input'); p.keyboard.press('ArrowRight'); p.wait_for_timeout(500); ok(p.inner_text('#opNum') == '8' and p.get_attribute('.op-reg input', 'aria-valuetext') == '8, acho que sim', 'o teclado anda de um em um e o leitor de tela lê a nota')
    p.mouse.move(X(8), y); p.mouse.down(); p.mouse.move(X(9.4), y); p.mouse.move(X(11), y); p.wait_for_timeout(260); pg = p.evaluate("document.querySelectorAll('.op-pg').length"); p.mouse.up(); p.wait_for_timeout(1500)
    ok(p.inner_text('#opNum') == '10' and p.evaluate(quadro) == 100 and pg > 0 and p.evaluate("document.querySelectorAll('.op-pg').length") == 0, 'no 10 o nó vira o "d", com os pingos de cor, que somem'); shot(p, 'passo2-dez')
    tem = "(()=>{const c=document.querySelector('.op-cv'),d=c.getContext('2d').getImageData(0,0,600,600).data;let n=0;for(let i=3;i<d.length;i+=400)if(d[i]>200)n++;return n})()"
    ok(p.evaluate(tem) > 80, 'o desenho está na tela')
    p.click('#sheetBody [data-vback]'); p.wait_for_timeout(120); ok(p.evaluate("(()=>{const c=document.querySelector('.vghost canvas');if(!c)return 'sem cópia';const d=c.getContext('2d').getImageData(0,0,600,600).data;for(let i=3;i<d.length;i+=400)if(d[i]>200)return 'com nó';return 'vazio'})()") == 'com nó', 'voltando, o nó não some da página que sai')
    p.wait_for_timeout(700); ok(p.evaluate(tela) == 'opi:1' and diz(p, 1) == 'Curti', 'voltar cai no passo 1, com a cara escolhida')
    p.click('[data-opv="2"]'); p.wait_for_timeout(900); ok(p.inner_text('#opNum') == '10' and p.is_enabled('[data-opv="3"]'), 'e a nota continua lá')

    print('— passo 3: o que melhorar')
    p.click('[data-opv="3"]'); p.wait_for_timeout(900); shot(p, 'passo3')
    p.click('[data-opt="dito"]'); p.click('[data-opt="erro"]'); p.click('[data-opt="lento"]'); p.click('[data-opt="lento"]'); MAL = 'Curti <img src=x onerror="window.__furo=1"> demais & pronto'; p.fill('#opTxt', MAL)
    ok(p.evaluate("[...document.querySelectorAll('.op-tema[aria-pressed=true]')].map(x=>x.dataset.opt).join()") == 'dito,erro', 'temas ligam e desligam')
    p.click('[data-opq="0"]'); a = p.inner_text('.op-le'); p.click('[data-opq="1"]'); b = p.inner_text('.op-le')
    ok('sem saber de quem é' in a and 'saber que foi você' in b and 'Nada do seu banco' in b, 'a tela diz quem lê, com e sem nome, e o que não vai junto')
    c.set_offline(True); p.click('[data-opmanda]'); ok(ate(p, "document.getElementById('opErr').textContent!==''") and p.is_enabled('[data-opmanda]') and p.input_value('#opTxt') == MAL, 'sem internet: avisa e não perde nada'); c.set_offline(False); pedidos.clear()
    p.click('[data-opmanda]'); ok(ate(p, tela + "==='opi:fim'"), 'mandou'); p.wait_for_timeout(1000); shot(p, 'fim')
    ok('Valeu demais, Ana!' in p.inner_text('#sheetBody h1'), 'o Dito agradece pelo nome')
    d = pedidos[-1]; ok(len(pedidos) == 1 and set(d) == {'nota', 'rec', 'temas', 'txt', 'assina', 'nome', 'ver'} and (d['nota'], d['rec'], d['assina'], d['nome'], d['txt']) == (4, 10, True, 'Ana', MAL), 'só o que estava na tela saiu do aparelho, e só o primeiro nome')
    p.click('[data-opfim]'); p.wait_for_timeout(700); ok(p.evaluate(tela) == 'perfil-menu', 'voltar sai pro perfil, não cai num passo já mandado')
    p.wait_for_timeout(700); ok((api(p, tok, 'data')['j']['state'].get('opiniao') or {}).get('em') == hoje.isoformat(), 'fica guardado que já respondeu, pra não pedir de novo')
    p.evaluate("()=>{document.getElementById('mPriv').click()}"); p.wait_for_timeout(700); ok('Dar minha opinião' in p.inner_text('#sheetBody'), 'a página de privacidade conta que a opinião é lida')
    p.evaluate("()=>GWdev.PG.opinioes()"); p.wait_for_timeout(600); ok(p.evaluate(tela) == 'trust' and api(p, tok, 'opinioes')['s'] == 403, 'quem usa não abre a leitura')
    c.close()

    print('— sem nome, e a nota baixa')
    c, p = aba(estado=est, reduced_motion='reduce'); pedidos = []; p.on('request', lambda r: r.url.endswith('/api/opiniao') and pedidos.append(json.loads(r.post_data or '{}'))); p.goto(B + '/'); p.wait_for_timeout(6500); p.evaluate("()=>GWdev.PG.opiniao()"); p.wait_for_timeout(500)
    p.click('[data-opn="2"]'); p.click('[data-opv="2"]'); p.wait_for_timeout(1600); ok(p.evaluate("GWdev.opiniao.O.v") == 0, 'com menos movimento, o nó não mexe sozinho')
    p.evaluate("()=>{const i=document.querySelector('.op-reg input');i.value=10;i.dispatchEvent(new Event('input',{bubbles:true}))}"); p.wait_for_timeout(200); ok(p.evaluate("document.querySelectorAll('.op-pg').length") == 0 and p.evaluate(quadro) == 100, 'nem solta pingos')
    p.evaluate("()=>{const i=document.querySelector('.op-reg input');i.value=3;i.dispatchEvent(new Event('input',{bubbles:true}))}"); p.click('[data-opv="3"]'); p.wait_for_timeout(500); p.click('[data-opt="confuso"]'); p.click('[data-opq="0"]'); p.click('[data-opmanda]'); ate(p, tela + "==='opi:fim'")
    ok(pedidos[-1]['assina'] is False and pedidos[-1]['nome'] == '' and 'Valeu por falar a real' in p.inner_text('#sheetBody h1') and not p.query_selector('#sheetBody [data-conq]'), 'sem nome, o nome nem sai do aparelho; e nota baixa não vira convite'); c.close()

    print('— a leitura, na conta principal')
    c, p = aba(estado=estD); p.goto(B + '/#opinioes'); ok(ate(p, tela + "==='opinioes'&&document.querySelectorAll('.op-card').length===2", 25), 'o toque na notificação abre direto nas opiniões'); p.wait_for_timeout(900); shot(p, 'leitura')
    tx = p.inner_text('#opLer'); ok('Ana' in tx and 'Sem nome' in tx and MAL in tx and not p.evaluate("!!window.__furo||!!document.querySelector('#opLer img[src=x]')"), 'as duas chegaram, e o que a pessoa escreveu é só texto')
    ok('3,0' in tx and '6,5' in tx and 'NPS 0' in tx, 'as médias e o NPS'); ok(p.evaluate("[...document.querySelectorAll('.op-hi i')].map(x=>parseFloat(x.style.height)>0?1:0).join('')") == '00010000001', 'o gráfico das notas')
    p.click('[data-optm="confuso"]'); p.wait_for_timeout(300); ok(p.evaluate("document.querySelectorAll('.op-card').length") == 1, 'tocar num tema filtra'); p.click('.vhead [data-optm=""]'); p.wait_for_timeout(300)
    p.click('[data-opcopia]'); p.wait_for_timeout(300); cp = p.evaluate('navigator.clipboard.readText()'); ok('2 pessoas' in cp and MAL in cp and 'recomendaria 10 de 10' in cp, 'copiar tudo leva texto puro')
    p.click('#sheetBody [data-vback]'); p.wait_for_timeout(500); menu(p); p.wait_for_timeout(700); ok(not p.query_selector('#mOpi .nvnova'), 'lidas: sem o selo de novas')
    p.click('#mOpi'); p.wait_for_timeout(1200); p.click('.op-card:has-text("Sem nome")'); p.wait_for_timeout(800); shot(p, 'uma'); p.click('[data-opapaga]'); p.wait_for_timeout(200); ok(len(api(p, tokD, 'opinioes')['j']['lista']) == 2, 'apagar pede confirmação')
    p.click('[data-opapaga]'); p.wait_for_timeout(900); ok(len(api(p, tokD, 'opinioes')['j']['lista']) == 1 and p.evaluate("document.querySelectorAll('.op-card').length") == 1, 'e apaga')
    api(p, tokD, 'opiniao', 'POST', {'nota': 1, 'rec': 0, 'txt': 'teste', 'temas': [], 'assina': True, 'nome': 'Lia'}); p.click('[data-opre]'); p.wait_for_timeout(900); tx = p.inner_text('#opLer'); ok('Seus testes' in tx and 'na média de 1 pessoa' in tx, 'a que a própria conta principal manda não entra na média'); c.close()

    print('— o pedido na hora certa')
    LIGA = "try{localStorage.setItem('desatou-opiniao-teste','1')}catch(e){};"
    def pede(dias, conta=None, dito=False, avisos=False):
        ex = LIGA + f"try{{if(!sessionStorage.getItem('pos')){{sessionStorage.setItem('pos','1');localStorage.removeItem('desatou-op');localStorage.setItem('desatou-op-dias',JSON.stringify({{n:{dias - 1},u:'2020-01-01'}}))}}}}catch(e){{}};"
        c, p = aba(estado=est, extra=ex); p.goto(B + '/'); p.wait_for_timeout(1000); api(p, tok, 'state', 'PATCH', {'patch': {'opiniao': conta or {}}}); p.evaluate("sessionStorage.removeItem('pos')"); p.reload(); p.wait_for_timeout(6500)
        p.evaluate("([d,a])=>{document.getElementById('vDito').innerHTML=d?'<article class=\"vdito passo urg\"><p>conta atrasada</p></article>':'';document.getElementById('vAvs').innerHTML=a?'<b>ligar</b>':''}", [dito, avisos]); p.wait_for_timeout(200); return c, p
    tem_ = "(()=>{const e=document.getElementById('vOpi');return !e.innerHTML||e.hidden?'nada':e.classList.contains('baixo')?'fino':'cheio'})()"
    for q, esp, m in [((1,), 'nada', 'no primeiro dia não pede'), ((2,), 'nada', 'nem no segundo'), ((3,), 'cheio', 'no terceiro, pede'), ((9, {'em': atras(10)}), 'nada', 'respondeu há 10 dias: não pede'), ((9, {'em': atras(61)}), 'cheio', 'respondeu há 61: pede de novo'),
                      ((9, {'nao': atras(29)}), 'nada', '"agora não" vale 30 dias'), ((9, {'nao': atras(30)}), 'cheio', 'depois dos 30, volta uma vez'), ((9, None, True), 'fino', 'com coisa urgente no próximo passo, vem fino, embaixo'), ((9, None, False, True), 'nada', 'com aviso mais importante, espera')]:
        c, p = pede(*q); v = p.evaluate(tem_); ok(v == esp, m + ('' if v == esp else f' (veio {v})'))
        if m == 'no terceiro, pede':
            p.evaluate("document.getElementById('vOpi').scrollIntoView({block:'center'})"); p.wait_for_timeout(300); shot(p, 'pedido'); p.click('#vOpi [data-opnao]'); p.wait_for_timeout(600); ok(p.evaluate(tem_) == 'nada', '"Agora não" tira da tela'); p.reload(); p.wait_for_timeout(6500); ok(p.evaluate(tem_) == 'nada', 'e continua fora quando abre de novo')
        if esp == 'fino': p.evaluate("document.getElementById('vOpi').scrollIntoView({block:'center'})"); p.wait_for_timeout(300); shot(p, 'pedido-fino'); p.click('#vOpi .vfaixa-b'); p.wait_for_timeout(700); ok(p.evaluate(tela) == 'opi:1', 'o fino também abre os três passos')
        c.close()

    print('— tamanhos')
    for w, h in ((320, 568), (360, 640), (375, 667), (390, 844), (430, 932), (820, 1180)):
        c, p = aba(w, h, est); p.goto(B + '/'); p.wait_for_timeout(5500); p.evaluate("()=>GWdev.PG.opiniao()"); p.wait_for_timeout(700); ruim = []
        for passo in (1, 2, 3):
            if passo == 2: p.click('[data-opn="4"]'); p.click('[data-opv="2"]'); ate(p, "GWdev.opiniao.NO.n>60"); p.evaluate("()=>{const i=document.querySelector('.op-reg input');i.value=9;i.dispatchEvent(new Event('input',{bubbles:true}))}"); p.wait_for_timeout(900)
            if passo == 3: p.click('[data-opv="3"]'); p.wait_for_timeout(800)
            m = p.evaluate("""()=>{const s=document.getElementById('sheet'),b=document.querySelector('#sheetBody .vbottom .vbtn').getBoundingClientRect(),f=[...document.querySelectorAll('#sheetBody h1,#sheetBody .op-diz,#sheetBody .op-num b,#sheetBody .op-caras,#sheetBody .op-reg,#sheetBody .op-tema,#sheetBody .op-seg,#sheetBody .op-cv')].map(e=>e.getBoundingClientRect());
             const cv=document.querySelector('.op-cv'),num=document.querySelector('.op-num');return {larg:s.scrollWidth>s.clientWidth+1||f.some(r=>r.left<-1||r.right>innerWidth+1),botao:b.bottom<=innerHeight+1&&b.top>0,no:cv?cv.getBoundingClientRect().height:null,bate:cv&&num?cv.getBoundingClientRect().bottom>num.getBoundingClientRect().top+2:false,rola:s.scrollHeight-s.clientHeight}}""")
            if m['larg'] or not m['botao'] or m['bate'] or (m['no'] is not None and m['no'] < 120) or (passo < 3 and m['rola'] > 2): ruim.append((passo, m))
            if w in (320, 430, 820): shot(p, f'{w}-passo{passo}')
        ok(not ruim, f'{w}x{h}: cabe tudo, com o botão à mão' + (f' {ruim}' if ruim else '')); c.close()
    br.close()
print('erros de página:', errs[:5] or 'nenhum'); ok(not errs, 'sem erro no console')
print(f'{len(fails)} falhas' if fails else 'tudo certo'); raise SystemExit(1 if fails else 0)
