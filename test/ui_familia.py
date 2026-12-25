# Família, com duas contas de verdade: criar o código, entrar (vendo de quem é e o que vai ser dividido), as contas da
# casa (meio a meio, pela renda, uma pessoa paga), o "Eu paguei", o gasto da casa, o acerto do mês, a renda de quem
# quiser mostrar, sonho e monstro em dupla (com o troféu), o que é de quem, a linha em Meu perfil, o link do convite e
# sair (a família de dois é desfeita). O servidor só vê o que está cifrado. Roda depois de ./test/run.sh.
import json, os, re
from playwright.sync_api import sync_playwright
B = 'http://127.0.0.1:8787'
OUT = '/tmp/ui_familia'; os.makedirs(OUT, exist_ok=True)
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

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    def contexto(nome):
        ctx = br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, user_agent=UA, is_mobile=True, has_touch=True, locale='pt-BR', timezone_id='America/Sao_Paulo')
        ctx.grant_permissions(['clipboard-read', 'clipboard-write'], origin=B)
        ctx.add_init_script(FECHA); ctx.add_init_script("try{localStorage.setItem('gestor-cofre-depois','9999999999999')}catch(e){}")
        ctx.add_init_script("try{Object.defineProperty(Navigator.prototype,'share',{value:undefined,configurable:true})}catch(e){};window.open=(u)=>{window.__aberto=String(u);return null}")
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
    def perfil(p, tok, nome, renda, sobra):
        pf = {'v': 1, 'tipo': 'recomeco', 'tracos': [], 'tom': 'lata', 'nome': nome, 'nasc': '1993-05-10', 'renda': renda, 'varia': False, 'sobra': sobra,
              'respostas': {'hoje': 'vermelho', 'pega': ['dividas'], 'motivo': ['dividas'], 'entra': ['salario'], 'renda': renda, 'sobra': sobra}, 'at': 1766000000000}
        api(p, tok, 'state', 'PUT', {'data': {'perfil': pf}})
    def abre(p):
        p.evaluate("GWdev.familia.carrega()"); p.wait_for_timeout(900); p.evaluate("GWdev.familia.abre()"); p.wait_for_timeout(700)
    tx = lambda p: nb(p.inner_text('#sheetBody'))
    def clica(p, sel, w=700):
        p.click(sel); p.wait_for_timeout(w)
    def preenche(p, campos):
        for k, v in campos.items(): p.fill(f'[data-fmk="{k}"]', v)

    a = contexto('Ana'); ta = entra(a, 'k7q2mz')
    cb = api(a, ta, 'invite', 'POST')['j']['code']; cc = api(a, ta, 'invite', 'POST')['j']['code']
    b = contexto('Beto'); tb = entra(b, cb)
    ok(ta and tb, 'duas contas: Ana (a principal) e Beto (convidado)')
    perfil(a, ta, 'Ana', 6000, 1000); perfil(b, tb, 'Beto', 4000, 800)
    a.reload(); b.reload(); a.wait_for_timeout(6000); b.wait_for_timeout(2500)

    print('— sem família')
    abre(a); t = tx(a)
    for k in ['Quem divide casa junta só o que escolher', 'Contas da casa', 'Sonho em dupla', 'Monstro em dupla', 'Renda da casa', 'O que fica só seu', 'gasto em cuidado', 'Nem o servidor nem a gente consegue ler', 'Criar o código', 'Tenho um código']:
        ok(k in t, 'a apresentação mostra: ' + k)
    shot(a, 'sem-familia')

    print('— criar o código')
    clica(a, '[data-fmcria]', 3500)
    cod = a.inner_text('#fmCod') if a.query_selector('#fmCod') else ''
    ok(re.fullmatch(r'DESATA-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}', cod or '') is not None and 'Vale até' in tx(a), 'o código, com a validade: ' + cod)
    shot(a, 'codigo')
    clica(a, '[data-fmcopia]', 500)
    cop = a.evaluate("navigator.clipboard.readText()")
    ok(cod in cop and '/#familia=' + cod in cop, 'copia o convite com o link (o código vai depois do #): ' + cop.replace('\n', ' | '))
    clica(a, '[data-fmmanda]', 500)
    ok(a.evaluate("(window.__aberto||'').startsWith('https://wa.me/?text=')"), 'sem a folha de compartilhar, abre o WhatsApp')
    e = a.evaluate("GWdev.familia.estado()")
    ok(e['r'] and len(e['r']['membros']) == 1 and len(e['r']['convites']) == 1, 'a família nasce com a Ana e o código em aberto')
    r = api(a, ta, 'familia')['j']['familia']
    ok(cod.replace('-', '')[6:] not in json.dumps(r) and 'Ana' not in json.dumps(r) and all(set(x) == {'col', 'id', 'by', 'at', 'iv', 'ct'} for x in r['docs']), 'o servidor não vê o código nem o nome: só o cifrado')
    abre(a); ok('Falta a outra pessoa entrar' in tx(a) and cod in tx(a), 'na família, o código fica à mão até alguém entrar')

    print('— entrar')
    abre(b); clica(b, '[data-fmtenho]')
    b.fill('#fmCodIn', 'DESATA-' + 'ZZZZ-ZZZZ-ZZZZ'); clica(b, '#fmVer', 3500)
    ok('não vale mais' in nb(b.inner_text('#fmErr')), 'código que não existe: diz pra pedir outro: ' + nb(b.inner_text('#fmErr')))
    b.fill('#fmCodIn', cod.lower().replace('-', ' ')); clica(b, '#fmVer', 3500)
    t = tx(b)
    ok('Entrar na família de Ana' in t and 'Hoje tem 1 pessoa nela.' in t and 'O que fica junto' in t and 'O que fica só seu' in t, 'antes de entrar, vê de quem é e o que vai ser dividido (com o código em minúsculas e espaços)')
    shot(b, 'confirmar')
    clica(b, '[data-fmentrar]', 2500)
    t = tx(b)
    ok('Ana' in t and 'Você' in t and 'Contas da casa' in t and 'Acerto de' in t, 'entrou: a família mostra a Ana e você')
    ok(b.evaluate("GWdev.familia.estado().nomes").count('Ana') == 1, 'o nome da Ana chega cifrado e abre no aparelho do Beto')
    abre(a); ok('Beto' in tx(a) and 'Falta a outra pessoa entrar' not in tx(a), 'a Ana vê o Beto')
    ok('Código em aberto' not in tx(a) and 'Chamar mais alguém' in tx(a) and not a.evaluate("GWdev.familia.codigo()"), 'o código usado sai da tela e do aparelho')

    print('— contas da casa')
    clica(a, '[data-fmnova="conta"]'); preenche(a, {'nome': 'Aluguel', 'valor': '2000', 'dia': '5'}); clica(a, '[data-fmsalva]', 1800)
    clica(a, '[data-fmnova="conta"]'); preenche(a, {'nome': 'Luz', 'valor': '200', 'dia': '10'}); clica(a, '[data-fmop="divisao:renda"]', 200); clica(a, '[data-fmsalva]', 1800)
    clica(a, '[data-fmnova="conta"]'); preenche(a, {'nome': 'Internet', 'valor': '100', 'dia': '15'}); clica(a, '[data-fmop="divisao:um"]', 300)
    ok(a.is_visible('[data-fmgrupo="quem"]'), 'uma pessoa paga: aparece quem')
    mb = a.evaluate("GWdev.familia.estado().r.membros.find(m=>m.mid!==GWdev.familia.estado().r.eu).mid")
    clica(a, f'[data-fmop="quem:{mb}"]', 200); shot(a, 'nova-conta'); clica(a, '[data-fmsalva]', 1800)
    t = tx(a)
    ok('Aluguel' in t and 'Meio a meio · Falta pagar · vence dia 5' in t and 'Pela renda' in t and 'Beto paga tudo' in t, 'as três contas, com o jeito de dividir')
    abre(b); idal = b.evaluate("GWdev.familia.estado().d.contas.find(c=>c.nome==='Aluguel').id")
    clica(b, f'[data-fmconta="{idal}"]')
    ok(nb(b.input_value('#fmPagV')).replace('R$', '').strip() in ('2.000', '2000'), 'o "Eu paguei" já vem com o valor da conta: ' + b.input_value('#fmPagV'))
    clica(b, '[data-fmpaguei]', 1800)
    ok('Você pagou' in tx(b) and not b.query_selector('[data-fmpaguei]'), 'o Beto pagou o aluguel')
    shot(b, 'conta')
    abre(a); clica(a, '[data-fmnova="gasto"]'); preenche(a, {'desc': 'Mercado', 'v': '300'}); clica(a, '[data-fmsalva]', 1800)
    ac = a.evaluate("GWdev.familia.acerto()")
    ok(ac['total'] == 2300 and len(ac['pix']) == 1 and ac['pix'][0]['v'] == 850, 'acerto: R$ 2.300 pagos, a Ana passa R$ 850 pro Beto: ' + json.dumps(ac['pix']))
    t = tx(a)
    ok('Beto pagou R$ 1.700 a mais que você.' in t and 'Você passa R$ 850 pra Beto' in t and 'Mercado' in t, 'a Ana vê o acerto do mês')
    abre(b); ok('Ana passa R$ 850 pra você' in tx(b), 'e o Beto também')

    print('— renda da casa')
    clica(a, '#fmRenda', 2000); abre(b); clica(b, '#fmRenda', 2000)
    ok('Entra junto: R$ 10.000 por mês. Sobra junto: R$ 1.800.' in tx(b), 'com os dois mostrando, aparece quanto entra e sobra junto')
    abre(a); idluz = a.evaluate("GWdev.familia.estado().d.contas.find(c=>c.nome==='Luz').id")
    clica(a, f'[data-fmconta="{idluz}"]'); clica(a, '[data-fmpaguei]', 1800)
    ac = a.evaluate("GWdev.familia.acerto()"); sd = {x['nome']: x for x in ac['saldo']}
    ok(sd['Você']['parte'] == 1270 and sd['Beto']['parte'] == 1230 and ac['pix'][0]['v'] == 770, 'a luz pela renda (60% e 40%) entra no acerto: ' + json.dumps({k: [v['pago'], v['parte']] for k, v in sd.items()}))
    abre(a); shot(a, 'familia-ana')

    print('— sonho e monstro em dupla')
    clica(a, '[data-fmnova="sonho"]'); preenche(a, {'nome': 'Viagem', 'custo': '1000'}); clica(a, '[data-fmsalva]', 1800)
    a.fill('#fmPorV', '300'); clica(a, '[data-fmpor]', 1800)
    ok('R$ 300 de R$ 1.000' in tx(a), 'a Ana pôs R$ 300 no sonho')
    abre(b); ids = b.evaluate("GWdev.familia.estado().d.sonhos[0].id"); clica(b, f'[data-fmsonho="{ids}"]')
    b.fill('#fmPorV', '700'); clica(b, '[data-fmpor]', 1800)
    ok('Chegaram!' in tx(b) and b.evaluate("GWdev.familia.trofeus().sonhos") == 1, 'com o Beto, chegaram no sonho')
    ok(b.evaluate("cqEval().rows.find(r=>r.d.id==='fasonho').lv[0].ok"), 'o troféu Sonho em dupla vale')
    shot(b, 'sonho')
    abre(b); clica(b, '[data-fmnova="monstro"]'); preenche(b, {'nome': 'Cartão da casa', 'total': '500'}); clica(b, '[data-fmsalva]', 1800)
    b.fill('#fmPorV', '300'); clica(b, '[data-fmpor]', 1800)
    abre(a); idm = a.evaluate("GWdev.familia.estado().d.monstros[0].id"); clica(a, f'[data-fmmonstro="{idm}"]')
    ok('R$ 300 de R$ 500' in tx(a), 'a Ana vê o golpe do Beto')
    a.fill('#fmPorV', '200'); clica(a, '[data-fmpor]', 1800)
    ok('Derrotado!' in tx(a) and a.evaluate("cqEval().rows.find(r=>r.d.id==='famonstro').lv[0].ok"), 'derrubaram juntos, e o troféu Monstro em dupla vale pros dois')
    shot(a, 'monstro')
    abre(b); ok(b.evaluate("cqEval().rows.find(r=>r.d.id==='famonstro').lv[0].ok"), 'o Beto também ganha o troféu')

    print('— o que é de quem')
    gid = b.evaluate("GWdev.familia.estado().d.gastos[0].id")
    ok(api(b, tb, f'familia/doc/gastos/{gid}', 'DELETE')['s'] == 403, 'o Beto não apaga o gasto que a Ana anotou')
    r = api(a, ta, 'familia')['j']['familia']; bruto = json.dumps(r, ensure_ascii=False)
    ok(not any(k in bruto for k in ['Aluguel', 'Mercado', 'Viagem', 'Cartão da casa', 'Ana', 'Beto', '2000', '6000']), 'no servidor, nada aberto: nem conta, nem gasto, nem nome, nem valor')
    a.evaluate("GWdev.divida.fecha()"); a.wait_for_timeout(600); a.evaluate("location.hash='#inicio'"); a.wait_for_timeout(800)
    a.click('#vTopI [data-vprofile]'); a.wait_for_timeout(1200)
    lin = nb(a.inner_text('[data-vpage="familia"]')) if a.query_selector('[data-vpage="familia"]') else ''
    ok('Família' in lin and 'Você e Beto' in lin, 'Meu perfil tem a linha da família: ' + lin.replace('\n', ' | '))
    shot(a, 'perfil')

    print('— larguras')
    for p in (a, b):
        p.set_viewport_size({'width': 320, 'height': 700}); abre(p)
        ok(p.evaluate("[...document.querySelectorAll('#sheetBody *')].every(e=>{const r=e.getBoundingClientRect();return r.width===0||r.right<=innerWidth+1})"), 'cabe em 320')
    shot(b, 'familia-320')
    for p in (a, b): p.set_viewport_size({'width': 390, 'height': 844})

    print('— sair')
    abre(b); clica(b, '[data-fmsair]'); t = tx(b)
    ok('Sair da família?' in t and 'a família é desfeita' in t, 'antes de sair, diz o que acontece')
    shot(b, 'sair')
    clica(b, '[data-fmsairja]', 2000)
    ok('Criar o código' in tx(b) and b.evaluate("GWdev.familia.estado().r") is None, 'o Beto saiu')
    abre(a); ok('Criar o código' in tx(a) and a.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('desatou-familia-k:')).length") == 0, 'família de dois desfeita: a Ana volta pro começo e a chave sai do aparelho')

    print('— o link do convite')
    clica(a, '[data-fmcria]', 3500); cod2 = a.inner_text('#fmCod')
    c = contexto('Caio'); tc = entra(c, cc); perfil(c, tc, 'Caio', 3000, 300)
    c.goto(B + '/?de=link#familia=' + cod2); c.wait_for_timeout(9000)
    t = tx(c) if c.query_selector('#sheetBody') else ''
    ok('Entrar na família de Ana' in t and '#familia' not in c.url, 'o link abre direto o "entrar na família", e o código sai do endereço: ' + c.url)
    shot(c, 'link')
    br.close()
print('\n'.join(errs) or 'sem erros no console'); print('tudo certo' if not fails and not errs else f'{len(fails)} falhas, {len(errs)} erros')
