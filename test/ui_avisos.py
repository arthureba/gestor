# Avisos no celular: o cartão do Início enquanto estão desligados, a página Notificações com a última olhada no
# banco, e o "Buscar dado novo agora" de quem conecta pelo Meu Pluggy. Roda depois de ./test/run.sh.
import json, os, datetime, time
from playwright.sync_api import sync_playwright
B = 'http://127.0.0.1:8787'; M = 'http://127.0.0.1:8790'
OUT = '/tmp/ui_avisos'; os.makedirs(OUT, exist_ok=True)
UA = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
AQUI = os.path.dirname(os.path.abspath(__file__))
FECHA = open(AQUI + '/ui.py').read().split('FECHA = """')[1].split('"""')[0]
errs, fails = [], []
def ok(c, m):
    print(('  ok  ' if c else '  FAIL') + ' ' + m)
    if not c: fails.append(m)
n = 0
def shot(p, nome):
    global n; n += 1; p.screenshot(path=f'{OUT}/{n:02d}-{nome}.png')
# navegador de mentira pros avisos: a permissão e a inscrição que o teste quiser (o Chrome sem tela não tem serviço de push)
FALSO = """(()=>{const L=(k,v)=>v===undefined?localStorage.getItem(k):localStorage.setItem(k,v);
 const perm=()=>L('t-perm')||'default';
 class N{static get permission(){return perm()}static async requestPermission(){L('t-perm',L('t-responde')||'granted');return perm()}}
 Object.defineProperty(window,'Notification',{value:N,configurable:true});
 if(!('PushManager' in window))window.PushManager=function(){};
 const novo=()=>{const id=L('t-ep')||'cel-a',ep='https://127.0.0.1:8790/push/'+id;return {endpoint:ep,options:{applicationServerKey:null},unsubscribe:async()=>{L('t-sub','');L('t-ep','cel-'+Math.random().toString(36).slice(2,7));return true},
   toJSON:()=>({endpoint:ep,keys:{p256dh:'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM',auth:'tBHItJI5svbpez7KI4CCXg'}})}};
 const pm={getSubscription:async()=>L('t-sub')?novo():null,subscribe:async()=>{if(L('t-falha'))throw new DOMException('x','AbortError');L('t-sub','1');return novo()}};
 Object.defineProperty(navigator.serviceWorker,'ready',{get:()=>Promise.resolve({pushManager:pm}),configurable:true})})()"""
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, user_agent=UA, is_mobile=True, has_touch=True, locale='pt-BR', timezone_id='America/Sao_Paulo')
    ctx.add_init_script(FECHA); ctx.add_init_script(FALSO)
    ctx.add_init_script("try{localStorage.setItem('gestor-cofre-depois','9999999999999');localStorage.setItem('desatou-avisos-teste','1')}catch(e){}")
    page = ctx.new_page()
    page.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    page.on('console', lambda m: m.type == 'error' and 'status of 4' not in m.text and 'ERR_' not in m.text and errs.append('console: ' + m.text))
    mock = lambda q: page.request.get(M + q)
    horas = lambda h: (datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(hours=h)).strftime('%Y-%m-%dT%H:%M:%S.000Z')
    page.goto(B + '/?convite=k7q2mz'); page.wait_for_timeout(1800); page.click('#gwNewB'); page.wait_for_timeout(3500)
    tok = page.evaluate("localStorage.getItem('gestor-token')")
    api = lambda path, metodo, corpo=None: page.evaluate("""([tok,path,m,d])=>fetch('/api/'+path,{method:m,headers:{authorization:'Bearer '+tok,'content-type':'application/json'},body:d==null?undefined:JSON.stringify(d)}).then(r=>r.json())""", [tok, path, metodo, corpo])
    api('state', 'PUT', {'data': {'perfil': {'v': 1, 'tipo': 'recomeco', 'tracos': [], 'tom': 'lata', 'nome': 'Ana', 'nasc': '1994-05-10', 'renda': 3500, 'varia': False, 'sobra': 600, 'respostas': {'hoje': 'vermelho', 'pega': ['dividas'], 'motivo': ['dividas'], 'entra': ['salario'], 'renda': 3500, 'sobra': 600}, 'at': 1766000000000}}})
    ok(page.inner_text('#vAvs') == '', 'sem banco, não pede pra ligar aviso')
    mock('/_set?fixo=' + horas(5)); api('bank/config', 'POST', {'clientId': 'client-abc-123', 'clientSecret': 'segredo-bom-123', 'itemId': 'item-mp-nu'})
    abre = lambda: (page.reload(), page.wait_for_timeout(9000))

    print('— desligados')
    abre(); ok('Quer que eu te avise?' in page.inner_text('#vAvs'), 'cartão no Início'); shot(page, 'cartao')
    if page.is_visible('#vAvs .vfaixa-b'): page.click('#vAvs .vfaixa-b'); page.wait_for_timeout(500); shot(page, 'folha'); page.click('.vfolha [data-avliga]')  # com coisa urgente em cima, o pedido é a faixa embaixo do sonho, e ela abre a folha
    else: page.click('#vAvs .vdito [data-avliga]')
    page.wait_for_timeout(1800)
    ok(page.inner_text('#vAvs') == '' and api('push/estado', 'GET')['aparelhos'] == 1, 'um toque liga: o cartão some e o aparelho fica inscrito')
    abre(); ok(page.inner_text('#vAvs') == '', 'ligado, não aparece mais')

    print('— a inscrição sumiu ou morreu')
    page.evaluate("localStorage.setItem('t-sub','')"); mock('/_pusherro?code=410&n=1'); api('push/test', 'POST', {}); ok(api('push/estado', 'GET')['aparelhos'] == 0, 'o servidor ficou sem aparelho')
    abre(); ok(api('push/estado', 'GET')['aparelhos'] == 1 and page.inner_text('#vAvs') == '', 'abrir o app inscreve de novo sozinho, com endereço novo')

    print('— página Notificações')
    api('push/checkin', 'POST', {}); page.evaluate("GWdev.avisos.pagina()"); page.wait_for_timeout(2500); shot(page, 'pagina')
    t = page.inner_text('#sheetBody'); ok('Ligadas' in t and 'Última olhada no banco' in t and 'agora' in t and ('há 5 h' in t or 'ontem às' in t), 'mostra a última olhada e o último dado do banco')  # de madrugada, 5 horas atrás é ontem
    ok('1 vez por dia' in t, 'diz que o Pluggy Passport só busca uma vez por dia')
    page.click('[data-vact="meupluggy"]'); page.wait_for_timeout(900); shot(page, 'meu-pluggy'); ok('Buscar agora no banco' in page.inner_text('#sheetBody') and page.get_attribute('[data-avmp]', 'href') == 'https://passport.pluggy.ai', 'ensina a puxar na hora')
    page.evaluate("GWdev.PG.saldo()"); page.wait_for_timeout(900); ok('Buscar dado novo agora' in page.inner_text('#sheetBody'), 'também em Minha conta')
    mock('/_set?fixo=' + horas(50)); abre(); ok('Sem dado novo do banco há 2 dias' in page.inner_text('#vBankBox') and page.locator('#vBankBox [data-vact="meupluggy"]').count() == 1, 'dado velho: o Atualizar leva pro Meu Pluggy'); shot(page, 'dado-velho')

    print('— não deixou, agora não')
    page.evaluate("localStorage.setItem('t-perm','denied')"); abre(); ok('bloqueados' in page.inner_text('#vAvs'), 'bloqueado nos Ajustes: diz onde liberar'); shot(page, 'bloqueado')
    page.evaluate("localStorage.setItem('t-perm','default')"); abre(); page.click('#vAvs [data-avx]:visible'); page.wait_for_timeout(500); ok(page.inner_text('#vAvs') == '', 'agora não: some'); abre(); ok(page.inner_text('#vAvs') == '', 'e fica quieto por 7 dias')

    print('— iPhone pelo Safari (sem instalar)')
    c2 = br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, user_agent=IOS, is_mobile=True, has_touch=True, locale='pt-BR', timezone_id='America/Sao_Paulo')
    c2.add_init_script(FECHA); c2.add_init_script(f"localStorage.setItem('gestor-token','{tok}');localStorage.setItem('gestor-cofre-depois','9999999999999');localStorage.setItem('desatou-avisos-teste','1')")
    p2 = c2.new_page(); p2.goto(B + '/'); p2.wait_for_timeout(9000); ok(p2.inner_text('#vAvs') == '', 'não pede o que não dá pra ligar')
    p2.evaluate("GWdev.avisos.pagina()"); p2.wait_for_timeout(900); ok('instalada na Tela de Início' in p2.inner_text('#sheetBody'), 'a página explica como instalar')
    print('erros:', errs or 'nenhum'); br.close()
print('\n' + (f'{len(fails)} falhas: ' + '; '.join(fails) if fails or errs else 'tudo certo'))
raise SystemExit(1 if fails or errs else 0)
