# Cuidado: o Pix que se repete, a pergunta, "Conta pro Dito", Meu cuidado e a hora da vontade.
# O que a pessoa conta fica só no aparelho (trancado) e nada disso vai pro servidor, pro aviso nem pra conversa.
# Os nomes são inventados. Roda depois de ./test/run.sh.
import json, os, datetime, hashlib, subprocess
from zoneinfo import ZoneInfo
from playwright.sync_api import sync_playwright
B = 'http://127.0.0.1:8787'; M = 'http://127.0.0.1:8790'
OUT = '/tmp/ui_cuidado'; os.makedirs(OUT, exist_ok=True)
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
AQUI = os.path.dirname(os.path.abspath(__file__))
FECHA = open(AQUI + '/ui.py').read().split('FECHA = """')[1].split('"""')[0]
errs, fails = [], []
def ok(c, m):
    print(('  ok  ' if c else '  FAIL') + ' ' + m)
    if not c: fails.append(m)
hoje = datetime.datetime.now(ZoneInfo('America/Sao_Paulo')).date()
iso = lambda n: (hoje + datetime.timedelta(days=n)).isoformat()
n = 0
def shot(p, nome):
    global n; n += 1; p.screenshot(path=f'{OUT}/{n:02d}-{nome}.png')
MOTIVO = 'Quero acordar bem no domingo <b>de verdade</b>'

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, user_agent=UA, is_mobile=True, has_touch=True, locale='pt-BR', timezone_id='America/Sao_Paulo')
    ctx.add_init_script(FECHA); ctx.add_init_script("try{localStorage.setItem('gestor-cofre-depois','9999999999999')}catch(e){}")
    page = ctx.new_page(); saiu = []
    page.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    page.on('console', lambda m: m.type == 'error' and 'status of 4' not in m.text and 'fonts.g' not in m.text and 'ERR_' not in m.text and errs.append('console: ' + m.text))
    page.on('request', lambda q: q.method in ('PUT', 'PATCH', 'POST') and '/api/' in q.url and saiu.append(q.post_data or ''))
    mock = lambda q: page.request.get(M + q)
    def pix(id, nome, v, d, **o): page.request.post(M + '/_add', data=json.dumps({'id': id, 'accountId': 'acc-bank', 'type': 'DEBIT', 'amount': v, 'description': 'Transferência enviada', 'paymentData': {'receiver': {'name': nome}}, 'date': iso(d) + 'T15:00:00.000Z', 'category': 'Transfers', **o}))
    page.goto(B + '/?convite=k7q2mz'); page.wait_for_timeout(1500); page.click('#gwGo'); page.wait_for_timeout(300); page.click('#gwNewB'); page.wait_for_timeout(3500)
    tok = page.evaluate("localStorage.getItem('gestor-token')")
    api = lambda path, metodo, corpo=None: page.evaluate("""([tok,path,m,d])=>fetch('/api/'+path,{method:m,headers:{authorization:'Bearer '+tok,'content-type':'application/json'},body:d==null?undefined:JSON.stringify(d)}).then(r=>r.json())""", [tok, path, metodo, corpo])
    PERFIL = {'v': 1, 'tipo': 'recomeco', 'tracos': [], 'tom': 'pistola', 'nome': 'Ana', 'nasc': '1994-05-10', 'renda': 3500, 'varia': False, 'sobra': 600,
              'respostas': {'hoje': 'vermelho', 'pega': ['dividas'], 'motivo': ['dividas'], 'entra': ['salario'], 'renda': 3500, 'sobra': 600}, 'at': 1766000000000}
    api('state', 'PUT', {'data': {'perfil': PERFIL}})
    api('doc/debts/c1', 'PUT', {'data': {'name': 'Rogério Inventado', 'total': 6500, 'paid': 0, 'status': 'aberta', 'familia': 'pessoa', 'nivel': 3, 'priority': 1, 'createdAt': 1766000000001}})
    abre = lambda ms=9000: (page.reload(), page.wait_for_timeout(ms))
    txt = lambda s='#sheetBody': page.inner_text(s).replace('\u00a0', ' ')
    acha = lambda: page.evaluate("GWdev.cuidado.acha().map(x=>x.k)")
    local = lambda: page.evaluate("GWdev.cuidado.local()")
    servidor = lambda: api('data', 'GET')
    relogio = lambda m: any(x in txt() for x in (f'{m}:00', f'{m - 1}:5'))

    print('— o código de quem recebe é igual aqui e no servidor')
    AM = ['Transferência enviada|Bruno Exemplo de Tal', 'PIX TRANSF BRUNO EXEMPLO DE TAL 12/12', 'Transferência enviada pelo Pix - Bruno Exemplo de Tal - •••.123.456-•• - BCO TESTE (0001) Agência: 1', 'Pix recebido|BRUNO EXEMPLO DE TAL', 'IFD*PIZZARIA', 'Pix enviado', '', '99POP', 'José Ñandú & Cia. Ltda']
    web = page.evaluate("l=>l.map(x=>GWdev.cuidado.chave(x))", AM)
    srv = json.loads(subprocess.run(['node', '--input-type=module', '-e', "import {chavePix} from './src/alerts.js';console.log(JSON.stringify(JSON.parse(process.argv[1]).map(chavePix)))", json.dumps(AM)], cwd=AQUI + '/..', capture_output=True, text=True).stdout)
    ok(web == srv, 'as duas contas dão igual: ' + str(web)); ok(web[0] == web[1] == web[2] == web[3] == 'BRUNO EXEMPLO DE TAL', 'os jeitos de o banco escrever o mesmo nome viram um só')
    SH = ['', 'abc', 'ação ' * 40, 'x' * 55, 'x' * 56, 'x' * 64, 'x' * 119, '🙂 fim']
    ok(page.evaluate("l=>l.map(x=>GWdev.cuidado.sha(x))", SH) == [hashlib.sha256(x.encode()).hexdigest() for x in SH], 'sha-256 confere')

    print('— o que vira pergunta e o que não vira')
    for i, (d, v) in enumerate([(-26, 380), (-21, 440), (-15, 520), (-9, 380), (-4, 380)]): pix(f't-r{i}', 'BRUNO EXEMPLO DE TAL', v, d)
    for i, d in enumerate([-20, -12]): pix(f't-duas{i}', 'DUAS VEZES SO', 900, d)
    for i, d in enumerate([-20, -20, -20]): pix(f't-mesmo{i}', 'MESMO DIA', 400, d)
    for i, d in enumerate([-20, -12, -3]): pix(f't-troco{i}', 'TROCO POUCO', 11 + i, d)
    for i, d in enumerate([-22, -13, -5]): pix(f't-div{i}', 'ROGERIO INVENTADO', 400, d)
    for i, d in enumerate([-23, -14, -6]): pix(f't-alug{i}', 'CONDOMINIO JARDIM', 380, d)
    for i, d in enumerate([-24, -11, -2]): pix(f't-carla{i}', 'CARLA MODELO', 50, d)
    for i, d in enumerate([-25, -16, -7]): pix(f't-eu{i}', 'ANA PROPRIA CONTA', 350, d)
    for i, d in enumerate([-24, -14, -4]): page.request.post(M + '/_add', data=json.dumps({'id': f't-cc{i}', 'accountId': 'acc-cc', 'type': 'DEBIT', 'amount': 300, 'description': 'LOJA NO CARTAO', 'date': iso(d) + 'T15:00:00.000Z', 'category': 'Shopping'}))
    mock('/_set?saldo=812&fatura=9')
    api('bank/config', 'POST', {'clientId': 'client-abc-123', 'clientSecret': 'segredo-bom-123', 'itemId': 'item-123'})
    abre(); a = acha(); print('  ', a)
    ok(a[0] == 'BRUNO EXEMPLO DE TAL', 'quem mais recebe vem primeiro')
    ok('ANA PROPRIA CONTA' in a and 'CARLA MODELO' in a, 'valor igual três vezes também conta, mesmo menor')
    ok(not [x for x in a if x in ('DUAS VEZES SO', 'MESMO DIA', 'TROCO POUCO', 'ROGERIO INVENTADO', 'CONDOMINIO JARDIM', 'LOJA NO CARTAO')], 'duas vezes, tudo no mesmo dia, troco, dívida cadastrada, conta da casa e cartão ficam de fora')

    print('— o cartão no Início')
    c = txt('#vCui'); print('  ', c.replace('\n', ' · ')); page.evaluate("document.querySelector('#vCui').scrollIntoView({block:'center'})"); page.wait_for_timeout(300); shot(page, 'cartao')
    ok('Posso te perguntar uma coisa?' in c and not any(x in c.lower() for x in ('bruno', 'r$', 'vício', 'droga', 'ilícit')), 'pergunta sem nome, sem valor e sem acusar')
    ok(page.locator('#vCui .vped').count() == 1 and page.locator('#vCui .vfaixa').count() == 1, 'uma pergunta por vez')
    page.click('[data-cdx]'); page.wait_for_timeout(700); ok(page.inner_text('#vCui') == '', 'agora não: some'); abre(); ok(page.inner_text('#vCui') == '', 'e não aparece outra na mesma semana')
    page.evaluate("GWdev.cuidado.poeLocal({ult:0})"); page.evaluate("GWdev.cuidado.desenha()"); ok(page.evaluate("GWdev.cuidado.pergunta().k") != 'BRUNO EXEMPLO DE TAL', 'passada a semana, pergunta de outra pessoa; a primeira espera 14 dias')

    print('— as respostas')
    page.evaluate("GWdev.cuidado.poeLocal({ult:0,perg:{}})")
    page.evaluate("GWdev.cuidado.pg.cdPix('ANA PROPRIA CONTA')"); page.wait_for_timeout(900); shot(page, 'pergunta')
    ok('Ana Propria Conta' in txt() and 'R$ 1.050' in txt() and 'Prefiro não dizer' in txt(), 'dentro do app, mostra quem é e quanto foi')
    g0 = page.evaluate("GWdev.S.tx.concat(GWdev.S.txPrev).filter(t=>t.type==='OUTFLOW'&&/PROPRIA/.test(t.description)).length"); page.click('[data-cdr=eu]'); page.wait_for_timeout(1500)
    ok(g0 == 3 and page.evaluate("GWdev.S.tx.concat(GWdev.S.txPrev).filter(t=>t.type==='OUTFLOW'&&/PROPRIA/.test(t.description)).length") == 0, 'eu mesmo, em outra conta: para de contar como gasto')
    page.evaluate("GWdev.cuidado.pg.cdPix('CARLA MODELO')"); page.wait_for_timeout(900); page.click('[data-cdr=nd]'); page.wait_for_timeout(1200); ok('CARLA MODELO' not in [page.evaluate("(GWdev.cuidado.poeLocal({ult:0}),(GWdev.cuidado.pergunta()||{}).k)")] and local()['quem']['CARLA MODELO']['r'] == 'nd', 'prefiro não dizer: não pergunta mais')
    abre(); ok(page.evaluate("GWdev.cuidado.acha().map(x=>x.k)").count('ANA PROPRIA CONTA') == 0, 'as respostas ficam guardadas')

    print('— um hábito que eu quero mudar')
    page.evaluate("GWdev.cuidado.poeLocal({ult:0})"); page.evaluate("GWdev.cuidado.desenha()"); page.wait_for_timeout(300); page.click('[data-cdq]'); page.wait_for_timeout(900)
    saiu.clear(); page.click('[data-cdr=habito]'); page.wait_for_timeout(900); shot(page, 'conta'); ok('Fica só neste aparelho' in txt(), 'diz onde fica guardado')
    page.click('[data-cdt=droga]'); page.wait_for_timeout(900); ok('R$ 2.100' in txt() and '5 vezes' in txt(), 'mostra quanto foi em 30 dias')
    page.click('[data-cdm=parar]'); page.wait_for_timeout(400); ok('não pare de uma vez por conta própria' in txt(), 'avisa do risco de parar de uma vez'); shot(page, 'meta')
    page.click('[data-cdok=meta]'); page.wait_for_timeout(900); page.fill('#cdPq', MOTIVO); page.fill('#cdCn', 'Duda'); page.fill('#cdCt', '1234'); page.click('[data-cdok=hora]'); page.wait_for_timeout(400); ok('DDD' in page.inner_text('#cdErr'), 'telefone pela metade é avisado')
    page.fill('#cdCt', '(11) 91234-5678'); page.click('[data-cdok=hora]'); page.wait_for_timeout(2600); shot(page, 'meu-cuidado')
    t = txt(); ok('dias inteiros sem' in t and '\n3\n' in '\n' + t and 'Tô com vontade agora' in t and 'Ligar pra Duda' in t, 'cai no Meu cuidado, com os dias e o contato')
    ok('O que volta pra você' in t and 'R$ 2.' in t, 'mostra o que volta por mês')
    ok(page.evaluate("VIO.P.stack.map(x=>x.key)") == [] and page.evaluate("VIO.P.key") == 'cuid', 'voltar não cai num formulário salvo')
    ok('Guardado. Tô com você nessa' in page.inner_text('body') and 'porra' not in t.lower(), 'sem tom pistola aqui, mesmo pra quem escolheu')

    print('— o que saiu do aparelho')
    st = servidor(); cu = st['state']['cuidado']; tudo = json.dumps(st, ensure_ascii=False) + ' '.join(saiu)
    ok(cu['m'] == 'parar' and len(cu['h']) == 1 and cu['nome'] == 'Cuidado' and st['state']['budgets']['cuid'] == 0, 'nos dados da conta: meta e um código')
    ok(cu['h'][0] == hashlib.sha256((cu['s'] + ':BRUNO EXEMPLO DE TAL').encode()).hexdigest(), 'o código é o do nome, com sal')
    ok(not [x for x in ('droga', 'acordar bem', 'Duda', '91234', 'BRUNO', 'Bruno') if x in tudo], 'nem o que é, nem o motivo, nem o contato, nem o nome')
    bruto = page.evaluate("""async()=>{const db=await new Promise((ok,no)=>{const r=indexedDB.open('desatou-cuidado');r.onsuccess=()=>ok(r.result);r.onerror=no});const g=(m)=>new Promise(ok=>{const q=db.transaction('c').objectStore('c')[m]();q.onsuccess=()=>ok(q.result)});
      const ks=await g('getAllKeys'),vs=await g('getAll');db.close();let sai='nao';for(const v of vs)if(v instanceof CryptoKey)try{await crypto.subtle.exportKey('raw',v);sai='sim'}catch(e){}
      return {ks,claro:vs.filter(v=>!(v instanceof CryptoKey)).map(v=>new TextDecoder('latin1').decode(v.ct)).join('|'),sai,ls:JSON.stringify({...localStorage})}}""")
    ok('droga' not in bruto['claro'] and 'domingo' not in bruto['claro'] and bruto['sai'] == 'nao' and len(bruto['ks']) == 2, 'no aparelho, fica trancado com uma chave que não dá pra exportar')
    ok(not [x for x in ('acordar bem', '91234') if x in bruto['ls']], 'nada disso no localStorage')

    print('— o resto do app')
    ok(page.evaluate("GWdev.gasto.spent().cuid") > 0 and page.evaluate("GWdev.S.tx.concat(GWdev.S.txPrev).filter(t=>/BRUNO/i.test(t.description)).every(t=>VIO.gastoTipo(t)==='cuid')"), 'essas saídas viram a categoria Cuidado')
    s = page.evaluate("(async()=>{const r=await GWdev.cuidado.ler().execute({inicio:'%s',fim:'%s'});return JSON.stringify([GWdev.cuidado.resumo(),r.itens])})()" % (iso(-6), iso(0)))
    ok('BRUNO' not in s.upper() and 'gasto em cuidado' in s and '"parar"' in s and 'droga' not in s, 'a conversa sabe da meta e dos dias, sem o nome e sem o que é')
    page.evaluate("VIO.PG.teto()"); page.wait_for_timeout(900); t = txt(); ok('Cuidado' in t and 'no mês' in t and 'de R$ 1.000' not in t, 'no teto do mês aparece sem limite inventado')
    page.evaluate("closeSheet()"); page.wait_for_timeout(500); ok('Meu cuidado' in txt('#vCuiL'), 'atalho no Início'); page.evaluate("document.querySelector('#vCuiL').scrollIntoView({block:'center'})"); page.wait_for_timeout(300); shot(page, 'atalho')

    print('— chega um Pix novo')
    pix('t-novo-1', 'BRUNO EXEMPLO DE TAL', 450, 0); abre(); c = txt('#vCui'); print('  ', c.replace('\n', ' · ')); ok('O Dito deixou um recado' in c and '450' not in c and 'Bruno' not in c, 'no Início, neutro')
    av = [a for a in servidor()['cols'].get('alerts', []) if a['id'] == 't-novo-1']; ok(len(av) == 1 and av[0]['cat'] == 'cuid' and not av[0].get('desc') and not av[0].get('amount') and '450' not in json.dumps(av), 'o aviso guardado também: ' + (av[0]['title'] if av else 'nenhum'))
    page.evaluate("document.querySelector('[data-vavisos]').click()"); page.wait_for_timeout(900); shot(page, 'avisos'); ok('Bruno' not in txt().split('O Dito deixou um recado')[1].split('Ok')[0] and page.locator('#vAvisos [data-cdnovo="t-novo-1"]').count() == 1, 'na lista de avisos, com o caminho pra página')
    page.click('#vAvisos [data-cdnovo="t-novo-1"]'); page.wait_for_timeout(900); shot(page, 'uma-vez'); ok('R$ 450' in txt() and 'Foi outra coisa' in txt(), 'lá dentro, pergunta se foi isso')
    page.click('[data-cdfoi]'); page.wait_for_timeout(900); shot(page, 'foi-isso'); t = txt(); ok('Valeu por me contar' in t and 'não apaga os outros' in t and 'Falar com alguém' in t, 'acolhe e oferece um caminho')
    page.click('[data-cdvolta]'); page.wait_for_timeout(900); ok('Hoje teve.' in txt(), 'o placar conta sem zerar os outros dias'); shot(page, 'hoje-teve')
    page.click('[data-cdnovo="t-novo-1"]'); page.wait_for_timeout(800); page.click('[data-cdnao]'); page.wait_for_timeout(1600); ok('Hoje teve.' not in txt() and page.evaluate("VIO.gastoTipo(GWdev.S.tx.find(t=>t.transaction_id==='t-novo-1'))") == 'livre', 'foi outra coisa: sai da conta')
    page.click('[data-cdmais]'); page.wait_for_timeout(800); page.click('[data-cdd=ontem]'); page.wait_for_timeout(300); page.fill('#cdVal', '80'); shot(page, 'fora-do-banco'); saiu.clear(); page.click('[data-cdok=mais]'); page.wait_for_timeout(1000)
    ok('Primeiro dia.' in txt() and 'Anotado por você' in txt() and not [x for x in saiu if '80' in x and 'fora' in x], 'dinheiro vivo dá pra anotar, só neste aparelho')
    ok('dias_' not in page.evaluate("JSON.stringify(GWdev.cuidado.resumo())"), 'com algo anotado aqui, a contagem de dias não vai pra conversa')

    print('— a hora da vontade')
    page.evaluate("window.TELA=[];Object.defineProperty(navigator,'wakeLock',{configurable:true,value:{request:async()=>{TELA.push('acesa');return {addEventListener(){},release:async()=>{TELA.push('solta')}}}}})")
    page.click('[data-cdv]'); page.wait_for_timeout(900); shot(page, 'vontade'); t = txt(); ok('Puxa o ar' in t and relogio(10) and MOTIVO in t, 'mostra a respiração, o tempo e as palavras dela (o texto entra como texto)')
    ok('132' in t and '188' in t, 'com o 132 e o 188 a um toque'); ok(page.get_attribute('.cd-ct a', 'href') == 'tel:+5511912345678', 'liga pra quem ela escolheu')
    page.evaluate("GWdev.cuidado.VT.ini-=600000"); page.wait_for_timeout(700); ok('Você chegou até aqui' in txt() and '0:00' in txt(), 'quando o tempo acaba, pergunta como tá'); shot(page, 'vontade-fim')
    page.click('[data-cdfim=mais]'); page.wait_for_timeout(700); ok('Mais 5 minutos' in txt() and relogio(5), 'ainda não: mais 5 minutos')
    page.click('[data-cdfim=passou]'); page.wait_for_timeout(900); shot(page, 'passou'); ok('Passou.' in txt() and 'Essa foi sua' in txt(), 'passou')
    tl = page.evaluate("TELA"); ok(tl[:1] == ['acesa'] and tl[-1:] == ['solta'], 'a tela fica acesa enquanto a pessoa espera, e depois solta: ' + ' '.join(tl))
    page.click('[data-cdvolta]'); page.wait_for_timeout(800); page.click('[data-cdv]'); page.wait_for_timeout(600); page.click('[data-cdfim=foi]'); page.wait_for_timeout(900); shot(page, 'acabei'); ok('Valeu por me contar' in txt() and 'Pôr um freio no Pix' in txt(), 'acabei gastando: sem bronca, com o próximo passo')
    ok([x['r'] for x in local()['vont']] == ['passou', 'foi'] and 'vont' not in json.dumps(servidor()), 'o registro fica no aparelho')

    print('— ajuda de verdade')
    page.click('[data-cdajuda]'); page.wait_for_timeout(900); shot(page, 'ajuda'); t = txt(); hr = page.evaluate("[...document.querySelectorAll('#sheetBody a')].map(a=>a.getAttribute('href'))")
    ok(all(x in t for x in ('CAPS AD mais perto', 'Narcóticos Anônimos · 132', 'CVV · 188', 'SAMU · 192', 'não é tratamento')) and 'tel:132' in hr and 'tel:188' in hr and 'tel:192' in hr, 'CAPS AD, 132, 188 e 192, e diz que não é tratamento')
    ok(all(h.startswith(('tel:', 'https://')) for h in hr) and page.evaluate("[...document.querySelectorAll('#sheetBody a[target=_blank]')].every(a=>/noopener/.test(a.rel)&&/noreferrer/.test(a.rel))"), 'os links não dizem de onde a pessoa veio')
    for tp, tem, nao in [('bebida', ['Alcoólicos Anônimos', 'bebe todo dia'], ['Narcóticos']), ('apostas', ['SUS por vídeo', 'Jogadores Anônimos'], ['Alcoólicos', 'bebe todo dia']), ('cigarro', ['Posto de saúde'], ['CAPS', 'Jogadores']), ('nd', ['CAPS AD', 'Narcóticos', 'Alcoólicos', 'Jogadores'], []), ('compras', ['CAPS mais perto'], ['CAPS AD', 'Narcóticos'])]:
        page.evaluate("t=>{GWdev.cuidado.poeLocal({tipo:t});GWdev.cuidado.pg.cdAjuda()}", tp); page.wait_for_timeout(500); t = txt(); ok(all(x in t for x in tem) and not any(x in t for x in nao), 'ajuda certa pra: ' + tp)

    print('— mudar a meta e quem recebe')
    page.evaluate("closeSheet()"); page.evaluate("GWdev.cuidado.poeLocal({tipo:'droga'})"); page.wait_for_timeout(300); page.evaluate("GWdev.cuidado.abre()"); page.wait_for_timeout(700)
    page.click('[data-cded=meta]'); page.wait_for_timeout(800); page.click('[data-cdm=diminuir]'); page.wait_for_timeout(300); page.click('[data-cdok=meta]'); page.wait_for_timeout(300); ok('Diz quanto' in page.inner_text('#cdErr'), 'diminuir pede o limite')
    page.fill('#cdLim', '1.500'); page.click('[data-cdok=meta]'); page.wait_for_timeout(1500); t = txt(); shot(page, 'diminuir'); ok('de R$ 1.500' in t and servidor()['state']['budgets']['cuid'] == 1500, 'limite por mês, com quanto ainda cabe')
    page.click('[data-cded=onde]'); page.wait_for_timeout(900); shot(page, 'quem-recebe'); ok('Bruno Exemplo de Tal' in txt() and 'Marcar mais alguém' in txt(), 'mostra quem está marcado')
    page.fill('#cdBusca', 'duas'); page.wait_for_timeout(300); page.click('[data-cdp="DUAS VEZES SO"]'); page.click('[data-cdok=onde]'); page.wait_for_timeout(1500); ok(len(servidor()['state']['cuidado']['h']) == 2, 'marca mais alguém')
    page.click('[data-cded=onde]'); page.wait_for_timeout(900); page.click('[data-cdtira="DUAS VEZES SO"]'); page.wait_for_timeout(1500); ok(len(servidor()['state']['cuidado']['h']) == 1, 'e tira')
    page.click('[data-vback]'); page.wait_for_timeout(700); page.click('[data-cded=hora]'); page.wait_for_timeout(800); ok(page.input_value('#cdPq') == MOTIVO, 'o que contou continua lá'); page.click('[data-cdedt]'); page.wait_for_timeout(700); page.click('[data-cdt=bebida]'); page.wait_for_timeout(900); ok(local()['tipo'] == 'bebida' and page.input_value('#cdPq') == MOTIVO, 'dá pra trocar o que é')

    print('— categoria trocada na mão')
    page.evaluate("closeSheet()"); page.evaluate("GWdev.gasto.cat('t-duas1')"); page.wait_for_timeout(800)
    if not page.is_checked('#gtSempre'): page.click('#gtSempre')
    page.click('[data-gtpick=cuid]'); page.wait_for_timeout(1500); st = servidor()['state']; ok(len(st['cuidado']['h']) == 2 and 'DUAS' not in json.dumps(st), 'pôr em Cuidado pela categoria guarda o código, não o nome')
    page.evaluate("GWdev.gasto.cat('t-duas1')"); page.wait_for_timeout(800)
    if not page.is_checked('#gtSempre'): page.click('#gtSempre')
    page.click('[data-gtpick=lazer]'); page.wait_for_timeout(1500); ok(len(servidor()['state']['cuidado']['h']) == 1, 'e trocar de volta tira do cuidado')

    print('— apagar tudo')
    page.evaluate("closeSheet()"); page.wait_for_timeout(300); page.evaluate("GWdev.cuidado.abre()"); page.wait_for_timeout(800); page.click('[data-cdapaga]'); page.wait_for_timeout(300); ok('Toque de novo' in page.inner_text('[data-cdapaga]'), 'pede pra confirmar'); page.click('[data-cdapaga]'); page.wait_for_timeout(2200)
    st = servidor(); ok(not st['state'].get('cuidado') and not [a for a in st['cols'].get('alerts', []) if a.get('cat') == 'cuid'], 'some dos dados da conta e dos avisos')
    L = local(); ok(L['pq'] == '' and L['tipo'] == '' and L['ct'] == '' and L['fora'] == [] and L['vont'] == [] and all(x['r'] == 'nd' for x in L['quem'].values()), 'some do aparelho; fica só o "não pergunte de novo"')
    abre(); page.evaluate("GWdev.cuidado.poeLocal({ult:0})"); ok(page.evaluate("(GWdev.cuidado.pergunta()||{}).k") != 'BRUNO EXEMPLO DE TAL' and page.inner_text('#vCuiL') == '', 'e não volta a perguntar dessa pessoa')

    print('— sem banco no caminho, pelo menu')
    page.click('[data-vprofile] >> visible=true'); page.wait_for_timeout(800); ok('Conta pro Dito' in txt(), 'no perfil: Conta pro Dito'); page.click('#mwCuid'); page.wait_for_timeout(800); page.click('[data-cdt=cigarro]'); page.wait_for_timeout(700); page.click('[data-cdm=olhar]'); page.wait_for_timeout(300); page.click('[data-cdok=meta]'); page.wait_for_timeout(900); shot(page, 'por-onde'); ok('Por onde esse dinheiro sai?' in txt() and 'Não passa pelo banco' in txt(), 'pergunta por onde sai')
    page.click('[data-cdok=onde]'); page.wait_for_timeout(800); page.click('[data-cdok=pula]'); page.wait_for_timeout(2000); t = txt(); shot(page, 'comecou'); ok('Ninguém marcado' in t and 'Só acompanhar' in t and page.evaluate("VIO.P.stack.map(x=>x.key)") == ['perfil-menu'], 'dá pra começar sem marcar ninguém, e voltar cai no perfil')
    ok(not page.evaluate("[...document.querySelectorAll('body *')].some(e=>/semana firme/i.test(e.textContent)&&e.offsetParent)") and page.evaluate("GWdev.cuidado.trof().every(x=>x===null)") , 'sem ninguém marcado, não ganha troféu de graça')
    page.click('[data-cdv]'); page.wait_for_timeout(600); ok('uns 5 minutos' in txt() and relogio(5), 'pro cigarro, 5 minutos')

    print('— quem já usava o jeito antigo')
    api('state', 'PATCH', {'patch': {'cuidado': {'nome': 'Fulano', 'busca': 'bruno', 'desc': 'pix pro Fulano'}, 'budgets': {'comida': 1200, 'transporte': 800, 'cuid': 1000}}}); abre()
    ok(page.evaluate("GWdev.S.tx.concat(GWdev.S.txPrev).filter(t=>/BRUNO/i.test(t.description)).every(t=>VIO.gastoTipo(t)==='cuid')"), 'continua contando pela palavra')
    page.evaluate("GWdev.cuidado.abre()"); page.wait_for_timeout(800); t = txt(); shot(page, 'antigo'); ok('de R$ 1.000' in t and 'Tô com vontade agora' in t, 'ganha a página nova com o limite que já tinha')
    page.click('[data-cded=onde]'); page.wait_for_timeout(800); ok('“bruno”' in txt(), 'mostra a palavra que está guardada'); page.click('[data-cdlegado]'); page.wait_for_timeout(1800); cu = servidor()['state']['cuidado']; ok('busca' not in cu and len(cu['h']) == 1 and 'bruno' not in json.dumps(cu).lower(), 'esconder troca a palavra pelo código')

    print('— combinado do primeiro acesso que ficou no ar')
    PERFIL['respostas'].update({'pega': ['apostas'], 'cuidado': 'teto'}); api('state', 'PUT', {'data': {'perfil': PERFIL}}); page.evaluate("GWdev.cuidado.poeLocal({obn:0,ob:0})"); page.wait_for_timeout(500); abre(); ok('Ficou um combinado nosso' in txt('#vCui'), 'quem pediu ajuda no primeiro acesso recebe o convite')
    page.click('[data-cdob]'); page.wait_for_timeout(800); ok(page.locator('.cd-tipo.on[data-cdt=apostas]').count() == 1, 'já vem com o que ela contou'); page.click('[data-cdt=apostas]'); page.wait_for_timeout(700); ok(page.locator('#cdLim').count() == 1, 'e com a meta que escolheu')

    print('— telas pequenas e movimento reduzido')
    page.set_viewport_size({'width': 320, 'height': 640}); page.evaluate("GWdev.cuidado.poeLocal({tipo:'nd',pq:'Uma-palavra-muito-comprida-sem-espaço-nenhum-pra-ver-se-quebra-a-linha-direito',cn:'Maria Aparecida dos Santos',ct:'11912345678'})")
    api('state', 'PATCH', {'patch': {'cuidado': cu}}); abre()
    for k, js in [('meu-cuidado', "GWdev.cuidado.abre()"), ('pergunta', "GWdev.cuidado.pg.cdPix('ROGERIO INVENTADO')"), ('conta', "GWdev.cuidado.pg.cdConta()"), ('meta', "GWdev.cuidado.pg.cdMeta()"), ('onde', "GWdev.cuidado.pg.cdOnde()"), ('hora', "GWdev.cuidado.pg.cdHora()"), ('vontade', "GWdev.cuidado.pg.cdVontade()"), ('ajuda', "GWdev.cuidado.pg.cdAjuda()"), ('freio', "GWdev.cuidado.pg.cdFreio()"), ('fora', "GWdev.cuidado.pg.cdMais()")]:
        page.evaluate(js); page.wait_for_timeout(700); shot(page, '320-' + k); ok(page.evaluate("document.getElementById('sheet').scrollWidth<=document.getElementById('sheet').clientWidth+1"), 'cabe em 320 px: ' + k)
    page.emulate_media(reduced_motion='reduce'); page.evaluate("closeSheet()"); page.evaluate("GWdev.cuidado.pg.cdVontade()"); page.wait_for_timeout(1200); ok('Puxa o ar em 4, solta em 6' in txt(), 'com movimento reduzido, a respiração vira instrução parada')
    page.emulate_media(reduced_motion='no-preference')

    print('— sair da conta')
    page.evaluate("closeSheet()"); page.evaluate("claude.web.logout()"); page.wait_for_timeout(3500)
    ok('desatou-cuidado' not in page.evaluate("indexedDB.databases().then(l=>l.map(x=>x.name))"), 'o que ela contou some do aparelho junto')
    print('erros:', errs or 'nenhum'); br.close()
print('\n' + (f'{len(fails)} falhas: ' + '; '.join(fails) if fails or errs else 'tudo certo'))
raise SystemExit(1 if fails or errs else 0)
