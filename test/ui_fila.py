# A vez do troféu: com demora de rede de verdade (150 ms), o aviso de troféu espera o golpe acabar e,
# quando a dívida é quitada, espera o "Dito e feito!" fechar. Sem a demora o defeito não aparece: o servidor
# local responde em 10 ms, e a tela (que se atualiza antes da resposta) não chega a passar na frente.
# uso: ./test/run.sh && python3 test/ui_fila.py
from playwright.sync_api import sync_playwright
B = 'http://127.0.0.1:8787'
UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
errs = []
# anota quando cada coisa aparece, contando do toque em Registrar
SONDA = """(()=>{const L={},t0=performance.now(),m=k=>{if(!(k in L))L[k]=Math.round(performance.now()-t0)};window.__L=L;
 document.addEventListener('click',e=>{if(e.target.closest('[data-pay]'))m('registrar')},true);
 const iv=setInterval(()=>{const p=document.getElementById('cqPop');if(p&&p.classList.contains('on'))m('aviso');const g=document.querySelector('.da-golpe .da-som');if(g)m('numero');
  if(g&&/Derrotado/.test(g.textContent))m('derrotado');if(document.getElementById('vDitoF'))m('dito');else if('dito' in L)m('dito_fechou')},16);
 setTimeout(()=>clearInterval(iv),20000)})()"""
# as comemorações grandes (troféu de ouro de quem acabou de chegar) fecham sozinhas. Cada uma é fechada na vez
# dela: a marca de "já mandei fechar" sai quando a comemoração some, então a seguinte nunca fica esquecida aberta.
FECHA = """(()=>{const ver=()=>{for(const id of ['t3','cqv']){const t=document.getElementById(id);if(!t)continue;
  if(t.hidden){if(t.dataset.auto)t.dataset.auto='';continue}
  if(!t.dataset.auto){t.dataset.auto='1';setTimeout(()=>{if(!t.hidden)document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));setTimeout(()=>{t.dataset.auto='';ver()},500)},300)}}};
 const go=()=>new MutationObserver(ver).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','class']});
 if(document.documentElement)go();else document.addEventListener('DOMContentLoaded',go)})()"""
# A conta de teste pula o primeiro acesso, então não tem onde guardar os troféus (isso só é gravado depois do
# perfil): a cada recarga eles passam de novo, comemorações e aviso. A medida só começa com a tela quieta,
# senão um aviso que sobrou da recarga conta como se fosse o do golpe.
NA_TELA = "(()=>{const v=i=>{const e=document.getElementById(i);return !!e&&!e.hidden},p=document.getElementById('cqPop');return v('t3')||v('cqv')||!!(p&&p.classList.contains('on'))})()"
def calmo(page, quieto=2000, limite=25000):
    livre = 0
    for _ in range(limite // 100):
        livre = 0 if page.evaluate(NA_TELA) else livre + 100
        if livre >= quieto: return
        page.wait_for_timeout(100)
    raise AssertionError('os troféus da recarga não pararam de passar')
def nova(page, nome, total):
    page.click('#vPlus'); page.wait_for_timeout(600); page.click('#sheetBody [data-act=debt]'); page.wait_for_timeout(500)
    page.fill('#dfName', nome); page.fill('#dfTotal', total); page.fill('#dfPaid', '0')
    page.click('#debtForm [type=submit]'); page.wait_for_timeout(1200)
def abre(page, nome):
    for _ in range(6):
        if nome in (page.get_attribute('#vStage .vmon', 'aria-label') or ''): break
        page.click('#vStage [data-vdnav="1"]'); page.wait_for_timeout(900)
    else: raise AssertionError('não achei na arena: ' + nome)
    page.click('#vStage .vmon'); page.wait_for_timeout(1200)
def paga(page, cdp, nome, valor, quita=False):
    page.goto(B + '/#dividas'); page.reload(); page.wait_for_timeout(4500)
    abre(page, nome); calmo(page); page.evaluate(SONDA); page.evaluate("(()=>{const d=document.querySelector('.da-d[data-d=pagar]');if(d)d.open=true})()"); page.fill('#payIn', valor)
    cdp.send('Network.emulateNetworkConditions', {'offline': False, 'latency': 150, 'downloadThroughput': -1, 'uploadThroughput': -1})
    page.click('#sheetBody [data-pay]')
    if quita:
        page.wait_for_selector('#vDitoF', timeout=6000); page.wait_for_timeout(2000); page.click('[data-dito-ok]'); page.wait_for_timeout(3000)
    else: page.wait_for_timeout(6000)
    cdp.send('Network.emulateNetworkConditions', {'offline': False, 'latency': 0, 'downloadThroughput': -1, 'uploadThroughput': -1})
    L = page.evaluate('__L'); z = L.get('registrar', 0); L = {k: v - z for k, v in L.items() if k != 'registrar'}
    print(f'{nome} {valor}:', ' · '.join(f'{k} {v}' for k, v in sorted(L.items(), key=lambda x: x[1])))
    return L
with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = br.new_context(viewport={'width': 390, 'height': 844}, user_agent=UA, is_mobile=True, has_touch=True, locale='pt-BR', timezone_id='America/Sao_Paulo')
    ctx.add_init_script(FECHA); ctx.add_init_script("try{localStorage.setItem('gestor-cofre-depois','9999999999999')}catch(e){}")
    page = ctx.new_page(); page.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    cdp = ctx.new_cdp_session(page); cdp.send('Network.enable')
    page.goto(B + '/?convite=k7q2mz'); page.wait_for_timeout(1500)
    (page.click('#gwGo') if page.is_visible('#gwGo') else None); page.wait_for_timeout(400); page.click('#gwNewB'); page.wait_for_timeout(3500)
    page.evaluate("localStorage.setItem('fin-ob-later', String(Date.now()))")
    page.goto(B + '/#dividas'); page.reload(); page.wait_for_timeout(9000)  # os troféus de quem acabou de chegar passam antes
    nova(page, 'Cartão do teste', '4.000'); nova(page, 'Conta de luz', '230'); page.wait_for_timeout(5500)

    # 1) golpe que rende troféu (passa de 25% do total pago): o aviso só desce depois do golpe
    L = paga(page, cdp, 'Cartão do teste', '1100')
    assert 'numero' in L, 'o golpe não aconteceu'
    assert 'aviso' in L, 'o troféu de 25% do caminho não veio'
    assert L['aviso'] >= L['numero'] + 900, f"o aviso desceu em cima do golpe (aviso {L['aviso']} ms, golpe {L['numero']} ms)"

    # 2) quitou: nó cai, "Derrotado!", "Dito e feito!" e só depois de fechar vem o troféu da primeira quitação
    L = paga(page, cdp, 'Conta de luz', '230', quita=True)
    for k in ('numero', 'derrotado', 'dito', 'dito_fechou', 'aviso'): assert k in L, 'faltou: ' + k
    # a sonda olha a cada 16 ms: o Dito fechar e o troféu descer podem cair na mesma olhada
    assert L['numero'] <= L['derrotado'] < L['dito'] < L['dito_fechou'] <= L['aviso'], f'fora de ordem: {L}'
    assert L['aviso'] - L['dito_fechou'] < 1500, f"o troféu demorou demais depois do Dito ({L['aviso'] - L['dito_fechou']} ms)"
    br.close()
assert not errs, errs
print('fila do troféu: tudo certo')
