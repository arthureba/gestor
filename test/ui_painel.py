# Seus convites: a dona vê quem abriu, entrou e usa; a amiga não vê a página e é avisada do que quem convidou vê.
import os
from playwright.sync_api import sync_playwright
B='http://127.0.0.1:8787'; OUT='/tmp/ui_painel'; os.makedirs(OUT,exist_ok=True)
UA='Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
FECHA=open(__file__.replace('ui_painel.py','ui.py')).read().split('FECHA = """')[1].split('"""')[0]
errs,fails=[],[]
def ok(c,m):
    print(('  ok  ' if c else '  FAIL')+' '+m)
    if not c: fails.append(m)
def ctxo(br,w=390):
    c=br.new_context(viewport={'width':w,'height':844},device_scale_factor=2,user_agent=UA,is_mobile=True,has_touch=True,locale='pt-BR',timezone_id='America/Sao_Paulo')
    c.add_init_script(FECHA);c.add_init_script("try{localStorage.setItem('gestor-cofre-depois','9999999999999')}catch(e){}")
    p=c.new_page();p.on('pageerror',lambda e:errs.append('pageerror: '+str(e)));p.on('console',lambda m:m.type=='error' and 'ERR_TUNNEL' not in m.text and errs.append(m.text));return c,p
def entra(p):
    p.click('#gwNewB');p.wait_for_timeout(3500);p.evaluate("localStorage.setItem('fin-ob-later',String(Date.now()))");p.reload();p.wait_for_timeout(4500)
API="(a)=>fetch('/api/'+a[0],{method:a[1],headers:{authorization:'Bearer '+localStorage.getItem('gestor-token'),'content-type':'application/json'},body:a[2]?JSON.stringify(a[2]):undefined}).then(r=>r.json())"
def txt(p): return p.evaluate("document.querySelector('#sheetBody').innerText")
with sync_playwright() as pw:
    br=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    c,p=ctxo(br);p.goto(B+'/?convite=k7q2mz');p.wait_for_timeout(1500);entra(p)
    cod=[p.evaluate(API,['invite','POST',None])['code'] for _ in range(4)]
    for k,n in zip(cod,['Bia','Nina','Téo','']):
        if n: p.evaluate(API,['painel/'+k,'PATCH',{'nome':n}])
    c2,a=ctxo(br);a.goto(B+'/?convite='+cod[0]);a.wait_for_timeout(1500)
    ok('quem te convidou vê' in a.inner_text('.gw-fine'),'quem entra é avisado antes');a.screenshot(path=OUT+'/0-entrada.png')
    entra(a);a.evaluate("document.body.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))");a.wait_for_timeout(11000)
    a.click('[data-vprofile] >> visible=true');a.wait_for_timeout(700);a.click('#mPriv');a.wait_for_timeout(900);ok('quem te convidou vê' in txt(a),'aviso em Seus dados são seus');a.evaluate("document.querySelector('#sheet').scrollTop=9999");a.wait_for_timeout(400);a.screenshot(path=OUT+'/5-aviso.png');a.click('#sheetBody .vnav [data-vback]')
    a.wait_for_timeout(700);ok('Seus convites' not in txt(a),'amiga não vê a opção')
    c3,b=ctxo(br);b.goto(B+'/?convite='+cod[1]);b.wait_for_timeout(1200)
    p.click('[data-vprofile] >> visible=true');p.wait_for_timeout(800);ok('Seus convites' in txt(p),'dona vê a opção')
    p.evaluate("document.querySelector('#sheetBody [data-vpage=convites]').scrollIntoView({block:'center'})");p.wait_for_timeout(300);p.screenshot(path=OUT+'/1-menu.png')
    p.click('#sheetBody [data-vpage=convites]');p.wait_for_timeout(1800);t=txt(p);p.screenshot(path=OUT+'/2-lista.png')
    ok('Bia' in t and ('No app agora' in t or 'Usando' in t),'Bia usando');ok('Abriu o link' in t,'Nina abriu e não cadastrou');ok('Ainda não abriu o link' in t,'Téo não abriu')
    p.click('#sheetBody [data-pn="%s"]'%cod[0]);p.wait_for_timeout(1200);p.screenshot(path=OUT+'/3-pessoa.png')
    t=txt(p);ok('Tempo por dia' in t and 'Conectou o banco' in t,'detalhe da pessoa');print(t.replace('\n',' | ')[:420])
    p.evaluate("document.querySelector('#sheet').scrollTop=9999");p.wait_for_timeout(500);p.screenshot(path=OUT+'/4-pessoa-fim.png')
    p.fill('#pnNome','Bia S.');p.press('#pnNome','Enter');p.wait_for_timeout(900)
    p.click('#sheetBody [data-vback], .vnav [data-vback]');p.wait_for_timeout(1800);p.screenshot(path=OUT+'/8-volta.png');ok('Bia S.' in txt(p),'nome novo na lista');print(txt(p).replace('\n',' | ')[:200])
    p.click('#sheetBody #mwInv');p.wait_for_timeout(1500);ok('Pra quem é?' in txt(p),'convite novo pede o nome');p.fill('#wiNome','Caio');p.press('#wiNome','Enter');p.wait_for_timeout(800);p.screenshot(path=OUT+'/6-convidar.png')
    r=p.evaluate(API,['painel','GET',None]);ok(any(x['nome']=='Caio' for x in r['lista']),'nome do convite novo guardado')
    for w in (320,430):
        p.set_viewport_size({'width':w,'height':800});p.evaluate("VIO.PG.convites()");p.wait_for_timeout(1500)
        ok(p.evaluate("[...document.querySelectorAll('#sheetBody *')].every(e=>e.getBoundingClientRect().right<=innerWidth+1)"),f'nada vaza em {w}');p.screenshot(path=f'{OUT}/7-{w}.png')
    br.close()
print('\n'.join(errs) or 'sem erros no console');print('tudo certo' if not fails and not errs else f'{len(fails)} falhas')
