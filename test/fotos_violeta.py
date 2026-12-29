# Fotografa o app no visual Violeta com uma conta cheia (entrada completa, banco, sonhos, agenda e avisos).
import sys, time, json
from playwright.sync_api import sync_playwright
B = 'http://127.0.0.1:8787'
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1 GestorApp/1'
OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/ui/v'
W = int(sys.argv[2]) if len(sys.argv) > 2 else 390
H = int(sys.argv[3]) if len(sys.argv) > 3 else 844
ONLY_MAIN = len(sys.argv) > 4 and sys.argv[4] == 'main'
errs = []
def until(page, js, timeout=20000):
    t0 = time.time()
    while time.time() - t0 < timeout / 1000:
        if page.evaluate(js): return True
        page.wait_for_timeout(250)
    raise AssertionError('esperei demais: ' + js)
with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
    ctx = br.new_context(viewport={'width': W, 'height': H}, device_scale_factor=2, user_agent=UA, is_mobile=True, has_touch=True, locale='pt-BR', timezone_id='America/Sao_Paulo', permissions=['microphone'])
    ctx.add_init_script("document.addEventListener('DOMContentLoaded',()=>{const st=document.createElement('style');st.textContent='#t3{display:none!important}';document.head.appendChild(st)})")
    ctx.add_init_script("try{localStorage.setItem('gestor-cofre-depois','9999999999999')}catch(e){}")  # o convite do cofre não entra na frente das fotos
    ctx.add_init_script("""(()=>{const go=()=>new MutationObserver(()=>{for(const id of ['t3','cqv']){const t=document.getElementById(id);if(t&&!t.hidden&&!t.dataset.auto){t.dataset.auto='1';setTimeout(()=>{document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));setTimeout(()=>{t.dataset.auto=''},500)},300)}}}).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','class']});if(document.documentElement)go();else document.addEventListener('DOMContentLoaded',go)})()""")  # a comemoração dos troféus de teste fecha sozinha
    page = ctx.new_page()
    page.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    page.on('console', lambda m: m.type == 'error' and errs.append('console: ' + m.text))
    shot = lambda n, full=False: page.screenshot(path=f'{OUT}-{n}.png', full_page=full)
    page.goto(B + '/?convite=k7q2mz'); page.wait_for_timeout(1500); shot('00-convite')
    page.click('#gwNewB'); page.wait_for_timeout(4000)
    ty = lambda: page.evaluate("document.getElementById('ob').dataset.ty")
    seen = set()
    for _ in range(40):
        t = ty(); page.wait_for_timeout(450)
        if t not in seen: seen.add(t); shot('ob-' + t)
        if t in ('intro', 'trust'): page.click('#obCard [data-obgo]')
        elif t == 'text': page.fill('#obIn', 'Ana'); page.click('#obCard [data-obgo]')
        elif t == 'date': page.fill('#obIn', '1994-05-12'); page.click('#obCard [data-obgo]')
        elif t == 'money': page.fill('#obIn', '4800'); page.click('#obCard [data-obgo]')
        elif t == 'multi': page.click('#obCard .opt'); page.wait_for_timeout(250); shot('ob-multi-on'); page.click('#obCard [data-obgo]')
        elif t in ('one', 'tone'): page.click('#obCard .opt'); page.wait_for_timeout(600)
        elif t == 'dream':
            page.fill('#obDn', 'Viagem pro Japão'); page.fill('#obDc', '18000'); page.click('#obCard [data-k=prazo] .opt'); page.wait_for_timeout(200); shot('ob-dream-cheio'); page.click('#obCard [data-obgo]')
        elif t == 'debts':
            page.fill('#dvTxt', 'Devo uns 3 mil no cartão do Nubank, 800 pro meu irmão, 18 parcelas de 450 da moto e a luz tá atrasada, 230.')
            page.click('#dvGo'); page.wait_for_selector('#obCard .dvi', timeout=15000); page.wait_for_timeout(300); shot('ob-debts-lista'); page.click('#obCard [data-obgo]')
        elif t == 'bank':
            page.wait_for_timeout(500)
            page.click('#obCard [data-bkm=pluggy]'); page.wait_for_timeout(500)
            page.fill('#obBkId', 'client-abc-123'); page.fill('#obBkSec', 'segredo-bom-123'); page.fill('#obBkItem', 'item-123')
            page.click('#bkGo'); page.wait_for_selector('#obCard .bkok', timeout=15000); page.click('#obCard [data-obgo]')
        elif t == 'load': until(page, "document.getElementById('ob').dataset.ty!=='load'", 60000)
        elif t == 'result': page.click('#obCard [data-obdito]'); page.wait_for_timeout(1200); page.click('#obCard [data-obfim]'); page.wait_for_timeout(3500); page.evaluate("(document.getElementById('scrim')||{click(){}}).click()"); page.wait_for_timeout(900); break
    page.wait_for_timeout(2500)
    ctx.storage_state(path='/tmp/ui/state.json')
    page.evaluate("""(()=>{const A=[{id:'a1',title:'Entraram R$ 2.400',msg:'Salário caiu. Separa 10% pros sonhos antes de qualquer coisa.',kind:'in',at:Date.now()-120000,read:false},{id:'a2',title:'Saiu R$ 86',msg:'iFood de novo. Ainda cabe na comida do mês, mas tá no limite.',kind:'out',cat:'comida',at:Date.now()-3600000,read:false}];Object.defineProperty(GWdev.S,"alerts",{get:()=>A,set:()=>{},configurable:true});GWdev.renderAlerts()})()""")
    page.wait_for_timeout(900)
    shot('10-inicio'); shot('11-inicio-cheio', True)
    for n, js in [('12-inicio-meio', 'scrollTo(0,640)'), ('13-inicio-fim', 'scrollTo(0,99999)')]:
        page.evaluate(js); page.wait_for_timeout(500); shot(n)
    page.evaluate('scrollTo(0,0)'); page.wait_for_timeout(300)
    page.click('.vdock a[data-t=agenda]'); page.wait_for_timeout(900); shot('20-agenda')
    page.click('#vWeek'); page.wait_for_timeout(700); shot('21-agenda-semana'); page.click('#vWeek'); page.wait_for_timeout(500)
    page.click('.vdock a[data-t=dividas]'); page.wait_for_timeout(1200); shot('30-dividas')
    page.click('[data-vdnav="1"]'); page.wait_for_timeout(800); shot('31-dividas-proxima')
    page.evaluate('scrollTo(0,99999)'); page.wait_for_timeout(500); shot('32-dividas-fim'); page.evaluate('scrollTo(0,0)')
    if ONLY_MAIN:
        print('erros:', errs or 'nenhum'); br.close(); sys.exit(0)
    def fecha():
        page.evaluate("document.querySelector('#scrim').click()"); page.wait_for_timeout(650)
    def go(n, fn, wait=900):
        try:
            fn(); page.wait_for_timeout(wait); shot(n)
        except Exception as e:
            print('falhou', n, str(e)[:200])
        fecha()
    page.click('.vdock a[data-t=dividas]'); page.wait_for_timeout(600)
    go('40-divida', lambda: page.click('.vdcard'))
    page.click('.vdock a[data-t=inicio]'); page.wait_for_timeout(700)
    go('41-minha-conta', lambda: page.click('#vBankBox [data-vpage="saldo"]'))
    go('42-teto', lambda: page.click('[data-vpage=teto]'))
    go('43-movimentacoes', lambda: page.evaluate('void GWdev.PG.historico()'))
    go('43b-movimento', lambda: (page.evaluate('void GWdev.PG.historico()'), page.wait_for_timeout(700), page.click('#sheetBody [data-vtx]')))
    go('43c-resumo', lambda: (page.evaluate('void GWdev.PG.historico()'), page.wait_for_timeout(700), page.click('#sheetBody .vnav [data-vpage=resumo]')))
    go('44-avisos', lambda: page.click('[data-vavisos] >> visible=true'))
    go('45-adicionar', lambda: page.click('#vPlus'))
    go('46-perfil', lambda: page.click('[data-vprofile] >> visible=true'))
    go('47-tom', lambda: (page.click('[data-vprofile] >> visible=true'), page.wait_for_timeout(700), page.click('#sheetBody [data-vpage=tom]')))
    go('47b-dados', lambda: (page.click('[data-vprofile] >> visible=true'), page.wait_for_timeout(700), page.click('#sheetBody #mPerfil')))
    go('48-nova-divida', lambda: (page.click('#vPlus'), page.wait_for_timeout(700), page.click('#sheetBody [data-act=debt]')))
    page.click('.vdock a[data-t=sonhos]'); page.wait_for_timeout(900); shot('49b-aba-sonhos')
    go('49-sonho', lambda: page.click('.vsh-b'))
    for r in ('dividas', 'sobra', 'prazo'): go('49c-conta-pro-dito-' + r, lambda r=r: page.click(f'.vsp-o [data-safasta={r}]'))
    go('50-conquistas', lambda: page.click('#vCq .vach'), 1300)
    page.click('.vdock a[data-t=dividas]'); page.wait_for_timeout(700); go('50b-score', lambda: page.click('#vDsc [data-ir=nome]'), 1300)
    page.click('.vdock a[data-t=inicio]'); page.wait_for_timeout(700)
    go('51-dividir', lambda: (page.click('#vPlus'), page.wait_for_timeout(700), page.click('#sheetBody [data-act=split]')))
    go('52-compromisso', lambda: (page.click('#vPlus'), page.wait_for_timeout(700), page.click('#sheetBody [data-act=ag]')))
    go('53-privacidade', lambda: (page.click('[data-vprofile] >> visible=true'), page.wait_for_timeout(700), page.click('#sheetBody #mPriv')))
    page.evaluate('scrollTo(0,0)')
    go('65-banco', lambda: (page.click('[data-vprofile] >> visible=true'), page.wait_for_timeout(700), page.click('#sheetBody #mwBank')), 1500)
    page.goto(B + '/#gestor'); page.wait_for_timeout(3000); shot('60-conversa')
    print('erros:', errs or 'nenhum')
    br.close()
