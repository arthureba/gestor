# Conversa com a chave (Anthropic de mentira): o custo embaixo da resposta e no painel, só na conta principal, e o que a pessoa
# contou de aposta não sai do aparelho. Roda depois de: IA_CHAVE=1 ./test/run.sh
import os, json, threading, http.server
from playwright.sync_api import sync_playwright
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ui_raiox.py')).read().split('with sync_playwright()')[0].replace("'/tmp/ui_raiox'", "'/tmp/ui_custo'")
exec(src)
vistos = []
class A(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_POST(self):
        t = self.rfile.read(int(self.headers['content-length'])).decode(); b = json.loads(t); vistos.append(b)
        ult = b['messages'][-1]['content']; volta = isinstance(ult, list) and any(c['type'] == 'tool_result' for c in ult)
        fixo = len(json.dumps([b['system'], b['tools']], ensure_ascii=False)); resto = len(json.dumps(b['messages'], ensure_ascii=False))
        novo = len([v for v in vistos]) == 1; TK = 2.6  # letras por token, por baixo: português com JSON
        u = {'input_tokens': int(resto / TK), 'cache_creation_input_tokens': int(fixo / TK) if novo else 0, 'cache_read_input_tokens': 0 if novo else int(fixo / TK), 'output_tokens': 260 if volta else 60}
        print('   pedido', len(vistos), 'fixo', fixo, 'conversa', resto, u)
        r = {'stop_reason': 'end_turn', 'content': [{'type': 'text', 'text': '[cara:ideia] Dá pra gastar até R$ 40 hoje sem estourar a comida do mês.'}], 'usage': u} if volta else {'stop_reason': 'tool_use', 'content': [{'type': 'tool_use', 'id': 't%d' % len(vistos), 'name': 'ler_situacao', 'input': {}}], 'usage': u}
        d = json.dumps(r).encode(); self.send_response(200); self.send_header('content-type', 'application/json'); self.send_header('content-length', str(len(d))); self.end_headers(); self.wfile.write(d)
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8791), A); threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    p, put = conta(br, 'k7q2mz')
    pf = perfil('Ana', 3500, 300); pf['respostas'].update({'pega': ['cartao', 'apostas', 'foge'], 'cuidado': 'zerar'}); put('state', {'perfil': pf})
    for i, (nm, v, f) in enumerate([('Cartão Exemplo', 4200, 'cartao'), ('Empréstimo', 3000, 'pessoal'), ('Mãe', 900, 'pessoa'), ('Conta de luz', 230, 'contas')]): put('doc/debts/d%d' % i, divida(nm, v, familia=f))
    p.evaluate("fetch('/api/bank/config',{method:'POST',headers:{authorization:'Bearer '+localStorage.getItem('gestor-token'),'content-type':'application/json'},body:JSON.stringify({clientId:'client-abc-123',clientSecret:'segredo-bom-123',itemId:'item-123'})}).then(r=>r.status)")
    p.reload(); p.wait_for_timeout(7000)
    def fala(t):
        k = p.locator('.vpn-c').count(); p.fill('#chatIn', t); p.click('#sendBtn'); p.wait_for_function("k=>document.querySelectorAll('.vpn-c').length>k", arg=k, timeout=20000); p.wait_for_timeout(600)
    p.click('.vorbb'); p.wait_for_timeout(1200); fala('Quanto posso gastar hoje?'); fala('E qual dívida eu ataco primeiro?'); fala('Como tá meu mês até agora?')
    cs = p.eval_on_selector_all('.vpn-c', 'l=>l.map(x=>x.innerText)'); ok(len(cs) == 3 and all(c.startswith('US$ 0,0') for c in cs), 'custo embaixo de cada resposta: ' + str(cs)); shot(p, 'conversa')
    tudo = json.dumps([v['messages'] for v in vistos], ensure_ascii=False); ok('perfil' in tudo and not any(x in tudo for x in ('Apostas e bets', 'foge do controle', 'gasto_que_foge', 'Quero zerar')), 'a resposta sobre aposta não vai pra IA')
    p.evaluate("GWdev.PG.convites()"); p.wait_for_timeout(2500); t = p.inner_text('#sheetBody'); ok('Conversa com a IA este mês' in t and 'US$ 80,00' in t and 'Só você' in t, 'o mês no painel'); print('   ', t[t.index('Conversa com a IA'):][:260].replace('\n', ' | ')); shot(p, 'painel')
    ok(not errs, 'sem erro no console ' + str(errs[:3])); br.close()
print('FALHAS:', fails or 'nenhuma'); raise SystemExit(bool(fails))
