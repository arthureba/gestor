# Quem compartilha uma conquista ganha: os pontos dela valem de novo (uma vez só), três troféus e a Edição Desatou da arte.
# Desistir não dá nada, troféu privado não entra, e tudo fica guardado na conta. Roda depois de ./test/run.sh.
import os
from playwright.sync_api import sync_playwright
B = 'http://127.0.0.1:8787'
OUT = '/tmp/ui_espalhou'; os.makedirs(OUT, exist_ok=True)
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
FECHA = open(os.path.dirname(os.path.abspath(__file__)) + '/ui.py').read().split('FECHA = """')[1].split('"""')[0]
# o menu de compartilhar do celular, de mentira: guarda o arquivo que recebeu
MENU = """Object.defineProperty(Navigator.prototype,'canShare',{value:d=>!!(d&&d.files&&d.files.length),configurable:true});
Object.defineProperty(Navigator.prototype,'share',{value:async d=>{if(window.__some)await window.__some();if(window.__nega){const e=new Error('x');e.name=window.__nega;window.__nega='';throw e}const f=d.files[0],b=new Uint8Array(await f.arrayBuffer());let s='';for(let i=0;i<b.length;i+=32768)s+=String.fromCharCode(...b.subarray(i,i+32768));(window.__f=window.__f||[]).push({n:f.name,t:f.type,b:btoa(s),ks:Object.keys(d).join()})},configurable:true});"""
SEMMENU = "for(const k of ['share','canShare'])Object.defineProperty(Navigator.prototype,k,{value:undefined,configurable:true});"
errs, fails, n = [], [], 0
def ok(c, m):
    print(('  ok  ' if c else '  FAIL') + ' ' + m)
    if not c: fails.append(m)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    def aba(extra=MENU, w=390, h=844, estado=None, fecha=True, **k):
        ctx = br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, user_agent=UA, is_mobile=True, has_touch=True, locale='pt-BR', timezone_id='America/Sao_Paulo', storage_state=estado, **k)
        if fecha: ctx.add_init_script(FECHA)
        ctx.add_init_script("try{localStorage.setItem('gestor-cofre-depois','9999999999999')}catch(e){}"); ctx.add_init_script(extra)
        p = ctx.new_page(); p.set_default_timeout(12000)
        p.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
        p.on('console', lambda m: m.type == 'error' and 'status of 4' not in m.text and 'fonts.g' not in m.text and 'ERR_' not in m.text and errs.append('console: ' + m.text))
        return ctx, p
    def shot(p, nome):
        global n; n += 1; p.screenshot(path=f'{OUT}/{n:02d}-{nome}.png')
    def ate(p, cond, t=90):
        for _ in range(t * 5):
            if p.evaluate(cond): return True
            p.wait_for_timeout(200)
        return False
    S = 'GWdev.story.S'
    # o que está escrito no botão, sem a pílula dos pontos; e a pílula sozinha
    bot = lambda p, q='[data-st="vai"]': p.evaluate("q=>{const b=document.querySelector(q).cloneNode(true);b.querySelectorAll('.st-mais').forEach(x=>x.remove());return b.textContent.trim()}", q)
    pil = lambda p, q='[data-st="vai"]': p.evaluate("q=>{const e=document.querySelector(q+' .st-mais');return e?e.textContent:''}", q)
    ctx, page = aba()
    page.goto(B + '/?convite=k7q2mz'); page.wait_for_timeout(1500); page.click('#gwGo'); page.wait_for_timeout(300); page.click('#gwNewB'); page.wait_for_timeout(3500)
    tok = page.evaluate("localStorage.getItem('gestor-token')")
    PERFIL = {'v': 1, 'tipo': 'recomeco', 'tracos': [], 'tom': 'lata', 'nome': 'Ana', 'nasc': '1994-05-10', 'renda': 3500, 'varia': False, 'sobra': 600,
              'respostas': {'hoje': 'vermelho', 'pega': ['dividas'], 'motivo': ['dividas'], 'entra': ['salario'], 'renda': 3500, 'sobra': 600}, 'at': 1766000000000}
    CONQ = {'semdeliv:0': '2025-11-10', 'semdeliv:1': '2025-11-18', 'semdeliv:2': '2025-12-03', 'quitou:0': '2025-12-05', 'menosdeliv:0': '2025-12-01', 'menosdeliv:1': '2025-12-02', 'firme:0': '2025-12-04'}
    EST = {'perfil': PERFIL, 'conq': CONQ, 'cuidado': {'busca': 'BAR DO ZE', 'nome': 'Bar'}}
    grava = lambda p, d: p.evaluate("([t,d])=>fetch('/api/state',{method:'PUT',headers:{authorization:'Bearer '+t,'content-type':'application/json'},body:JSON.stringify({data:d})}).then(r=>r.status)", [tok, d]); grava(page, EST)
    page.reload(); page.wait_for_timeout(8000); est = ctx.storage_state()
    abre = lambda p, id_, i: (p.evaluate("conqSheet()"), p.wait_for_timeout(700), p.evaluate("k=>{const b=document.createElement('button');b.dataset.cq='trofeu:'+k;document.getElementById('sheetBody').appendChild(b);b.click()}", f'{id_}:{i}'), p.wait_for_timeout(900))
    ctx.close()

    print('— quem compartilha ganha')
    SOME = "window.__some=null;window.__esconde=v=>{Object.defineProperty(document,'hidden',{value:v,configurable:true});document.dispatchEvent(new Event('visibilitychange'))};"
    c6, p6 = aba(MENU + SOME, estado=est); p6.goto(B + '/'); p6.wait_for_timeout(1500); grava(p6, EST); p6.evaluate("localStorage.removeItem('desatou-edicao')"); p6.reload(); p6.wait_for_timeout(8000)
    N = lambda p=p6: p.evaluate("(()=>{const E=GWdev.story.nivel();return {pts:E.pts,q:GWdev.story.quantas(),n:E.lvl.n,tr:E.rows.find(r=>r.d.id==='espalhou').lv.filter(l=>l.got||l.ok).length}})()")
    def vai_foto(id_, i, p=p6):
        abre(p, id_, i); p.click('[data-cq="compartilhar"]'); p.wait_for_timeout(400)
        if p.query_selector('.st-seg'): p.click('[data-st="modo:foto"]')
        ate(p, f"!!{S}.foto", 30); p.wait_for_timeout(500)
    conta = lambda p: p.evaluate("t=>fetch('/api/data',{headers:{authorization:'Bearer '+t}}).then(r=>r.json()).then(j=>(j.state||{}).espalhou||{})", tok)  # o que o servidor guardou
    a0 = N(); ok(a0['q'] == 0 and a0['tr'] == 0, f"começa sem nada compartilhado, com {a0['pts']} pontos")
    abre(p6, 'quitou', 0); ok(pil(p6, '[data-cq="compartilhar"]') == '+15 pontos', 'o botão do troféu diz quanto vale compartilhar: bronze, +15')
    vai_foto('semdeliv', 2); ok(pil(p6) == '+90 pontos', 'ouro, +90')
    vai_foto('quitou', 0); shot(p6, 'premio-antes')
    ok('trancada' in p6.get_attribute('[data-st="ed:1"]', 'aria-label') and p6.is_visible('.st-mini.ed.lk'), 'a Edição Desatou aparece trancada')
    p6.click('[data-st="ed:1"]'); p6.wait_for_timeout(900); shot(p6, 'espia')
    ok('Faltam 3 conquistas' in p6.inner_text('.st-espia') and not p6.evaluate(f"{S}.ed"), 'tocar nela mostra como fica e quanto falta, sem usar')
    p6.wait_for_timeout(4200); ok(not p6.query_selector('.st-espia'), 'e sai sozinha')
    p6.evaluate("window.__nega='AbortError'"); p6.click('[data-st="vai"]'); p6.wait_for_timeout(1800); ok(N()['q'] == 0 and not p6.query_selector('.stg'), 'abriu o menu e desistiu: não ganha nada')
    p6.click('[data-st="vai"]'); p6.wait_for_timeout(2600); shot(p6, 'premio'); t = p6.inner_text('.stg')
    ok('Espalhou!' in t and '+15 pontos' in t and 'Edição Desatou' in t and '1 de 3' in t, 'mandou: o cartão mostra os pontos e o próximo prêmio')
    ok(p6.evaluate("document.querySelector('.stg').contains(document.activeElement)") and p6.evaluate("document.querySelector('.stg').getAttribute('aria-modal')") == 'true', 'o foco fica no cartão')
    p6.click('[data-stg="ok"]'); p6.wait_for_timeout(1700); shot(p6, 'premio-trofeu'); a1 = N()
    ok('Contou pra galera' in p6.inner_text('#cqPop') and a1['tr'] == 1, 'fechou o cartão, cai o troféu "Contou pra galera"')
    ok(a1['pts'] == a0['pts'] + 15 + 15 and a1['q'] == 1, f"os pontos valeram de novo, mais o troféu novo: {a0['pts']} → {a1['pts']}")
    ok(pil(p6) == '' and bot(p6) == 'Compartilhar', 'a pílula some: a mesma conquista só vale uma vez')
    p6.click('[data-st="vai"]'); p6.wait_for_timeout(1200); ok(N()['pts'] == a1['pts'] and not p6.query_selector('.stg'), 'mandar de novo pode, mas não soma')
    ok(p6.evaluate("GWdev.story.conta(null)") is None and p6.evaluate("GWdev.story.nivel().rows.filter(r=>r.d.pv).every(r=>r.lv.every(l=>!STORY.vale(STORY.dados(r,l))))"), 'troféu privado não vale ponto de compartilhar')
    vai_foto('semdeliv', 0); p6.evaluate("()=>{window.__some=()=>new Promise(()=>{})}"); p6.click('[data-st="vai"]'); p6.wait_for_timeout(300); p6.evaluate("__esconde(true)"); p6.wait_for_timeout(500); ok(N()['q'] == 1, 'enquanto está no Instagram, espera')
    p6.evaluate("__esconde(false)"); p6.wait_for_timeout(2600); ok(N()['q'] == 2 and '2 de 3' in p6.inner_text('.stg'), 'foi pro Instagram e o menu não respondeu: na volta, conta')
    ok('trombone' not in p6.evaluate("GWdev.story.perto()"), 'o Início não fica pedindo pra compartilhar: ' + (p6.evaluate("GWdev.story.perto()") or 'nada por perto'))
    p6.click('[data-stg="ok"]'); p6.wait_for_timeout(5200); vai_foto('menosdeliv', 0)
    p6.evaluate("()=>{window.__some=()=>new Promise(r=>setTimeout(()=>{window.__nega='AbortError';__esconde(true);r()},80))}"); p6.click('[data-st="vai"]'); p6.wait_for_timeout(900); ok(N()['q'] == 2, 'o menu disse que desistiu, mas a pessoa saiu do app: espera ela voltar')
    p6.evaluate("__esconde(false)"); p6.wait_for_timeout(2800); shot(p6, 'liberou'); t = p6.inner_text('.stg')
    ok(N()['q'] == 3 and 'Edição Desatou' in t and 'liberada' in t and 'Usar agora' in t, 'na terceira, libera a Edição Desatou'); p6.evaluate("window.__some=null;window.__nega=''")
    p6.click('[data-stg="usa"]'); p6.wait_for_timeout(500); ate(p6, f"!!{S}.foto", 30); p6.wait_for_timeout(700); shot(p6, 'edicao')
    ok(p6.evaluate(f"{S}.ed") and 'Edição Desatou' in p6.get_attribute('.st-im', 'alt') and not p6.query_selector('.st-mini.lk'), 'usa na hora, e a arte diz que é da edição')
    p6.click('[data-st="modo:video"]'); ok(ate(p6, f"!!{S}.video||{S}.ev", 120) and not p6.evaluate(f"{S}.ev"), 'o vídeo da edição sai'); p6.wait_for_timeout(700); shot(p6, 'edicao-video')
    m = p6.evaluate("async()=>{const f=GWdev.story.filme(new Uint8Array(await GWdev.story.S.video.arrayBuffer()));return [f.am.length,f.cfg.codedWidth,f.A?f.A.tam.length:0]}"); ok(m[0] == 195 and m[1] in (1080, 720) and m[2] > 200, f'com {m[0]} quadros e som')
    p6.click('[data-st="ed:0"]'); p6.wait_for_timeout(500); ok(not p6.evaluate(f"{S}.ed"), 'dá pra voltar pro metal'); p6.click('[data-st="ed:1"]'); p6.wait_for_timeout(500)
    g = conta(p6)
    ok(sorted(g) == ['menosdeliv:0', 'quitou:0', 'semdeliv:0'], 'fica guardado na conta: ' + ', '.join(sorted(g)))
    a3 = N(); p6.reload(); p6.wait_for_timeout(8000); ok(N() == a3, f"abriu de novo, está tudo lá: {a3}")
    vai_foto('menosdeliv', 1); ok(p6.evaluate(f"{S}.ed") and pil(p6) == '+30 pontos', 'o app lembra da edição escolhida')
    p6.route('**/api/state', lambda r: r.abort() if r.request.method != 'GET' else r.continue_()); p6.click('[data-st="vai"]'); p6.wait_for_timeout(2200); ok(N()['q'] == 4, 'sem internet, conta do mesmo jeito'); p6.click('[data-stg="ok"]'); p6.wait_for_timeout(500)
    p6.unroute('**/api/state'); p6.evaluate("dispatchEvent(new Event('online'))"); p6.wait_for_timeout(1500); g = conta(p6); ok('menosdeliv:1' in g and len(g) == 4, 'e guarda quando ela volta')
    p6.click('[data-vback]'); p6.wait_for_timeout(700); ok(p6.evaluate("GWdev.P.key") == 'conqd' and not pil(p6, '[data-cq="compartilhar"]'), 'trocar o acabamento não empilha página: voltar cai no troféu, já sem a pílula')
    p6.evaluate("document.querySelector('#v-hoje [data-conq],[data-conq]').click()"); p6.wait_for_timeout(1200); p6.click('[data-cq="aba:2"]'); p6.wait_for_timeout(500); shot(p6, 'extras'); ok('Edição Desatou\nEscolha na hora de compartilhar' in p6.inner_text('#cqConteudo'), 'em Extras, a edição está liberada')
    p6.click('[data-cq="aba:1"]'); p6.wait_for_timeout(500); t = p6.inner_text('#cqConteudo'); ok('Compartilhar conquistas' in t and 'Compartilhe 5 conquistas diferentes' in t and '4 de 5' in t, 'em Metas, o próximo troféu de quem espalha'); c6.close()
    c7, p7 = aba(SEMMENU + "delete window.VideoEncoder;", estado=est, reduced_motion='reduce'); p7.goto(B + '/'); p7.wait_for_timeout(7000); q0 = N(p7)['q']; vai_foto('semdeliv', 1, p7)
    with p7.expect_download(): p7.click('[data-st="vai"]')
    p7.wait_for_timeout(1500); ok(N(p7)['q'] == q0 + 1 and p7.is_visible('.stg'), 'onde não tem menu de compartilhar, baixar a arte também conta')
    ok(not p7.query_selector('.stg-pc') and p7.evaluate("parseFloat(getComputedStyle(document.querySelector('.stg-lv i')).width)>0"), 'com "Reduzir movimento", o cartão vem sem papel picado e com a barra no lugar'); p7.keyboard.press('Escape'); p7.wait_for_timeout(300); ok(not p7.query_selector('.stg'), 'e fecha no Esc'); c7.close()
    br.close()
print('\n'.join(errs) or 'sem erros no console')
print('FALHAS: ' + '; '.join(fails) if fails else 'tudo certo')
raise SystemExit(1 if fails or errs else 0)
