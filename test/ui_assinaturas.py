# Assinaturas em Movimentações: as duas abas, a etiqueta na lista, o total por mês e por ano, o diagnóstico de cada uma (uso, preço que
# subiu, outra do mesmo tipo, uma vez por ano), cortar, cancelar e cobrar de novo, a revisão de 3 em 3 meses, "É uma assinatura" numa saída
# que o app não pegou, valores escondidos, letra grande e o servidor que não guarda.
import datetime, json, os, re, time, urllib.request
from playwright.sync_api import sync_playwright
B = 'http://127.0.0.1:8787'; M = 'http://127.0.0.1:8790'
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
FECHA = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ui.py')).read().split('FECHA = """')[1].split('"""')[0]
errs = []; n = [0]; ok = [0]; falhas = []
def check(c, msg):
    if c: ok[0] += 1
    else: falhas.append(msg); print('  FALHOU', msg)
def mock(q): return json.loads(urllib.request.urlopen(M + q).read())
hoje = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=-3))).date()
def dia(k): return (hoje - datetime.timedelta(days=k)).isoformat()
def tx(id, valor, desc, k, cat='Digital services', conta='acc-cc'):
    t = {'id': id, 'accountId': conta, 'type': 'DEBIT', 'amount': valor, 'description': desc, 'date': dia(k) + 'T15:20:00.000Z', 'category': cat}
    urllib.request.urlopen(urllib.request.Request(M + '/_add', method='POST', headers={'content-type': 'application/json'}, data=json.dumps(t).encode())).read()
def until(p, js, timeout=15000):
    t0 = time.time()
    while time.time() - t0 < timeout / 1000:
        if p.evaluate(js): return True
        p.wait_for_timeout(200)
    raise AssertionError('esperei demais: ' + js)
def shot(p, nome): n[0] += 1; p.screenshot(path=f'/tmp/ui/as-{n[0]:02d}-{nome}.png')
def T(p, sel='#sheetBody'): return p.evaluate(f"(document.querySelector({json.dumps(sel)})||{{}}).innerText||''").replace('\xa0', ' ').replace('\n,', ',')
def fecha(p): p.evaluate("document.querySelector('#scrim').click()"); p.wait_for_timeout(700)
def toca(p, sel, ms=900): p.click('#sheetBody ' + sel); p.wait_for_timeout(ms)
def state(p, patch):
    r = p.evaluate("p=>fetch('/api/state',{method:'PATCH',headers:{authorization:'Bearer '+claude.web.token(),'content-type':'application/json'},body:JSON.stringify({patch:p})}).then(r=>r.status)", patch)
    assert r == 200, r
S = lambda p, j: p.evaluate('GWdev.S.' + j)
ID = lambda p, nome: p.evaluate("n=>(ASSIN.todas().find(x=>x.nome===n)||{}).id", nome)
brl = lambda v: 'R$ ' + f'{v:,.2f}'.replace(',', 'x').replace('.', ',').replace('x', '.')

os.makedirs('/tmp/ui', exist_ok=True)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, user_agent=UA, is_mobile=True, has_touch=True, locale='pt-BR', timezone_id='America/Sao_Paulo')
    ctx.add_init_script(FECHA); ctx.add_init_script("try{localStorage.setItem('gestor-cofre-depois','9999999999999');localStorage.setItem('fin-ob-later',String(Date.now()))}catch(e){}")
    ctx.add_init_script("document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='#cqPop,#cqv,#t3{display:none!important}';document.head.appendChild(s)})")
    p = ctx.new_page(); p.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    p.on('console', lambda m: m.type == 'error' and 'Failed to load resource' not in m.text and errs.append('console: ' + m.text))
    mock('/_set?velho=0&assin=1&saldo=9000')
    for i, (k, v) in enumerate([(100, 33.9), (70, 33.9), (40, 43.9), (9, 43.9)]): tx(f'as-disney-{i}', v, 'DISNEY PLUS', k, 'Video streaming')
    tx('as-prime', 166.8, 'AMAZON PRIME BR', 12, 'Digital services'); tx('as-corpo', 89, 'ESTUDIO CORPO LEVE', 0, 'Services')
    for i, k in enumerate((5, 36)): tx(f'as-uber-{i}', 23.5, 'UBER *TRIP', k, 'Taxi and ride-hailing')
    p.goto(B + '/?convite=k7q2mz'); p.wait_for_timeout(1500)
    if p.is_visible('#gwGo'): p.click('#gwGo'); p.wait_for_timeout(300)
    p.click('#gwNewB'); p.wait_for_timeout(3500)
    r = p.evaluate("fetch('/api/bank/config',{method:'POST',headers:{authorization:'Bearer '+claude.web.token(),'content-type':'application/json'},body:JSON.stringify({clientId:'client-abc-123',clientSecret:'segredo-bom-123',itemId:'item-123'})}).then(r=>r.status)"); assert r == 200, r
    state(p, {'perfil': {'v': 1, 'nome': 'Ana', 'tom': 'lata', 'renda': 4000, 'sobra': 300, 'respostas': {'renda': 4000}, 'at': 1}})
    p.reload(); p.wait_for_timeout(4500); until(p, "GWdev.S.bank.status==='ok'&&GWdev.S.histOk===true", 25000); p.wait_for_timeout(900)

    # ---------- o que a caça acha ----------
    L = {x['nome']: x for x in p.evaluate("ASSIN.todas().map(x=>({nome:x.nome,tipo:x.tipo,v:x.v,va:x.va,e:x.e,n:x.n,mudou:x.mudou,provavel:x.provavel}))")}
    check(set(L) == {'Netflix', 'Spotify', 'Smart Fit', 'Disney+', 'Amazon Prime'}, 'acha as cinco, com o nome do serviço: ' + str(sorted(L)))
    check(L['Disney+']['mudou'] and L['Disney+']['mudou']['de'] == 33.9 and L['Disney+']['v'] == 43.9 and L['Disney+']['n'] == 4, 'o preço que mudou emenda na mesma série')
    check(L['Netflix']['tipo'] == 'video' and L['Spotify']['tipo'] == 'musica' and L['Smart Fit']['tipo'] == 'academia', 'cada uma no seu tipo')
    soma = round(sum(x['v'] for x in L.values()), 2)

    # ---------- Movimentações: duas abas ----------
    p.evaluate("GWdev.PG.historico()"); p.wait_for_timeout(900); shot(p, 'extrato'); t = T(p)
    check('Extrato' in t and 'Assinaturas' in t and p.get_attribute('[data-asaba="0"]', 'aria-pressed') == 'true', 'abre no Extrato, com as duas abas')
    row = p.evaluate("[...document.querySelectorAll('#sheetBody .vrow')].filter(b=>/Assinatura/.test(b.innerText)).map(b=>b.innerText.replace(/\\s+/g,' '))")
    check(any('Netflix' in x for x in row) and not any('Uber' in x or 'Supermercado' in x for x in row), 'na lista, só o que é assinatura diz que é: ' + str(row))
    toca(p, '[data-vhf="1"]', 500); check(p.get_attribute('[data-asaba="0"]', 'aria-pressed') == 'true' and p.get_attribute('[data-vhf="1"]', 'aria-pressed') == 'true', 'o filtro continua no Extrato'); toca(p, '[data-vhf="0"]', 500)
    # a movimentação leva pra assinatura dela e pra todas
    p.evaluate("[...document.querySelectorAll('#sheetBody [data-vtx]')].find(b=>/Netflix/.test(b.innerText)).click()"); p.wait_for_timeout(1000); shot(p, 'mov-netflix'); t = T(p)
    check('Assinatura' in t and '478,80' in t and 'Ver todas as assinaturas' in t and 'É uma assinatura' not in t, 'a movimentação mostra a assinatura e quanto dá no ano')
    toca(p, '[data-assin]', 1300); check('Quando foi a última vez que você usou?' in T(p) and 'Netflix' in T(p), 'e abre o diagnóstico'); p.evaluate("VIO.back()"); p.wait_for_timeout(800)
    p.evaluate("VIO.back()"); p.wait_for_timeout(800)
    # a que o app não pegou
    p.evaluate("[...document.querySelectorAll('#sheetBody [data-vtx]')].find(b=>/Corpo Leve/.test(b.innerText)).click()"); p.wait_for_timeout(1000)
    check('É uma assinatura' in T(p), 'saída que não é assinatura oferece marcar'); toca(p, '[data-asmarca]', 1900); shot(p, 'marcada')
    check('Estudio Corpo Leve' in T(p) and '1.068,00' in T(p), 'marcada, já abre o diagnóstico dela'); soma = round(soma + 89, 2)
    fecha(p); p.evaluate("GWdev.PG.saldo()"); p.wait_for_timeout(900); t = T(p)
    check(re.search(r'Assinaturas\s*6 · ' + re.escape(brl(soma)) + ' por mês', t), 'Minha conta tem a linha com o total: ' + t[:300]); toca(p, '[data-vpage=assinaturas]', 1600); shot(p, 'aba'); t = T(p)

    # ---------- a aba ----------
    check(p.get_attribute('[data-asaba="1"]', 'aria-pressed') == 'true', 'a linha da conta abre direto em Assinaturas')
    check(brl(soma) in t.replace('\n', '') or brl(soma) in p.get_attribute('#sheetBody .vmoney', 'aria-label').replace('\xa0', ' '), 'total por mês')
    check('6 assinaturas' in t and brl(round(soma * 12, 2)) in t and f'{round(soma / 4000 * 100)}% da sua renda' in t, 'total por ano e o peso na renda')
    check(p.evaluate("document.querySelectorAll('.as-d').length") == 6 and 'De pouquinho em pouquinho' in t, 'a escada tem um degrau por assinatura')
    alt = p.evaluate("[...document.querySelectorAll('.as-dg')].map(d=>{const g=d.getBoundingClientRect();const b=d.querySelector('b').getBoundingClientRect();return [g.bottom-b.bottom,b.height]})")
    check(all(abs(alt[i + 1][0] - (alt[i][0] + alt[i][1])) < 4 for i in range(5)), 'cada degrau começa onde o outro parou: ' + str(alt))
    check('Vale a pena?' in t and 'subiu 29%' in t and 'Cobrou duas vezes?' in t, 'as que esperam resposta, o preço que subiu e a cobrança em dobro')
    toca(p, '[data-asd=dobro]', 900); check('Peça o estorno' in T(p), 'em dobro: o que fazer')

    # ---------- o diagnóstico ----------
    p.click(f'#sheetBody [data-assin="{ID(p, "Disney+")}"]'); p.wait_for_timeout(1500); t = T(p); shot(p, 'diag')
    check('Subiu de preço' in t and '33,90 → R$ 43,90' in t and '29% a mais' in t, 'preço que subiu')
    check('Do mesmo tipo' in t and 'Netflix' in t and 'Próxima cobrança' in t and '4 cobranças' in t, 'o que o app viu')
    check(p.inner_text('#asAcho') == '', 'sem resposta, o Dito não acha nada ainda')
    toca(p, '[data-asu=semana]', 500); t = T(p, '#asAcho'); check('Vale a pena.' in t and 'são 2 de streaming' in t and 'fica' in p.get_attribute('#asAcho section', 'class'), 'usa toda semana: ' + t)
    toca(p, '[data-asu=mes]', 500); check('Tá caro pro tanto que usa.' in T(p, '#asAcho') and '43,90' in T(p, '#asAcho'), 'usa pouco: quanto sai cada vez')
    toca(p, '[data-asu=nada]', 500); t = T(p, '#asAcho'); check('Não vale.' in t and '526,80 por ano' in t, 'nem lembra: quanto dá no ano'); shot(p, 'diag-nada')
    check('s' not in p.get_attribute('#sheetBody [data-asr=corta]', 'class').split() and 's' in p.get_attribute('#sheetBody [data-asr=usa]', 'class').split(), 'cortar vira o botão principal')
    check(S(p, "settings.assin&&Object.keys(GWdev.S.settings.assin).some(k=>/DISNEY/.test(k))") is not True, 'responder o uso ainda não guarda nada')
    # o servidor não guardou: nada muda na tela
    ctx.route('**/api/state', lambda r: r.fulfill(status=500, body='{}') if r.request.method == 'PATCH' else r.continue_())
    toca(p, '[data-asr=corta]', 6500); check('Não deu pra guardar agora' in T(p) and not p.is_disabled('#sheetBody [data-asr=corta]') and 'Como cancelar' not in T(p), 'servidor fora: avisa e o botão volta'); ctx.unroute('**/api/state')
    toca(p, '[data-asr=corta]', 1500); t = T(p); shot(p, 'cortar')
    check('Como cancelar' in t and 'Cancele antes de' in t and p.get_attribute('#sheetBody a.da-b', 'href') == 'https://www.disneyplus.com/account' and p.get_attribute('#sheetBody a.da-b', 'rel') == 'noopener', 'cortar mostra o caminho, com a página do serviço')
    a = p.evaluate("Object.entries(GWdev.S.settings.assin).find(([k])=>/^s.DISNEY/.test(k))[1]"); check((a['r'], a['u'], a['n'], a['v']) == ('corta', 'nada', 'Disney+', 43.9), 'guardou a resposta: ' + str(a))
    toca(p, '[data-asr=cortei]', 1500); t = T(p); shot(p, 'cancelada'); check('Cancelada' in t and 'De volta, em um ano' in t, 'cancelada')
    p.evaluate("VIO.back()"); p.wait_for_timeout(900); t = T(p); check('5 assinaturas' in t and 'Canceladas' in t and '+R$ 43,90 por mês' in t, 'cancelada sai do total e conta como dinheiro de volta')
    # cobrou de novo depois de cancelar
    a = S(p, 'settings.assin'); k = next(x for x in a if x.startswith('s|DISNEY')); a[k]['at'] = int((time.time() - 20 * 86400) * 1000); state(p, {'assin': a}); p.wait_for_timeout(300); p.reload(); p.wait_for_timeout(4500); until(p, "GWdev.S.histOk===true", 25000); p.wait_for_timeout(500)
    p.evaluate("GWdev.PG.assinaturas()"); p.wait_for_timeout(1300); t = T(p); check('Cobrou de novo em' in t and 'Pra cortar' in t, 'cobrança depois de cancelar volta pra lista, em vermelho')
    p.click(f'#sheetBody [data-assin="{k}"]'); p.wait_for_timeout(1300); check('Você tinha cancelado em' in T(p) and 'Cancelei de vez' in T(p), 'e o diagnóstico diz o que fazer'); toca(p, '[data-asr=cortei]', 1300); p.evaluate("VIO.back()"); p.wait_for_timeout(800)

    # ---------- uma vez por ano ----------
    p.click(f'#sheetBody [data-assin="{ID(p, "Amazon Prime")}"]'); p.wait_for_timeout(1300); toca(p, 'details[data-d=errado] summary', 400); toca(p, '[data-asan="1"]', 1500); t = T(p); shot(p, 'anual')
    check('uma vez por ano' in t and '13,90 por mês, na média' in t and '166,80' in t, 'anual: divide por doze')
    toca(p, '[data-asr=usa]', 1300); p.evaluate("VIO.back()"); p.wait_for_timeout(900); check(abs(p.evaluate("ASSIN.soma(ASSIN.paga(ASSIN.todas()),x=>x.v)") - (39.9 + 21.9 + 119.9 + 13.9 + 89)) < .011, 'o total usa o valor por mês da anual')
    # não é assinatura
    p.click(f'#sheetBody [data-assin="{ID(p, "Estudio Corpo Leve")}"]'); p.wait_for_timeout(1300); toca(p, 'details[data-d=errado] summary', 400); toca(p, '[data-asr=nao]', 1500); check('Movimentações' in T(p) and 'Corpo Leve' not in T(p), 'não é assinatura: sai da lista e volta')

    # ---------- a revisão ----------
    check(p.evaluate("ASSIN.rever().l.length") == 3 and not p.evaluate("ASSIN.rever().venceu"), 'sobraram três sem resposta')
    toca(p, '[data-asrev]', 1700); shot(p, 'revisao'); check('1 de 3' in T(p) and 'Smart Fit' in T(p) and 'Quando foi a última vez que você foi?' in T(p), 'uma por uma, da mais cara pra mais barata')
    toca(p, '[data-asu=nada]', 400); toca(p, '[data-asr=corta]', 1500); check('2 de 3' in T(p) and 'Netflix' in T(p), 'cortou, veio a próxima')
    check(S(p, 'settings.assinRev') is None, 'no meio da revisão, a data ainda não conta')
    toca(p, '[data-asu=semana]', 400); toca(p, '[data-asr=usa]', 1500); toca(p, '[data-asu=semana]', 400); toca(p, '[data-asr=usa]', 1700); t = T(p); shot(p, 'revisao-fim')
    check('Uma a menos.' in t and 'Falta cancelar' in t and '119,90 por mês' in t and '1.438,80' in p.get_attribute('#sheetBody .as-fim .vmoney', 'aria-label'), 'o fim diz quanto volta: ' + t[:260])
    check(S(p, 'settings.assinRev') == hoje.isoformat() and 'Próxima revisão:' in t, 'e marca o dia da revisão')
    toca(p, '[data-asfim]', 1300); check(p.get_attribute('[data-asaba="1"]', 'aria-pressed') == 'true' and 'Você vai manter' in T(p) and 'Vale a pena?' not in T(p), 'volta pra lista, sem nada esperando')
    fecha(p); p.evaluate("localStorage.removeItem('vio-dito-x');GWdev.dito&&GWdev.dito.home()"); p.wait_for_timeout(600); check('assinatura' not in T(p, '#vDito'), 'o Dito não pergunta de novo')
    # três meses depois
    a = S(p, 'settings.assin')
    for k in a: a[k]['at'] = int((time.time() - 95 * 86400) * 1000)
    state(p, {'assin': a, 'assinRev': dia(95)}); p.reload(); p.wait_for_timeout(4500); until(p, "GWdev.S.histOk===true", 25000); p.wait_for_timeout(1500)
    p.evaluate("localStorage.removeItem('vio-dito-x');GWdev.dito&&GWdev.dito.home()"); p.wait_for_timeout(900); shot(p, 'dito-3-meses'); t = T(p, '#vDito')
    check('Faz 3 meses que a gente não olha suas assinaturas' in t, 'três meses depois, o Dito chama: ' + t); p.click('#vDito [data-dito-go]'); p.wait_for_timeout(1500); check('Vale a pena?' in T(p) and 'Pra cortar' in T(p), 'e o que ia ficar volta pra pergunta')

    # ---------- valores escondidos, letra grande e celular estreito ----------
    p.click('#sheet .eye'); p.wait_for_timeout(700); vis = p.evaluate("[...document.querySelectorAll('#sheetBody *')].filter(e=>!e.children.length).map(e=>e.textContent+' '+(e.getAttribute('aria-label')||'')).join(' ')+[...document.querySelectorAll('#sheetBody [aria-label]')].map(e=>e.getAttribute('aria-label')).join(' ')")
    check(not re.search(r'R\$\s?\d', vis), 'escondido: nenhum valor na aba, nem pra quem ouve'); shot(p, 'oculto')
    p.evaluate("document.querySelector('#sheetBody [data-assin]').click()"); p.wait_for_timeout(1200); vis = p.evaluate("document.querySelector('#sheetBody').innerText+[...document.querySelectorAll('#sheetBody [aria-label]')].map(e=>e.getAttribute('aria-label')).join(' ')"); check(not re.search(r'R\$\s?\d', vis), 'nem no diagnóstico'); p.click('#sheet .eye'); p.wait_for_timeout(600)
    p.evaluate("VIO.back()"); p.wait_for_timeout(700)
    for w, cr in ((320, 16), (360, 16), (390, 23), (430, 20)):
        p.set_viewport_size({'width': w, 'height': 844}); p.evaluate(f"document.documentElement.style.fontSize='{cr}px';dispatchEvent(new Event('resize'))"); p.wait_for_timeout(500)
        for nome, j in (('aba', "GWdev.PG.assinaturas()"), ('uma', "GWdev.assin.abre(ASSIN.todas()[0].id)")):
            p.evaluate(j); p.wait_for_timeout(700); s = p.evaluate("(()=>{const b=document.querySelector('#sheetBody'),r=b.getBoundingClientRect();return [...b.querySelectorAll('.da *')].filter(e=>{const x=e.getBoundingClientRect();return x.width>0&&!e.closest('.vh,svg')&&(x.right>r.right+1||x.left<r.left-1)}).slice(0,3).map(e=>e.className+':'+e.textContent.slice(0,30))})()")
            check(not s, f'{nome} em {w} com letra {cr}: nada passa da tela {s}')
    ctx.close(); br.close()
print(f'{ok[0]} conferências passaram' + (f', {len(falhas)} falharam' if falhas else ''))
print('\n'.join(errs) or 'sem erros no console'); print('falhas:', len(falhas) + len(errs))
raise SystemExit(1 if falhas or errs else 0)
