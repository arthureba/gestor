# Conquistas no visual Violeta: entrada pelo Início e pelo perfil, contagem, filtros de metal, Ver todos,
# metas de várias etapas, categoria, detalhe, segredo, cartões holográficos, tom de voz, valores escondidos,
# teclado, movimento reduzido, texto maior e larguras. Usa a conta salva pelo fotos_violeta.py.
import sys, re, json
from playwright.sync_api import sync_playwright
B = 'http://127.0.0.1:8787'
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1 GestorApp/1'
OUT = '/tmp/ui_conq'
import os; os.makedirs(OUT, exist_ok=True)
FECHA = """(()=>{const go=()=>new MutationObserver(()=>{const t=document.getElementById('cqv');if(t&&!t.hidden&&!t.dataset.auto){t.dataset.auto='1';setTimeout(()=>{document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));setTimeout(()=>{t.dataset.auto=''},500)},300)}}).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','class']});if(document.documentElement)go();else document.addEventListener('DOMContentLoaded',go)})()"""
errs, falhas = [], []
def ok(c, msg):
    print(('ok   ' if c else 'FALHA ') + msg)
    if not c: falhas.append(msg)
def novo(br, w=402, h=874, **kw):
    ctx = br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, user_agent=UA, is_mobile=True, has_touch=True, locale='pt-BR', timezone_id='America/Sao_Paulo', storage_state='/tmp/ui/state.json', **kw)
    ctx.add_init_script(FECHA);ctx.add_init_script("try{localStorage.setItem('gestor-cofre-depois','9999999999999')}catch(e){}")
    pg = ctx.new_page()
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    pg.on('console', lambda m: m.type == 'error' and 'status of 401' not in m.text and errs.append('console: ' + m.text))
    pg.goto(B + '/'); pg.wait_for_timeout(3500)
    return ctx, pg
J = lambda pg, js: pg.evaluate(js)
TXT = "document.getElementById('sheetBody').innerText"
with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx, pg = novo(br)
    # 1. pela aba Sonhos
    pg.click('.vdock a[data-t=sonhos]'); pg.wait_for_timeout(700); pg.click('.vach'); pg.wait_for_timeout(900)
    ok(J(pg, "GWdev.P.key") == 'conq', 'abre pela aba Sonhos')
    tot = int(re.search(r'(\d+) troféu', J(pg, "document.querySelector('.vq-hero h1').textContent")).group(1))
    tiles = J(pg, "[...document.querySelectorAll('.vq-metal strong')].map(e=>+e.textContent)")
    ok(sum(tiles) == tot, f'contagem: {tot} = soma dos metais {tiles}')
    pts = J(pg, "document.querySelector('.vq-pts').textContent")
    ok(re.match(r'\d+ de \d+ pontos', pts) is not None, 'pontos do app: ' + pts)
    # 2. quatro filtros
    for m, n in zip(['platina', 'ouro', 'prata', 'bronze'], tiles):
        pg.click(f'[data-cq="metal:{m}"]'); pg.wait_for_timeout(350)
        ok(J(pg, f"document.querySelector('[data-cq=\"metal:{m}\"]').getAttribute('aria-pressed')") == 'true', f'filtro {m} marcado')
        src = J(pg, "document.querySelector('.vq-hero .vq-tro img').getAttribute('src')")
        ok(m in src, f'destaque muda pra {m} ({src.split("/")[-1]})')
        rows = J(pg, "[...document.querySelectorAll('#cqConteudo .vq-row')].map(r=>r.dataset.m)")
        ok(len(rows) == n and all(r == m for r in rows), f'lista de {m}: {len(rows)} de {n}')
        ok(J(pg, "document.querySelector('.vq-hero h1').textContent").startswith(str(tot)), 'total preservado')
        pg.click(f'[data-cq="metal:{m}"]'); pg.wait_for_timeout(300)
    ok(J(pg, "[...document.querySelectorAll('.vq-metal')].every(b=>b.getAttribute('aria-pressed')==='false')"), 'filtro volta (reversível)')
    # 3. ver todos e ordem por data
    if J(pg, "!!document.querySelector('[data-cq=todos]')"):
        pg.click('[data-cq="todos"]'); pg.wait_for_timeout(350)
        ok(len(J(pg, "[...document.querySelectorAll('#cqConteudo .vq-row[data-cq^=trofeu]')]")) == tot, 'Ver todos mostra todos')
        pg.click('[data-cq="todos"]'); pg.wait_for_timeout(300)
    pg.screenshot(path=f'{OUT}/1-colecao.png')
    # 4. metas: grupos, etapas, categoria, detalhe e volta com aba, filtro e rolagem
    pg.click('[data-cq="aba:1"]'); pg.wait_for_timeout(500)
    gs = J(pg, "[...document.querySelectorAll('#cqConteudo .vq-grupo .vhead h2')].map(h=>h.textContent)")
    print('grupos:', gs)
    ok(all(g in gs for g in ['No dia a dia', 'Dívidas', 'Investir', 'Sonhos', 'Platina', 'Secretos']), 'grupos preservados')
    et = J(pg, "[...document.querySelectorAll('.vq-meta')].filter(b=>b.querySelector('.vq-graos')).map(b=>[b.querySelector('strong').textContent,b.querySelectorAll('.vq-graos i').length,b.getAttribute('aria-label')])")
    ok(len(et) >= 4 and all(f'de {n} etapas' in lab for _, n, lab in et), f'{len(et)} metas de várias etapas com etapas no texto')
    pg.select_option('#cqCat', 'investir'); pg.wait_for_timeout(500)
    ok(J(pg, "document.querySelectorAll('#cqConteudo .vq-grupo').length") == 1 and 'Investir' in J(pg, "document.querySelector('.vq-cat label').textContent"), 'categoria filtra')
    pg.evaluate("document.getElementById('sheet').scrollTop=60"); pg.wait_for_timeout(300)
    y0 = J(pg, "document.getElementById('sheet').scrollTop")
    pg.click('[data-cq="meta:guardou"]'); pg.wait_for_timeout(900)
    det = J(pg, "document.querySelector('.vq-det').innerText")
    print('detalhe:', det.replace('\n', ' | '))
    ok('Meta de' in det and 'Guardou no mês' in det, 'detalhe da meta com metal da próxima etapa')
    ok(J(pg, "document.querySelector('#sheetBody>.vnav [data-vback]').getAttribute('aria-label')") == 'Fechar', 'detalhe com X')
    pg.screenshot(path=f'{OUT}/2-detalhe.png')
    pg.click('[data-cq="voltar"]'); pg.wait_for_timeout(900)
    ok(J(pg, "document.querySelector('[data-cq=\"aba:1\"]').getAttribute('aria-pressed')") == 'true', 'volta na aba Metas')
    ok(J(pg, "document.getElementById('cqCat').value") == 'investir', 'volta com a categoria')
    ok(abs(J(pg, "document.getElementById('sheet').scrollTop") - y0) < 3, f'volta na mesma rolagem ({y0})')
    pg.select_option('#cqCat', ''); pg.wait_for_timeout(400)
    # 5. segredo: nada de nome nem regra das secretas que faltam
    pg.click('[data-cq^="secreto:"] >> nth=0'); pg.wait_for_timeout(900)
    t = J(pg, TXT)
    ok('Troféu secreto' in t and not any(x in t for x in ['Pague-se primeiro', 'Mais um ano', 'Dia de graça']), 'segredo respeitado no detalhe')
    pg.click('#sheetBody>.vnav [data-vback]'); pg.wait_for_timeout(800)
    ok(not any(x in J(pg, TXT) for x in ['Pague-se primeiro', 'Mais um ano', 'aniversário']), 'segredo respeitado na lista')
    # 6. extras: cartões holográficos ligados à preferência real
    pg.click('[data-cq="aba:2"]'); pg.wait_for_timeout(500)
    h0 = J(pg, "document.body.classList.contains('holo')")
    ok(J(pg, "document.getElementById('cqHolo').checked") == h0, 'interruptor mostra a preferência')
    pg.click('label[for=cqHolo]'); pg.wait_for_timeout(700)
    ok(J(pg, "document.body.classList.contains('holo')") != h0, 'interruptor muda os cartões')
    ok('Ativa' in J(pg, TXT) and 'Libera no nível 9' in J(pg, TXT), 'molduras com níveis do app')
    pg.screenshot(path=f'{OUT}/3-extras.png')
    pg.reload(); pg.wait_for_timeout(3500)
    ok(J(pg, "document.body.classList.contains('holo')") != h0, 'preferência guardada depois de abrir de novo')
    # 7. pelo perfil, e a volta
    pg.click('.vdock a[data-t=inicio]'); pg.wait_for_timeout(700); pg.click('.vavab'); pg.wait_for_timeout(900)
    pg.click('#mConq'); pg.wait_for_timeout(900)
    ok(J(pg, "GWdev.P.key") == 'conq' and J(pg, "GWdev.P.stack.map(e=>e.key).join()") == 'perfil-menu', 'abre pelo perfil')
    pg.click('#sheetBody>.vnav [data-vback]'); pg.wait_for_timeout(900)
    ok(J(pg, "GWdev.P.key") == 'perfil-menu', 'volta pro perfil')
    # 8. tom de voz no detalhe do troféu
    pg.click('#mConq'); pg.wait_for_timeout(900)
    pg.click('#cqConteudo [data-cq^="trofeu:"] >> nth=0'); pg.wait_for_timeout(900)
    f1 = J(pg, "document.querySelector('.vq-fala').textContent")
    tom = lambda t: (pg.evaluate("async t=>{await fetch('/api/state',{method:'PATCH',headers:{'content-type':'application/json',authorization:'Bearer '+localStorage.getItem('gestor-token')},body:JSON.stringify({patch:{perfil:{...GWdev.S.settings.perfil,tom:t}}})});await GW.refresh()}", t), pg.wait_for_timeout(700))
    era = J(pg, "GWdev.S.settings.perfil.tom||'lata'"); tom('pistola')  # salvo de verdade: mudar só na memória se perde quando chega dado novo
    pg.evaluate("document.querySelector('#sheetBody>.vnav .eye').click()"); pg.wait_for_timeout(400)
    pg.evaluate("document.querySelector('#sheetBody>.vnav .eye').click()"); pg.wait_for_timeout(400)
    f2 = J(pg, "document.querySelector('.vq-fala').textContent")
    print('fala:', f1, '→', f2)
    ok('Boa pra caralho' in f2, 'tom de voz muda a fala')
    tom(era)
    pg.click('.vnav [data-vback]'); pg.wait_for_timeout(800)
    # 9. valores escondidos: texto, barras e acessibilidade
    pg.click('[data-cq="aba:1"]'); pg.wait_for_timeout(400)
    pg.evaluate("document.querySelector('#sheetBody>.vnav .eye').click()"); pg.wait_for_timeout(700)
    vis = J(pg, TXT)
    labs = J(pg, "[...document.querySelectorAll('#sheetBody [aria-label]')].map(e=>e.getAttribute('aria-label')).join(' | ')")
    ok(not re.search(r'R\$\s?\d', vis), 'sem valor no texto')
    ok(not re.search(r'R\$\s?\d', labs), 'sem valor na acessibilidade')
    barras = J(pg, "[...document.querySelectorAll('[data-cq=\"meta:guardou\"] .vq-av,[data-cq=\"meta:invest\"] .vq-av')].length")
    ok(barras == 0, 'sem barra de dinheiro')
    pg.screenshot(path=f'{OUT}/4-escondido.png')
    pg.click('[data-cq="meta:guardou"]'); pg.wait_for_timeout(900)
    ok(not re.search(r'R\$\s?\d', J(pg, TXT)) and not J(pg, "!!document.querySelector('.vq-det .vq-av')"), 'detalhe escondido também')
    pg.evaluate("document.querySelector('#sheetBody>.vnav .eye').click()"); pg.wait_for_timeout(500)
    pg.click('[data-cq="voltar"]'); pg.wait_for_timeout(800)
    # 10. teclado: setas nas abas, Enter abre e o foco vai pro fechar
    pg.focus('[data-cq="aba:1"]'); pg.keyboard.press('ArrowRight'); pg.wait_for_timeout(400)
    ok(J(pg, "document.activeElement.dataset.cq") == 'aba:2' and J(pg, "document.querySelector('[data-cq=\"aba:2\"]').getAttribute('aria-pressed')") == 'true', 'seta troca de aba')
    pg.keyboard.press('ArrowRight'); pg.wait_for_timeout(400)
    ok(J(pg, "document.activeElement.dataset.cq") == 'aba:0', 'seta dá a volta')
    pg.keyboard.press('Tab'); pg.keyboard.press('Tab'); pg.keyboard.press('Tab')
    ok((J(pg, "document.activeElement.dataset.cq") or '').startswith('metal:'), 'Tab segue a ordem: abas → metais')
    pg.focus('#cqConteudo [data-cq^="trofeu:"]'); pg.keyboard.press('Enter'); pg.wait_for_timeout(1000)
    ok(J(pg, "document.activeElement.matches('#sheetBody>.vnav [data-vback]')"), 'foco vai pro fechar no detalhe')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(900)
    ok(J(pg, "GWdev.P.key") == 'conq', 'Esc volta')
    ctx.close()
    # 11. movimento reduzido, texto maior e larguras
    for w, h, extra, nome in [(320, 640, {}, '320'), (375, 667, {'reduced_motion': 'reduce'}, '375-calmo'), (402, 874, {}, '402'), (430, 932, {}, '430'), (768, 1024, {}, '768')]:
        c2, p2 = novo(br, w, h, **extra)
        p2.click('.vdock a[data-t=sonhos]'); p2.wait_for_timeout(700); p2.click('.vach'); p2.wait_for_timeout(900)
        for aba in (0, 1, 2):
            p2.click(f'[data-cq="aba:{aba}"]'); p2.wait_for_timeout(300)
            larg = J(p2, "Math.max(document.getElementById('sheet').scrollWidth-document.getElementById('sheet').clientWidth,document.documentElement.scrollWidth-innerWidth)")
            ok(larg <= 1, f'{nome} aba {aba}: sem rolagem lateral')
        p2.click('[data-cq="aba:0"]'); p2.wait_for_timeout(300)
        p2.screenshot(path=f'{OUT}/5-{nome}.png')
        # o título do cartão não passa por cima do troféu
        sob = J(p2, "(()=>{const h=document.querySelector('.vq-hero h1').getBoundingClientRect(),t=document.querySelector('.vq-tro img').getBoundingClientRect();return h.right-(t.left+t.width*.18)})()")
        ok(sob <= 0, f'{nome}: título não cobre o troféu ({sob:.0f}px)')
        c2.close()
    c3, p3 = novo(br, 402, 874)
    p3.evaluate("document.documentElement.style.zoom='1.35'"); p3.wait_for_timeout(300)
    p3.click('.vdock a[data-t=sonhos]'); p3.wait_for_timeout(700); p3.click('.vach'); p3.wait_for_timeout(900)
    p3.screenshot(path=f'{OUT}/6-texto-maior.png')
    for aba in (0, 1, 2):
        p3.click(f'[data-cq="aba:{aba}"]'); p3.wait_for_timeout(300)
        ok(J(p3, "document.getElementById('sheet').scrollWidth-document.getElementById('sheet').clientWidth") <= 1, f'texto maior aba {aba}: sem rolagem lateral')
    p3.click('[data-cq="aba:1"]'); p3.wait_for_timeout(300); p3.screenshot(path=f'{OUT}/7-texto-maior-metas.png')
    c3.close()
    br.close()
print('\n'.join(errs) or 'sem erros no console')
print('FALHAS: ' + '; '.join(falhas) if falhas else 'tudo certo')
sys.exit(1 if falhas else 0)
