# Movimento V4: a abertura pelo "d" e o "d" no puxar pra atualizar do Início.
# Rodar depois de ./test/run.sh. Fotos em /tmp/ui/mv-*.png.
from playwright.sync_api import sync_playwright
B='http://127.0.0.1:8787'
UA='Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
FECHA=open(__file__.replace('ui_abertura.py','ui.py')).read().split('FECHA = """')[1].split('"""')[0]
errs,fails=[],[]
def ok(c,m):
    print(('  ok  ' if c else '  FAIL')+' '+m)
    if not c: fails.append(m)
def ctx_new(br,reduced=False):
    c=br.new_context(viewport={'width':390,'height':844},device_scale_factor=2,user_agent=UA,is_mobile=True,has_touch=True,locale='pt-BR',timezone_id='America/Sao_Paulo',reduced_motion='reduce' if reduced else 'no-preference')
    c.add_init_script(FECHA);c.add_init_script("try{localStorage.setItem('gestor-cofre-depois','9999999999999')}catch(e){}");return c
def watch(p):
    p.on('pageerror',lambda e:errs.append('pageerror: '+str(e)));p.on('console',lambda m:m.type=='error' and 'status of 4' not in m.text and 'status of 5' not in m.text and errs.append('console: '+m.text))
import time,urllib.request
def mock(q):
    urllib.request.urlopen('http://127.0.0.1:8790/_down?'+q,timeout=5).read()
def ate(p,expr,timeout=8000):
    t=time.time()+timeout/1000
    while time.time()<t:
        if p.evaluate(expr):return True
        time.sleep(0.01)
    raise TimeoutError(expr)
def conta(p,rx):
    return p.evaluate("(rx)=>performance.getEntriesByType('resource').filter(r=>new RegExp(rx).test(r.name)).length",rx)
with sync_playwright() as pw:
    br=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    # 1) sem conta: a abertura roda sobre a tela de entrar
    c=ctx_new(br);p=c.new_page();watch(p)
    p.goto(B+'/?convite=k7q2mz');p.wait_for_timeout(700)
    ok(p.evaluate("!!document.querySelector('.ds-abre canvas')"),'sem conta: o "d" roda sobre a tela de entrar')
    p.screenshot(path='/tmp/ui/mv-01-entrar-700ms.png');p.wait_for_timeout(2600)
    ok(p.evaluate("!document.querySelector('.ds-abre')"),'a camada da abertura sai no fim')
    ok(p.evaluate("document.getElementById('launch').classList.contains('off')"),'a tela de lançamento roxa some')
    p.click('#gwGo');p.wait_for_timeout(300);p.click('#gwNewB');p.wait_for_timeout(3500)
    ok(p.evaluate("!document.querySelector('.ds-abre')"),'depois de entrar não roda de novo')
    tok=p.evaluate("localStorage.getItem('gestor-token')")
    p.evaluate("""(t)=>fetch('/api/bank/config',{method:'POST',headers:{authorization:'Bearer '+t,'content-type':'application/json'},body:JSON.stringify({clientId:'client-abc-123',clientSecret:'segredo-bom-123',itemId:'item-123'})})""",tok)
    c.close()
    # 2) com conta, sessão nova: a abertura roda sobre o Início
    c=ctx_new(br);c.add_init_script("try{localStorage.setItem('gestor-token','%s');localStorage.setItem('fin-ob-later',String(Date.now()))}catch(e){}"%tok)
    p=c.new_page();watch(p);p.goto(B+'/')
    ate(p,"!!document.querySelector('.ds-abre canvas')")
    t0=p.evaluate("performance.now()")
    cq=[]
    for ms,nome in [(500,'02-desenho'),(1250,'03-reflexo'),(1680,'04-curva'),(1900,'05-passagem')]:
        ate(p,"performance.now()>=%d"%(t0+ms));p.screenshot(path='/tmp/ui/mv-%s.png'%nome);cq.append(p.evaluate("!!(document.getElementById('cqPop')&&document.getElementById('cqPop').classList.contains('on'))"))
    p.wait_for_timeout(900)
    ok(p.evaluate("!document.querySelector('.ds-abre')"),'abertura termina e sai (2,2 s)')
    ok(not any(cq),'o aviso de troféu espera a abertura acabar')
    try:ate(p,"!!(document.getElementById('cqPop')&&document.getElementById('cqPop').classList.contains('on'))",4000);apareceu=True
    except TimeoutError:apareceu=False
    ok(apareceu,'e aparece depois')
    p.screenshot(path='/tmp/ui/mv-06-inicio.png')
    p.reload();p.wait_for_timeout(1500)
    ok(p.evaluate("!document.querySelector('.ds-abre')"),'recarregar na mesma sessão não repete a abertura')
    p.wait_for_timeout(3000)
    # 3) puxar pra atualizar com o dedo (toque de verdade)
    p.wait_for_timeout(2500)
    cdp=c.new_cdp_session(p)
    def touch(t,y):cdp.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[] if t=='touchEnd' else [{'x':195,'y':y}]})
    n0=conta(p,r'/api/(data|bank)')
    touch('touchStart',220)
    for y in range(226,384,8):touch('touchMove',y);p.wait_for_timeout(16)
    p.screenshot(path='/tmp/ui/mv-07-puxando.png')
    ok(p.evaluate("GWdev.mov.puxa.state")=='drag','o "d" acompanha o dedo')
    touch('touchEnd',384);p.wait_for_timeout(150)
    ok(p.evaluate("GWdev.mov.puxa.state")=='refresh','soltou depois do limite: atualiza')
    p.screenshot(path='/tmp/ui/mv-08-atualizando.png')
    ate(p,"GWdev.mov.puxa.state==='idle'",20000)
    n1=conta(p,r'/api/(data|bank)')
    ok(n1>n0,'fez a atualização real (dados e banco): %d pedidos'%(n1-n0))
    ok(p.evaluate("document.querySelector('.app').style.translate||''") in ('','none','0px 0px'),'o Início volta pro lugar')
    # puxão curto: recolhe sem pedir nada
    n2=conta(p,r'/api/bank')
    touch('touchStart',220)
    for y in range(226,262,6):touch('touchMove',y);p.wait_for_timeout(16)
    touch('touchEnd',262);p.wait_for_timeout(700)
    n3=conta(p,r'/api/bank')
    ok(p.evaluate("GWdev.mov.puxa.state")=='idle' and n3==n2,'puxão curto recolhe sem pedir nada')
    # botão acessível; banco fora do ar: avisa a falha
    mock('item=item-123')
    ok(p.evaluate("document.getElementById('dsAtualizar').textContent")=='Atualizar o Início','tem o botão Atualizar pra leitor de tela')
    p.evaluate("document.getElementById('dsAtualizar').click()");p.wait_for_timeout(300)
    ok(p.evaluate("GWdev.mov.puxa.state")!='idle','o botão dispara a atualização sem arrastar')
    ate(p,"GWdev.mov.puxa.state==='idle'",20000);p.wait_for_timeout(300)
    st=p.evaluate("[...document.querySelectorAll('[role=status]')].map(x=>x.textContent).join('|')");print('    leitor de tela:',st)
    ok('possível atualizar' in st,'banco fora do ar: o "d" avisa que não atualizou')
    ok(p.evaluate("(document.getElementById('toast')||{}).textContent||''").startswith('O banco não respondeu'),'e mostra o aviso: '+p.evaluate("(document.getElementById('toast')||{}).textContent||''"))
    p.screenshot(path='/tmp/ui/mv-09-falha.png')
    ok('1.234' in p.evaluate("document.querySelector('.app').innerText") and 'deu erro' not in p.evaluate("document.querySelector('.app').innerText"),'banco fora do ar: o saldo de antes continua na tela')
    p.screenshot(path='/tmp/ui/mv-10-falha-depois.png')
    mock('item=item-123&off=1');p.wait_for_timeout(300)
    # dedo começando numa camada por cima do Início (aviso, comemoração): não puxa
    p.evaluate("(()=>{const d=document.createElement('div');d.id='capa';d.style.cssText='position:fixed;inset:0;z-index:80;background:#0008';document.body.appendChild(d)})()")
    touch('touchStart',220)
    for y in range(226,384,8):touch('touchMove',y);p.wait_for_timeout(16)
    touch('touchEnd',384);p.wait_for_timeout(300)
    ok(p.evaluate("GWdev.mov.puxa.state")=='idle','dedo numa camada por cima: não puxa')
    p.evaluate("document.getElementById('capa').remove()")
    # com uma página aberta (sheet), também não
    p.evaluate("document.querySelector('[data-vpage=plano]')?document.querySelector('[data-vpage=plano]').click():0");p.wait_for_timeout(200)
    p.evaluate("openSheet('<h2 class=\"ftitle\">Teste</h2><p>oi</p>')");p.wait_for_timeout(500)
    touch('touchStart',300)
    for y in range(306,464,8):touch('touchMove',y);p.wait_for_timeout(16)
    touch('touchEnd',464);p.wait_for_timeout(300)
    ok(p.evaluate("GWdev.mov.puxa.state")=='idle','com uma página aberta: não puxa')
    c.close()
    # 4) Reduzir Movimento: abre direto
    c=ctx_new(br,reduced=True);c.add_init_script("try{localStorage.setItem('gestor-token','%s');localStorage.setItem('fin-ob-later',String(Date.now()))}catch(e){}"%tok)
    p=c.new_page();watch(p);p.goto(B+'/');p.wait_for_timeout(2500)
    ok(p.evaluate("!document.querySelector('.ds-abre')") and p.evaluate("document.getElementById('launch').classList.contains('off')"),'Reduzir Movimento: abre direto, sem o "d"')
    c.close();br.close()
print('\n'.join(errs) or 'sem erros no console');print('tudo certo' if not fails and not errs else '%d falhas, %d erros'%(len(fails),len(errs)))
