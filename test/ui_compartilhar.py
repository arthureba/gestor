# Compartilhar uma conquista: o botão no troféu e na comemoração, a escolha de vídeo ou foto, os arquivos que saem
# (abre de verdade cada um) e o que nunca pode sair: troféu privado e quanto a pessoa tem.
# O que ganha quem compartilha fica no ui_espalhou.py.
# Roda depois de ./test/run.sh. Com ffprobe instalado, confere o vídeo também por ele.
import base64, json, os, shutil, subprocess
from playwright.sync_api import sync_playwright
B = 'http://127.0.0.1:8787'
OUT = '/tmp/ui_compartilhar'; os.makedirs(OUT, exist_ok=True)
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

    print('— o botão no troféu')
    abre(page, 'semdeliv', 2); shot(page, 'trofeu'); t = page.inner_text('#sheetBody')
    ok('Um mês sem delivery' in t and page.is_visible('[data-cq="compartilhar"]'), 'troféu ganho tem o botão Compartilhar')
    ok(page.evaluate("(()=>{const bs=[...document.querySelectorAll('#sheetBody .vbottom button')];return bs.length===2&&bs[1].dataset.cq==='compartilhar'&&bs[1].classList.contains('p')})()"), 'é o botão principal, embaixo, e só tem mais um')
    page.evaluate("conqSheet()"); page.wait_for_timeout(700)
    page.evaluate("()=>{const b=document.createElement('button');b.dataset.cq='meta:platina';document.getElementById('sheetBody').appendChild(b);b.click()}"); page.wait_for_timeout(800)
    ok(not page.is_visible('[data-cq="compartilhar"]') and page.is_visible('[data-cq="voltar"]'), 'meta que ainda não foi ganha não tem o que compartilhar')
    abre(page, 'firme', 0); t = page.inner_text('#sheetBody'); shot(page, 'privado')
    ok('Só você vê este troféu' in t and not page.query_selector('[data-cq="compartilhar"]'), 'troféu privado não tem o botão')
    ok(page.evaluate("cqEval().rows.filter(r=>r.d.pv).every(r=>r.lv.every(l=>STORY.dados(r,l)===null))"), 'e nem o caminho por dentro aceita um privado')

    print('— o que vai escrito')
    L = page.evaluate("""()=>{const o=[];for(const r of cqEval().rows){if(r.d.pv)continue;for(const l of r.lv){const D=STORY.dados(r,{...l,got:'2025-12-05'}),G=GWdev.story.prepara(D);o.push({id:r.d.id,i:l.i,verbo:D.verbo,tit:D.tit,sub:D.sub,m:D.m,w:Math.max(...G.tit.map(x=>x.l.w)),wv:G.verbo.w,n:G.tit.length,px:G.tit[0].l.px,y:G.ysub,tem:!!GWdev.story.FR[r.d.id]})}}return o}""")
    ok(len(L) > 40, f'{len(L)} troféus conferidos')
    ok(all(x['tem'] for x in L if not x['id'].startswith('teste')), 'todo troféu tem a sua palavra: ' + ', '.join(sorted({x['id'] for x in L if not x['tem']}) or ['nenhum faltando']))
    ok(all(x['w'] <= 765 and x['wv'] <= 930 and x['n'] <= 2 and x['px'] >= 60 for x in L), 'nenhum título passa da coluna nem encolhe demais: ' + str([(x['tit'], round(x['w']), x['px']) for x in L if x['w'] > 765 or x['px'] < 60]))
    ok(all(x['y'] <= 1660 for x in L), 'tudo acima da faixa que o Instagram cobre')
    ok(all('R$' not in x['tit'] or x['id'] in ('menosdeliv', 'menoscorr', 'mesleve', 'tesoura') for x in L), 'valor só o da meta, no que ficou a menos; nada de quanto a pessoa tem ou deve')
    ok(all(x['sub'].endswith('5 de dezembro de 2025') or x['sub'].endswith('5 de dezembro') for x in L), 'o dia vem por extenso: ' + L[0]['sub'])
    olho = lambda: (page.evaluate("document.querySelector('#sheetBody .vnav .eye').click()"), page.wait_for_timeout(500)); abre(page, 'menosdeliv', 1); olho()
    esc = page.evaluate("()=>{const r=cqEval().rows.find(r=>r.d.id==='menosdeliv');return r.lv.map(l=>STORY.dados(r,l).tit)}"); olho(); vis = page.evaluate("()=>{const r=cqEval().rows.find(r=>r.d.id==='menosdeliv');return STORY.dados(r,r.lv[1]).tit}")
    ok(all('R$' not in x for x in esc) and 'R$' in vis, f'com o olhinho fechado, o valor não vai: "{esc[1]}" no lugar de "{vis}"')

    print('— a página, a foto e o vídeo')
    gi = page.evaluate("async()=>{const o=[];for(const m of ['bronze','prata','ouro','platina','desatou']){const r=await fetch('/compartilhar/giro-'+m+'.mp4'),b=await r.blob();o.push([m,r.status,b.type,b.size])}return o}")
    ok(all(g[1] == 200 and g[2] == 'video/mp4' and 2e5 < g[3] < 1.2e6 for g in gi), 'os quatro metais e a Edição Desatou têm o giro: ' + ', '.join(f'{g[0]} {g[3] // 1000} KB' for g in gi))
    abre(page, 'semdeliv', 2); page.click('[data-cq="compartilhar"]'); page.wait_for_timeout(900)
    ok(page.evaluate("GWdev.P.key") == 'comp' and page.inner_text('.st-seg').split() == ['Vídeo', 'Foto'], 'abre a página com a escolha entre vídeo e foto')
    ok(page.evaluate("document.querySelector('[data-st=\"modo:video\"]').getAttribute('aria-pressed')") == 'true', 'começa no vídeo')
    ok(page.is_disabled('[data-st="vai"]') and 'Fazendo seu vídeo' in page.inner_text('[data-st="vai"]'), 'enquanto não fica pronto, o botão mostra quanto falta')
    page.wait_for_timeout(700); G_ = lambda p: p.evaluate("(()=>{const c=document.querySelector('.st-gira'),g=c.querySelector('video'),l=c.querySelector('canvas'),d=l.getContext('2d').getImageData(0,0,l.width,l.height).data;let n=0;for(let i=3;i<d.length;i+=40)if(d[i]>200)n++;return {on:!c.hidden,t:g.currentTime,p:g.paused,s:g.dataset.m,txt:n,luz:GWdev.story.luz(g)}})()")
    g0 = G_(page); page.wait_for_timeout(500); g1 = G_(page); shot(page, 'fazendo')
    ok(g1['on'] and not g1['p'] and g1['t'] != g0['t'] and g1['s'] == 'ouro' and g1['txt'] > 500 and g1['luz'] > 14, 'enquanto isso, o troféu gira na tela com o que vai escrito')
    rola = lambda p: p.evaluate("(()=>{const s=document.getElementById('sheet'),c=getComputedStyle(s);s.scrollTop=300;const y=s.scrollTop;s.scrollTop=0;return [y,c.overflowY,c.touchAction,s.scrollHeight-s.clientHeight]})()")
    r = page.evaluate("(()=>{const r=document.querySelector('.st-tela').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()"); page.mouse.move(*r); page.mouse.wheel(0, 400); page.wait_for_timeout(200)
    ok(page.evaluate("document.getElementById('sheet').scrollTop") == 0 and rola(page) == [0, 'hidden', 'none', 0], 'a tela é uma só: passar o dedo não rola nada')
    ok(ate(page, f"!!{S}.video||{S}.ev") and not page.evaluate(f"{S}.ev"), 'o vídeo fica pronto'); page.wait_for_timeout(900); shot(page, 'pronto')
    ok(bot(page) == 'Compartilhar' and page.evaluate("(()=>{const v=document.querySelector('.st-vd');return !v.hidden&&!v.paused&&v.muted&&v.loop})()"), 'toca sozinho, sem som e em volta, com o botão liberado')
    ok(page.evaluate("document.querySelector('.st-gira').hidden&&document.querySelector('.st-gv').paused&&GWdev.story.luz(document.querySelector('.st-vd'))>14"), 'o troféu que girava dá lugar ao vídeo, e o vídeo tem imagem')
    page.click('[data-st="som"]'); ok(page.evaluate("!document.querySelector('.st-vd').muted"), 'dá pra ouvir com um toque')
    page.evaluate("window.__nega='AbortError'"); page.click('[data-st="vai"]'); page.wait_for_timeout(300); ok(page.evaluate("!window.__f&&!document.querySelector('.stg')"), 'desistir no menu não faz nada')
    page.click('[data-st="vai"]'); page.wait_for_timeout(1500); page.click('[data-stg="ok"]'); page.wait_for_timeout(700)
    page.click('[data-st="modo:foto"]'); page.wait_for_timeout(500); shot(page, 'foto')
    ok(page.is_visible('.st-im') and page.evaluate("document.querySelector('.st-vd').hidden"), 'na foto, o vídeo sai da frente'); page.click('[data-st="vai"]'); page.wait_for_timeout(700)
    fs = page.evaluate("window.__f"); ok([f['t'] for f in fs] == ['video/mp4', 'image/jpeg'] and all(f['ks'] == 'files' for f in fs), 'o menu recebe só o arquivo, sem texto junto: ' + ', '.join(f['n'] for f in fs))
    for f in fs: open(f"{OUT}/{f['n']}", 'wb').write(base64.b64decode(f['b']))
    m = page.evaluate("""async()=>{const f=GWdev.story.filme(new Uint8Array(await GWdev.story.S.video.arrayBuffer())),im=await createImageBitmap(GWdev.story.S.foto);return {n:f.am.length,w:f.cfg.codedWidth,h:f.cfg.codedHeight,som:f.A?f.A.tam.length:0,fw:im.width,fh:im.height,mb:GWdev.story.S.video.size/1e6}}""")
    ok(m['n'] == 195 and (m['w'], m['h']) in ((1080, 1920), (720, 1280)) and m['som'] > 200, f"vídeo de 6,5 s em {m['w']}x{m['h']}, com som, {m['mb']:.1f} MB")
    ok((m['fw'], m['fh']) == (1080, 1920), 'foto em 1080x1920')
    if shutil.which('ffprobe'):
        q = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', OUT + '/desatou-conquista.mp4'], capture_output=True, text=True).stdout); v = q['streams'][0]; a = q['streams'][1]
        ok(v['codec_name'] == 'h264' and v['has_b_frames'] == 0 and v['nb_frames'] == '195' and v['avg_frame_rate'] == '30/1' and a['codec_name'] == 'aac' and abs(float(q['format']['duration']) - 6.5) < .06, f"ffprobe: {v['codec_name']} {v['profile']} e {a['codec_name']}, {q['format']['duration']} s")
        e = subprocess.run(['ffmpeg', '-v', 'error', '-i', OUT + '/desatou-conquista.mp4', '-f', 'null', '-'], capture_output=True, text=True).stderr; ok(not e.strip(), 'abre do começo ao fim sem erro ' + e[:120])
    page.click('[data-st="modo:video"]'); page.wait_for_timeout(300); page.click('[data-vback]'); page.wait_for_timeout(900)
    ok(page.evaluate(f"GWdev.P.key==='conqd'&&!{S}.video&&!{S}.foto&&!{S}.uv"), 'voltar cai no troféu e solta os arquivos')

    print('— sair no meio, sem internet e aparelho sem suporte')
    page.click('[data-cq="compartilhar"]'); page.wait_for_timeout(1300); page.click('[data-vback]'); page.wait_for_timeout(1500)
    ok(page.evaluate(f"!{S}.faz&&!{S}.video"), 'sair no meio para o vídeo')
    page.route('**/compartilhar/*.mp4', lambda r: r.abort()); page.click('[data-cq="compartilhar"]')
    ok(ate(page, f"{S}.ev", 20) and page.inner_text('[data-st="vai"]').strip() == 'Tentar de novo', 'vídeo que não baixa vira "Tentar de novo"'); shot(page, 'falhou')
    page.click('[data-st="modo:foto"]'); page.wait_for_timeout(400); ok(bot(page) == 'Compartilhar', 'e a foto continua valendo')
    page.unroute('**/compartilhar/*.mp4'); page.click('[data-st="modo:video"]'); page.wait_for_timeout(200); page.click('[data-st="vai"]'); ok(ate(page, f"!!{S}.video", 90), 'com a internet de volta, sai'); ctx.close()
    c2, p2 = aba(SEMMENU + "delete window.VideoEncoder;", estado=est); p2.goto(B + '/'); p2.wait_for_timeout(7000); abre(p2, 'semdeliv', 2); p2.click('[data-cq="compartilhar"]'); ate(p2, f"!!{S}.foto", 20); p2.wait_for_timeout(400); shot(p2, 'so-foto')
    ok(not p2.query_selector('.st-seg') and bot(p2) == 'Baixar a foto', 'sem gravador de vídeo, vai a foto; sem menu de compartilhar, baixa')
    with p2.expect_download() as d: p2.click('[data-st="vai"]')
    ok(d.value.suggested_filename == 'desatou-conquista.jpg', 'o arquivo baixado tem nome de gente'); c2.close()

    print('— aparelho em que a imagem some no caminho')
    CAI = "const d0=CanvasRenderingContext2D.prototype.drawImage;CanvasRenderingContext2D.prototype.drawImage=function(o,...r){if(o instanceof VideoFrame)return;return d0.call(this,o,...r)};"
    CAI2 = CAI + "const b0=window.createImageBitmap;window.createImageBitmap=(o,...r)=>o instanceof VideoFrame?b0(new ImageData(16,16)):b0(o,...r);"
    CAI3 = CAI2 + "VideoFrame.prototype.copyTo=()=>Promise.reject(new Error('sem números'));"
    GRV = "const F0=VideoFrame;window.VideoFrame=new Proxy(F0,{construct(T,[o,p]){if(o instanceof HTMLCanvasElement){const c=document.createElement('canvas');c.width=o.width;c.height=o.height;c.getContext('2d').fillRect(0,0,9,9);return new T(c,p)}return new T(o,p)}});"
    for nm, q, j in (('o quadro cai preto no desenho', CAI, [1, 0]), ('nem a cópia dele serve', CAI2, [2, 0]), ('nem os números: vai pelo próprio filme', CAI3, [3, 0]), ('o gravador devolve preto', GRV, [0, 1])):
        cb, pb = aba(estado=est, reduced_motion='reduce'); pb.goto(B + '/'); pb.wait_for_timeout(6500); n0 = len(errs); pb.evaluate("()=>{" + q + "}")
        r = pb.evaluate("""async()=>{const r=cqEval().rows.find(r=>r.d.id==='semdeliv');try{const f=await GWdev.story.fazVideo(STORY.dados(r,r.lv[2]),()=>{},()=>true),v=document.createElement('video');v.muted=true;v.src=URL.createObjectURL(f);v.style.cssText='position:fixed;left:0;top:0;width:90px;height:160px;z-index:99';document.body.append(v);await v.play();const l=[];for(const t of [.2,4]){v.currentTime=t;await new Promise(r=>v.onseeked=r);const c=document.createElement('canvas');c.width=54;c.height=96;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(v,0,0,54,96);const d=x.getImageData(0,0,54,96).data;let s=0;for(let i=0;i<d.length;i+=4)s+=d[i]+d[i+1]+d[i+2];l.push(Math.round(s/15552))}return {l,j:[GWdev.story.JEITO.p,GWdev.story.JEITO.g]}}catch(e){return {e:String(e&&e.message||e)}}}""")
        ok(r.get('j') == j and min(r['l']) > 25, f"{nm}: o app percebe, troca de caminho e o vídeo sai com imagem {r}"); cb.close()
    # o que o <video> devolve pro canvas nem sempre é o que está na tela: na dúvida, o vídeo fica
    for nm, q, fica in (('o aparelho não deixa medir o vídeo: na dúvida, ele fica', 'o instanceof HTMLVideoElement', True), ('o vídeo pronto veio preto mesmo: ninguém vê preto, fica a foto com o aviso', "o instanceof HTMLVideoElement&&o.classList.contains('st-vd')", False)):
        cb, pb = aba(estado=est); pb.goto(B + '/'); pb.wait_for_timeout(6500)
        pb.evaluate("()=>{const d0=CanvasRenderingContext2D.prototype.drawImage;CanvasRenderingContext2D.prototype.drawImage=function(o,...r){if(" + q + ")return;return d0.call(this,o,...r)}}")
        abre(pb, 'semdeliv', 2); pb.click('[data-cq="compartilhar"]'); ate(pb, "!!GWdev.story.S.video" if fica else "!!GWdev.story.S.ev"); pb.wait_for_timeout(3000 if fica else 600)
        r = pb.evaluate("(()=>{const q=s=>document.querySelector(s),S=GWdev.story.S;return [!!S.video,S.ev||false,!q('.st-vd').hidden,!q('.st-gira').hidden,!q('.st-im').hidden]})()")
        ok(r == ([True, False, True, False, False] if fica else [False, 'aparelho', False, False, True]), f'{nm} {r}')
        if not fica:
            pb.evaluate("()=>{GW.role=()=>'user';GWdev.story.mostra()}"); ok(not pb.query_selector('.st-cod'), 'o código do defeito não aparece pra quem é convidado')
            pb.evaluate("()=>{GW.role=()=>'owner';GWdev.story.mostra()}"); c = pb.inner_text('.st-cod') if pb.query_selector('.st-cod') else ''
            ok(c == 'Só você vê: direto/canvas pronto preto · direto/pontos pronto preto', 'e a conta principal vê: ' + c); shot(pb, 'codigo')
        cb.close()

    print('— movimento reduzido e telas pequenas')
    c3, p3 = aba(estado=est, reduced_motion='reduce'); p3.goto(B + '/'); p3.wait_for_timeout(7000); abre(p3, 'semdeliv', 2); p3.click('[data-cq="compartilhar"]'); ate(p3, f"!!{S}.foto", 20); p3.wait_for_timeout(1500)
    ok(p3.evaluate(f"{S}.modo==='foto'&&!{S}.video&&!{S}.faz"), 'com "Reduzir movimento", começa na foto e não faz vídeo sozinho'); c3.close()
    for w, h in ((320, 568), (360, 640), (375, 667), (430, 932), (820, 1180)):
        c4, p4 = aba(estado=est, w=w, h=h, reduced_motion='reduce'); p4.goto(B + '/'); p4.wait_for_timeout(6500); abre(p4, 'quitou', 0); p4.click('[data-cq="compartilhar"]'); ate(p4, f"!!{S}.foto", 20); p4.wait_for_timeout(500); shot(p4, f'{w}')
        r = p4.evaluate("""()=>{const q=s=>document.querySelector(s).getBoundingClientRect(),t=q('.st-tela'),s=q('.st-seg'),d=q('.st-dica'),b=q('[data-st="vai"]'),sh=document.getElementById('sheet');return {cabe:b.bottom<=innerHeight+1&&t.left>=0&&t.right<=innerWidth,ordem:t.bottom<=s.top&&s.bottom<=d.top+1&&d.bottom<=b.top+1,acab:(()=>{const a=q('.st-acs');return a.left>=0&&a.bottom<=t.bottom+1&&a.right<=innerWidth&&(innerHeight>740?a.top>t.top+t.height*.86:a.right<=t.left)})(),rola:sh.scrollHeight-sh.clientHeight,lado:sh.scrollWidth-sh.clientWidth,h:Math.round(t.height)}}""")
        ok(r['cabe'] and r['ordem'] and r['acab'] and r['rola'] <= 1 and r['lado'] <= 0, f'{w}x{h}: arte com {r["h"]} de altura, escolha, dica e botão na tela, sem rolar'); c4.close()

    print('— na comemoração')
    c5, p5 = aba(estado=est, fecha=False); p5.goto(B + '/'); p5.wait_for_timeout(7500)
    p5.evaluate("GWdev.festa({t:'o',n:'Um mês sem delivery',d:'30 dias inteiros sem delivery.',lv:{n:6,pt:90,up:false,to:.6,from:.3},tierLabel:'Troféu de ouro',onClose:()=>{window.__fila=(window.__fila||0)+1}})"); p5.wait_for_timeout(4200); shot(p5, 'comemoracao')
    ok(p5.evaluate("[...document.querySelectorAll('#cqv .cqv-btns button')].map(b=>b.dataset.cqv).join()").endswith('share'), 'a comemoração tem o botão')
    p5.click('#cqv [data-cqv="share"]'); p5.wait_for_timeout(1500); ok(p5.evaluate("GWdev.P.key==='comp'&&document.getElementById('cqv').hidden&&!window.__fila"), 'abre a página, e o próximo troféu da fila espera')
    p5.click('[data-vback]'); p5.wait_for_timeout(1200); ok(p5.evaluate("window.__fila") == 1, 'fechou a página, a fila segue')
    p5.evaluate("GWdev.festa({t:'b',n:'Uma semana firme',d:'x',tierLabel:'Troféu de bronze'})"); p5.wait_for_timeout(3500)
    ok(not p5.query_selector('#cqv [data-cqv="share"]') and p5.is_visible('#cqv [data-cqv="ver"]'), 'a comemoração de troféu privado não tem'); c5.close()
    br.close()
print('\n'.join(errs) or 'sem erros no console')
print('FALHAS: ' + '; '.join(fails) if fails else 'tudo certo')
raise SystemExit(1 if fails or errs else 0)
