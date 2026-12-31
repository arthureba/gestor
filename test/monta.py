#!/usr/bin/env python3
# Remonta o public/index.html com o que mudou em web/, sem precisar do build completo.
#
# Cada arquivo de web/ entra inteiro dentro do index.html (os .js no script principal, os .css no
# <style id="violeta">). Este script pega o index.html do último commit, troca o texto antigo de cada
# arquivo pelo que está no disco e carimba a versão (data e hora de São Paulo). Parte sempre do último
# commit, então dá pra rodar quantas vezes quiser. Em patch.js e onboard.js, onde o build troca o nome
# da marca em algumas linhas, ele mexe só nas linhas que mudaram.
#
# O web/critico.css vai no <head> (style id="v-critico"), pra primeira pintura já sair certa.
# Arquivo novo em web/ não entra sozinho: precisa do build completo, ou de estar na lista NOVOS. O que está nela
# e ainda não está no último commit entra no fim do script (os .js) ou do estilo (os .css), na ordem da lista,
# entre as marcas /*@nome@*/ e /*@/nome@*/, como o gasto.js. Depois do primeiro commit, segue como os outros.
# O web/saber.js é gerado: mude a base em saber/ e rode "node saber/gera.mjs" antes de remontar.
#
# uso: python3 test/monta.py          remonta
#      python3 test/monta.py --ver    só diz o que mudaria
import os, re, sys, subprocess, difflib, datetime
try: import zoneinfo
except ImportError: zoneinfo = None
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
IDX = 'public/index.html'; FORA = {'motion.js', 'critico.css'}
NOVOS = ['saber.js', 'raiox.js', 'raiox_tela.js', 'raiox.css', 'entrada.js', 'avisos.js', 'avisos.css', 'cuidado.js', 'cuidado.css', 'perfil.js', 'perfil.css', 'story.js', 'story.css', 'opiniao.js', 'opiniao.css', 'itemid.js', 'itemid.css', 'casa.js', 'casa.css', 'sonhos.js', 'sonhos.css', 'aparelho.js', 'conecta_video.js', 'conecta_video.css', 'tour.js', 'tour.css', 'dividas_agenda.js', 'dividas_agenda.css', 'antigo.css', 'assinaturas.js', 'assinaturas.css', 'recap.js', 'recap.css', 'recap_som.js', 'som_aac.js', 'recap_ano.js', 'recap_ano.css', 'recap_video.js', 'recap_banner.js', 'recap_banner.css', 'pixdivida.js']  # arquivo novo: entra no fim, nesta ordem
FIM_JS = 'setInterval(renderWx,60000);'; FIM_CSS = '</style>\n</body>'  # o que vem logo depois do último arquivo
# texto que mora na base do index.html, fora de web/. Cada par troca uma vez só; depois que entra no commit, o antigo some e
# o par não faz mais nada (dá pra apagar daqui)
TEXTOS = [
    # o que a pessoa contou de aposta ou de gasto que foge não vai pra conversa: o Meu cuidado promete que fica no aparelho
    ("o_que_pega:(r.pega||[]).map(v=>optLab('pega',v)),gasto_que_foge:r.cuidado?optLab('cuidado',r.cuidado):null,", "o_que_pega:(r.pega||[]).filter(v=>v!=='apostas'&&v!=='foge').map(v=>optLab('pega',v)),"),
    # a conta principal vê quanto cada pergunta custou
    ("...(CARA?{cara:CARA}:{})});renderChat()", "...(CARA?{cara:CARA}:{}),...(window.GW_CUSTO>0?{custo:window.GW_CUSTO}:{})});renderChat()"),
    # o script inteiro mora numa função, nunca num bloco solto { }: antes do iOS 17.4, função declarada num bloco solto não
    # enxerga os const do bloco, e o app parava no começo (tela preta). O test/velhos.mjs confere
    ("<script>\n{\nconst $=s=>document.querySelector(s);", "<script>\n(()=>{\nconst $=s=>document.querySelector(s);"),
    ("claude.whenAuthed(()=>setTimeout(launchDone,3200));\n}\n</script>", "claude.whenAuthed(()=>setTimeout(launchDone,3200));\nif(window.GWdev)Object.assign(window,{GW,cqEval,snapshot,openSheet,closeSheet,conqSheet,dvProxPlano});// só no servidor de teste: o que os testes chamam de fora\n})();\n</script>"),
    # salvou de verdade? só então fecha e avisa. Se o servidor não respondeu, a página fica como está, com o que a pessoa escreveu
    ("  await put('debts',id,{...old,id:undefined,name:$('#dfName').value.trim()", "  if(!await put('debts',id,{...old,id:undefined,name:$('#dfName').value.trim()"),
    ("status:total&&paid>=total?'quitada':'aberta',updatedAt:Date.now()});closeSheet();toast('Salvo')}", "status:total&&paid>=total?'quitada':'aberta',updatedAt:Date.now()})){DA.naoSalvou(f);return}closeSheet();toast('Salvo')}"),
    ("  await put('agenda',id,{...old,id:undefined,on:undefined,title:$('#afTitle').value.trim()", "  if(!await put('agenda',id,{...old,id:undefined,on:undefined,title:$('#afTitle').value.trim()"),
    ("recurring:rec?'monthly':'none',doneDates,done,updatedAt:Date.now()});closeSheet();toast('Salvo')}", "recurring:rec?'monthly':'none',doneDates,done,updatedAt:Date.now()})){DA.naoSalvou(f);return}closeSheet();toast('Salvo')}"),
    # pagamento: só conta (e só comemora) o que o servidor guardou
    # (o aviso some quando a própria tela já mostra o valor pago, e respeita o olhinho)
    (" await put('debts',id,{...d,id:undefined,paid,payments:log,status:paid>=(+d.total||0)&&+d.total?'quitada':'aberta',updatedAt:Date.now()});toast('Pagamento de '+brl0(v)+' registrado');return true}", " if(!await put('debts',id,{...d,id:undefined,paid,payments:log,status:paid>=(+d.total||0)&&+d.total?'quitada':'aberta',updatedAt:Date.now()}))return false;if(!WEBX.naTela)toast('Pagamento de '+(HIDE?'••••':brl(v))+' registrado');return true}"),
]
def git(path):
    r = subprocess.run(['git', 'show', 'HEAD:' + path], capture_output=True)
    return r.stdout.decode('utf-8') if r.returncode == 0 else None
html = git(IDX)
if html is None: sys.exit('não achei o public/index.html no último commit')
base = html; feitos = []
for era, fica in TEXTOS:
    k = html.count(era)
    if k > 1: sys.exit(f'texto repetido {k} vezes na base: {era[:60]}. Nada foi gravado.')
    if k: html = html.replace(era, fica)
if html != base: feitos.append('textos da base')
for f in sorted(os.listdir('web')):
    if not f.endswith(('.js', '.css')) or f in FORA: continue
    novo = open('web/' + f, encoding='utf-8').read(); velho = git('web/' + f)
    if velho is None:
        if f not in NOVOS: print('  aviso:', f, 'é novo e não está no index.html (não entra por aqui)')
        continue
    if velho == novo: continue
    if html.count(velho) == 1:
        html = html.replace(velho, novo); feitos.append(f); continue
    a, b = velho.split('\n'), novo.split('\n'); n = 0
    for tag, i1, i2, j1, j2 in reversed(difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes()):
        if tag == 'equal': continue
        lo, hi = max(0, i1 - 1), min(len(a), i2 + 1)  # uma linha de contexto de cada lado
        era = '\n'.join(a[lo:hi]); fica = '\n'.join(a[lo:i1] + b[j1:j2] + a[i2:hi])
        if html.count(era) != 1:  # linha em que o build trocou o nome da marca: vale a que está no index.html
            par = {}
            for l in set(era.split('\n')) - set(html.split('\n')):
                perto = [x for x in html.split('\n') if x[:14] == l[:14] and abs(len(x) - len(l)) < 24]
                c = difflib.get_close_matches(l, perto, 1, .9); par[l] = c[0] if c else l
            era, fica = ('\n'.join(par.get(l, l) for l in t.split('\n')) for t in (era, fica))
        if html.count(era) != 1: sys.exit(f'{f}: as linhas {i1 + 1} a {i2} não batem com o index.html ({html.count(era)} vezes). Nada foi gravado.')
        html = html.replace(era, fica); n += 1
    feitos.append(f'{f} ({n} trechos)')
for f in NOVOS:  # arquivo que ainda não está no último commit: entra inteiro no fim, entre marcas
    if not os.path.exists('web/' + f) or git('web/' + f) is not None: continue
    novo = open('web/' + f, encoding='utf-8').read(); fim = FIM_CSS if f.endswith('.css') else FIM_JS
    if html.count(fim) != 1: sys.exit(f'{f}: não achei o fim do {"estilo" if f.endswith(".css") else "script"} no index.html. Nada foi gravado.')
    html = html.replace(fim, f'/*@{f}@*/\n{novo}/*@/{f}@*/\n' + fim); feitos.append(f + ' (novo)')
crit = open('web/critico.css', encoding='utf-8').read().strip() if os.path.exists('web/critico.css') else ''
bloco = f'<style id="v-critico">\n{crit}\n</style>\n' if crit else ''
m = re.search(r'<style id="v-critico">.*?</style>\n?', html, re.S)
if m: html = html[:m.start()] + bloco + html[m.end():]
elif bloco:
    k = html.index('<title>Desatou</title>\n') + len('<title>Desatou</title>\n'); html = html[:k] + bloco + html[k:]
if (m.group(0) if m else '') != bloco: feitos.append('critico.css')
if html == base:
    atual = open(IDX, encoding='utf-8').read()
    if atual != base and '--ver' not in sys.argv: open(IDX, 'w', encoding='utf-8').write(base); print('web/ está igual ao último commit: index.html voltou pro do commit')
    else: print('nada mudou')
    sys.exit(0)
if '--ver' in sys.argv: print('mudaria:', ', '.join(feitos)); sys.exit(0)
agora = datetime.datetime.now(zoneinfo.ZoneInfo('America/Sao_Paulo')) if zoneinfo else datetime.datetime.utcnow() - datetime.timedelta(hours=3)
ver = agora.strftime('%d/%m às %Hh%M')
html, k = re.subn(r"const APP_VER='[^']*';", f"const APP_VER='{ver}';", html, count=1)
if k != 1: sys.exit('não achei o APP_VER no index.html')
open(IDX, 'w', encoding='utf-8').write(html)
print('index.html remontado ·', ver, '·', ', '.join(feitos))
