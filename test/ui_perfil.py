# "Seu perfil" em três abas (desenho 08-01): Hoje, Raio-X e Roteiro. O que cada uma mostra, o caminho de ida e volta,
# a pílula, a contagem da nota, os marcos que chegam uma vez, as dobras, os painéis de baixo, os estados (carregando,
# erro, vazio, primeira vez), as larguras de 320 a 430, a letra maior e o "Reduzir Movimento".
# Roda depois de ./test/run.sh (servidor zerado).
import json, os, re, datetime
from zoneinfo import ZoneInfo
from playwright.sync_api import sync_playwright
B = 'http://127.0.0.1:8787'
OUT = '/tmp/ui_perfil'; os.makedirs(OUT, exist_ok=True)
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
FECHA = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ui.py')).read().split('FECHA = """')[1].split('"""')[0]
errs, fails = [], []
def ok(c, m):
    print(('  ok  ' if c else '  FAIL') + ' ' + m, flush=True)
    if not c: fails.append(m)
hoje = datetime.datetime.now(ZoneInfo('America/Sao_Paulo')).date()
iso = lambda n: (hoje + datetime.timedelta(days=n)).isoformat()
def mes(k, dia):
    m = hoje.month - 1 + k; return datetime.date(hoje.year + m // 12, m % 12 + 1, dia).isoformat()
n = 0
def shot(p, nome):
    global n; n += 1; p.screenshot(path=f'{OUT}/{n:02d}-{nome}.png')
PUT = """([tok,path,d])=>fetch('/api/'+path,{method:'PUT',headers:{authorization:'Bearer '+tok,'content-type':'application/json'},body:JSON.stringify({data:d})}).then(r=>r.status)"""
API = "(a)=>fetch('/api/'+a[0],{method:a[1],headers:{authorization:'Bearer '+localStorage.getItem('gestor-token'),'content-type':'application/json'},body:a[2]?JSON.stringify(a[2]):undefined}).then(r=>r.json())"
def perfil(renda, sobra, tipo='recomeco', tracos=('impulso',), varia=False):
    return {'v': 1, 'tipo': tipo, 'tracos': list(tracos), 'tom': 'lata', 'nome': 'Ana', 'nasc': '1994-05-10', 'renda': renda, 'varia': varia, 'sobra': sobra,
            'respostas': {'hoje': 'vermelho', 'pega': ['cartao'], 'motivo': ['dividas'], 'entra': ['salario'], 'renda': renda, 'sobra': sobra}, 'at': 1766000000000}
def D(nome, total, paid=0, fam='outra', nivel=3, i=1, **k):
    return {'name': nome, 'total': total, 'paid': paid, 'status': 'aberta', 'familia': fam, 'nivel': nivel, 'priority': i, 'createdAt': 1766000000000 + i, **k}
def contexto(br, w=390, h=844, calmo=False, **k):
    ctx = br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, user_agent=UA, is_mobile=True, has_touch=True, locale='pt-BR', timezone_id='America/Sao_Paulo', reduced_motion='reduce' if calmo else 'no-preference', **k)
    ctx.add_init_script(FECHA); ctx.add_init_script("try{localStorage.setItem('gestor-cofre-depois','9999999999999')}catch(e){}")
    p = ctx.new_page()
    p.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    p.on('console', lambda m: m.type == 'error' and 'status of 4' not in m.text and 'ERR_' not in m.text and errs.append('console: ' + m.text))
    c = ctx.new_cdp_session(p); c.send('Emulation.setSafeAreaInsetsOverride', {'insets': {'top': 47, 'bottom': 34, 'left': 0, 'right': 0}}); p.cdp = c
    return p
def conta(br, convite, **k):
    p = contexto(br, **k); p.goto(B + '/?convite=' + convite); p.wait_for_timeout(1500)
    if p.is_visible('#gwGo'): p.click('#gwGo'); p.wait_for_timeout(300)
    p.click('#gwNewB'); p.wait_for_timeout(3500); tok = p.evaluate("localStorage.getItem('gestor-token')")
    return p, (lambda path, data: p.evaluate(PUT, [tok, path, data]))
def fecha(p):
    if p.evaluate("document.querySelector('#sheet').classList.contains('on')"): p.evaluate("GWdev.divida.fecha()"); p.wait_for_timeout(550)
def abre(p, code='GWdev.PG.plano()', espera=1300): fecha(p); p.evaluate(f'void ({code})'); p.wait_for_timeout(espera)
est = lambda p: p.evaluate('GWdev.perfil.estado()')
mov = lambda p: p.evaluate('GWdev.perfil.movendo()')
parado = {'pilula': False, 'conta': False, 'olho': False, 'dobras': 0, 'correndo': 0}
Y = "document.querySelector('#sheet').scrollTop"
# amostra, quadro a quadro, a pílula, o painel e a nota a partir de um toque
AMOSTRA = """([aba,ms,meio])=>new Promise(ok=>{const L=[],pil=()=>document.querySelector('.vpf-pil'),mx=e=>new DOMMatrixReadOnly(getComputedStyle(e).transform);let foi=false;
 document.querySelector(`[data-vpf-aba=${aba}]`).click();const t0=performance.now();
 const le=()=>{const p=pil(),pn=document.querySelector('.vpf-p:not([hidden])'),q=getComputedStyle(pn),k=pn.querySelector('.vpf-nota'),ar=k&&k.querySelector('.vpf-arco');
  return {t:performance.now()-t0,x:p?mx(p).m41:null,dentro:p?mx(p.firstChild).m41:null,op:+q.opacity,ty:q.transform==='none'?0:new DOMMatrixReadOnly(q.transform).m42,
   n:k?[...k.querySelectorAll('.vpf-cx')].map(e=>+e.textContent):[],arco:ar&&ar.style.strokeDasharray?parseFloat(ar.style.strokeDasharray):null,barras:k?[...k.querySelectorAll('.vpf-b i')].map(e=>e.style.transform?parseFloat(e.style.transform.slice(7)):null):[],fim:k?[...k.querySelectorAll('.vpf-anel b,.vpf-bs b')].map(e=>e.firstChild.data):[]}};
 const r=()=>{const z=le();L.push(z);if(meio&&!foi&&z.t>meio[0]){foi=true;document.querySelector(`[data-vpf-aba=${meio[1]}]`).click();L.push({...le(),troca:true,antes:z.x})}
  if(z.t<ms)requestAnimationFrame(r);else ok(L)};requestAnimationFrame(r)})"""
curva = lambda t: 1 - (1 - t) ** 3 * (1 + 3 * t)
lim = lambda t: max(0, min(1, t))
SOBRA = """()=>{const W=innerWidth,r=[],q=[];document.querySelectorAll('.vpf-p:not([hidden]) *,.vpf-hero *,.vpf-nav *').forEach(e=>{if(e.closest('svg')||!e.getClientRects().length)return;const b=e.getBoundingClientRect();if(b.right>W+.6||b.left<-.6)r.push(e.className||e.tagName)});
 document.querySelectorAll('.vpf-p:not([hidden]) button,.vpf-p:not([hidden]) summary,.vpf-tabs button,.vpf-top button').forEach(e=>{const b=e.getBoundingClientRect();if(b.width&&(b.width<43.5||b.height<43.5)&&!e.classList.contains('vpl-lk'))q.push([e.className||e.tagName,Math.round(b.width),Math.round(b.height)])});return [r.slice(0,5),q.slice(0,5)]}"""

DIV = {'luz': D('Conta de luz', 236, 0, 'contas', 1, 1, urgent=True, nextDue=iso(-9), forma='parcelas', parcN=1, parcV=236),
       'nu': D('Cartão Nubank', 4200, 900, 'cartao', 2, 2, juros=12.4), 'emp': D('Empréstimo do banco', 9600, 2400, 'pessoal', 3, 3, juros=5.9),
       'moto': D('Moto', 10800, 2700, 'financiamento', 3, 5, juros=1.9, forma='parcelas', parcN=18, parcV=450, nextDue=mes(1, 10)),
       'loja': D('<img src=x onerror="window.furo=1"> loja', 1140, 380, 'carne', 3, 6, forma='parcelas', parcN=8, parcV=95, nextDue=mes(1, 15))}
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    p, put = conta(br, 'k7q2mz')
    put('state', {'perfil': perfil(4800, 786), 'diaRenda': 5})
    for k, d in DIV.items(): put('doc/debts/' + k, d)
    put('doc/dreams/s', {'name': 'Férias na Bahia', 'cost': 6000, 'saved': 2150, 'when': mes(10, 1)[:7], 'createdAt': 1766000000001})
    p.reload(); p.wait_for_timeout(7000)

    print('— a porta de entrada e a volta')
    p.evaluate("void GWdev.PG.plano()"); p.wait_for_timeout(1300)
    ok(est(p)['aba'] == 'hoje' and p.evaluate(Y) == 0 and p.evaluate("[...document.querySelectorAll('.vpf-tabs button')].map(b=>b.textContent+b.getAttribute('aria-selected')+b.tabIndex).join()") == 'Hojetrue0,Raio-Xfalse-1,Roteirofalse-1', 'abre em Hoje, do alto, com as três abas')
    ok(p.evaluate("[...document.querySelectorAll('.vpf-tabs button')].every(b=>document.getElementById(b.getAttribute('aria-controls')).getAttribute('aria-labelledby')===b.id)") and p.get_attribute('.vpf-tabs', 'role') == 'tablist', 'cada aba aponta pro painel dela')
    p.click('[data-vback]'); p.wait_for_timeout(700); ok(not p.evaluate("document.querySelector('#sheet').classList.contains('on')"), 'aberta do Início, voltar fecha')
    p.evaluate("document.querySelector('[data-vprofile]').click()"); p.wait_for_timeout(900); p.click('#sheetBody .vrow[data-vpage="plano"]'); p.wait_for_timeout(1000)
    p.click('[data-vback]'); p.wait_for_timeout(800); ok('Meu perfil' in p.inner_text('#sheetBody .vnav'), 'aberta do Meu perfil, voltar cai no Meu perfil')

    print('— Hoje')
    abre(p); t = p.inner_text('#vpf-p-hoje').replace('\u00a0', ' ')
    ok(t.startswith('O que pagar') and t.index('Hoje') < t.index('Onde gastar') and 'Você faz o Pix, eu marco.' in t, 'a ordem: O que pagar, Hoje, Onde gastar')
    u = p.inner_text('.vpf-urg').replace('\u00a0', ' ')
    ok('Conta de luz' in u and 'Última parcela' in u and 'R$ 236,00' in u and 'Em atraso' in u and 'Atraso pode levar ao corte do serviço. Cabe no que sobra neste mês: vale pagar antes de qualquer outra.' in u and t.count('Conta de luz') == 1, 'a conta grave em atraso é o primeiro pagamento, uma vez só, com o motivo inteiro')
    vals = p.evaluate("[...document.querySelectorAll('#vpf-p-hoje .vpf-urg .vpf-vl,#vpf-p-hoje [data-vpg]:not(.vpf-urg) .vpf-vl')].map(e=>+e.firstChild.data.replace(/[^\\d,]/g,'').replace(',','.'))")
    tot = float(re.search(r'(\d+) pagamentos?, R\$ ([\d.]+,\d\d)', t).group(2).replace('.', '').replace(',', '.')); q = int(re.search(r'(\d+) pagamento', t).group(1))
    ok(abs(sum(vals) - tot) < .01 and q == len(vals), f'a soma bate com as linhas, sem contar o destaque duas vezes: {q} pagamentos, {tot}')
    dinheiro = re.findall(r'R\$.{0,14}', p.evaluate("document.querySelector('.vpf').textContent"))
    ok(dinheiro and all(re.match(r'R\$\u00a0[\d.]+,\d\d', x) for x in dinheiro), f'os {len(dinheiro)} valores da página têm centavos e espaço que não quebra')
    ok(p.evaluate("!window.furo&&!document.querySelector('.vpf-p img')") and '<img src=x' in t, 'nome de dívida com HTML aparece como texto')
    p.evaluate("GWdev.PG.plano()"); p.wait_for_timeout(100); p.click('.vpf-urg .vpf-pq'); p.wait_for_timeout(900)
    ok(p.evaluate("GWdev.P.key").startswith('pagar:luz:'), 'tocar em qualquer ponto do destaque abre o pagamento'); p.click('[data-vback]'); p.wait_for_timeout(800)
    p.click('#vpf-p-hoje [data-vpage="teto"]'); p.wait_for_timeout(900); ok(p.evaluate("GWdev.P.key") == 'teto', 'Tetos abre os tetos'); p.click('[data-vback]'); p.wait_for_timeout(800); shot(p, 'hoje')

    print('— a pílula e o painel')
    L = p.evaluate(AMOSTRA, ['raiox', 1000, None]); lg = p.evaluate("document.querySelector('.vpf-tabs button').getBoundingClientRect().width")
    an = [z for z in L if z['x'] is not None]
    ok(an and all(abs(z['x'] + z['dentro']) < .6 for z in an) and all(a['x'] <= b['x'] + .01 for a, b in zip(an, an[1:])) and max(z['x'] for z in an) <= lg + .6 and 250 < an[-1]['t'] < 400, f'a pílula corre {lg:.0f} pt em uns 320 ms sem passar do lugar, e a letra não sai do lugar')
    ok(L[0]['op'] < .75 and L[0]['ty'] > 1 and all(z['op'] > .995 and abs(z['ty']) < .05 for z in L if z['t'] > 260), 'o painel entra de 6 pt abaixo e assenta em 230 ms')

    print('— a contagem da nota')
    fim = [int(x) for x in L[-1]['fim']]; alvo = [(60, 760)] + [(160 + 45 * i, 520) for i in range(4)]
    cont = [z for z in L if len(z['n']) == 5]
    # o relógio da página começa um pouco antes da minha primeira leitura: aceito um quadro e meio de folga
    def bate(z): return all(round(v * curva(lim((z['t'] - 30 - d) / u))) <= x <= round(v * curva(lim((z['t'] + 30 - d) / u))) for x, v, (d, u) in zip(z['n'], fim, alvo))
    ok(len(cont) > 20 and all(bate(z) for z in cont), f'os cinco números seguem a curva e os atrasos do desenho ({len(cont)} quadros, alvo {fim})')
    ok(all(a['n'][i] <= b['n'][i] <= fim[i] for a, b in zip(cont, cont[1:]) for i in range(5)) and all(z['arco'] is None or z['arco'] <= fim[0] + .001 for z in L), 'nenhum passa do alvo nem volta')
    ok(all([int(x) for x in z['fim']] == fim for z in L), 'o valor final fica no HTML o tempo todo (é o que o VoiceOver lê)')
    ok(all(not z['n'] and z['arco'] is None and all(b is None for b in z['barras']) for z in L if z['t'] > 880) and mov(p) == parado and p.evaluate("!document.querySelector('.vpf-ct,.vpf-cx')"), 'aos 820 ms sobra só o valor do app, sem estilo de passagem')
    ok(p.evaluate("(()=>{const r=GWdev.raiox.agora();return [r.nota,...r.frentes.map(f=>f.n)].join()})()") == ','.join(map(str, fim)) and p.get_attribute('.vpf-arco', 'stroke-dasharray') == f'{fim[0]} 100', 'e o valor é o que o Raio-X calculou')
    tx = p.inner_text('#vpf-p-raiox'); ok('de 100' in tx and '%' not in tx.split('Como a nota')[0] and tx.index('Como a nota é calculada') < tx.index('Sua fase') < tx.index('E se…'), 'nota de 0 a 100, sem %, e a ordem: nota, método, fase, E se…')
    p.click('.vpf-nota summary'); p.wait_for_timeout(120); ok(not mov(p)['conta'], 'abrir o método não conta de novo'); p.wait_for_timeout(400)
    ok('gastar (30%), guardar (20%), dever (30%) e planejar (20%)' in p.inner_text('.vpf-nota'), 'o método está inteiro'); shot(p, 'raiox')
    p.evaluate("document.querySelector('[data-vpf-aba=raiox]').click()"); ok(mov(p) == parado, 'tocar na aba de agora não faz nada')
    p.click('#vpf-t-hoje'); p.wait_for_timeout(500); p.evaluate("document.querySelector('[data-vpf-aba=raiox]').click()"); ok(mov(p)['conta'], 'vir de outra aba conta de novo'); p.wait_for_timeout(1000)
    for nota in (0, 64, 100):
        p.evaluate("""n=>{const f=window.__est||(window.__est=RXT.estudo);RXT.estudo=()=>{const r=f();return {...r,nota:n,frentes:r.frentes.map(z=>({...z,n}))}}}""", nota); abre(p); L = p.evaluate(AMOSTRA, ['raiox', 950, None])
        g = p.evaluate("(()=>{const a=document.querySelector('.vpf-arco'),b=document.querySelector('.vpf-b i');return [document.querySelector('.vpf-anel b').textContent,a.getAttribute('stroke-dasharray'),a.getAttribute('stroke'),b.getBoundingClientRect().width/b.parentNode.getBoundingClientRect().width]})()")
        ok(g[0] == str(nota) and (g[2] == 'none' if nota == 0 else g[1] == f'{nota} 100') and abs(g[3] - nota / 100) < .01 and max([0] + [x for z in L for x in z['n']]) <= nota, f'nota {nota}: anel, número e barras certos' + (', sem ponto solto' if nota == 0 else ''))
    p.evaluate("void (RXT.estudo=window.__est)")

    print('— mudar de ideia no meio')
    abre(p); L = p.evaluate(AMOSTRA, ['raiox', 620, [75, 'roteiro']]); tr = next(z for z in L if z.get('troca'))
    ok(abs(tr['x'] - tr['antes']) < 1.5 and tr['x'] > 5 and est(p)['aba'] == 'roteiro' and p.evaluate("document.querySelectorAll('.vpf-pil').length") == 0, f'a pílula retoma de onde estava ({tr["antes"]:.0f} pt) e vai pro destino novo')
    p.evaluate("""()=>new Promise(async ok=>{for(const a of ['hoje','raiox','roteiro','raiox','hoje','roteiro','hoje','raiox','hoje','raiox']){document.querySelector(`[data-vpf-aba=${a}]`).click();await new Promise(r=>setTimeout(r,40))}setTimeout(ok,1000)})""")
    ok(est(p)['aba'] == 'raiox' and mov(p) == parado and p.evaluate("[...document.querySelectorAll('.vpf-p')].filter(e=>!e.hidden).map(e=>e.dataset.aba).join()") == 'raiox' and p.evaluate("document.querySelectorAll('.vpf-tabs [aria-selected=true]').length") == 1, 'dez toques em 400 ms: para na última, com um painel só')
    p.focus('#vpf-t-raiox'); p.keyboard.press('ArrowRight'); a = est(p)['aba']; p.keyboard.press('ArrowRight'); b = est(p)['aba']; p.keyboard.press('End'); c = est(p)['aba']; p.keyboard.press('Home'); d = est(p)['aba']; p.keyboard.press('ArrowLeft'); e = est(p)['aba']
    ok([a, b, c, d, e] == ['roteiro', 'hoje', 'roteiro', 'hoje', 'roteiro'] and p.evaluate("document.activeElement.id") == 'vpf-t-roteiro', 'setas, Home e End no teclado')

    print('— Roteiro')
    abre(p); p.evaluate("""()=>{window.__an=[];const f=window.__f||(window.__f=Element.prototype.animate);Element.prototype.animate=function(k,o){const v=this.closest&&this.closest('[data-vez]');if(v&&!this.closest('summary')&&!this.classList.contains('vpf-dc'))window.__an.push([v.dataset.vez,this.tagName,o.duration,o.delay||0,k[0].opacity==null?k[0].transform:k[0].opacity]);return f.apply(this,arguments)}}""")
    p.click('#vpf-t-roteiro'); p.wait_for_timeout(800); t = p.inner_text('#vpf-p-roteiro').replace('\u00a0', ' ')
    ok(t.startswith('Seu roteiro') and t.index('Livre das dívidas') < t.index('Reserva completa') < t.index('Férias na Bahia') < t.index('Cada dívida') < t.index('3 MESES') < t.index('Onde investir') < t.index('Regras de ouro.') < t.index('Como fiz as contas') < t.index('Refazer as perguntas'), 'a ordem do desenho')
    ok(p.evaluate("[...document.querySelectorAll('.vpf-tr details')].map(d=>d.open).join()") == 'true,false,false,false,false', 'cinco marcos, só o primeiro aberto')
    gap = "Math.round(document.querySelector('.vpf-st').getBoundingClientRect().top-document.querySelector('[data-dob=cada]').getBoundingClientRect().bottom)"
    g0 = p.evaluate(gap); p.click('[data-dob=cada] summary'); p.wait_for_timeout(500)
    ok(g0 == 24 and p.evaluate(gap) == 24, 'os 24 pt entre a lista e a linha do tempo, fechada e aberta')
    li = p.inner_text('[data-dob=cada]').replace('\u00a0', ' '); ok(all(x in li for x in ['Conta de luz', '1 parcela de R$ 236,00 · uma atrasada', 'Cartão Nubank', 'O Dito decide · R$', 'Empréstimo do banco', '18 parcelas de R$ 450,00', '8 parcelas de R$ 95,00']), 'Cada dívida mostra a regra e a data de cada uma')
    p.click('[data-dob=cada] summary'); p.wait_for_timeout(400)
    vis = est(p)['visto']; esp = p.evaluate("[...document.querySelectorAll('.vpf-espera')].map(e=>e.dataset.vez)")
    ok('m3' in vis and 'm60' in esp and not set(vis) & set(esp), f'o que ainda não apareceu espera: já vi {vis}')
    p.evaluate(f"{Y}=0"); p.mouse.move(195, 600)
    for _ in range(16): p.mouse.wheel(0, 70); p.wait_for_timeout(110)
    p.wait_for_timeout(500); an = p.evaluate("window.__an"); ms = [x for x in an if x[1] == 'DETAILS']
    ok(sorted(x[0] for x in ms) == ['m12', 'm3', 'm36', 'm6', 'm60'] and all(x[2:] == [360, 0, .32] for x in ms), 'cada marco chega uma vez, em 360 ms, de 32% e 12 pt abaixo')
    b3 = [x for x in an if x[0] == 'b3']; ok([x[3] for x in b3] == [0, 45, 90] and all(x[2] == 420 for x in b3), 'as barras do marco aberto enchem em 420 ms, com 0, 45 e 90 ms')
    k = len(an)
    for dy in (-900, 1200, -1200, 1200): p.mouse.wheel(0, dy); p.wait_for_timeout(90)
    p.click('#vpf-t-hoje'); p.wait_for_timeout(350); p.click('#vpf-t-roteiro'); p.wait_for_timeout(500); ok(p.evaluate("window.__an.length") == k, 'subir, descer rápido e trocar de aba não repetem a chegada')
    p.evaluate("document.querySelector('[data-dob=m6] summary').click()"); p.wait_for_timeout(300); p.evaluate("document.querySelector('[data-vez=b6]').scrollIntoView({block:'center'})"); p.wait_for_timeout(700); k2 = p.evaluate("window.__an.filter(x=>x[0]=='b6').length")
    p.evaluate("document.querySelector('[data-dob=m6] summary').click()"); p.wait_for_timeout(350); p.evaluate("document.querySelector('[data-dob=m6] summary').click()"); p.wait_for_timeout(700)
    ok(k2 == 3 and p.evaluate("window.__an.filter(x=>x[0]=='b6').length") == 3, 'abrir outro marco enche as barras dele uma vez só'); p.evaluate("void (Element.prototype.animate=window.__f)"); shot(p, 'roteiro')

    print('— as dobras')
    p.evaluate(f"{Y}=0"); p.wait_for_timeout(200)
    z = p.evaluate("""()=>new Promise(ok=>{const s=document.querySelector('[data-dob=cada] summary'),d=s.parentElement,c=s.nextElementSibling,L=[],h=()=>c.getBoundingClientRect().height;s.click();const t0=performance.now();let foi=0;
     const r=()=>{const t=performance.now()-t0;L.push([t,h(),d.open]);if(!foi&&t>90){foi=1;const a=h();s.click();L.push(['inverte',a,h()])}if(t<700)requestAnimationFrame(r);else ok({L,open:d.open,alt:c.style.height,topo:s.getBoundingClientRect().top,classe:d.className})};requestAnimationFrame(r)})""")
    iv = next(x for x in z['L'] if x[0] == 'inverte'); nat = p.evaluate("(()=>{const d=document.querySelector('[data-dob=cada]');d.open=true;const h=d.lastElementChild.getBoundingClientRect().height;d.open=false;return h})()")
    ok(abs(iv[1] - iv[2]) < 2 and 0 < iv[1] < nat and z['open'] is False and 'vpf-mv' not in z['classe'], f'outro toque no meio inverte da altura em que estava ({iv[1]:.0f} de {nat:.0f} pt) e termina fechada')
    p.click('[data-dob=cada] summary'); p.wait_for_timeout(420); ok(p.evaluate("(()=>{const c=document.querySelector('[data-dob=cada]').lastElementChild;return !c.getAnimations().length&&getComputedStyle(c).overflow==='visible'})()"), 'no fim a altura fica livre')

    print('— ir a um detalhe e voltar')
    p.evaluate("document.querySelector('[data-dvver=moto]').scrollIntoView({block:'center'})"); p.wait_for_timeout(500); y = p.evaluate(Y); s0 = est(p); p.click('[data-dvver=moto]'); p.wait_for_timeout(1000)
    ok(p.evaluate("GWdev.P.key") == 'debt:moto' and mov(p) == parado, 'abre a dívida, e nada da página fica rodando')
    p.click('[data-vback]'); p.wait_for_timeout(900); s1 = est(p); ok(abs(p.evaluate(Y) - y) < 1 and s1 == s0 and p.evaluate("document.querySelector('[data-dob=cada]').open"), f'volta na mesma aba, no mesmo ponto ({y:.0f}) e com a lista aberta')
    p.click('#vpf-t-raiox'); p.wait_for_timeout(1000); p.evaluate("GWdev.divida.view('nu')"); p.wait_for_timeout(1000); p.evaluate("document.querySelector('[data-vback]').click()"); ok(est(p)['aba'] == 'raiox' and not mov(p)['conta'], 'voltar pro Raio-X não conta de novo'); p.wait_for_timeout(700)
    abre(p); ok(est(p) == {'aba': 'hoje', 'dobra': {}, 'visto': [], 'primeira': False} and p.evaluate(Y) == 0, 'fechar e abrir de novo começa em Hoje, do alto')
    abre(p, 'GWdev.PG.raiox()'); a = est(p)['aba']; abre(p, 'GWdev.PG.roteiro()'); ok(a == 'raiox' and est(p)['aba'] == 'roteiro', 'as Novidades caem no Raio-X e "Ver o roteiro" cai no Roteiro')

    print('— as abas presas no alto')
    p.evaluate(f"{Y}=700"); p.wait_for_timeout(300); topo = "[document.querySelector('.vpf-nav').getBoundingClientRect().top,document.querySelector('.vpf-top').getBoundingClientRect().bottom<0]"
    ok(p.evaluate(topo) == [47, True], 'rolando, só as abas ficam presas, logo abaixo da área do relógio')
    from PIL import Image; import io
    im = Image.open(io.BytesIO(p.screenshot(clip={'x': 0, 'y': 0, 'width': 390, 'height': 46}))).convert('RGB'); cs = im.getcolors(9999); ok(cs and len(cs) == 1 and cs[0][1] == (9, 9, 13), 'e nada da página passa por trás do relógio: ' + str(cs and cs[:2]))
    p.click('#vpf-t-raiox'); p.wait_for_timeout(1000); g = p.evaluate("[document.querySelector('.vpf-nav').getBoundingClientRect().top,Math.round(document.querySelector('.vpf-nota').getBoundingClientRect().top-document.querySelector('.vpf-nav').getBoundingClientRect().bottom)]")
    ok(g[0] == 47 and g[1] == 15, 'trocar com elas presas mostra o começo do outro painel, sem as abas saírem do lugar'); shot(p, 'presas')

    print('— Ajuda e Mudar o dia')
    abre(p); p.evaluate(f"{Y}=120"); p.wait_for_timeout(200); p.click('[data-vpf-ajuda]', force=True) if False else p.evaluate("document.querySelector('[data-vpf-ajuda]').click()"); p.wait_for_timeout(500); f = p.inner_text('.vpf-fo')
    ok('Como eu vou te ajudar' in f and 'Montei seu roteiro com o que você me contou, pros seus' in f and all(x in f for x in ['Ataco as dívidas na ordem certa', 'Quando cair dinheiro', 'Cada dívida paga']) and 'Refazer as perguntas' in f, 'a ajuda junta o recado do Dito, os três itens e o atalho')
    ok(p.evaluate("document.activeElement.getAttribute('aria-label')") == 'Fechar' and p.evaluate(Y) == 120, 'o foco entra no painel e a página fica onde estava'); shot(p, 'ajuda')
    p.keyboard.press('Escape'); p.wait_for_timeout(400); ok(not p.evaluate("PERFIL.aberta()") and p.evaluate("GWdev.P.key") == 'plano' and p.evaluate("'vpfAjuda' in document.activeElement.dataset") and p.evaluate(Y) == 120, 'Esc fecha só o painel, e o foco volta pro botão')
    p.click('[data-vpf-dia]'); p.wait_for_timeout(500); f = p.inner_text('.vpf-fo'); ok('Você recebe dia 5 (você escolheu). Os pagamentos do plano ficam pro dia 6.' in f and p.evaluate("document.querySelectorAll('.vpf-fo option').length") == 32, 'Mudar o dia: de onde veio, o dia do plano e os 31 dias')
    p.mouse.click(195, 90); p.wait_for_timeout(400); ok(not p.evaluate("PERFIL.aberta()"), 'tocar fora fecha')
    p.click('[data-vpf-dia]'); p.wait_for_timeout(500); p.evaluate("GWdev.S.settingsFresh=false"); p.select_option('[data-vpl-dia]', '12'); p.wait_for_timeout(300)
    ok(p.evaluate("PERFIL.aberta()") and 'Ainda carregando' in p.inner_text('.vpf-fm'), 'se não dá pra salvar, o painel diz ali mesmo'); p.evaluate("GWdev.S.settingsFresh=true")
    p.evaluate("PERFIL.fecha()"); p.wait_for_timeout(300); p.evaluate(f"{Y}=300"); antes = p.evaluate("document.querySelector('.vpf').dataset.x=1"); p.evaluate("document.querySelector('[data-vpf-dia]').click()"); p.wait_for_timeout(450); p.select_option('[data-vpl-dia]', '20'); p.wait_for_timeout(1500)
    ok(p.evaluate("(GWdev.divida.sett()||{}).diaRenda") == 20 and not p.evaluate("PERFIL.aberta()") and p.evaluate("document.querySelector('.vpf').dataset.x") == '1' and abs(p.evaluate(Y) - 300) < 1 and '21 jan' in p.inner_text('#vpf-p-hoje') if hoje.month == 12 and hoje.day > 20 else p.evaluate("(GWdev.divida.sett()||{}).diaRenda") == 20, 'escolheu o dia 20: salva, fecha, recalcula e a página atualiza no lugar')
    p.evaluate("document.querySelector('[data-vpf-ajuda]').click()"); p.wait_for_timeout(400); p.click('.vpf-fo [data-vplano-ob]'); p.wait_for_timeout(900); ok(not p.evaluate("PERFIL.aberta()") and p.evaluate("document.body.classList.contains('onb')"), 'Refazer as perguntas, na ajuda, abre as perguntas de sempre')
    p.reload(); p.wait_for_timeout(6500)

    print('— primeira vez')
    abre(p, 'GWdev.PG.plano({first:true})'); ok('Pronto! Montei seu roteiro' in p.inner_text('.vpl-dito') and 'Seu perfil' in p.inner_text('.vpf-meta') and p.evaluate("document.querySelector('.vpl-dito').compareDocumentPosition(document.querySelector('.vpf-nav'))&4") > 0, 'depois das perguntas, o recado do Dito vem antes das abas'); shot(p, 'primeira-vez')
    p.evaluate("GWdev.divida.view('nu')"); p.wait_for_timeout(900); p.click('[data-vback]'); p.wait_for_timeout(800); ok(p.is_visible('.vpl-dito'), 'e continua lá ao voltar de um detalhe')
    abre(p); ok(not p.is_visible('.vpl-dito'), 'na visita seguinte ele fica só na ajuda')

    print('— carregando, erro e o banco chegando')
    p.evaluate("(()=>{const S=GWdev.S;window.__b={...S.bank};window.__k=[S.txOk,S.prevOk,S.histOk];S.txOk=S.prevOk=S.histOk=false;S.bank={status:'loading'}})()"); abre(p); t = p.inner_text('.vpf')
    ok(p.evaluate("[...document.querySelectorAll('.vpf-p')].map(e=>e.getAttribute('aria-busy')).join()") == 'true,true,true' and 'Atualizando os dados do banco' in t and '5 dívidas' in t and 'Férias na Bahia' in t, 'lendo o banco: marca ocupado e mantém o que já sabe'); shot(p, 'carregando')
    todos = p.evaluate("document.querySelector('.vpf').textContent"); ok('de 100' not in todos and not re.search(r'R\$\u00a00,00', todos) and 'pagamento' not in p.inner_text('.vpf-res') and p.evaluate("!document.querySelector('.vpf-arco,.vpf-m strong')"), 'sem valor provisório: nem nota, nem data, nem zero')
    p.click('#vpf-t-raiox'); p.wait_for_timeout(400); ok(mov(p) == parado, 'sem nota, nada conta')
    p.evaluate("(()=>{const S=GWdev.S;S.bank=window.__b;[S.txOk,S.prevOk,S.histOk]=[true,true,true];GWdev.renderAll()})()"); p.wait_for_timeout(500)
    ok(p.evaluate("!document.querySelector('.vpf-p[aria-busy]')") and est(p)['aba'] == 'raiox' and 'de 100' in p.inner_text('#vpf-p-raiox') and mov(p) == parado, 'o banco chegou: a página se completa sozinha, na mesma aba')
    p.click('#vpf-t-hoje'); p.wait_for_timeout(400); p.evaluate("document.querySelector('[data-vpf-aba=raiox]').click();setTimeout(()=>{GWdev.S.bank={...GWdev.S.bank,caix:9000,status:'ok',fonte:'arquivo',inst:'Banco',conta:900,n:1,cards:[],bancos:[{id:'x',inst:'Banco',nome:'Banco',arquivo:true,dados:true,cartoes:[],conta:900}]};GWdev.S.invOk=true;GWdev.renderAll()},200)"); p.wait_for_timeout(420)
    ok(mov(p)['conta'] is False and p.evaluate("(()=>{const r=GWdev.raiox.agora();return r.nota+''===document.querySelector('.vpf-anel b').textContent&&!document.querySelector('.vpf-cx')})()"), 'dado novo no meio da contagem: para e mostra o novo')
    p.evaluate("GWdev.S.bank={status:'err',code:'network'}"); abre(p); t = p.inner_text('#vpf-p-hoje'); ok('A Pluggy não respondeu agora.' in t and p.is_visible('#vpf-p-hoje [data-vact="retry"]') and p.is_enabled('#vpf-t-roteiro'), 'com erro no banco: o recado e o botão do Início, e as abas seguem abertas'); shot(p, 'erro')

    print('— app em segundo plano e Reduzir Movimento')
    p.evaluate("GWdev.S.bank=window.__b"); abre(p)
    p.evaluate("document.querySelector('[data-vpf-aba=raiox]').click()"); p.wait_for_timeout(150); p.evaluate("Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))"); ok(mov(p) == parado and p.evaluate("!document.querySelector('.vpf-cx,.vpf-pil')"), 'saiu do app no meio: tudo no estado final')
    p.evaluate("delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))"); p.evaluate("document.querySelector('[data-vpf-aba=hoje]').click()"); p.wait_for_timeout(500)
    p.evaluate("document.querySelector('[data-vpf-aba=raiox]').click()"); p.wait_for_timeout(120); p.emulate_media(reduced_motion='reduce'); p.wait_for_timeout(80); ok(mov(p) == parado, 'ligou Reduzir Movimento no meio: idem')
    p.evaluate("document.querySelector('[data-vpf-aba=roteiro]').click()"); a = mov(p); p.evaluate("document.querySelector('[data-dob=cada] summary').click()"); ok(a == parado and p.evaluate("!document.querySelector('.vpf-espera')&&document.querySelector('[data-dob=cada]').open") and est(p)['dobra'] == {'cada': True} and mov(p) == parado, 'com ele ligado, abas, marcos e dobras vão direto pro fim')
    p.evaluate("document.querySelector('[data-vpf-ajuda]').click()"); ok(p.evaluate("PERFIL.aberta()&&!document.querySelector('.vpf-fo').getAnimations().length"), 'e os painéis também'); p.evaluate("PERFIL.fecha()"); ok(not p.evaluate("PERFIL.aberta()"), 'fechar é na hora'); p.emulate_media(reduced_motion='no-preference')

    print('— larguras e letra maior')
    for w in (320, 360, 374, 375, 390, 430):
        p.set_viewport_size({'width': w, 'height': 844}); abre(p); r = []
        for a in ('hoje', 'raiox', 'roteiro'):
            p.evaluate(f"document.querySelector('[data-vpf-aba={a}]').click()"); p.wait_for_timeout(450); r.append(p.evaluate(SOBRA))
        ok(all(x == [[], []] for x in r), f'{w} pt: nada passa da borda e todo alvo tem 44' + ('' if all(x == [[], []] for x in r) else ' ' + json.dumps(r)))
    p.set_viewport_size({'width': 390, 'height': 844})
    for px, cl in ((16, ''), (18, ''), (20, 'big'), (28, 'big huge'), (40, 'big huge')):
        p.evaluate(f"document.documentElement.style.fontSize='{px}px'"); abre(p); r = []; k = p.evaluate("document.querySelector('.vpf').className.replace('vpf','').trim()")
        for a in ('hoje', 'raiox', 'roteiro'):
            p.evaluate(f"document.querySelector('[data-vpf-aba={a}]').click()"); p.wait_for_timeout(450); r.append(p.evaluate(SOBRA))
        st = p.evaluate("getComputedStyle(document.querySelector('.vpf-nav')).position")
        ok(k == cl and all(x == [[], []] for x in r) and st == ('static' if cl else 'sticky'), f'letra {px}: {cl or "uma linha de abas, presa"}' + (', abas empilhadas e soltas' if cl else '') + ('' if all(x == [[], []] for x in r) else ' ' + json.dumps(r)))
    shot(p, 'letra-40'); p.evaluate("document.documentElement.style.fontSize=''")

    print('— sem prioridade, muita conta e quem ainda não contou a renda')
    cod = [p.evaluate(API, ['invite', 'POST', None])['code'] for _ in range(3)]
    q, put2 = conta(br, cod[0]); put2('state', {'perfil': perfil(9000, 1500, 'construtor', ()), 'diaRenda': 5})
    for i in range(11): put2(f'doc/debts/p{i}', D(f'Parcela {i + 1}', 600 + i * 10, 0, 'carne', 3, i, forma='parcelas', parcN=6, parcV=100 + i, nextDue=mes(1, i + 2)))
    q.reload(); q.wait_for_timeout(6500); abre(q); t = q.inner_text('#vpf-p-hoje')
    ok(not q.is_visible('.vpf-urg') and '11 pagamentos' in t and 'Mais 3 pagamentos' in t, 'sem conta grave em atraso, ninguém ganha destaque; o que passa de oito fica em "Mais 3 pagamentos"')
    q.click('[data-dob=pgs] summary'); q.wait_for_timeout(450); ok(q.evaluate("[...document.querySelectorAll('#vpf-p-hoje [data-vpg]')].filter(e=>e.checkVisibility()).length") == 11, 'e abre ali mesmo, com as onze'); shot(q, 'muitas')
    q.context.close()
    q, put3 = conta(br, cod[1]); put3('state', {'perfil': {**perfil(None, None, 'onda', ()), 'respostas': {'hoje': 'zero', 'pega': ['renda'], 'entra': ['freela']}}}); q.reload(); q.wait_for_timeout(6500); abre(q)
    t = q.inner_text('#vpf-p-hoje').replace('\u00a0', ' '); ok('Nada vencendo até' in t and 'Ainda não sei o dia que o seu dinheiro cai' in t and 'Entra por mês\n—' in t and 'Sobra por mês\n—' in t and 'R$ 0,00' not in q.evaluate("document.querySelector('.vpf').textContent").replace('\u00a0', ' '), 'sem renda e sem dívida: diz o que falta, sem inventar zero' + ('' if 'R$ 0,00' not in q.evaluate("document.querySelector('.vpf').textContent").replace('\u00a0', ' ') else ' (tem R$ 0,00)') + ' | ' + t[:260].replace('\n', ' / '))
    q.click('#vpf-t-raiox'); q.wait_for_timeout(500); t = q.inner_text('#vpf-p-raiox'); ok('Ainda não sei quanto entra por mês' in t and 'Refazer as perguntas' in t and 'de 100' not in t and mov(q) == parado, 'o Raio-X sem renda não vira nota zero'); shot(q, 'sem-renda'); q.context.close()

    print('— navegador sem IntersectionObserver')
    q = contexto(br); q.add_init_script("delete window.IntersectionObserver"); q.goto(B + '/'); q.evaluate("t=>localStorage.setItem('gestor-token',t)", p.evaluate("localStorage.getItem('gestor-token')")); q.reload(); q.wait_for_timeout(6500); abre(q); q.click('#vpf-t-roteiro'); q.wait_for_timeout(500)
    ok(q.evaluate("!document.querySelector('.vpf-espera')&&[...document.querySelectorAll('.vpf-st>*')].every(e=>getComputedStyle(e).opacity==='1')"), 'os marcos aparecem todos, parados')
    br.close()
for e in errs: print('  ERRO NO CONSOLE:', e)
print('\n' + ('FALHOU: ' + '; '.join(fails) if fails or errs else 'tudo certo') + f' · fotos em {OUT}')
raise SystemExit(1 if fails or errs else 0)
