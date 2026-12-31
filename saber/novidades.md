# Diário da base de conhecimento do Dito

A entrada mais nova fica em cima. Cada ronda anota o que mudou, o que foi só conferido e o que ficou sem confirmar.

## 29/12/2026 · primeira ronda: juros de novembro, decreto do salário mínimo e Pix parcelado

Nada estava vencido. A ronda resolveu três pendências, achou um golpe novo e um tipo novo de dívida.

- **Salário mínimo de 2027 (`salario_minimo_2027`):** saiu o Decreto 13.219, de 23/12/2026 (edição extra do Diário Oficial do mesmo dia). R$ 1.743 por mês a partir de 1º/01/2027. Antes: "o governo confirmou o valor; em 21/12 o decreto ainda não tinha saído", com notícia como fonte. Agora: vigente, com o decreto como fonte. O de 2026 (R$ 1.621) vale até 31/12, e a base escolhe entre os dois pela data. No app, quem usa o salário mínimo é a constante `MSALMIN`, que não troca sozinha: por isso a proposta de núcleo abaixo.
- **Juros médios de novembro de 2026** (Banco Central, nota de 28/12/2026), antes e depois:
  - rotativo do cartão: 446% → 452,4% ao ano (15,19% → 15,31% ao mês)
  - parcelamento da fatura: 194,7% → 190% (9,43% → 9,28%)
  - cheque especial: 136,1% → 138,8% (7,42% → 7,52%)
  - pessoal sem consignação: 113,8% → 120% (6,54% → 6,79%)
  - consignado: 28,3% → 28,8% (2,1% → 2,13%)
  - veículos: 26,3% → 27,2% (1,96% → 2,03%)
- **Consignado, duas leituras:** a notícia que os jornais repetiram diz 29,8%. A série do Banco Central diz 28,77%, e as três partes dela fecham com esse número (INSS 23,82%, servidor 23,63%, carteira assinada 54,81%). Ficou o do Banco Central.
- **Regra do limite do cartão (`limite_rotativo`):** lida no texto da Resolução BCB 610, no site do Banco Central. Confere com o fato: artigo 6º-B (três ou mais faturas no rotativo, em meses diferentes, em seis meses; o banco avisa antes, sem prazo em dias; acaba com seis faturas seguidas pagas por inteiro ou com o rotativo quitado) e artigo 6º-C (conta a partir de janeiro de 2027). O corte vale em 1º/07/2027. Só mudaram a fonte e as datas.
- **Golpe novo (`golpe_falso_feirao`):** vídeo em rede social promete até 96% de desconto na dívida e leva a uma página falsa que imita o atendimento da Serasa, pede o CPF e oferece quitar tudo por um valor baixo (Agência Lupa, 09/12/2026, com resposta da Serasa).
- **Tipo novo no catálogo (`pix_credito`, "Pix parcelado"):** consequência 3. Entra antes de cartão e de carnê, que pegava esse nome pela palavra "parcelado". O Banco Central trata como crédito (Resolução BCB 603).
- **Propostas de núcleo (dois commits separados):** as constantes do app que andam com os fatos. Primeiro, `MFAM` (a taxa que o app usa quando a pessoa não informa o juro): cartão 15.19 → 15.31, cheque especial 7.42 → 7.52, pessoal 6.54 → 6.79, consignado 2.1 → 2.13, financiamento 1.96 → 2.03. O carnê ficou em 6.54: ainda não tem fato com fonte. Segundo, `MSALMIN` (a renda que o app supõe pra quem não informou a renda): 1621 → 1743, com o `codigo` passando do fato de 2026 pro de 2027. Como o valor novo só vale em 1º/01/2027, publicado antes ele entra até três dias adiantado. Com ele muda uma conferência do `test/ui_nome.py`: a contraproposta de quem não informou a renda sai dessa renda suposta e vai de 48 parcelas de R$ 80 pra 45 de R$ 90.
- **Lido e fora da base, por falta de espaço:** quatro regras do Banco Central pra 2027 (Resoluções BCB 601, 602 e 603 e CMN 5.350). O manual da conversa está em 10.843 de 11.000 letras. O resumo de cada uma ficou nas pendências, com a ordem em que entram conforme abrir espaço (a primeira só vale em 31/03/2027).
- **Procurado e sem novidade:** valor novo do mínimo pra viver (a reavaliação anual que o STF mandou), decisão nova de tribunal sobre superendividamento e programa de renegociação aberto. Os mutirões de dezembro já tinham acabado.
- **Sem confirmar (seguem pendentes):** antecipação do saque-aniversário do FGTS, orientação oficial sobre agiota, benefícios pra baixa renda, juros de carnê, conta atrasada e imposto, uso do I-SFB.
- **Na ronda:** os juros saem direto das séries do Banco Central (22022 rotativo, 22023 parcelado, 20741 cheque especial, 20742 pessoal, 20747 consignado, 20749 veículos), no endereço que está em `fonte`. Se vier cópia velha, peça por data, trocando o fim do endereço por `dados?formato=json&dataInicial=01/10/2026&dataFinal=29/12/2026`. O texto de resolução abre no endereço que está na `fonte` do `limite_rotativo`, trocando o tipo e o número. Quando o `MSALMIN` mudar de novo, rode a suíte inteira: a contraproposta do `test/ui_nome.py` é calculada com ele e muda junto (foi o único teste que sentiu a troca).

## 26/12/2026 · ajuda pra quem quer largar um hábito

Entraram 7 fatos pro Meu cuidado e pra conversa, cada um lido na página do próprio serviço.

- **`caps_ad`:** CAPS atende de portas abertas, sem encaminhamento, de graça pelo SUS (Ministério da Saúde).
- **`na_132`:** Narcóticos Anônimos, telefone 132. **`aa`:** Alcoólicos Anônimos, linha de ajuda no site. **`jogadores_anonimos`:** linha de ajuda no WhatsApp e reuniões.
- **`sus_apostas`:** atendimento do SUS por vídeo, no app Meu SUS Digital, pra quem perdeu o controle com aposta e pra família (novembro de 2026).
- **`parar_de_fumar`:** tratamento de graça no SUS, começando pelo posto de saúde (INCA).
- **`limite_pix`:** baixar o limite do Pix vale na hora; aumentar leva de 24 a 48 horas (Banco Central).
- **Na ronda:** telefone de ajuda errado é pior que telefone nenhum. Confira na página do serviço, e confira também os links em `SITE`, no `web/cuidado.js`, que não moram na base. Se o `na_132` mudar, mude o número reserva do mesmo arquivo.

## 24/12/2026 · a base nasce

Montada a partir da pesquisa "o que é um gestor financeiro" (doc do projeto DESATOU, 24/12/2026).

- **Núcleo:** 9 princípios, a triagem pela consequência em 4 níveis, 4 frentes (gastar 30, guardar 20, dever 30, planejar 20), 7 fases com passos e teto da nota, 5 limites e 6 saídas de encaminhamento.
- **Fatos (20):** salário mínimo de 2026 (R$ 1.621) e o anunciado pra 2027 (R$ 1.743, ainda sem decreto em 21/12); juros médios de outubro de 2026 do Banco Central (rotativo 446% ao ano, parcelado da fatura 194,7%, cheque especial 136,1%, pessoal 113,8%, consignado 28,3%, veículos 26,3%); teto de 100% no rotativo; a regra nova de corte de limite do cartão (conta faturas desde 1º/01/2027, vale em 1º/07/2027); Lei do Superendividamento e os R$ 600 de mínimo pra viver; portabilidade; prescrição; Novo Desenrola (encerrado); golpe do nome limpo; CVV; Peic e Serasa de novembro de 2026.
- **Constantes do app conferidas contra os fatos:** `MSALMIN` e os juros de cartão, cheque especial, pessoal, consignado e financiamento em `MFAM`. Todas batem.
- **Catálogo de dívidas:** 16 tipos, mais a conta genérica e a desconhecida.
- **Sem confirmar (viraram pendência):** decreto do salário mínimo de 2027; juros de carnê, conta atrasada e imposto usados no app; modalidades novas de crédito; orientação oficial sobre agiota; benefícios pra baixa renda; uso do I-SFB.
