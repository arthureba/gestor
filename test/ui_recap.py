# Recap do mês, recap do ano, extrato antigo e o histórico. O relógio da página anda até o dia 3 do mês que vem, que é quando o recap do mês
# que fechou aparece; as movimentações são todas daqui, com conta fechada na mão. No fim: o som, o vídeo que o celular faz (abre o arquivo e confere
# tamanho, duração e som), o que nunca pode ir nele, e gerar o recap só com doze extratos, sem banco nenhum.
import datetime, json, os, re, tempfile, time, urllib.request
from playwright.sync_api import sync_playwright
B = 'http://127.0.0.1:8787'; M = 'http://127.0.0.1:8790'
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
FECHA = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ui.py')).read().split('FECHA = """')[1].split('"""')[0]
errs = []; n = [0]; ok = [0]; falhas = []
def check(c, msg):
    if c: ok[0] += 1
    else: falhas.append(msg); print('  FALHOU', msg)
def mock(q): return json.loads(urllib.request.urlopen(M + q).read())
real = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=-3))).date()
hoje = (real.replace(day=1) + datetime.timedelta(days=32)).replace(day=3); PULA = (hoje - real).days
MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
def mes(k):
    a, m = hoje.year, hoje.month - k
    while m < 1: a, m = a - 1, m + 12
    return a, m
ym = lambda k: '%d-%02d' % mes(k); nome = lambda k: MES[mes(k)[1] - 1]
q = [0]
def tx(k, dia, valor, desc, cat='Other', tipo='DEBIT', **extra):
    q[0] += 1; d = f'{ym(k)}-{dia:02d}'
    if d > hoje.isoformat(): return
    t = {'id': f'rc-{q[0]}', 'accountId': 'acc-inter', 'type': tipo, 'amount': valor, 'description': desc, 'date': d + 'T15:20:00.000Z', 'category': cat, **extra}
    urllib.request.urlopen(urllib.request.Request(M + '/_add', method='POST', headers={'content-type': 'application/json'}, data=json.dumps(t).encode())).read()
def until(p, js, timeout=20000):
    t0 = time.time()
    while time.time() - t0 < timeout / 1000:
        if p.evaluate(js): return True
        p.wait_for_timeout(200)
    raise AssertionError('esperei demais: ' + js)
def shot(p, nm): n[0] += 1; p.screenshot(path=f'/tmp/ui/rc-{n[0]:02d}-{nm}.png')
def T(p, sel='#sheetBody'): return p.evaluate(f"(document.querySelector({json.dumps(sel)})||{{}}).innerText||''").replace('\xa0', ' ').replace('\n,', ',')
def fecha(p): p.evaluate("document.querySelector('#scrim').click()"); p.wait_for_timeout(700)
def toca(p, sel, ms=1300): p.evaluate("s=>document.querySelector(s).click()", '#sheetBody ' + sel); p.wait_for_timeout(ms)
def state(p, patch):
    r = p.evaluate("p=>fetch('/api/state',{method:'PATCH',headers:{authorization:'Bearer '+claude.web.token(),'content-type':'application/json'},body:JSON.stringify({patch:p})}).then(r=>r.status)", patch)
    assert r == 200, r
def ofx(de, ate, tx, saldo):
    c = ''.join(f"<STMTTRN>\n<TRNTYPE>{'CREDIT' if v > 0 else 'DEBIT'}\n<DTPOSTED>{d.replace('-', '')}100000[-3:BRT]\n<TRNAMT>{v:.2f}\n<FITID>o{i}{d}\n<MEMO>{m}\n</STMTTRN>\n" for i, (d, v, m) in enumerate(tx))
    return ("OFXHEADER:100\nDATA:OFXSGML\nVERSION:102\nENCODING:UTF-8\n\n<OFX>\n<SIGNONMSGSRSV1><SONRS><FI><ORG>Banco Intermedium S/A\n<FID>077\n</FI></SONRS></SIGNONMSGSRSV1>\n<BANKMSGSRSV1><STMTTRNRS><STMTRS>\n<CURDEF>BRL\n<BANKACCTFROM>\n<BANKID>077\n<ACCTID>99881\n<ACCTTYPE>CHECKING\n</BANKACCTFROM>\n"
            f"<BANKTRANLIST>\n<DTSTART>{de.replace('-', '')}\n<DTEND>{ate.replace('-', '')}\n{c}</BANKTRANLIST>\n<LEDGERBAL>\n<BALAMT>{saldo:.2f}\n<DTASOF>{ate.replace('-', '')}\n</LEDGERBAL>\n</STMTRS></STMTTRNRS></BANKMSGSRSV1>\n</OFX>\n").encode()
LIMPO = "[...document.querySelectorAll('%s *')].filter(e=>!e.children.length&&e.getClientRects().length).map(e=>e.textContent).join(' ')+' '+[...document.querySelectorAll('%s [aria-label]')].map(e=>e.getAttribute('aria-label')).join(' ')"

os.makedirs('/tmp/ui', exist_ok=True)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    def contexto(**kw):
        ctx = br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, user_agent=UA, is_mobile=True, has_touch=True, locale='pt-BR', timezone_id='America/Sao_Paulo', **kw)
        ctx.add_init_script(f"(()=>{{const D=Date,k={PULA}*864e5;class X extends D{{constructor(...a){{a.length?super(...a):super(D.now()+k)}}static now(){{return D.now()+k}}}}window.Date=X}})()")
        ctx.add_init_script('window.recapNovo=1'); ctx.add_init_script(FECHA); ctx.add_init_script("try{localStorage.setItem('gestor-cofre-depois','9999999999999');localStorage.setItem('fin-ob-later',String(Date.now()))}catch(e){}")
        ctx.add_init_script("document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='#cqPop,#cqv,#t3{display:none!important}';document.head.appendChild(s)})")
        p = ctx.new_page(); p.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
        p.on('console', lambda m: m.type == 'error' and 'Failed to load resource' not in m.text and errs.append('console: ' + m.text)); return ctx, p
    ctx, p = contexto()
    mock('/_set?velho=0&assin=0&saldo=9000')
    # treze meses. O que fechou por último: 1.832 de saída; o de antes: 2.150; os outros: 1.850
    for k in range(13, 0, -1):
        tx(k, 5, 4000, 'Pix recebido', 'Salary', 'CREDIT', paymentData={'payer': {'name': 'EMPRESA TESTE LTDA'}})
        tx(k, 6, 1000, 'ALUGUEL APTO', 'Housing'); tx(k, 10, 500, 'SUPERMERCADO DIA', 'Groceries'); tx(k, 14, 50, 'NETFLIX.COM', 'Video streaming')
        for d in (3, 9, 15, 21, 27): tx(k, d, 100 if k == 2 else 40, 'IFD*PASTEL DO JAPA', 'Food delivery')
        for d in (4, 11, 18, 25): tx(k, d, 25, 'UBER *TRIP', 'Taxi and ride-hailing')
    tx(1, 12, 30, 'ESTORNO SUPERMERCADO DIA', 'Groceries', 'CREDIT'); tx(1, 13, 12, 'JUROS CHEQUE ESPECIAL', 'Interests charged'); tx(1, 11, 200, 'Aplicação RDB', 'Investments')
    for k in (4, 3): tx(k, 20, 77, 'LOJA DO HABITO XYZ', 'Shopping')
    p.goto(B + '/?convite=k7q2mz'); p.wait_for_timeout(1500)
    if p.is_visible('#gwGo'): p.click('#gwGo'); p.wait_for_timeout(300)
    p.click('#gwNewB'); p.wait_for_timeout(3500)
    r = p.evaluate("fetch('/api/bank/config',{method:'POST',headers:{authorization:'Bearer '+claude.web.token(),'content-type':'application/json'},body:JSON.stringify({clientId:'client-abc-123',clientSecret:'segredo-bom-123',itemId:'item-789'})}).then(r=>r.status)"); assert r == 200, r
    state(p, {'perfil': {'v': 1, 'nome': 'Ana', 'tom': 'lata', 'renda': 4000, 'sobra': 300, 'respostas': {'renda': 4000}, 'at': 1}, 'cuidado': {'busca': 'LOJA DO HABITO', 'nome': 'Hábito'}})
    p.reload(); p.wait_for_timeout(4500); until(p, "GWdev.S.bank.status==='ok'&&GWdev.S.histOk===true", 30000); p.wait_for_timeout(1500)

    # ---------- a conta do mês ----------
    c = p.evaluate("y=>{const c=GWdev.recap.conta(y);return {ent:c.ent,sai:c.sai,sobra:c.sobra,guard:c.guard,g:Object.fromEntries(Object.entries(c.g).map(([k,x])=>[k,x.v])),det:Object.fromEntries(Object.entries(c.det).map(([k,x])=>[k,[x.v,x.n]])),lug:c.lug.slice(0,3).map(x=>[x.n,x.q])}}", ym(1))
    check((c['ent'], c['sai'], c['sobra'], c['guard']) == (4000, 1832, 2168, 200), 'entrou, saiu, sobrou e guardou: ' + str(c))
    check(c['g'] == {'comida': 670, 'casa': 1000, 'assin': 50, 'transporte': 100, 'juros': 12}, 'cada coisa no seu grupo, com o estorno descontado: ' + str(c['g']))
    check(c['det']['delivery'] == [200, 5] and c['det']['mercado'][0] == 500, 'comida separada em delivery e mercado')
    check(p.evaluate("GWdev.recap.vez()") == ym(1), 'no dia 3, é a vez do mês que fechou')
    r = p.evaluate("GWdev.recap.recado()"); check(r and r['go'] == 'recap' and nome(1) in r['txt'].lower() and '1.832' in r['txt'], 'o Dito chama: ' + str(r and r['txt']))

    # ---------- a página ----------
    p.evaluate("GWdev.recap.abre()"); p.wait_for_timeout(1500); t = T(p); shot(p, 'mes')
    check(nome(1).capitalize() in t and 'Mês fechado' in t and 'R$ 318 a menos' in t, 'o mês, fechado, contra o anterior: ' + t[:200])
    check('Mês mais leve.' in t and 'Pra onde foi' in t and 'R$ 600 em um ano' in t, 'fala do mês, e a assinatura vira conta de um ano')
    check('Próximos passos pra ' + nome(0) in t and all(x in t for x in ('Cortar', 'Melhorar', 'Guardar')), 'os próximos passos: cortar, melhorar e guardar')
    check('Ver se Netflix vale a pena' in t and 'Parar de pagar juros e tarifa' in t and 'Baixar um pouco o delivery' in t, 'o que cortar e onde melhorar, com o nome das coisas')
    check('Fazendo tudo isso' in t and 'a mais no seu bolso em um ano' in t, 'e o que muda fazendo tudo')
    check('Hábito' not in t and 'LOJA DO HABITO' not in t.upper(), 'o que é cuidado não aparece no mês que não tem')
    check(p.evaluate("GWdev.recap.recado()") is None, 'viu o recap: o Dito não chama de novo')
    toca(p, '[data-rcg=comida]'); t = T(p); shot(p, 'comida'); check('Separando' in t and 'Delivery' in t and 'Mercado' in t and 'iFood' in t and '5 vezes' in t and 'R$ 8.040 em um ano' in t, 'comida por dentro: ' + t[:260])
    check('Pôr um teto' in t, 'e o caminho pro teto'); toca(p, '[data-rcteto=comida]', 1200); check(p.input_value('#gtTetoV') != '', 'que já vem com um valor sugerido'); p.evaluate("VIO.back()"); p.wait_for_timeout(700); p.evaluate("VIO.back()"); p.wait_for_timeout(900)
    toca(p, f'[data-rcm="{ym(2)}"]'); t = T(p); check(nome(2).capitalize() in t and 'R$ 300 a mais' in t and 'Próximos passos' not in t, 'a seta volta um mês, e mês velho não tem próximo passo')
    toca(p, f'[data-rcm="{ym(1)}"]'); check('R$ 318 a menos' in T(p), 'e vai de novo')

    # ---------- troféu é pra quem gasta menos no mês inteiro ----------
    tr = p.evaluate("GWdev.recap.trof()"); check(tr['leve'] and tr['leve']['v'] == 318 and tr['leve']['seq'] == 1 and tr['sobra']['v'] >= 3 and tr['frentes']['v'] == 1, 'mês mais leve, no azul e em quantas frentes: ' + str(tr))
    g = p.evaluate("Object.keys(GWdev.S.settings.conq||{})"); check('mesleve:0' in g and 'mesleve:1' in g and 'mesleve:2' not in g and 'sobrou:1' in g and 'frentes:0' not in g, 'os troféus chegaram: ' + str(g))
    fecha(p); p.evaluate("GWdev.recap.abre()"); p.wait_for_timeout(1300); t = T(p); check('Valendo troféu' in t and 'Três meses seguidos descendo' in t, 'e o recap mostra qual está valendo')

    # ---------- escondido, letra grande e celular estreito ----------
    p.click('#sheet .eye'); p.wait_for_timeout(900); vis = p.evaluate(LIMPO % ('#sheetBody', '#sheetBody')); check(not re.search(r'R\$\s?\d', vis.replace('R$ 100', '').replace('R$ 300', '')), 'escondido: nenhum valor no mês: ' + str(re.findall(r'.{20}R\$\s?\d.{6}', vis)[:3])); shot(p, 'oculto')
    toca(p, '[data-rcg=comida]'); vis = p.evaluate(LIMPO % ('#sheetBody', '#sheetBody')); check(not re.search(r'R\$\s?\d', vis), 'nem dentro do grupo'); p.evaluate("document.querySelector('#sheet .eye').click()"); p.wait_for_timeout(600)
    for w, cr in ((320, 16), (360, 16), (390, 23), (430, 20)):
        p.set_viewport_size({'width': w, 'height': 844}); p.evaluate(f"document.documentElement.style.fontSize='{cr}px';dispatchEvent(new Event('resize'))"); p.wait_for_timeout(500)
        for nm, j in (('mês', "GWdev.recap.abre()"), ('grupo', "GWdev.PG.recapGrupo('comida',GWdev.recap.vez())"), ('lista', "GWdev.PG.recaps()"), ('histórico', "GWdev.PG.historia()"), ('extrato antigo', "GWdev.PG.extrato({hist:1})")):
            p.evaluate(j); p.wait_for_timeout(800); s = p.evaluate("(()=>{const b=document.querySelector('#sheetBody'),r=b.getBoundingClientRect();return [...b.querySelectorAll('.da *')].filter(e=>{const x=e.getBoundingClientRect();return x.width>0&&!e.closest('.vh,svg,.rc-so')&&(x.right>r.right+1||x.left<r.left-1)}).slice(0,3).map(e=>e.className+':'+e.textContent.slice(0,20))})()")
            check(not s, f'{nm} em {w} com letra {cr}: nada passa da tela {s}')
    p.set_viewport_size({'width': 390, 'height': 844}); p.evaluate("document.documentElement.style.fontSize='';dispatchEvent(new Event('resize'))"); fecha(p)

    # ---------- a lista e o ano que o banco guarda ----------
    p.evaluate("GWdev.PG.recaps()"); until(p, "GWdev.S.anoOk===true"); p.wait_for_timeout(1200); t = T(p); shot(p, 'lista'); ANO = str(mes(1)[0])
    check('Seus recaps' in t and t.count('Sobrou') >= 12, 'a lista tem os meses que o banco guarda'); check(f'Seu {ANO}' in t or mes(1)[1] < 3, 'e o ano')
    a = p.evaluate("GWdev.recap.meses()"); check(len(a) >= 12 and a == sorted(a), 'sem buraco e em ordem: ' + str(len(a)))

    # ---------- extrato antigo: vários arquivos, sem contar duas vezes ----------
    saldo = p.evaluate("GWdev.S.bank.conta"); d = tempfile.mkdtemp(); arqs = []
    for i, ks in enumerate((range(24, 17, -1), range(17, 11, -1))): # o último mês (k=12) o banco já conhece
        l = []
        for k in ks: l += [(f'{ym(k)}-05', 3000, 'Pix recebido EMPRESA TESTE LTDA'), (f'{ym(k)}-08', -600, 'SUPERMERCADO DIA'), (f'{ym(k)}-15', -45.5, 'IFD*PASTEL DO JAPA'), (f'{ym(k)}-20', -30, 'UBER *TRIP')]
        arqs.append(os.path.join(d, f'extrato-{i}.ofx')); open(arqs[-1], 'wb').write(ofx(l[0][0], l[-1][0], l, 321.5))
    arqs.append(os.path.join(d, 'fatura.pdf')); open(arqs[-1], 'wb').write(b'%PDF-1.4 x')
    p.evaluate("GWdev.PG.historia()"); p.wait_for_timeout(1000); t = T(p); check('de 24 meses' in t and 'Mandar extrato antigo' in t, 'o histórico diz quantos meses já leu')
    toca(p, '[data-vcx=antigo]', 1000); check('Me mostra até 2 anos' in T(p), 'e leva pra mandar os antigos'); p.set_input_files('#vxArq', arqs); p.wait_for_timeout(1800); t = T(p); shot(p, 'extrato-lido')
    check('52 movimentações' in t and t.count('Já está conectada') == 1 and '1 arquivo não deu certo' in t and 'fatura.pdf' in t, 'dois arquivos viram uma conta só, e o PDF é explicado: ' + t[:300])
    check(p.get_attribute('#sheetBody [data-vxh="0|1"]', 'aria-pressed') == 'true', 'o banco é o mesmo que está conectado: já vem como histórico')
    toca(p, '[data-vxh="0|0"]', 500); check('Entra como mais uma conta sua' in T(p) and p.query_selector('#vxS0') is None, 'dá pra dizer que é outra conta, e o saldo do arquivo vale'); toca(p, '[data-vxh="0|1"]', 500)
    toca(p, '#vxUsa', 3000); t = T(p); shot(p, 'historia-nova'); check('Li tudo.' in t and '52 movimentações' in t and '23 de 24 meses' in t.replace('\n', ' '), 'guardou e já mostra o que mudou: ' + t[:200])
    e = p.evaluate("GWdev.S.extrato.map(x=>[x.inst,!!x.hist,x.t.length])"); check(e == [['Inter', True, 52]], 'um documento, só histórico: ' + str(e))
    check(p.evaluate("GWdev.S.bank.conta") == saldo and p.evaluate("GWdev.S.bank.bancos.length") == 1, 'o saldo não soma duas vezes, e não nasce conta nova')
    c = p.evaluate("y=>{const c=GWdev.recap.conta(y);return [c.ent,c.sai,c.n]}", ym(18)); check(c == [3000, 675.5, 3], 'o mês antigo tem a conta certa: ' + str(c))
    c = p.evaluate("y=>GWdev.recap.conta(y).sai", ym(12)); check(c == 1850, 'no mês que o banco já conhece, vale o banco: ' + str(c))
    toca(p, '[data-rcext]'); check('Entra só no histórico' in T(p), 'o extrato tem a página dele'); toca(p, '[data-rcdel]', 500); check('Toque de novo' in T(p) and len(p.evaluate("GWdev.S.extrato")) == 1, 'apagar pede confirmação')
    fecha(p)

    # ---------- o ano, em telas cheias ----------
    A = str(mes(1)[0]) if mes(1)[1] >= 6 else str(mes(1)[0] - 1); ra = lambda j: p.evaluate('GWdev.rano.' + j)
    p.evaluate(f"document.body.focus();GWdev.rano.abre('{A}')"); until(p, "GWdev.rano.ids().length>0"); p.wait_for_timeout(900); ids = ra('ids()'); shot(p, 'ano-abre')
    check(ids[0] == 'abre' and ids[-1] == 'fim' and {'mao', 'meses', 'fatias', 'lugar', 'zero', 'futuro', 'tipo'} <= set(ids), 'as telas do ano: ' + str(ids)); check('nos' not in ids, 'sem dívida paga, a tela dos nós não aparece')
    check(p.get_attribute('#rano', 'aria-label') == f'Seu {A}' and p.evaluate("document.activeElement.id") == 'rano', 'é uma janela, e o foco vai pra ela')
    ra('para()'); ra('vai(1)'); p.wait_for_timeout(1900); t = T(p, '#rano .ra-c.on'); check('Passaram pela sua mão' in t and '%' in t, 'quanto passou pela mão: ' + t[:120])
    p.touchscreen.tap(300, 480); p.wait_for_timeout(900); check(ra('i()') == 2, 'toque na direita passa'); p.touchscreen.tap(40, 480); p.wait_for_timeout(900); check(ra('i()') == 1, 'toque na esquerda volta')
    x = ra('t()'); p.wait_for_timeout(700); check(ra('t()') == x, 'pausado, fica parado'); p.click('#rano [data-ra=pausa]'); p.wait_for_timeout(700); check(ra('t()') != x and p.get_attribute('#rano [data-ra=pausa]', 'aria-label') == 'Pausar', 'e continua de onde parou')
    p.keyboard.press('ArrowRight'); p.wait_for_timeout(700); check(ra('i()') == 2, 'seta do teclado também passa'); ra('para()')
    p.click('#rano [data-ra=olho]'); p.wait_for_timeout(600); tudo = ''
    for i in range(len(ids)): ra(f'vai({i})'); p.wait_for_timeout(500); tudo += ' ' + T(p, '#rano .ra-c.on')
    check(not re.search(r'R\$ \d', tudo.replace('R$ 20 no dia', '').replace('R$ 10 que', '')), 'escondido: nenhuma tela do ano mostra valor: ' + str(re.findall(r'.{16}R\$ \d.{6}', tudo)[:3])); p.click('#rano [data-ra=olho]'); p.wait_for_timeout(500)
    tudo = ''
    for i in range(len(ids)): ra(f'vai({i})'); p.wait_for_timeout(500); tudo += ' ' + T(p, '#rano .ra-c.on')
    check(re.search(r'R\$ \d', tudo) and 'iFood' in tudo, 'com os valores à mostra, eles voltam'); check('hábito' not in tudo.lower() and 'habito' not in tudo.lower(), 'o que a pessoa marcou como cuidado não aparece em nenhuma tela do ano')
    p.wait_for_timeout(2600); st = T(p, '#rano .ra-st'); check('R$' not in st and 'dias sem gastar' in st, 'o fim mostra contagem, sem valor'); shot(p, 'ano-fim')
    s = p.evaluate("(()=>{const W=document.querySelector('.ra-pal').getBoundingClientRect(),o=[];for(const b of document.querySelectorAll('#rano button')){if(b.closest('.vh')||b.hidden||b.closest('.ra-c:not(.on)'))continue;const r=b.getBoundingClientRect();if(r.width&&(r.height<40||r.bottom>W.bottom+1||r.right>W.right+1))o.push(b.dataset.ra+':'+Math.round(r.height))}return o})()"); check(not s, 'todo botão tem tamanho de dedo e cabe na tela: ' + str(s))
    # o som: só solta no toque, manda no tempo da tela, desliga e lembra
    ra("vai('meses')"); ra('para(false)'); p.touchscreen.tap(300, 480); p.wait_for_timeout(1500); r = p.evaluate("[RSOM.app.anda(),RSOM.app.relogio(),GWdev.rano.t()]")
    check(r[0] and r[1] is not None and abs(r[1] - r[2]) < .12, 'o som toca e a tela anda no tempo dele: ' + str(r)); check(p.get_attribute('#rano .ra-hd [data-ra=som]', 'aria-pressed') == 'true', 'e o botão diz que está ligado')
    p.click('#rano .ra-hd [data-ra=som]'); p.wait_for_timeout(300); check(p.evaluate("RSOM.app.ehMudo()&&localStorage.getItem('desatou-recap-som')==='0'") and p.get_attribute('#rano .ra-hd [data-ra=som]', 'aria-label') == 'Ligar o som', 'desligou, e ele lembra'); p.click('#rano .ra-hd [data-ra=som]'); p.wait_for_timeout(200)
    ra('para()'); p.wait_for_timeout(300); check(p.evaluate("RSOM.app.TK.ac.state") == 'suspended', 'pausou, o som para junto'); ra("vai('fim')"); p.wait_for_timeout(2600)
    d = p.evaluate("GWdev.rano.Q.cen.map(c=>[c.id,c.comp,c.s])"); check(all(x[2] == 0 if x[0] == 'fim' else abs(x[2] - x[1] * 2.4) < 1e-6 for x in d), 'cada tela dura compassos inteiros')
    # o que vai no vídeo: na primeira pessoa, sem valor e sem nome de ninguém
    V0 = "v=>RVID.cenas(GWdev.rano.Q.D,RVID.pagina(),v).map(c=>[c.id,(()=>{const e=document.createElement('div');e.innerHTML=c.html;return e.textContent})()])"
    cs = p.evaluate(V0, False); txt = ' '.join(x[1] for x in cs).replace('\xa0', ' '); check(cs[0][0] == 'abre' and [x[0] for x in cs[-2:]] == ['tipo', 'frase'] and len(cs) <= 12, 'as telas do vídeo: ' + str([x[0] for x in cs]))
    check(not re.search(r'R\$ ?\d', re.sub(r'De cada R\$ 10 que saíram, R\$ \d+', '', txt)) and '••' not in txt, 'sem valor em dinheiro: ' + str(re.findall(r'.{12}R\$ ?\d.{8}', txt)[:3])); check(not re.search(r'\b(seu|sua|você)\b', txt, re.I), 'e fala na primeira pessoa: ' + str(re.findall(r'.{14}\b(?:seu|sua|você)\b.{10}', txt, re.I)[:3]))
    fora = p.evaluate("[...GWdev.S.debts.map(d=>d.name),...GWdev.S.dreams.map(d=>d.name),...GWdev.rano.Q.D.subs.map(z=>z.n),...(GWdev.S.bank.bancos||[]).map(b=>b.inst)].filter(Boolean)"); vaza = [x for x in fora if x.lower() in txt.lower()]; check(fora and not vaza, 'nem nome de dívida, sonho, assinatura ou banco: ' + str(vaza)); check('hábito' not in txt.lower() and 'habito' not in txt.lower(), 'nem o que a pessoa marcou como cuidado')
    check(re.search(r'R\$ ?\d', re.sub(r'De cada R\$ 10 que saíram, R\$ \d+', '', ' '.join(x[1] for x in p.evaluate(V0, True)).replace('\xa0', ' '))), 'com os valores ligados, eles entram')
    # a tela de compartilhar: faz o vídeo, e o arquivo é um vídeo de verdade
    p.click('#rano [data-ra=manda]'); p.wait_for_timeout(1200); check(p.is_visible('#rano .ra-env') and p.get_attribute('#rano [data-rv="modo:video"]', 'aria-pressed') == 'true' and p.get_attribute('#rano [data-rv=val]', 'aria-checked') == 'false', 'compartilhar abre no vídeo, sem valores')
    check(p.is_disabled('#rano .rv-vai') and 'Fazendo o seu vídeo' in T(p, '#rano .rv-vai'), 'o botão mostra que está fazendo'); r = p.evaluate("(()=>{const e=document.querySelector('.rv-tela').getBoundingClientRect(),b=document.querySelector('.rv-vai').getBoundingClientRect();return [e.width/e.height,e.bottom<b.top,b.bottom<=innerHeight]})()"); check(abs(r[0] - 9 / 16) < .01 and r[1] and r[2], 'a prévia é 9:16 e cabe tudo: ' + str(r)); shot(p, 'ano-video-fazendo')
    until(p, "!document.querySelector('.rv-vai').disabled", 300000); f = p.evaluate("(()=>{const e=GWdev.rano.EN.p.video0;return e&&e.f?[e.f.name,e.f.type,e.f.size]:null})()"); check(f and f[0] == f'meu-{A}-desatou.mp4' and f[1] == 'video/mp4' and f[2] > 3e5, 'o vídeo fica pronto: ' + str(f)); shot(p, 'ano-video-pronto')
    if f:
        r = p.evaluate("""async()=>{const f=GWdev.rano.EN.p.video0.f,v=document.createElement('video');v.src=URL.createObjectURL(f);v.muted=true;await new Promise((s,n)=>{v.onloadedmetadata=s;v.onerror=()=>n(new Error('não abre'))});const a=await new AudioContext().decodeAudioData(await f.arrayBuffer()),d=a.getChannelData(0);let s=0,m=0;for(let i=0;i<d.length;i++){s+=d[i]*d[i];m=Math.max(m,Math.abs(d[i]))}
          const luz=async t=>{v.currentTime=t;await new Promise(r=>v.onseeked=r);const c=document.createElement('canvas');c.width=54;c.height=96;const x=c.getContext('2d');x.drawImage(v,0,0,54,96);const q=x.getImageData(0,0,54,96).data;let k=0;for(let i=0;i<q.length;i+=4)k+=q[i]+q[i+1]+q[i+2];return k/5184/3};
          return {w:v.videoWidth,h:v.videoHeight,s:v.duration,quer:RVID.segundos(GWdev.rano.Q.D),som:a.duration,rms:Math.sqrt(s/d.length),pico:m,luz:[await luz(3),await luz(8)]}}""")
        check([r['w'], r['h']] in ([1080, 1920], [720, 1280]) and abs(r['s'] - r['quer']) < .15 and r['s'] <= 60, 'abre, em pé, com a duração certa e até um minuto: ' + str({k: r[k] for k in ('w', 'h', 's', 'quer')})); check(abs(r['som'] - r['s']) < .3 and .04 < r['rms'] < .4 and .3 < r['pico'] <= 1.02, 'com som do começo ao fim: ' + str({k: round(r[k], 3) for k in ('som', 'rms', 'pico')})); check(min(r['luz']) > 11, 'e não é preto: ' + str(r['luz']))
    p.click('#rano [data-rv="modo:foto"]'); until(p, "!!(GWdev.rano.EN.p.foto0&&GWdev.rano.EN.p.foto0.f)"); f = p.evaluate("(()=>{const f=GWdev.rano.EN.p.foto0.f;return [f.name,f.type,f.size>30000]})()"); check(f == [f'meu-{A}-desatou.png', 'image/png', True], 'a foto também: ' + str(f)); shot(p, 'ano-foto')
    p.click('#rano [data-rv=val]'); until(p, "!!(GWdev.rano.EN.p.foto1&&GWdev.rano.EN.p.foto1.f)"); check(p.get_attribute('#rano [data-rv=val]', 'aria-checked') == 'true', 'e com valores, se a pessoa ligar')
    p.keyboard.press('Escape'); p.wait_for_timeout(500); check(not p.evaluate("document.querySelector('#rano').hidden") and p.is_hidden('#rano .ra-env') and ra('i()') == len(ids) - 1, 'Esc volta pro fim do recap')
    p.keyboard.press('Escape'); p.wait_for_timeout(600); check(p.evaluate("document.querySelector('#rano').hidden") and not p.evaluate("document.documentElement.classList.contains('nvvon')"), 'Esc fecha e solta a página')

    # ---------- as portas: o aviso que chega no celular e Meu perfil ----------
    p.evaluate("location.hash='#recap'"); p.wait_for_timeout(1700); check('Recap do mês' in T(p, '#sheet'), 'o aviso abre o recap do mês'); fecha(p)
    p.evaluate("document.querySelector('[data-vprofile]').click()"); p.wait_for_timeout(1300); check(p.query_selector('#sheetBody [data-vpage=recaps]') is not None, 'Meu perfil tem os recaps'); fecha(p)
    convite = p.evaluate("fetch('/api/invite',{method:'POST',headers:{authorization:'Bearer '+claude.web.token(),'content-type':'application/json'},body:'{}'}).then(r=>r.json()).then(j=>j.code)")
    est = ctx.storage_state(); ctx.close()

    # ---------- o banco falhou nos meses mais antigos: mostra o que tem, avisa e não fica pedindo sem parar ----------
    ctx, p = contexto(storage_state=est); cheio = str(hoje.year - 1) + '-01-01'; pedidos = []
    def nega(rt):
        if cheio in ((rt.request.post_data or '') + rt.request.url): pedidos.append(1); rt.abort()
        else: rt.continue_()
    ctx.route('**/api/**', nega); p.goto(B + '/'); p.wait_for_timeout(5000); until(p, "GWdev.S.bank.status==='ok'&&GWdev.S.histOk===true", 30000)
    p.evaluate("GWdev.PG.recaps()"); until(p, "!!GWdev.S.anoFalhou", 40000); p.wait_for_timeout(2500); q0 = len(pedidos); p.wait_for_timeout(4000)
    check(q0 >= 1 and len(pedidos) == q0 and 'Seus recaps' in T(p), f'a lista abre com o que tem e para de pedir ({q0} e {len(pedidos)})')
    p.evaluate("GWdev.PG.historia()"); p.wait_for_timeout(1500); check('O banco não mandou os meses mais antigos agora' in T(p) and len(pedidos) == q0, 'o histórico diz que o banco não mandou')
    fecha(p); p.evaluate(f"GWdev.rano.abre('{hoje.year if mes(1)[1] < 12 else mes(1)[0]}')"); until(p, "GWdev.rano.ids().length>0"); check(len(pedidos) == q0, 'e o ano abre com os meses que tem'); p.evaluate("GWdev.rano.fecha()"); p.wait_for_timeout(500)
    ctx.unroute('**/api/**'); p.evaluate("(()=>{GWdev.S.anoFalhou=Date.now()-61e3})()"); p.evaluate("GWdev.PG.recaps()"); until(p, "GWdev.S.anoOk===true", 30000); check(not p.evaluate("!!GWdev.S.anoFalhou"), 'um minuto depois tenta de novo, e dá certo'); ctx.close()

    # ---------- gerar o recap sem banco nenhum, só com os doze extratos ----------
    AG = str(hoje.year if hoje.month > 2 else hoje.year - 1); dirx = tempfile.mkdtemp(); arqs = []; k = 0
    for m in range(1, 13):
        l = [(5, 3000, 'Transferência recebida pelo Pix - EMPRESA TESTE LTDA')] + [(d, -(20 + m), 'Compra no débito - IFOOD *IFOOD') for d in (3, 9, 14, 21)] + [(d, -15.5, 'Compra no débito - UBER *TRIP') for d in (4, 18)] + [(12, -44.9, 'Compra no débito - NETFLIX.COM'), (6, -800, 'Pagamento de boleto efetuado - ENEL ENERGIA')]
        c = 'Data,Valor,Identificador,Descrição\n'
        for d, v, t in l: k += 1; c += f'{d:02d}/{m:02d}/{AG},{v:.2f},{k:08x}-0000-4000-8000-{k:012x},{t}\n'
        x = os.path.join(dirx, f'NU_{AG}-{m:02d}.csv'); open(x, 'w', encoding='utf-8').write(c); arqs.append(x)
    ruim = os.path.join(dirx, 'extrato.pdf.txt'); open(ruim, 'w').write('isso aqui não é extrato')
    ctx, p = contexto(); p.goto(B + '/?convite=' + convite); p.wait_for_timeout(1500)
    if p.is_visible('#gwGo'): p.click('#gwGo'); p.wait_for_timeout(300)
    p.click('#gwNewB'); p.wait_for_timeout(3500); state(p, {'perfil': {'v': 1, 'nome': 'Bia', 'tom': 'lata', 'renda': 3000, 'sobra': 300, 'respostas': {'renda': 3000}, 'at': 1}}); p.reload(); p.wait_for_timeout(4500); fecha(p); p.evaluate("GWdev.PG.recaps()"); p.wait_for_timeout(900); check('Gere o seu recap' in T(p), 'sem banco, a página de recaps chama pra gerar: ' + T(p)[:80]); toca(p, '[data-vpage=gerar]', 1000)
    check(f'Gere o recap do seu {AG}' in T(p) and '0 de 12 meses' in T(p) and p.evaluate("document.querySelectorAll('.rc-doze i.on').length") == 0, 'doze meses, nenhum ainda'); check('PDF ainda não dá' in T(p), 'e avisa do PDF'); shot(p, 'gerar-vazio')
    # a faixa em cima de tudo no Início, enquanto a janela do recap do ano está aberta
    FX = "()=>{const e=document.getElementById('vRcb');return e.hidden?'':e.innerText.replace(/\\s+/g,' ')}"
    fecha(p); check(p.evaluate(FX) == '', 'nos testes, a faixa só aparece ligada'); p.evaluate("y=>{localStorage.setItem('desatou-banner-teste','1');RANO.qual=()=>y;RCB.pinta()}", AG); p.wait_for_timeout(400)
    check(p.evaluate(FX) == f'O filme do seu {AG} Gerar o meu recap' and p.evaluate("(()=>{const f=document.getElementById('vRcb');return f===f.parentNode.firstElementChild&&f.getBoundingClientRect().height>=84})()"), 'a faixa é a primeira coisa do Início, e chama pra gerar: ' + p.evaluate(FX)); shot(p, 'faixa-gerar')
    p.evaluate("scrollTo(0,0)"); p.click('[data-rcb]'); p.wait_for_timeout(1200); check(f'Gere o recap do seu {AG}' in T(p), 'e abre o Gere o seu recap')
    p.set_input_files('#rcArq', arqs[:9] + [ruim]); until(p, "document.querySelectorAll('.rc-doze i.on').length===9&&!document.querySelector('.rc-ger .as-lendo')", 40000); t = T(p); check('9 de 12 meses' in t and 'Faltam outubro, novembro e dezembro.' in t and '1 arquivo não deu certo' in t, 'nove de uma vez, e diz o que falta e o que não deu: ' + t[:200]); shot(p, 'gerar-nove')
    p.set_input_files('#rcArq', arqs[6:]); until(p, "document.querySelectorAll('.rc-doze i.on').length===12&&!document.querySelector('.rc-ger .as-lendo')", 40000); check(f'Seu {AG} tá todo aqui' in T(p), 'com o resto, fecha o ano'); shot(p, 'gerar-doze')
    c = p.evaluate("y=>{const c=GWdev.recap.conta(y);return [c.ent,c.sai,c.n]}", AG); quer = round(sum(4 * (20 + m) for m in range(1, 13)) + 12 * (31 + 44.9 + 800), 2); check(c == [36000, quer, 96], f'arquivo repetido não conta duas vezes: {c}, era pra dar {quer}')
    check(p.evaluate("GWdev.S.bank.status") != 'ok' and p.evaluate("GWdev.S.extrato.every(x=>x.hist)"), 'e não vira conta: é só histórico'); toca(p, f'.rc-gera [data-rcano="{AG}"]', 1500); check(p.evaluate("GWdev.rano.ids().length") >= 8 and p.is_visible('#rano'), 'gera o recap na hora: ' + str(p.evaluate("GWdev.rano.ids()"))); p.evaluate("GWdev.rano.fecha()"); p.wait_for_timeout(600)
    p.evaluate(f"document.querySelector('.rc-gera [data-rcvid]').click()"); p.wait_for_timeout(1200); check(p.is_visible('#rano .ra-env') and p.is_disabled('#rano .rv-vai'), 'ou vai direto pro vídeo'); p.click('#rano [data-rv=volta]'); p.wait_for_timeout(600); check(p.evaluate("document.querySelector('#rano').hidden") and 'tá todo aqui' in T(p), 'e volta pra página')

    # a faixa depois: quem já viu é chamado a postar; quem ainda não viu, a ver; fora da janela, ela some
    if p.query_selector('#rano') and p.is_visible('#rano'): p.evaluate("GWdev.rano.fecha()"); p.wait_for_timeout(600)
    fecha(p); p.evaluate("RCB.pinta()"); check(p.evaluate(FX).endswith('Postar o meu recap'), 'quem já viu: ' + p.evaluate(FX)); p.evaluate("scrollTo(0,0)"); p.click('[data-rcb]'); p.wait_for_timeout(1200); check(p.is_visible('#rano .ra-env'), 'e cai no Compartilhar'); p.evaluate("GWdev.rano.fecha()"); p.wait_for_timeout(700)
    p.evaluate("localStorage.removeItem('desatou-recap-visto');RCB.pinta()"); check(p.evaluate(FX).endswith('Ver o meu recap'), 'quem ainda não viu: ' + p.evaluate(FX)); p.click('[data-rcb]'); p.wait_for_timeout(1500); check(p.evaluate("GWdev.rano.ids().length") >= 8 and not p.is_visible('#rano .ra-env'), 'e abre o filme'); p.evaluate("GWdev.rano.fecha()"); p.wait_for_timeout(700)
    p.evaluate("RANO.qual=()=>'';RCB.pinta()"); check(p.evaluate(FX) == '', 'depois do fim de janeiro ela some sozinha'); ctx.close()

    # ---------- com reduzir movimento, nada anda sozinho ----------
    ctx, p = contexto(reduced_motion='reduce', storage_state=est); p.goto(B + '/'); p.wait_for_timeout(5000); until(p, "GWdev.S.bank.status==='ok'&&GWdev.S.histOk===true", 30000)
    p.evaluate(f"GWdev.rano.abre('{A}')"); until(p, "GWdev.rano.ids().length>0"); p.wait_for_timeout(600); p.evaluate("GWdev.rano.Q.t=60"); p.wait_for_timeout(700); check(p.evaluate("GWdev.rano.i()") == 0 and p.is_hidden('#rano [data-ra=pausa]'), 'com reduzir movimento, a pessoa é que passa')
    p.touchscreen.tap(300, 480); p.wait_for_timeout(400); check(p.evaluate("GWdev.rano.i()") == 1, 'e o toque passa'); ctx.close(); br.close()
print(f'{ok[0]} conferências passaram' + (f', {len(falhas)} falharam' if falhas else ''))
print('\n'.join(errs) or 'sem erros no console'); print('falhas:', len(falhas) + len(errs))
raise SystemExit(1 if falhas or errs else 0)
