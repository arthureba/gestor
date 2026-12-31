# O Pix que paga a dívida: abate sozinho quando o nome bate, pergunta na dúvida, desfaz, não conta duas vezes e conta pra conversa.
# Roda depois de ./test/run.sh
import os, datetime
from playwright.sync_api import sync_playwright
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ui_raiox.py')).read().split('with sync_playwright()')[0].replace("'/tmp/ui_raiox'", "'/tmp/ui_pix'")
exec(src)
ms = lambda dias: int((datetime.datetime.now() - datetime.timedelta(days=dias)).timestamp() * 1000)
D = lambda k: iso(hoje - datetime.timedelta(days=k))
def pix(i, nome, v, k): return {'transaction_id': i, 'description': 'Pix enviado|' + nome, 'amount': v, 'local_currency_amount': v, 'type': 'OUTFLOW', 'date': D(k), 'account_type': 'BANK', 'category': 'Transfers', 'connection_id': 'x'}
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    p, put = conta(br, 'k7q2mz'); put('state', {'perfil': perfil('Ana', 3500, 300)})
    velha = dict(createdAt=ms(30), updatedAt=ms(30))
    for i, x in {'fel': divida('Felipe Exemplo', 1500, **velha), 'bia': divida('Bia', 400, **velha), 'moto': divida('Moto', 1800, forma='parcelas', parcN=6, parcV=300, nextDue=D(-3), recebe='OFICINA TESTE', **velha),
                 'dani': divida('Dani Modelo', 900, createdAt=ms(30), updatedAt=ms(0)), 'nova': divida('Caio Ficticio', 500, createdAt=ms(0), updatedAt=ms(0)), 'mao': {**divida('Lia Inventada', 800, **velha), 'paid': 200, 'payments': [{'v': 200, 'at': D(1)}]}}.items(): put('doc/debts/' + i, x)
    p.reload(); p.wait_for_timeout(5000)
    txs = [pix('p1', 'FELIPE EXEMPLO DA SILVA', 600, 1), pix('p2', 'NATALY OUTRA PESSOA', 250, 1), pix('p3', 'BIA QUALQUER', 100, 2), pix('p4', 'OFICINA TESTE LTDA', 300, 1), pix('p5', 'DANI MODELO', 90, 2), pix('p6', 'CAIO FICTICIO', 50, 3), pix('p7', 'LIA INVENTADA', 200, 1), pix('p8', 'MARIA BIA SANTOS', 70, 1)]
    joga = lambda l: (p.evaluate("l=>{const S=GWdev.S;S.bank={...S.bank,status:'ok'};S.txOk=S.prevOk=S.histOk=true;const m=S.tx&&new Date().toISOString().slice(0,7);S.txPrev=[];S.tx=l}", l), p.wait_for_timeout(300), p.evaluate("GWdev.pixdiv.roda()"), p.wait_for_timeout(1800))
    dv = lambda i: p.evaluate("i=>{const d=GWdev.S.debts.find(x=>x.id===i);return {paid:+d.paid||0,n:(d.payments||[]).length,parcN:d.parcN,recebe:d.recebe||'',st:d.status}}", i)
    joga(txs); f = dv('fel'); ok(f['paid'] == 600 and f['n'] == 1, 'Pix de 600 pro Felipe abateu sozinho: ' + str(f))
    m = dv('moto'); ok(m['paid'] == 300 and m['parcN'] == 5, 'parcela de quem recebe, anda uma: ' + str(m))
    q = p.evaluate("GWdev.pixdiv.duvidas().map(x=>[x.d.id,x.id])"); ok(sorted(q) == [['bia', 'p3'], ['dani', 'p5']], 'só o primeiro nome, ou dívida mexida depois: pergunta. Nataly, antiga e já registrada: nada. ' + str(q))
    joga(txs); ok(dv('fel')['paid'] == 600, 'o mesmo Pix não conta duas vezes')
    ver = lambda i: (p.evaluate("i=>{const b=document.createElement('button');b.dataset.dvver=i;document.body.append(b);b.click();b.remove()}", i), p.wait_for_timeout(1300))
    ver('fel'); t = p.inner_text('.da-pix'); ok('Abati' in t and 'Desfazer' in t, t.replace('\n', ' | ')); mostra(p, '.da-pix', 'abateu', 130)
    ver('bia'); mostra(p, '.da-pix', 'pergunta', 130); p.click('[data-pxd="sim"]'); p.wait_for_timeout(1500); b = dv('bia'); ok(b['paid'] == 100 and b['recebe'] == 'BIA QUALQUER', 'foi sim: abate e aprende ' + str(b))
    joga(txs + [pix('p9', 'BIA QUALQUER', 80, 0), pix('p10', 'BIA DIFERENTE', 60, 0)]); ok(dv('bia')['paid'] == 180 and not any(x[1] == 'p10' for x in p.evaluate("GWdev.pixdiv.duvidas().map(x=>[x.d.id,x.id])")), 'depois de aprender, outra Bia não conta: ' + str(dv('bia')))
    ver('dani'); p.click('[data-pxd="nao"]'); p.wait_for_timeout(1300); ok(dv('dani')['paid'] == 0 and not p.is_visible('[data-pxd="nao"]'), 'não foi: não pergunta mais')
    s = p.evaluate("GWdev.raiox.situacao().o_que_aconteceu"); ok(any(x['divida'] == 'Felipe Exemplo' and x['falta_agora'] == 900 for x in s['pagamentos_de_dividas']) and any(x['quem'].lower().startswith('nataly') for x in s['ultimas_movimentacoes']), 'a conversa sabe do pagamento e de quem recebeu')
    ver('fel'); p.click('[data-pxd="volta"]'); p.wait_for_timeout(1500); joga(txs); ok(dv('fel')['paid'] == 0 and dv('fel')['n'] == 0, 'desfazer volta tudo e não abate de novo')
    ver('moto'); p.click('[data-pxd="volta"]'); p.wait_for_timeout(1500); ok(dv('moto')['parcN'] == 6 and dv('moto')['paid'] == 0, 'desfazer a parcela volta a contagem')
    p.click('[data-edit="moto"]'); p.wait_for_timeout(1300); ok(p.is_visible('#dfRecebe'), 'campo Quem recebe o Pix no formulário'); p.fill('#dfRecebe', 'Zé <b>da</b> Moto'); mostra(p, '#dfRecebe', 'campo', 330); p.click('#debtForm button[type=submit]'); p.wait_for_timeout(1500); ok(dv('moto')['recebe'] == 'ZE B DA B MOTO', 'guarda só letras: ' + dv('moto')['recebe'])
    inv = p.evaluate(API, ['invite', 'POST', {}])['code']; g, gput = conta(br, inv); gput('doc/debts/fel', divida('Felipe Exemplo', 1500, **velha)); g.reload(); g.wait_for_timeout(5000)
    g.evaluate("l=>{const S=GWdev.S;S.bank={...S.bank,status:'ok'};S.txOk=true;S.tx=l}", txs); g.evaluate('GWdev.pixdiv.roda()'); g.wait_for_timeout(1500); ok(g.evaluate("+GWdev.S.debts[0].paid||0") == 0, 'convidado: ainda não liga')
    ok(not errs, 'sem erro no console ' + str(errs[:3])); br.close()
print('FALHAS:', fails or 'nenhuma'); raise SystemExit(bool(fails))
