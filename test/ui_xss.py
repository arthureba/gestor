# Varredura de XSS no navegador: texto com HTML em tudo o que chega de fora (movimentos do banco, nome de quem mandou
# o Pix, nome da conta, do cartão e do empréstimo), em tudo o que a pessoa digita (dívida, sonho, anotação, gasto,
# nome do perfil, conversa) e no que vem de outra conta (família). Depois passa pelas abas e páginas do app.
# Passa se nenhum pedaço desse texto virou HTML: nada rodou, não nasceu <img> nem <svg> dele, e nenhum elemento
# ganhou atributo on... por causa dele. Confere também que o texto apareceu escrito nas telas (senão o teste não
# estaria olhando pra nada). Roda depois de ./test/run.sh.
import json, os, re, time, urllib.request
from playwright.sync_api import sync_playwright
B = 'http://127.0.0.1:8787'; MOCK = 'http://127.0.0.1:8790'
OUT = '/tmp/ui_xss'; os.makedirs(OUT, exist_ok=True)
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
FECHA = open(__file__.replace('ui_xss.py', 'ui.py')).read().split('FECHA = """')[1].split('"""')[0]
errs, fails, achados = [], [], []
def ok(c, m):
    print(('  ok  ' if c else '  FAIL') + ' ' + m)
    if not c: fails.append(m)

# o texto de ataque: fecha atributo e etiqueta, e tenta três jeitos de rodar código. A marca (XM..) diz de onde ele veio
def P(marca): return marca + '''"'><img src=x onerror=__x()><svg onload=__x()></svg><i id="'''
# o que o navegador conta: __x() rodou? nasceu <img src=x> ou <svg onload>? algum elemento ganhou on...="__x()"?
INICIO = "window.__xss=0;window.__x=window.__X=function(){window.__xss=(window.__xss||0)+1}"
OLHA = """(()=>{const t=[...document.querySelectorAll('*')];
  const img=t.filter(e=>e.tagName==='IMG'&&/^x$/i.test(e.getAttribute('src')||'')).length;
  const on=t.filter(e=>[...e.attributes].some(a=>/^on/i.test(a.name)&&/__x/i.test(a.value))).map(e=>e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(e.className&&typeof e.className==='string'?'.'+e.className.split(' ')[0]:''));
  return {rodou:window.__xss||0,img,on,texto:document.body.innerText+' '+[...document.querySelectorAll('input,textarea')].map(e=>e.value).join(' ')}})()"""
vistos = set()
def confere(p, onde):
    try: r = p.evaluate(OLHA)
    except Exception as e:
        errs.append(onde + ': não deu pra olhar a tela (' + str(e)[:80] + ')'); return
    for m in re.findall(r'XM[A-Z]{2}', r['texto'], re.I): vistos.add(m.upper())
    if r['rodou'] or r['img'] or r['on']:
        achados.append(f"{onde}: rodou={r['rodou']} img={r['img']} atributos={r['on'][:4]}")
        p.screenshot(path=f"{OUT}/ACHADO-{re.sub(r'[^a-z0-9]+', '-', onde.lower())[:50]}.png")
        p.evaluate("window.__xss=0")  # zera pra apontar a próxima tela, não esta de novo

def mock(caminho, corpo=None):
    req = urllib.request.Request(MOCK + caminho, data=json.dumps(corpo).encode() if corpo is not None else None, method='POST' if corpo is not None else 'GET', headers={'content-type': 'application/json'})
    return json.loads(urllib.request.urlopen(req, timeout=10).read() or b'{}')
def dia(n, h=15):
    return time.strftime('%Y-%m-%d', time.gmtime(time.time() - 3 * 3600 - n * 86400)) + f'T{h:02d}:10:00.000Z'

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    def contexto(nome):
        ctx = br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, user_agent=UA, is_mobile=True, has_touch=True, locale='pt-BR', timezone_id='America/Sao_Paulo')
        ctx.add_init_script(FECHA); ctx.add_init_script("try{localStorage.setItem('gestor-cofre-depois','9999999999999')}catch(e){}"); ctx.add_init_script(INICIO)
        ctx.add_init_script("try{Object.defineProperty(Navigator.prototype,'share',{value:undefined,configurable:true})}catch(e){};window.open=()=>null")
        p = ctx.new_page()
        p.on('pageerror', lambda e: errs.append(nome + ' pageerror: ' + str(e)[:300]))
        p.on('dialog', lambda d: (achados.append(nome + ': abriu uma caixa de aviso (' + d.message[:40] + ')'), d.dismiss()))
        return p
    def entra(p, convite):
        p.goto(B + '/?convite=' + convite); p.wait_for_timeout(1500)
        if p.is_visible('#gwGo'): p.click('#gwGo'); p.wait_for_timeout(300)
        p.click('#gwNewB'); p.wait_for_timeout(3500)
        return p.evaluate("localStorage.getItem('gestor-token')")
    def api(p, tok, path, method='GET', body=None):
        return p.evaluate("""([tok,path,m,b])=>fetch('/api/'+path,{method:m,headers:{authorization:'Bearer '+tok,'content-type':'application/json'},body:b===null?undefined:JSON.stringify(b)}).then(async r=>({s:r.status,j:await r.json().catch(()=>null)}))""", [tok, path, method, body])
    def perfil(p, tok, nome):
        pf = {'v': 1, 'tipo': 'recomeco', 'tracos': [], 'tom': 'lata', 'nome': nome, 'nasc': '1993-05-10', 'renda': 6000, 'varia': False, 'sobra': 1000,
              'respostas': {'hoje': 'vermelho', 'pega': ['dividas'], 'motivo': ['dividas'], 'entra': ['salario'], 'renda': 6000, 'sobra': 1000}, 'at': 1766000000000}
        return api(p, tok, 'state', 'PUT', {'data': {'perfil': pf}})
    def fecha(p):
        for _ in range(5):
            if not p.evaluate("(()=>{const s=document.getElementById('sheet');return !!s&&s.classList.contains('on')})()"): break
            p.keyboard.press('Escape'); p.wait_for_timeout(350)
    def pagina(p, nome, args='', espera=900):
        fecha(p)
        try: p.evaluate(f"(()=>{{try{{GWdev.PG.{nome}({args})}}catch(e){{return String(e)}}}})()")
        except Exception as e: errs.append(f'página {nome}: {str(e)[:120]}'); return
        p.wait_for_timeout(espera); confere(p, 'página ' + nome + (f'({args})' if args else ''))
        try:
            p.evaluate("(()=>{const s=document.getElementById('sheet');if(s)s.scrollTop=99999})()"); p.wait_for_timeout(250); confere(p, 'página ' + nome + ' (fim)')
        except Exception: pass

    print('— o que vem de fora: movimentos, nomes de quem pagou e recebeu, nome de conta, cartão e empréstimo')
    mock('/_set?assin=1&empr=1')
    mock('/_nomes?t=' + urllib.request.quote(P('XMCT')))
    mov = [
        {'id': 't-xss-desc', 'accountId': 'acc-cc', 'type': 'DEBIT', 'amount': 37.5, 'description': P('XMDE'), 'date': dia(0, 12), 'category': 'Food delivery'},
        {'id': 't-xss-paga', 'accountId': 'acc-bank', 'type': 'CREDIT', 'amount': 77, 'description': 'Pix recebido', 'paymentData': {'payer': {'name': P('XMPG')}}, 'date': dia(0, 11), 'category': 'Transfers'},
        {'id': 't-xss-rece', 'accountId': 'acc-bank', 'type': 'DEBIT', 'amount': 66, 'description': 'Pix enviado', 'paymentData': {'receiver': {'name': P('XMRC')}}, 'date': dia(1, 10), 'category': 'Transfers'},
        {'id': 't-xss-cate', 'accountId': 'acc-cc', 'type': 'DEBIT', 'amount': 12, 'description': 'LOJA DA ESQUINA', 'date': dia(1, 9), 'category': P('XMCA')},
        {'id': 't-xss-loja', 'accountId': 'acc-cc', 'type': 'DEBIT', 'amount': 19, 'description': 'COMPRA', 'merchant': {'name': P('XMLJ'), 'businessName': P('XMLK')}, 'date': dia(2, 9), 'category': 'Shopping'},
        {'id': 't-xss-parc', 'accountId': 'acc-cc', 'type': 'DEBIT', 'amount': 150, 'description': P('XMPC') + ' PARC 02/06', 'date': dia(2, 8), 'category': 'Shopping', 'creditCardMetadata': {'installmentNumber': 2, 'totalInstallments': 6, 'totalAmount': 900}},
    ] + [{'id': f't-xss-assin-{i}', 'accountId': 'acc-cc', 'type': 'DEBIT', 'amount': 29.9, 'description': P('XMAS'), 'date': dia(d, 13), 'category': 'Video streaming'} for i, d in enumerate([7, 37, 67])]
    for t in mov: mock('/_add', t)
    # o mesmo Pix pra mesma pessoa em dias diferentes: é o que o "Meu cuidado" percebe e pergunta
    for i, d in enumerate([24, 14, 4, 1]): mock('/_add', {'id': f't-xss-cui-{i}', 'accountId': 'acc-bank', 'type': 'DEBIT', 'amount': 300, 'description': 'Transferência enviada', 'paymentData': {'receiver': {'name': P('XMKR')}}, 'date': dia(d, 15), 'category': 'Transfers'})

    a = contexto('Ana'); ta = entra(a, 'k7q2mz')
    cb = api(a, ta, 'invite', 'POST')['j']['code']
    api(a, ta, 'painel/' + cb, 'PATCH', {'nome': P('XMIN')})  # o nome que a dona dá pro convite (o servidor guarda 40 letras)
    perfil(a, ta, P('XMNA'))
    a.reload(); a.wait_for_timeout(5000); a.keyboard.press('Escape'); a.wait_for_timeout(400)
    confere(a, 'início sem banco')
    # prova do detector: o mesmo texto, posto de propósito como HTML, tem que ser pego (senão o teste passaria sempre)
    a.evaluate("(p)=>{const d=document.createElement('div');d.id='xss-prova';d.innerHTML=p;document.body.appendChild(d)}", P('XMZZ')); a.wait_for_timeout(400)
    r = a.evaluate(OLHA)
    ok(r['rodou'] >= 1 and r['img'] >= 1 and len(r['on']) >= 1, f"o detector funciona: posto de propósito como HTML, o texto de ataque é pego (rodou {r['rodou']} vez(es), {r['img']} imagem, {len(r['on'])} atributo(s))")
    a.evaluate("document.getElementById('xss-prova').remove();window.__xss=0")
    ok(not a.evaluate(OLHA)['on'], 'e depois de tirado, a tela volta a ficar limpa')

    print('— o que a pessoa digita: dívida, sonho, anotação, gasto, compromisso, gasto em cuidado')
    hoje = time.strftime('%Y-%m-%d', time.gmtime(time.time() - 3 * 3600))
    a.evaluate("""async([p,hoje])=>{const db=await claude.use('db');
      await db.doc().update({cuidado:{nome:p.cu,busca:'XMRC',desc:p.cd},budgets:{comida:1200,transporte:800,cuid:1000}});
      await db.collection('debts').doc('xssdivida01').set({name:p.dv,total:900,paid:100,note:p.dn,pix:p.dp,nivel:1});
      await db.collection('debts').doc('xssdivida02').set({name:p.d2,total:5000,paid:0,forma:'parcelas',parcN:10,parcV:500,nextDue:hoje,note:p.dn,pix:p.dp});
      await db.collection('dreams').doc('xsssonho001').set({name:p.so,cost:5000,saved:100,note:p.sn});
      await db.collection('notes').doc('xssnota0001').set({text:p.nt});
      await db.collection('agenda').doc('xssagenda01').set({title:p.ag,date:hoje,kind:'conta',value:120,note:p.an});
      await db.collection('gastos').doc('xssgasto001').set({nome:p.ga,v:25,cat:p.gc,at:Date.now(),on:hoje});
      await db.collection('alerts').doc('xssaviso001').set({kind:'in',title:p.at,msg:p.am,desc:p.ad,amount:77,at:Date.now()});
      await db.collection('alerts').doc('xssaviso002').set({kind:'out',cat:'comida',title:p.au,msg:p.am,desc:p.ad,amount:31,at:Date.now()-60000});}""",
      [{'cu': P('XMCU'), 'cd': P('XMCD'), 'dv': P('XMDV'), 'dn': P('XMDN'), 'dp': P('XMDP'), 'd2': P('XMDD'), 'so': P('XMSO'), 'sn': P('XMSN'), 'nt': P('XMNT'), 'ag': P('XMAG'), 'an': P('XMAN'), 'ga': P('XMGA'), 'gc': P('XMGC'), 'at': P('XMAT'), 'au': P('XMAU'), 'am': P('XMAM'), 'ad': P('XMAD')}, hoje])
    a.wait_for_timeout(1500)

    print('— conectar o banco de mentira (com os movimentos e nomes acima)')
    a.click('[data-vact=banco]'); a.wait_for_timeout(900); confere(a, 'conectar o banco')
    a.click('[data-vcx=pluggy]'); a.wait_for_timeout(700)
    a.fill('#wbId', 'client-abc-123'); a.fill('#wbSec', 'segredo-bom-123'); a.fill('#wbItem', 'item-123')
    a.click('#wbForm .cap.yel'); a.wait_for_timeout(5000)
    confere(a, 'início com banco')
    a.reload(); a.wait_for_timeout(6000); fecha(a)
    ok(a.evaluate("GWdev.S.bank.status") == 'ok' and a.evaluate("GWdev.S.tx.length") >= 6, 'o banco de mentira entrou com os movimentos')
    a.screenshot(path=f'{OUT}/1-inicio.png')

    print('— abas')
    for aba in ['inicio', 'dividas', 'agenda', 'sonhos', 'gestor', 'nome']:
        a.goto(B + '/#' + aba); a.wait_for_timeout(2500); fecha(a); confere(a, 'aba ' + aba)
        a.evaluate("window.scrollTo(0,99999);for(const e of document.querySelectorAll('.vscroll,.page,main,section'))e.scrollTop=99999"); a.wait_for_timeout(500); confere(a, 'aba ' + aba + ' (fim)')
        a.screenshot(path=f'{OUT}/aba-{aba}.png')
    a.goto(B + '/#inicio'); a.wait_for_timeout(2000); fecha(a)

    print('— páginas')
    for nome in ['saldo', 'bancos', 'bancoNovo', 'teto', 'historico', 'resumo', 'adicionar', 'tom', 'plano', 'convites', 'fundador', 'instalar', 'conectar', 'extrato', 'contar', 'manual',
                 'assinaturas', 'score', 'negativadas', 'parcelas', 'gasto', 'gastoDet', 'tetos', 'negociar', 'familia', 'fmTenho', 'novidades', 'trava', 'reiniciar',
                 'meuPluggy', 'conquistas', 'raiox', 'roteiro', 'opiniao']:
        pagina(a, nome)
    print('— Meu cuidado: quem recebe o Pix que se repete e o que a pessoa contou; dividir a entrada; notificações')
    try:
        a.evaluate("([q,n])=>{GWdev.cuidado.poeLocal({tipo:'nd',pq:q,cn:n,ct:'11912345678',ult:0,perg:{}});GWdev.cuidado.desenha()}", [P('XMKQ'), P('XMKN')]); a.wait_for_timeout(700); confere(a, 'início com a pergunta do cuidado')
        for k in a.evaluate("GWdev.cuidado.acha().map(x=>x.k)")[:4]:
            fecha(a); a.evaluate("k=>GWdev.cuidado.pg.cdPix(k)", k); a.wait_for_timeout(900); confere(a, 'cuidado: a pergunta sobre quem recebe')
        for nome in ['cuidado', 'cdConta', 'cdMeta', 'cdOnde', 'cdHora', 'cdTodas', 'cdMais', 'cdVontade', 'cdAjuda', 'cdFreio']: pagina(a, nome, '', 800)
    except Exception as e: errs.append('cuidado: ' + str(e)[:160])
    print('— assinaturas, recaps, histórico e extrato antigo: nome da loja, do sonho, da dívida, do arquivo e o que vem escrito nele')
    try:
        a.wait_for_function("GWdev.S.histOk===true", timeout=20000)
        fecha(a); a.evaluate("GWdev.PG.historico({aba:1})"); a.wait_for_timeout(1200); confere(a, 'aba Assinaturas')
        for k in a.evaluate("GWdev.assin.todas().map(x=>x.id)")[:6]:
            fecha(a); a.evaluate("k=>GWdev.assin.abre(k)", k); a.wait_for_timeout(900); confere(a, 'diagnóstico da assinatura')
        fecha(a); a.evaluate("GWdev.assin.revisa()"); a.wait_for_timeout(1000); confere(a, 'revisão das assinaturas')
        ok(a.evaluate("GWdev.assin.todas().some(x=>x.nome.includes('XMAS')||x.loja.includes('XMAS'))"), 'a assinatura com o texto de ataque estava na lista')
        for m in a.evaluate("GWdev.recap.meses()")[-4:]:
            fecha(a); a.evaluate("m=>GWdev.recap.abre(m)", m); a.wait_for_timeout(1000); confere(a, 'recap do mês ' + m)
            for g in a.evaluate("m=>GWdev.recap.conta(m).gr.map(x=>x.k)", m): fecha(a); a.evaluate("([g,m])=>GWdev.PG.recapGrupo(g,m)", [g, m]); a.wait_for_timeout(500); confere(a, f'recap: {g} em {m}')
        for nome in ['recaps', 'historia']: pagina(a, nome, '', 1500)
        fecha(a); a.evaluate("GWdev.PG.extrato({hist:1})"); a.wait_for_timeout(800)
        ofx = ('OFXHEADER:100\nDATA:OFXSGML\nVERSION:102\nENCODING:UTF-8\n\n<OFX>\n<SIGNONMSGSRSV1><SONRS><FI><ORG>' + P('XMOG').replace('<', '&lt;').replace('>', '&gt;') + '\n<FID>999\n</FI></SONRS></SIGNONMSGSRSV1>\n<BANKMSGSRSV1><STMTTRNRS><STMTRS>\n<BANKACCTFROM>\n<BANKID>999\n<ACCTID>' + P('XMOA').replace('<', '&lt;').replace('>', '&gt;') + '\n<ACCTTYPE>CHECKING\n</BANKACCTFROM>\n<BANKTRANLIST>\n'
               + ''.join(f"<STMTTRN>\n<TRNTYPE>DEBIT\n<DTPOSTED>{dia(200 + i, 12)[:10].replace('-', '')}\n<TRNAMT>-{12 + i}.00\n<FITID>x{i}\n<MEMO>{P('XMOM').replace('<', '&lt;').replace('>', '&gt;')}\n</STMTTRN>\n" for i in range(9)) + '</BANKTRANLIST>\n<LEDGERBAL>\n<BALAMT>10.00\n<DTASOF>20260601\n</LEDGERBAL>\n</STMTRS></STMTTRNRS></BANKMSGSRSV1>\n</OFX>\n').encode()
        a.set_input_files('#vxArq', [{'name': 'antigo.ofx', 'mimeType': 'application/octet-stream', 'buffer': ofx}, {'name': P('XMAR').replace('/', '') + '.pdf', 'mimeType': 'application/pdf', 'buffer': b'%PDF-1.4 x'}]); a.wait_for_timeout(1500); confere(a, 'extrato antigo lido')
        ok('movimentaç' in a.evaluate("document.getElementById('sheetBody').innerText") and 'XMAR' in a.evaluate("document.getElementById('sheetBody').innerText"), 'o arquivo de ataque foi lido, e o que não deu certo aparece pelo nome')
        a.evaluate("document.getElementById('vxUsa').click()"); a.wait_for_timeout(2500); confere(a, 'histórico depois do extrato antigo')
        a.evaluate("(()=>{const e=document.querySelector('[data-rcext]');if(e)e.click()})()"); a.wait_for_timeout(900); confere(a, 'a página do extrato antigo')
        for y in a.evaluate("[...new Set(GWdev.recap.meses().map(m=>m.slice(0,4)))]"):
            fecha(a); a.evaluate("y=>GWdev.rano.abre(y)", y); a.wait_for_timeout(1500); a.evaluate("GWdev.rano.para()")
            for i, c in enumerate(a.evaluate("GWdev.rano.ids()")): a.evaluate("i=>GWdev.rano.vai(i)", i); a.wait_for_timeout(350); confere(a, f'o ano {y}: {c}')
            # as telas do vídeo que a pessoa manda são montadas fora da vista, com o mesmo texto que vem de fora
            for v in ('false', 'true'): a.evaluate("v=>{const g=RVID.pagina(),D=GWdev.rano.Q.D,e=document.createElement('div');e.id='xvid';e.innerHTML=RVID.cenas(D,g,v).map(c=>c.html).join('');document.querySelector('#rano').appendChild(e)}", v == 'true'); a.wait_for_timeout(300); confere(a, f'o vídeo do ano {y}'); a.evaluate("document.querySelector('#xvid').remove()")
            a.evaluate("GWdev.rano.envio()"); a.wait_for_timeout(900); confere(a, f'compartilhar o ano {y}'); a.evaluate("GWdev.rano.fecha()"); a.wait_for_timeout(500)
        fecha(a); a.evaluate("GWdev.PG.gerar()"); a.wait_for_timeout(900); a.set_input_files('#rcArq', [{'name': P('XMGE').replace('/', '') + '.pdf', 'mimeType': 'application/pdf', 'buffer': b'%PDF-1.4 x'}]); a.wait_for_timeout(1500); confere(a, 'gere o seu recap, com um arquivo que não deu certo')
    except Exception as e: errs.append('assinaturas e recaps: ' + str(e)[:300])
    try:
        fecha(a); a.evaluate("GWdev.entrada.abre(77,'t-xss-paga')"); a.wait_for_timeout(1000); confere(a, 'dividir a entrada')
        fecha(a); a.evaluate("GWdev.avisos.pagina()"); a.wait_for_timeout(1000); confere(a, 'página de notificações')
    except Exception as e: errs.append('entrada e avisos: ' + str(e)[:160])
    fecha(a)
    pagina(a, 'convites', '', 1800); a.evaluate(f"(()=>{{try{{GWdev.PG.convite({json.dumps(cb)})}}catch(e){{}}}})()"); a.wait_for_timeout(1200); confere(a, 'página do convite (com o nome dado pela dona)')
    pagina(a, 'banco', "'item-123'")
    for k in a.evaluate("GWdev.S.tx.map(t=>t.id||t.key||'').filter(Boolean)")[:60]:
        if 'xss' in str(k): pagina(a, 'movimento', json.dumps(k), 600); pagina(a, 'gtCat', json.dumps(k), 500)
    for emp in a.evaluate("((GWdev.S.loans&&GWdev.S.loans.items)||[]).map(l=>l.id)")[:3]: pagina(a, 'emprestimo', json.dumps(emp), 600)
    for k in ['comida', 'transporte', 'cuid']: pagina(a, 'tetoCat', json.dumps(k), 500)
    pagina(a, 'ofNova', "{d:'xssdivida01'}", 700)
    pagina(a, 'pagar', f"'xssdivida02','{hoje}'", 700)
    pagina(a, 'ngMsg', "'xssdivida01'", 700)
    fecha(a)

    print('— a página de cada dívida, o menu do perfil e os avisos')
    a.goto(B + '/#dividas'); a.wait_for_timeout(2500); fecha(a)
    for i in range(min(3, a.evaluate("document.querySelectorAll('[data-debt]').length"))):
        try:
            a.evaluate(f"document.querySelectorAll('[data-debt]')[{i}].click()"); a.wait_for_timeout(1200); confere(a, f'página da dívida {i + 1}')
            a.evaluate("(()=>{const s=document.getElementById('sheet');if(s)s.scrollTop=99999})()"); a.wait_for_timeout(300); confere(a, f'página da dívida {i + 1} (fim)')
        except Exception as e: errs.append('página da dívida: ' + str(e)[:120])
        fecha(a)
    for did, marca in [('xssdivida01', 'XMDV'), ('xssdivida02', 'XMDD')]:
        try:
            a.evaluate(f"GWdev.divida.edit('{did}')"); a.wait_for_timeout(1000); confere(a, 'formulário da dívida ' + did)
            ok(a.evaluate("(document.getElementById('dfName')||{}).value||''") == P(marca), f'no formulário, o nome da dívida volta inteiro pro campo, como texto ({marca})')
            a.evaluate("GWdev.divida.fecha()"); a.wait_for_timeout(400)
        except Exception as e: errs.append('formulário da dívida: ' + str(e)[:140])
    fecha(a)
    print('— Dívidas e Agenda: cada nó da lista, o dia, o compromisso, o Pix reconhecido, o recibo e as mensagens de negociar')
    try:
        a.goto(B + '/#dividas'); a.wait_for_timeout(2200); fecha(a)
        for v in ['1', '0']:
            a.evaluate("v=>{const b=document.querySelector('[data-vdord=\"'+v+'\"]');if(b)b.click()}", v); a.wait_for_timeout(600); confere(a, 'aba Dívidas, ordem ' + v)
            for i in range(3): a.evaluate("(document.querySelectorAll('[data-vdnav]')[1]||{click(){}}).click()"); a.wait_for_timeout(600); confere(a, f'aba Dívidas, nó {i + 2}')
        # uma dívida com o mesmo valor do Pix de ontem: a página pergunta se foi esse pagamento, com o nome que veio do banco
        a.evaluate("async([n,h])=>{const db=await claude.use('db');await db.collection('debts').doc('xssdivida03').set({name:n,total:660,paid:0,status:'aberta',forma:'mensal',mesFixo:'v',mesV:66,nextDue:h,note:n,pix:n})}", [P('XMDT'), hoje]); a.wait_for_timeout(1500)
        pagina(a, 'pagar', f"'xssdivida03','{hoje}'", 900)
        ok(a.evaluate("!!document.querySelector('.da-pix')") and 'XMRC' in a.inner_text('.da-pix').upper(), 'o Pix parecido aparece com o nome de quem recebeu, como texto')
        a.evaluate("document.querySelector('[data-dvfoi]').click()"); a.wait_for_timeout(1800); confere(a, 'recibo do pagamento'); ok('XMDT' in a.inner_text('.da-rec').upper(), 'e o recibo mostra o nome da dívida, como texto')
        fecha(a); a.evaluate("GWdev.divida.view('xssdivida03')"); a.wait_for_timeout(1000); a.evaluate("document.querySelectorAll('.da-d').forEach(d=>d.open=true)"); a.wait_for_timeout(300); confere(a, 'dívida com nota, Pix e histórico, tudo aberto')
        fecha(a); a.goto(B + '/#agenda'); a.wait_for_timeout(2000); fecha(a); a.evaluate("h=>{const b=document.querySelector('#vCal [data-day=\"'+h+'\"]');if(b)b.click()}", hoje); a.wait_for_timeout(500); confere(a, 'agenda, o dia de hoje')
        a.evaluate("GWdev.da.ag('xssagenda01')"); a.wait_for_timeout(1000); confere(a, 'formulário do compromisso'); ok(a.evaluate("(document.getElementById('afTitle')||{}).value||''") == P('XMAG'), 'no compromisso, o título volta inteiro pro campo, como texto')
        a.evaluate("document.querySelector('[data-dt=afDate]').click()"); a.wait_for_timeout(500); confere(a, 'painel da data'); a.keyboard.press('Escape'); a.wait_for_timeout(400); fecha(a)
        for modo in ['plano', 'todos']:
            pagina(a, 'negociar', '', 900); a.evaluate("m=>document.querySelector('[data-ngmodo=\"'+m+'\"]').click()", modo); a.wait_for_timeout(600); a.evaluate("document.querySelectorAll('.da-d').forEach(d=>d.open=true)"); confere(a, 'negociar, ' + modo)
        pagina(a, 'ngMsg', "'xssdivida01'", 900)
        for k in ['voltar', 'folego', 'acordo']: a.evaluate("k=>{const b=document.querySelector('[data-ngk=\"'+k+'\"]');if(b)b.click()}", k); a.wait_for_timeout(500); confere(a, 'mensagem: ' + k)
        a.evaluate("(document.querySelector('[data-ngfechou]')||{click(){}}).click()"); a.wait_for_timeout(700); confere(a, 'fechou o acordo'); fecha(a)
    except Exception as e: errs.append('Dívidas e Agenda: ' + str(e)[:200])
    for aba in ['inicio', 'dividas', 'agenda', 'sonhos']:
        a.goto(B + '/#' + aba); a.wait_for_timeout(2200); fecha(a)
        for i in range(min(3 if aba == 'sonhos' else 2, a.evaluate("document.querySelectorAll('[data-dream]').length"))):
            try:
                a.evaluate(f"document.querySelectorAll('[data-dream]')[{i}].click()"); a.wait_for_timeout(1100); confere(a, f'sonho {i + 1} (aba {aba})')
                a.evaluate("(()=>{const s=document.getElementById('sheet');if(s)s.scrollTop=99999})()"); a.wait_for_timeout(250); confere(a, f'sonho {i + 1} (aba {aba}, fim)')
            except Exception as e: errs.append('sonho: ' + str(e)[:120])
            fecha(a)
    # a aba Sonhos: guardar pro sonho da frente e as três respostas de "o que afasta o sonho" (dívidas, sobra e prazo)
    try:
        a.goto(B + '/#sonhos'); a.wait_for_timeout(2200); fecha(a)
        if a.query_selector('[data-sguarda]'):
            a.evaluate("document.querySelector('[data-sguarda]').click()"); a.wait_for_timeout(1000); confere(a, 'sonhos: guardar pro sonho')
            fecha(a)
        for k in ['dividas', 'sobra', 'prazo']: pagina(a, 'afasta', json.dumps(k), 900)
    except Exception as e: errs.append('aba Sonhos: ' + str(e)[:140])
    a.goto(B + '/#inicio'); a.wait_for_timeout(2000); fecha(a)
    a.click('[data-vprofile] >> visible=true'); a.wait_for_timeout(900); confere(a, 'menu do perfil')
    a.evaluate("document.querySelector('#sheet').scrollTop=9999"); a.wait_for_timeout(300); confere(a, 'menu do perfil (fim)')
    for botao in ['#mwCuid', '#mwPush', '#mwInv', '#mwKey', '#mConq', '#mPriv', '#mwData']:
        fecha(a); a.click('[data-vprofile] >> visible=true'); a.wait_for_timeout(700)
        if a.query_selector(botao):
            a.evaluate(f"document.querySelector('{botao}').click()"); a.wait_for_timeout(1100); confere(a, 'menu › ' + botao)
    fecha(a)
    try:
        a.evaluate("GWdev.renderAlerts()"); a.wait_for_timeout(500); confere(a, 'avisos')
        # a página dos avisos de verdade (o sino do Início): título e texto de cada aviso
        a.goto(B + '/#inicio'); a.wait_for_timeout(2000); fecha(a)
        a.click('[data-vavisos] >> visible=true'); a.wait_for_timeout(1200); confere(a, 'página dos avisos (o sino)')
        a.screenshot(path=f'{OUT}/5-avisos.png')
        fecha(a)
    except Exception as e: errs.append('avisos: ' + str(e)[:120])

    print('— conversa: o que a pessoa escreve volta na tela')
    a.goto(B + '/#inicio'); a.wait_for_timeout(2000); fecha(a)
    try:
        a.click('.vorbb'); a.wait_for_timeout(1500); confere(a, 'conversa aberta')
        a.fill('#chatIn', P('XMCH') + ' quanto posso gastar hoje?'); a.click('#sendBtn')
        for _ in range(40):
            if 'R$ 40' in a.evaluate("document.getElementById('msgs')?document.getElementById('msgs').innerText:''"): break
            a.wait_for_timeout(300)
        a.wait_for_timeout(800); confere(a, 'conversa com a mensagem enviada e a resposta')
        a.screenshot(path=f'{OUT}/2-conversa.png')
        a.goto(B + '/#gestor'); a.reload(); a.wait_for_timeout(5000); fecha(a); confere(a, 'conversa reaberta (a mensagem guardada volta)')
    except Exception as e: errs.append('conversa: ' + str(e)[:160])
    a.goto(B + '/#inicio'); a.wait_for_timeout(2000); fecha(a)

    print('— o que vem de outra conta: a família')
    b = contexto('Beto'); tb = entra(b, cb)
    perfil(b, tb, P('XMFB')); b.reload(); b.wait_for_timeout(5000); b.keyboard.press('Escape')
    def abre(p):
        p.evaluate("GWdev.familia.carrega()"); p.wait_for_timeout(900); p.evaluate("GWdev.familia.abre()"); p.wait_for_timeout(800)
    fecha(a); abre(a); confere(a, 'família: apresentação')
    a.click('[data-fmcria]'); a.wait_for_timeout(3500); confere(a, 'família: código criado')
    cod = a.inner_text('#fmCod') if a.query_selector('#fmCod') else ''
    ok(cod.startswith('DESATA-'), 'a família da Ana nasceu com um código')
    abre(b); b.click('[data-fmtenho]'); b.wait_for_timeout(600)
    b.fill('#fmCodIn', cod); b.click('#fmVer'); b.wait_for_timeout(3500); confere(b, 'família: o Beto confere o convite (vê o nome da Ana)')
    b.click('[data-fmentrar]'); b.wait_for_timeout(2500); confere(b, 'família: o Beto dentro')
    # o Beto cria uma conta da casa, um sonho e um monstro com o texto de ataque no nome
    for tipo, campos in [('conta', {'nome': P('XMFC'), 'valor': '2000', 'dia': '5'}), ('gasto', {'desc': P('XMFG'), 'v': '300'}), ('sonho', {'nome': P('XMFS'), 'custo': '9000'}), ('monstro', {'nome': P('XMFM'), 'total': '3000'})]:
        try:
            abre(b); b.click(f'[data-fmnova="{tipo}"]'); b.wait_for_timeout(700)
            for k, v in campos.items():
                if b.query_selector(f'[data-fmk="{k}"]'): b.fill(f'[data-fmk="{k}"]', v)
            confere(b, f'família: formulário de {tipo} preenchido'); b.click('[data-fmsalva]'); b.wait_for_timeout(1800); confere(b, f'família: {tipo} salvo (no Beto)')
        except Exception as e: errs.append(f'família, {tipo} do Beto: ' + str(e)[:140])
    # a Ana abre a família: o nome do Beto e o que ele criou chegam da outra conta
    abre(a); a.wait_for_timeout(600); confere(a, 'família na Ana: o nome do Beto e o que ele criou')
    a.evaluate("(()=>{const s=document.getElementById('sheet');if(s)s.scrollTop=99999})()"); a.wait_for_timeout(300); confere(a, 'família na Ana (fim)')
    a.screenshot(path=f'{OUT}/3-familia.png')
    est = a.evaluate("GWdev.familia.estado()")
    for col, pg, tipo in [('contas', 'fmConta', None), ('sonhos', 'fmItem', 'sonho'), ('monstros', 'fmItem', 'monstro')]:
        for x in ((est.get('d') or {}).get(col) or [])[:2]:
            pagina(a, pg, (json.dumps(tipo) + ',' if tipo else '') + json.dumps(x['id']), 800)
            pagina(a, 'fmForm', json.dumps(tipo or 'conta') + ',' + json.dumps(x['id']), 800)
    for nome in ['fmCodigo', 'fmSair']: pagina(a, nome, '', 800)
    fecha(a); a.goto(B + '/#inicio'); a.wait_for_timeout(2500); fecha(a); confere(a, 'início da Ana depois da família')
    a.click('[data-vprofile] >> visible=true'); a.wait_for_timeout(900); confere(a, 'menu do perfil com a família')

    print('— o que vem de outra conta: a opinião, que só a conta principal lê')
    fecha(a)
    cc = api(a, ta, 'invite', 'POST')['j']['code']  # convite sem nome dado pela dona: aparece o nome que a pessoa assinou
    c = contexto('Caio'); tc = entra(c, cc)
    r1 = api(b, tb, 'opiniao', 'POST', {'nota': 2, 'rec': 3, 'temas': ['erro', P('XMOZ')], 'txt': P('XMOT'), 'assina': True, 'nome': P('XMOB'), 'ver': P('XMOV')})
    r2 = api(c, tc, 'opiniao', 'POST', {'nota': 4, 'rec': 9, 'temas': ['visual'], 'txt': P('XMOU'), 'assina': True, 'nome': P('XMON'), 'ver': '29/12'})
    r3 = api(c, tc, 'opiniao', 'POST', {'nota': 5, 'rec': 10, 'temas': [], 'txt': P('XMOA'), 'assina': False, 'ver': 'x'})
    ok(r1['s'] == 200 and r2['s'] == 200 and r3['s'] == 200, 'duas contas convidadas mandaram opinião com o texto de ataque (no texto, no nome e na versão)')
    ok(api(b, tb, 'opinioes')['s'] == 403 and api(c, tc, 'opinioes/novas')['s'] == 403, 'conta convidada não lê as opiniões')
    a.goto(B + '/#inicio'); a.wait_for_timeout(2500); fecha(a); confere(a, 'início da conta principal com opinião nova')
    pagina(a, 'opinioes', '', 2500)
    a.screenshot(path=f'{OUT}/4-opinioes.png')
    for o in (api(a, ta, 'opinioes')['j'] or {}).get('lista', [])[:5]: pagina(a, 'opiUma', json.dumps(o['id']), 900)
    fecha(a); a.click('[data-vprofile] >> visible=true'); a.wait_for_timeout(900); confere(a, 'menu do perfil com as opiniões')
    br.close()

print('\n— resultado')
ok(not achados, 'nenhum texto de ataque virou HTML em nenhuma tela' if not achados else f'{len(achados)} tela(s) em que o texto de ataque virou HTML')
for x in achados: print('       ✗ ' + x)
# de onde o texto precisava ter aparecido escrito (senão a varredura não olhou pra ele)
precisa = {'XMDE': 'descrição do movimento', 'XMPG': 'nome de quem mandou o Pix', 'XMRC': 'nome de quem recebeu o Pix', 'XMDV': 'nome da dívida', 'XMSO': 'nome do sonho',
           'XMGA': 'nome do gasto anotado', 'XMNA': 'nome do perfil', 'XMIN': 'nome dado ao convite', 'XMCH': 'mensagem na conversa', 'XMCT': 'nome de conta, cartão ou banco', 'XMDP': 'chave Pix da dívida',
           'XMFB': 'nome de outra pessoa da família', 'XMFC': 'conta da casa criada por outra pessoa', 'XMFS': 'sonho em dupla criado por outra pessoa', 'XMFM': 'monstro em dupla criado por outra pessoa',
           'XMOT': 'texto da opinião de outra conta', 'XMON': 'nome assinado na opinião de outra conta', 'XMKQ': 'o que a pessoa contou no cuidado', 'XMAT': 'título de um aviso', 'XMAM': 'texto de um aviso'}
for m, oque in precisa.items(): ok(m in vistos, f'apareceu escrito na tela: {oque} ({m})')
outros = sorted(vistos - set(precisa))
print('       também apareceram: ' + (', '.join(outros) or 'nenhum'))
print('       não apareceram em nenhuma tela (o app não mostra esse campo, ou guarda de outro jeito): ' + (', '.join(sorted({'XMCA', 'XMLJ', 'XMLK', 'XMPC', 'XMAS', 'XMCU', 'XMCD', 'XMDN', 'XMDD', 'XMSN', 'XMNT', 'XMAG', 'XMAN', 'XMGC', 'XMFG', 'XMKR', 'XMKN', 'XMAU', 'XMAD', 'XMOU', 'XMOA', 'XMOV', 'XMOB', 'XMOZ'} - vistos)) or 'nenhum'))
ruins = [e for e in errs if 'ERR_TUNNEL' not in e and 'favicon' not in e]
print('\n'.join(ruins) or 'sem erros de página')
if ruins: fails.append('a varredura não conseguiu passar por tudo')
print(('\n%d falha(s)' % len(fails)) if fails else '\ntudo certo')
