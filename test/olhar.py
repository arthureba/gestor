# Abre o app já com a conta de teste (estado salvo pelo fotos_violeta.py) e tira fotos de passos rápidos.
# uso: python3 test/olhar.py SAIDA LARGURA "passo1" "passo2" ...   (cada passo: js:código | click:seletor | shot:nome | wait:ms | goto:#aba | full:nome)
#      --calmo liga o Reduzir movimento; --ilha simula a área segura do iPhone com ilha (59 em cima, 34 embaixo), que é
#      como o app aparece instalado na Tela de Início: sem isso, o que fica atrás do relógio e da barra de baixo não aparece nas fotos
import sys, json
from playwright.sync_api import sync_playwright
B='http://127.0.0.1:8787'
UA='Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1 GestorApp/1'
out,W=sys.argv[1],int(sys.argv[2]);steps=sys.argv[3:]
H=int(W*844/390) if W>360 else (740 if W==360 else 640)
errs=[]
with sync_playwright() as p:
    br=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=br.new_context(viewport={'width':W,'height':H},device_scale_factor=2,user_agent=UA,is_mobile=True,has_touch=True,locale='pt-BR',timezone_id='America/Sao_Paulo',storage_state='/tmp/ui/state.json',reduced_motion='reduce' if '--calmo' in steps else 'no-preference')
    ctx.add_init_script("document.addEventListener('DOMContentLoaded',()=>{const st=document.createElement('style');st.textContent='#t3{display:none!important}';document.head.appendChild(st)})")
    ctx.add_init_script("try{localStorage.setItem('gestor-cofre-depois','9999999999999')}catch(e){}")  # o convite do cofre não entra na frente das fotos
    ctx.add_init_script("""(()=>{const go=()=>new MutationObserver(()=>{for(const id of ['t3','cqv']){const t=document.getElementById(id);if(t&&!t.hidden&&!t.dataset.auto){t.dataset.auto='1';setTimeout(()=>{document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));setTimeout(()=>{t.dataset.auto=''},500)},300)}}}).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','class']});if(document.documentElement)go();else document.addEventListener('DOMContentLoaded',go)})()""")  # a comemoração dos troféus de teste fecha sozinha
    pg=ctx.new_page()
    if '--ilha' in steps:ctx.new_cdp_session(pg).send('Emulation.setSafeAreaInsetsOverride',{'insets':{'top':59,'bottom':34,'left':0,'right':0}})
    pg.on('pageerror',lambda e:errs.append('pageerror: '+str(e)))
    pg.on('console',lambda m:m.type=='error' and errs.append('console: '+m.text))
    pg.goto(B+'/');pg.wait_for_timeout(3500)
    for st in steps:
        if st in ('--calmo','--ilha'):continue
        k,_,v=st.partition(':')
        try:
            if k=='js':r=pg.evaluate(v);r is not None and print(json.dumps(r,ensure_ascii=False)[:3000])
            elif k=='click':pg.click(v);pg.wait_for_timeout(700)
            elif k=='tap':pg.tap(v);pg.wait_for_timeout(700)
            elif k=='wait':pg.wait_for_timeout(int(v))
            elif k=='goto':pg.evaluate(f"location.hash='{v}'");pg.wait_for_timeout(900)
            elif k=='shot':pg.screenshot(path=f'{out}-{v}.png')
            elif k=='full':pg.screenshot(path=f'{out}-{v}.png',full_page=True)
        except Exception as e:print('falhou',st,str(e)[:300])
    print('erros:',errs or 'nenhum')
    br.close()
