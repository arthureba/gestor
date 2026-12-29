# Reais nos campos de valor: R$ na frente, ponto de milhar e vírgula entrando sozinhos enquanto a pessoa digita.
# uso: ./test/run.sh && python3 test/ui_valor.py
from playwright.sync_api import sync_playwright
B = 'http://127.0.0.1:8787'
UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
FECHA = "setInterval(()=>{for(const i of ['t3','cqv']){const t=document.getElementById(i);if(t&&!t.hidden)document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))}},300)"
errs, falhas = [], []
def check(c, msg):
    print(('  ok  ' if c else '  FAIL') + ' ' + msg)
    if not c: falhas.append(msg)
with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = br.new_context(viewport={'width': 390, 'height': 844}, user_agent=UA, is_mobile=True, has_touch=True, locale='pt-BR', timezone_id='America/Sao_Paulo')
    ctx.add_init_script(FECHA); ctx.add_init_script("try{localStorage.setItem('gestor-cofre-depois','9999999999999')}catch(e){}")
    page = ctx.new_page(); page.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    campo = lambda i: page.evaluate("(i=>{const e=document.getElementById(i);return [e.value,e.selectionStart]})", i)
    def digita(i, txt):
        r = []
        for k in txt:
            page.keyboard.type(k); r.append(campo(i)[0])
        return r

    print('— primeiro acesso: o R$ fica ao lado, o campo só com o número')
    page.goto(B + '/?convite=k7q2mz'); page.wait_for_timeout(1500)
    (page.click('#gwGo') if page.is_visible('#gwGo') else None); page.wait_for_timeout(400); page.click('#gwNewB'); page.wait_for_timeout(4000)
    for _ in range(14):  # anda até a primeira pergunta de dinheiro
        if page.locator('label.money #obIn').count(): break
        if page.locator('#obIn[type=date]').count(): page.fill('#obIn', '1994-05-12')
        elif page.locator('#obIn').count(): page.fill('#obIn', 'Ana')
        elif page.locator('#obCard [data-ob]').count(): page.click('#obCard [data-ob] >> nth=0')
        go = page.locator('#obCard [data-obgo]')
        if go.count() and go.first.is_enabled(): go.first.click()
        page.wait_for_timeout(700)
    tem = page.locator('label.money #obIn').count() > 0
    check(tem, 'achei a pergunta de dinheiro do primeiro acesso')
    if tem:
        page.click('#obIn'); r = digita('obIn', '4800')
        check(r == ['4', '48', '480', '4.800'], f'4800 vira 4.800, sem R$ dentro do campo: {r}')
        check(page.locator('label.money small').first.inner_text().strip() == 'R$', 'o R$ continua ao lado')
        check(page.locator('#obCard [data-obgo]').first.is_enabled(), 'o app entende o valor com ponto e libera o Continuar')

    print('— dívida nova: digitando')
    page.evaluate("localStorage.setItem('fin-ob-later', String(Date.now()))")
    page.goto(B + '/#dividas'); page.reload(); page.wait_for_timeout(8000)
    page.click('#vPlus'); page.wait_for_timeout(600); page.click('#sheetBody [data-act=debt]'); page.wait_for_timeout(700)
    check(page.input_value('#dfTotal') == '' and page.get_attribute('#dfTotal', 'placeholder') == 'R$ 0,00', 'vazio mostra o exemplo "R$ 0,00"')
    check(page.input_value('#dfPaid') == 'R$ 0,00', 'o que o app já traz preenchido entra formatado: ' + page.input_value('#dfPaid'))
    page.click('#dfTotal'); r = digita('dfTotal', '80000')
    check(r == ['R$ 8', 'R$ 80', 'R$ 800', 'R$ 8.000', 'R$ 80.000'], f'8.000 e 80.000 não se confundem: {r}')
    check(campo('dfTotal')[1] == len('R$ 80.000'), 'o cursor fica no fim')
    r = digita('dfTotal', ',5'); check(r == ['R$ 80.000,', 'R$ 80.000,5'], f'a vírgula entra quando a pessoa digita: {r}')
    r = digita('dfTotal', '07'); check(r[-1] == 'R$ 80.000,50', f'centavos param em duas casas: {r}')
    r = digita('dfTotal', '.'); check(r[-1] == 'R$ 80.000,50', 'ponto digitado depois da vírgula não muda nada')
    r = []
    for _ in range(4):
        page.keyboard.press('Backspace'); r.append(campo('dfTotal')[0])
    check(r == ['R$ 80.000,5', 'R$ 80.000,', 'R$ 80.000', 'R$ 8.000'], f'apagar volta um passo de cada vez: {r}')
    for _ in range(3): page.keyboard.press('ArrowLeft')
    check(campo('dfTotal') == ['R$ 8.000', 5], 'cursor logo depois do ponto')
    page.keyboard.press('Backspace'); check(campo('dfTotal') == ['R$ 0', 3], f'apagar em cima do ponto apaga o número de antes: {campo("dfTotal")}')
    page.keyboard.type('12'); check(campo('dfTotal') == ['R$ 120', 5], f'digitar no meio mantém o cursor no lugar: {campo("dfTotal")}')
    page.keyboard.press('Home'); page.keyboard.type('5'); check(campo('dfTotal') == ['R$ 5.120', 4], f'digitar em cima do R$ entra na frente do número: {campo("dfTotal")}')
    page.keyboard.press('Control+a'); page.keyboard.type('7'); check(campo('dfTotal')[0] == 'R$ 7', 'selecionar tudo e digitar troca o valor')
    page.keyboard.press('Control+a'); page.keyboard.press('Backspace'); check(campo('dfTotal')[0] == '', 'apagar tudo esvazia (sem sobrar R$)')
    r = digita('dfTotal', '1234567890123'); check(r[-1] == 'R$ 123.456.789', f'para em nove dígitos, como o teclado do Caiu dinheiro: {r[-1]}')
    page.fill('#dfTotal', ''); r = digita('dfTotal', '0012'); check(r[-1] == 'R$ 12', f'zero na frente some: {r}')
    # teclado de número que só tem ponto (alguns Android, iPhone com a região de fora): o ponto vale como vírgula
    page.fill('#dfTotal', ''); r = digita('dfTotal', '12.50'); check(r == ['R$ 1', 'R$ 12', 'R$ 12,', 'R$ 12,5', 'R$ 12,50'], f'ponto digitado vale como vírgula: {r}')
    check(campo('dfTotal')[1] == len('R$ 12,50'), 'e o cursor segue no fim')
    page.fill('#dfTotal', ''); r = digita('dfTotal', '8.000'); check(r == ['R$ 8', 'R$ 8,', 'R$ 8,0', 'R$ 8,00', 'R$ 8.000'], f'ponto e três números é milhar, como o app sempre leu: {r}')
    r = digita('dfTotal', '.000'); check(r[-1] == 'R$ 8.000.000' and campo('dfTotal')[1] == len('R$ 8.000.000'), f'e vale de novo no milhão: {r}')
    r = digita('dfTotal', ',5'); check(r[-1] == 'R$ 8.000.000,5', f'depois disso a vírgula de verdade entra normal: {r}')
    page.fill('#dfTotal', ''); r = digita('dfTotal', '1,234'); check(r[-1] == 'R$ 1,23', f'vírgula de verdade continua parando em duas casas: {r}')
    page.fill('#dfTotal', ''); r = digita('dfTotal', '.5'); check(r == ['R$ 0,', 'R$ 0,5'], f'começar pelo ponto vira 0,5: {r}')
    page.fill('#dfTotal', ''); r = digita('dfTotal', '9.5'); page.evaluate("document.getElementById('dfName').focus()"); page.wait_for_timeout(120)
    page.click('#dfTotal'); page.keyboard.press('End'); r = digita('dfTotal', '0'); check(r[-1] == 'R$ 9,50', f'saiu do campo, os centavos estão fechados: mais um número não vira milhar: {r}')
    page.fill('#dfTotal', ''); r = digita('dfTotal', ',5'); check(r == ['R$ 0,', 'R$ 0,5'], f'começar pela vírgula vira 0,5: {r}')
    page.evaluate("document.getElementById('dfName').focus()"); page.wait_for_timeout(120)
    check(page.input_value('#dfTotal') == 'R$ 0,50', 'ao sair do campo, os centavos ficam com duas casas')

    print('— valor que chega de uma vez (colado ou preenchido)')
    lido = "(()=>{const t=document.getElementById('dfTotal').value.trim().replace(/[R$\\s]/g,'');return Number(t.includes(',')?t.replace(/\\./g,'').replace(',','.'):/^\\d{1,3}(\\.\\d{3})+$/.test(t)?t.replace(/\\./g,''):t)})()"
    for txt, mostra, vale in (('1234.56', 'R$ 1.234,56', 1234.56), ('1.234,56', 'R$ 1.234,56', 1234.56), ('R$ 2.500', 'R$ 2.500', 2500), ('12,5', 'R$ 12,50', 12.5), ('80.000', 'R$ 80.000', 80000), ('abc', '', 0)):
        page.fill('#dfTotal', txt)
        check(page.input_value('#dfTotal') == mostra and page.evaluate(lido) == vale, f'{txt!r} vira {mostra!r} e vale {vale}')

    print('— salva e confere o número guardado')
    page.fill('#dfName', 'Financiamento do teste'); page.fill('#dfTotal', ''); page.click('#dfTotal'); digita('dfTotal', '80000,5')
    page.click('#debtForm [type=submit]'); page.wait_for_timeout(1500)
    d = page.evaluate("GWdev.S.debts.find(d=>d.name==='Financiamento do teste')")
    check(bool(d) and d['total'] == 80000.5, f'a dívida guardou 80000.5: {d and d["total"]}')

    print('— editar: o valor guardado volta formatado, e o de juros fica de fora')
    page.goto(B + '/#dividas'); page.reload(); page.wait_for_timeout(4500)
    page.click('#vStage .vmon'); page.wait_for_timeout(1200); page.click('#sheetBody [data-edit], .vnav [data-edit], [data-dedit]', timeout=4000) if page.locator('#sheetBody [data-edit], .vnav [data-edit], [data-dedit]').count() else page.get_by_text('Editar', exact=True).first.click()
    page.wait_for_timeout(900)
    check(page.input_value('#dfTotal') == 'R$ 80.000,50', 'total guardado volta como R$ 80.000,50: ' + page.input_value('#dfTotal'))
    page.click('#dfJur'); page.keyboard.type('12,5'); check(page.input_value('#dfJur') == '12,5', 'juros é porcentagem: fica como a pessoa digitou')

    print('— pagamento na página da dívida')
    page.goto(B + '/#dividas'); page.reload(); page.wait_for_timeout(4500)
    page.click('#vStage .vmon'); page.wait_for_timeout(1200)
    page.evaluate("(()=>{const d=document.querySelector('.da-d[data-d=pagar]');if(d)d.open=true})()"); page.click('#payIn'); r = digita('payIn', '1500'); check(r[-1] == 'R$ 1.500', f'Quanto pagou: {r}')
    page.click('#sheetBody [data-pay]'); page.wait_for_timeout(2500)
    d = page.evaluate("GWdev.S.debts.find(d=>d.name==='Financiamento do teste')")
    check(bool(d) and d.get('paid') == 1500, f'o pagamento guardou 1500: {d and d.get("paid")}')
    br.close()
assert not errs, errs
print('\n' + ('FALHAS: ' + '; '.join(falhas) if falhas else 'reais nos campos: tudo certo'))
raise SystemExit(1 if falhas else 0)
