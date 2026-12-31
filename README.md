# Gestor

App de dinheiro que funciona como site instalado na Tela de Início do iPhone, com notificação.

- **Servidor:** um Worker da Cloudflare (`src/worker.js`) com Durable Objects. Cada pessoa tem o próprio espaço de dados; ninguém lê o de ninguém pelo app.
- **Banco:** só leitura, pela Pluggy (Pluggy Passport, o antigo Meu Pluggy › Acesso via API). Os códigos ficam no espaço de cada pessoa e nunca voltam pro app.
- **Notificações:** Web Push (iPhone 16.4+ com o app instalado). A vigia olha o banco de 15 em 15 minutos, das 7h às 23h de São Paulo, com o app aberto ou fechado (seção "Avisos no celular").
- **Entrada:** a primeira pessoa vira dona; as outras entram com convite de uso único. Cada aparelho guarda uma chave de acesso.

## Publicar

Na Cloudflare: Workers & Pages › Create › Import a repository › escolha este repositório › nome do projeto **gestor** › Deploy.
Cada push no `main` publica de novo.

## Testar no computador

```
npm install
./test/run.sh                 # sobe a Pluggy de mentira e o servidor local
node test/api.mjs             # teste de ponta a ponta
python3 test/ui.py            # passa pelo app num navegador de celular
node test/extrato.mjs         # leitor de extrato OFX e CSV (não precisa do servidor)
node test/nome.mjs            # plano das propostas de acordo e faixas do score (não precisa do servidor)
node test/saber.mjs           # base de conhecimento do Dito: fatos, catálogo e manual (não precisa do servidor)
node test/raiox.mjs           # Raio-X: a nota, a fase e os passos de cada perfil (não precisa do servidor)
python3 test/ui_perfil.py     # Seu perfil: as três abas, o movimento, os estados e as larguras
python3 test/ui_compartilhar.py # compartilhar uma conquista: o botão, a foto, o vídeo e o que não pode sair
node test/api_opiniao.mjs     # opinião: o que entra, quem lê, o limite por dia e o resumo sem nome
python3 test/ui_opiniao.py    # opinião: os três passos, a leitura da conta principal e quando o app pede
python3 test/ui_espalhou.py # quem compartilha ganha: pontos em dobro, troféus e a Edição Desatou
node test/api_seguranca.mjs   # roteiro de segurança: tenta entrar onde não pode, do jeito que um invasor tentaria
node test/velhos.mjs          # iPhone antigo: o que derruba o app no iOS 15 e 16 não pode voltar (não precisa do servidor)
python3 test/ui_iphone_antigo.py # iPhone antigo: sem notificação, com Touch ID e o cofre só com o código
```

## Atualizar o app

`public/index.html` é gerado a partir do app original, sem nenhum dado pessoal: banco trocado pela Pluggy, conversa escondida e as telas novas do site (`web/patch.js`) ligadas.

Sem o build completo à mão, `python3 test/monta.py` remonta o `index.html` só com o que mudou em `web/`: parte do `index.html` do último commit, troca o texto de cada arquivo pelo que está no disco e carimba a versão. Serve pra mudança em arquivo que já existe. Arquivo novo em `web/` entra se estiver na lista `NOVOS` do montador: vai pro fim do script (os `.js`) ou do estilo (os `.css`), entre as marcas `/*@nome@*/` e `/*@/nome@*/`, como o `gasto.js` (foi assim que entraram `saber.js`, `raiox.js`, `raiox_tela.js` e `raiox.css`); sem isso, precisa do build completo. Quem rodar o build completo tem que levar esses quatro junto, depois do `gasto.js` e do `gasto.css`: o `node test/saber.mjs` avisa se faltarem. O `web/saber.js` é gerado (`node saber/gera.mjs`), não se edita à mão. O `web/critico.css` é o único que vai no `<head>` (veja Acabamento).

## Arena

Cada dívida vira um monstro na aba Dívidas. Quem é o monstro de cada uma se decide no `web/patch.js`; a tela está na seção "Dívidas e Agenda". O tipo da dívida escolhe o bicho, os juros decidem a fúria e o que falta pagar, dividido pela renda do perfil, decide o tamanho. Pagamento é golpe; quitou, ele cai.

Os monstros são imagens paradas (WebP com transparência, 768×768) em `public/monstros/<família>/<tamanho>.webp`. Família pelo tipo da dívida: `fogo` (cartão, cheque especial), `lama` (empréstimo, consignado, financiamento), `ogro` (carnê, imposto, dívida com alguém), `sujeira` (conta atrasada, outra). Tamanho pela forma: `no` (Bichinho e Submonstro), `no-duplo` (Monstro), `bololo` (Monstrão), `no-cego` (Bicho de sete cabeças).

**Sem repetir.** Na mesma conta, duas dívidas em aberto nunca mostram o mesmo desenho enquanto houver desenho livre. O tamanho continua medido (selo e escala; nos clássicos, também a forma do nó). A escolha fica guardada na dívida, no campo `mon`: `c` é o clássico da família, que muda de forma com o saldo; o id de uma espécie é um desenho fixo. Ordem da escolha: espécie que o nome da dívida pede (ex.: "viagem" → Piratão); clássico da família no tamanho certo; espécie que combina com o tipo; outra forma da mesma família; clássico de outra família; o Nó Original. Pagar uma dívida não troca o monstro das outras. Dívidas antigas, sem `mon`, guardam o que estão mostrando na primeira abertura com dados frescos do servidor. Trocar o tipo da dívida escolhe de novo.

**Espécies** (`public/monstros/especies/<id>.webp`, mesmo enquadramento dos clássicos), com a história que aparece no detalhe da dívida: `piratao` Piratão, `couraca` Couraça, `vampix` Vampix, `namira` Na Mira, `diamante` Diamante, `vulcao` Vulcão. Os clássicos também ganharam história, por família. Hoje são 22 desenhos diferentes (15 clássicos, 6 espécies e o Nó Original; o Bololô Ogro ainda é o mesmo desenho do Nó Duplo Ogro). Da 23ª dívida em diante, repete.

## Troféus 3D

Os troféus da aba Conquistas usam os renders 3D de `public/trofeus/`: `bronze.webp`, `prata.webp`, `ouro.webp` e `especial.webp` (o verde, que é a platina) como ícones, e `ouro/` e `especial/` com 48 quadros do giro (7,5° cada). Quando a pessoa ganha um troféu de ouro ou de platina, a comemoração entra sozinha em tela cheia, como um vídeo: o troféu chega girando, pousa e mostra o nome. Não tem nada pra arrastar ou tocar. Bronze e prata continuam com o aviso pequeno, já com o ícone 3D.

## Cofre

Todo mundo tem o cofre (Meu perfil › Cofre). Com ele ligado, os dados saem do aparelho trancados. O que tranca é uma chave de dados aleatória (AES-256-GCM), e essa chave fica guardada assim: neste aparelho, no IndexedDB, sem poder ser exportada; embrulhada pelo código de recuperação que a pessoa guarda (sempre); e embrulhada pela passkey do aparelho (WebAuthn com a extensão PRF, que entrega 32 bytes fixos da passkey depois do Face ID), quando o aparelho deixa. Sem passkey (celular antigo, ou o app do iPhone antes da conta de desenvolvedor da Apple), o cofre funciona só com o código; se o Face ID falhar na hora de ligar, aparece "Trancar sem Face ID". O servidor guarda só os embrulhos e os documentos cifrados (`{"$c":1,"iv","ct"}`, com o lugar do documento junto como dado autenticado), e recusa documento aberto enquanto o cofre estiver ligado. No aparelho, a chave fica no IndexedDB sem poder ser exportada, e o cache local também vai cifrado.

Ligar e desligar trocam todos os documentos de uma vez (`/api/vault/on` e `/api/vault/off`), só se a lista de documentos for a mesma que está no servidor. Depois de ligar, o app relê tudo, abre com a chave nova e compara com o que mandou; se não bater, desfaz sozinho.

Convite: quem ainda não ligou recebe, uma vez por abertura, a tela "Tranque seus dados" quando o app está parado no Início (nunca no meio do primeiro acesso, de uma página ou de uma comemoração). "Agora não" espera um dia (`gestor-cofre-depois`). O código de recuperação dá pra copiar, salvar ou mandar pra si mesmo (Compartilhar do celular) ou baixar em arquivo. "Seus dados são seus" diz se o cofre está ligado e, se não estiver, tem o botão pra trancar. Nos testes, o convite fica desligado pelo mesmo `gestor-cofre-depois`, menos em `test/ui_cofre_todos.py`.

Ficam de fora, por enquanto: a conexão com o banco (o servidor precisa dela pra mandar os avisos) e as fotos dos sonhos. A foto de perfil entra: fica nos dados da pessoa e vai trancada junto. Pros avisos, o servidor recebe só o tom, os tetos, o código de quem está marcado em Meu cuidado (ou a palavra do jeito antigo) e o que a pessoa disse que é essencial, embaralhados com sha-256, e se o dia é de gasto zero (`/api/pushcfg`).

Testes: `node test/api_cofre.mjs` (servidor), `python3 test/ui_cofre.py` (no navegador, com uma passkey de mentira) e `python3 test/ui_cofre_todos.py` (amiga sem passkey, convite, código em arquivo, celular novo, Face ID que falha), depois de `./test/run.sh`.

## Foto de perfil

Meu perfil › toque na foto (o botão da câmera). Sem foto, abre direto a escolha do iPhone (fototeca ou câmera). Com foto, abre uma folha no estilo do iPhone: escolher outra, remover ou cancelar. Depois de escolher, a pessoa ajusta a foto num círculo (arrastar, pinça, barra de zoom ou rodinha) e toca em Usar.

- **O que fica guardado:** um quadrado de 320 px em JPEG (uns 20 a 40 KB), como `data:` URL, na coleção `perfil`, documento `foto` (`{ img, at }`). Fica nos dados da pessoa, junto com o resto: com o cofre ligado, vai trancada como os outros documentos, e o servidor só vê embaralhado. Não usa o guardador de fotos dos sonhos, que fica de fora do cofre.
- **Onde aparece:** no botão de perfil do Início, no de cada aba (Agenda, Dívidas e Sonhos) e no topo de Meu perfil. Sem foto, continua a inicial do nome.
- **Segurança:** só entra na tela uma imagem que passe no formato `data:image/(jpeg|png|webp);base64,...`; o resto é ignorado.
- **App do iPhone:** o `Info.plist` precisa de `NSCameraUsageDescription` pra opção de tirar foto (sem ela, o app fecha ao abrir a câmera). Já está no projeto; vale depois de rodar de novo pelo Xcode.

Teste: `python3 test/ui_foto.py` (escolher, ajustar, conferir o recorte, trocar, remover e o cofre ligado), depois de `./test/run.sh`.

## Face ID pra abrir

Meu perfil › Face ID pra abrir. Ligado, o app pede o Face ID quando abre e quando a pessoa volta depois de 2 minutos fora. Quando ela sai, a tela fica coberta, pra lista de apps abertos não mostrar saldo. Vale só no aparelho onde foi ligado (`desatou-trava` no localStorage, preso à conta) e sai junto quando a pessoa sai da conta.

- **Safari e ícone da Tela de Início:** uma chave de acesso (passkey) só pra abrir o app, criada no aparelho com verificação do usuário (o Face ID). O app guarda só o id dela; quem confere o rosto é o iPhone.
- **App do iPhone (Capacitor):** o plugin `Biometria`, que mora no próprio app (`ios/App/App/CapacitorView.swift`, registrado num `CAPBridgeViewController` próprio), usa o LocalAuthentication do iPhone (Face ID, com a senha do aparelho como saída) e devolve só sim ou não. Ele também cobre a tela quando o app sai da frente. Precisa de `NSFaceIDUsageDescription` no `Info.plist`. No app antigo, sem o plugin, a página avisa que falta atualizar; no Safari continua funcionando.
- **Saída:** "Entrar com a chave de acesso" abre com a chave da conta, se o Face ID falhar.
- **iPhone com botão** (6s, 7, 8 e SE): tudo isso aparece como Touch ID, reconhecido pela tela 16:9.

A trava protege quem está com o celular na mão. Os dados no servidor continuam protegidos pelo cofre.

Teste: `python3 test/ui_trava.py` (passkey de mentira do Chrome, plugin do iPhone simulado e app antigo), depois de `./test/run.sh`.

## Conversa com o gestor
A aba do gestor usa o Claude (modelo `claude-haiku-5-5`) pela API da Anthropic. O cérebro do gestor fica em `src/ai.js` (`CEREBRO`). As ferramentas (ler a situação, salvar nota, pôr na agenda) rodam no aparelho da pessoa, então o cofre continua valendo.
Pra ligar: crie a chave em platform.claude.com e cadastre na Cloudflare como segredo `ANTHROPIC_API_KEY` (Workers › gestor › Settings › Variables and Secrets). Sem a chave, a conversa mostra o Dito se apresentando (veja "Conversa enquanto a IA não liga").

Quem conversa: com a chave, só a conta principal, até `CHAT_ABERTO=1` (variável da Cloudflare). Tetos do mês, em dólar: `TETO_IA` pro app inteiro (padrão 80) e `TETO_IA_PESSOA` por conta (padrão 2; não vale pra principal). O servidor guarda por conta e por mês só o número de perguntas, os tokens e o custo, nunca o texto. O custo sai da tabela `PRECO` do `src/ai.js`: trocar de modelo pede conferir o preço lá. A conta principal vê o custo embaixo de cada resposta e o mês em Seus convites. O que a pessoa contou de aposta ou de gasto que foge não entra no que vai pra IA.

## Visual Violeta (Desatou)

O visual novo é uma camada por cima do app: `web/violeta.css` (cores, superfícies, componentes, páginas e primeiro acesso) e `web/violeta.js` (telas, páginas e movimento). O build injeta os dois por último, depois de `patch.js` e `onboard.js`; o `web/motion.js` antigo saiu do build, porque o movimento novo mora no `violeta.js` (inclusive o `GWhap` e a vibração do troféu); a abertura e o puxar pra atualizar estão em `web/movimento.js`. Dados, regras, banco, cofre e servidor não mudaram.

- Cores: fundo `#09090D`, superfícies `#18171E`, texto branco e `#B2ADBD`, lilás `#CEB7FF` com texto escuro nos botões principais, menta pra entradas e confirmações, coral pra alertas e atrasos. O amarelo antigo saiu (inclusive da paleta dos sonhos e dos perfis). Estado aparece em texto, não só na cor ("Vence hoje", "Atrasada", "Venceu há 3 dias").
- Vidro só no cartão do saldo, na barra de abas, no rótulo do sonho e no aviso rápido (toast).
- Ícones: os 55 da Desatou, desenhados por código (`VI(nome, tamanho)`), mais `minus`, `download` e `info` no mesmo traço.
- Marca: `public/marca/` (o "d" 3D, a marca horizontal e a vertical, o troféu e o letreiro em vetor).
- Abas: Início, Agenda, Dívidas e Sonhos, com o + ao lado (seção "A casa"). A Conversa abre pelo rosto do Dito.
- Páginas: tudo o que era folha de baixo virou página inteira, com voltar, título no meio e botão principal embaixo. Abrir uma página por cima de outra empilha; voltar (botão, Esc ou puxar da borda esquerda) desempilha. Uma página antiga sem título que se abre por cima da mesma página só atualiza no lugar, e tela de "Conferindo…" não fica no histórico.
- Movimento: toque afunda rápido (140 ms) e volta na mola; páginas entram em 460 ms na curva de navegação do iOS; abas trocam com a pílula deslizando (a tela que sai some em 110 ms por cima da que entra); listas entram em cascata; números contam até o valor novo; barras enchem; o nó da dívida acompanha o dedo e troca de lado; aviso sai arrastando pro lado. O que foi fechado depois está em Acabamento. Com "Reduzir movimento" ligado, tudo vira troca simples; com "Reduzir transparência", o vidro vira cor sólida.
- Primeiro acesso: o fluxo é o mesmo; o `violeta.js` só redesenha cada passo depois do `obRender` (contador, esfera com o assunto, opções com ícone e marcação, tons na ordem Na lata, Firme e gentil, Calmo, Pistola).
- Entrar: o convite virou um bilhete ("Convite pessoal"); a chave de acesso usa o mesmo bilhete.

Testes, depois de `./test/run.sh`: `python3 test/ui.py`, `ui_entrada.py`, `ui_arena.py`, `ui_chat.py`, `ui_cofre.py`, `ui_trofeus.py`, `ui_movimento.py` (pílula, voltar puxando da borda, aviso saindo no deslize) e `ui_import.py <cópia.json>`. Pra ver as telas: `python3 test/fotos_violeta.py /tmp/x/d` (faz o primeiro acesso inteiro e fotografa as telas e páginas); `test/olhar.py` e `test/filme.py` reaproveitam a conta salva pra fotos rápidas e pra filmar uma transição quadro a quadro.

## A casa: Início, Sonhos e o próximo passo

O Início responde três coisas e cabe numa tela só: quanto eu tenho (um saldo, com o caminho pras movimentações), quanto dá pra gastar hoje (o teto, com a fatura ao lado) e qual é o próximo passo. Embaixo fica o motivo: um sonho, o primeiro da fila. Antes eram 21 valores e 23 lugares pra tocar em duas telas de rolagem; agora são 5 valores.

- **Próximo passo** (`web/casa.js`, por cima do `ditoRecado` de `web/dito.js`). Uma coisa só, a que mais pesa agora, nesta ordem: dinheiro que caiu e ninguém dividiu · a pergunta do Dia Zero · o Dia Zero · conta atrasada (casa e luz primeiro, a mesma ordem de "Caiu dinheiro") · fatura e proposta vencendo · o que vence hoje ou amanhã · o recado do dia · o próximo pagamento · tudo em dia. Sempre com um botão. A resposta do Dito a uma pergunta fica 6 s e dá lugar ao próximo passo.
- **O cartão do Dito** (`ditoHome`, em `web/dito.js`) tem quatro tipos na mesma área, pra um trocar pelo outro sem mexer no resto da tela: o próximo passo (`passo`), a pergunta com duas respostas (`ask`), a resposta (`resp`) e o recado com link (`rec`). Na troca, só o conteúdo se move (5 pt, 320 ms). Texto novo sai de `ditoNota`, uma linha por ideia: o que aconteceu, o resto e o que fazer. Valor oculto passa por `ditoV`, que cobre o número na tela e diz "valor oculto" pra quem ouve.
- **Um assunto por vez.** Pedido do app (Meu cuidado, ligar os avisos, presente de fundador, opinião, nesta ordem) entra no lugar do próximo passo quando não tem nada urgente. Com urgência, espera embaixo do sonho: quem vive com conta atrasada também precisa ver o pedido. Nunca aparecem dois. Enquanto o banco carrega, nenhum. Pedido novo usa `CASA.pedido({...})`, que devolve as duas formas (o cartão e a faixa); quem decide qual aparece é o lugar. Com `folha`, a faixa abre a explicação numa folha (`<dialog>`), e fechar devolve o foco pra ela.
- **Cartão do saldo** (`renderBank`, em `web/violeta.js`): dois toques no mesmo cartão. Ele inteiro abre as movimentações; o nome do banco abre a conta, com cartões, caixinhas e os outros bancos. Conta nova mostra "Começar"; saldo contado mostra "Atualizar", há quanto tempo foi contado e "Conectar ou mandar extrato".
- **Cabe numa tela** de 390 × 844. Quando aparece uma faixa embaixo do sonho, `#v-inicio.vfino` aperta os espaços pra continuar cabendo.
- **O que saiu do Início** continua a um toque: movimentações em Minha conta (toque no saldo), próximos dias na Agenda, os outros sonhos e as conquistas em Sonhos, time fundador na plaquinha do topo, "Seus dados são seus" em Meu perfil.
- **Score** (`#nome`) deixou de ser aba: abre pelo cartão em Dívidas e por Meu perfil. O menu continua marcando Dívidas, e o voltar leva pra lá.
- **Aba Sonhos** (`#sonhos`, `web/sonhos.js` e `web/sonhos.css`): o primeiro sonho em tamanho grande, com Guardar; o caminho até lá (hoje, livre das dívidas, sonho) com as datas do roteiro; os outros sonhos; os realizados; as conquistas. O antigo Quadro dos sonhos virou esta aba (`boardSheet` leva pra ela). "Pôr em primeiro", na página do sonho, escolhe qual aparece grande e no Início (`order`).
- **"O que tá te afastando desse sonho?"** O Dito pergunta e cada resposta abre um caminho com o dinheiro da pessoa, sem precisar da IA: As dívidas (quando elas acabam e quando o sonho chega), Falta dinheiro (onde achar), O prazo (quatro datas com o valor por mês; escolher muda `target` e `when`) e Um hábito (abre o "Conta pro Dito", que fica só no aparelho). O toque na resposta só abre a página: o app não guarda nem manda qual foi.

- **Sem sonho e sonho realizado.** A aba vazia tem um convite só ("Seu primeiro sonho") e os realizados viram linhas no fim, sem barra.
- **A página de um sonho** (`dreamView`, em `web/sonhos.js`): quanto já tem e quanto falta, o ritmo por mês com "Ver cálculo", o campo de guardar, e embaixo foto, editar, pôr em primeiro e realizar. Guardar trava enquanto grava, então toque duplo soma uma vez só; texto que não é valor pede "Digite quanto guardou". Dado novo do servidor refaz a página no lugar, sem perder o que a pessoa digitou nem a rolagem.
- **A foto do sonho** é deitada (`CR_AR` 1,42) na aba, no Início e na página. A moldura de ajuste mostra o nome no lugar em que ele vai ficar.

Teste: `python3 test/ui_casa.py` depois de `./test/run.sh`.

## iPhone antigo (iOS 15 e 16)

O app funciona do iOS 15.4 pra cima (iPhone 6s, 7 e SE de 2016 param no 15; 8, 8 Plus e X, no 16). Até 29/12/2026 ele abria preto em todo iPhone abaixo do iOS 17.4. O que quebrava, e a regra que ficou:

- **O script inteiro mora numa função, `(()=>{ … })()`, nunca num bloco solto `{ … }`.** Antes do iOS 17.4, função declarada num bloco solto da página não enxerga os `const` do bloco: o app parava no `edgeKick` (`Can't find variable: EDGE`) e só sobrava a tela preta com o menu antigo. O `test/monta.py` põe a função. Por causa dela, nada do app fica solto no `window`; o que os testes chamam de fora sai na última linha do script, só no servidor de teste.
- **Mola em `linear()` é do iOS 17.2 pra cima.** No `animate()` ela dá erro e para o que vem depois; no CSS, a transição some. Use sempre `SPRING` e `POP` (`web/violeta.js`) ou `var(--spring)` e `var(--pop)`: em iPhone antigo eles viram a curva mais parecida.
- **`color-mix()` é do iOS 16.2 pra cima.** Cada regra que usa tem o par em rgba no `web/antigo.css`, que só vale quando o navegador não entende. Cor nova em `color-mix()` precisa do par lá.
- **Grade dentro de coluna flex, com filho em altura %:** até o iOS 17, a fileira estica pela altura da tela e o conteúdo some atrás do bloco de baixo (era o Teto e a Fatura no Início). Tire o `height:100%` do filho (a grade já estica) ou ponha `align-content:start` na grade.
- **Item de coluna flex só com altura e `aspect-ratio`** fica com largura zero no iOS 15 (a prévia do Compartilhar sumia). Dê a largura na conta, `width:calc(var(--h)*9/16)`, como no `.st-tela`.
- **`overflow:clip`** (iOS 16) vai sempre com `overflow:hidden` antes.
- **O que esse iPhone não tem, o app fala:** notificação é do iOS 16.4 pra cima (`GW.semAviso()`), então a página Notificações explica, a instalação não promete aviso e a etapa do Time fundador conta sozinha. Antes do iOS 18 a passkey não entrega o segredo do cofre (PRF), e o cofre vai direto pro código. iPhone com botão tem Touch ID, e os textos dizem isso (`temBotao`, no `public/shim.js`).

`node test/velhos.mjs` confere essas regras no código. Pra ver o app rodando num motor dessa época, use o `test/ios15/` (o WebKit 2.36, da mesma geração do Safari 15.4 a 15.6): o `LEIA.md` de lá explica. Um iPhone de verdade continua sendo a prova final.

## Dívidas e Agenda

`web/dividas_agenda.js` e `web/dividas_agenda.css`: o que se vê e o que se toca nas duas abas e nas páginas que saem delas. As contas continuam onde estavam: `web/divida.js` (prioridade, jeito de pagar e a agenda que se monta sozinha), `web/plano.js` (o roteiro), `web/negociar.js`, `web/parcelas.js` e `web/patch.js` (qual é o nó de cada dívida). O estilo vive todo dentro de `.da`, então não encosta no Início nem em Sonhos. As peças (cartão, linha, dobra, campo, data, barra, página) saem de `window.DA`, e Parcelas no cartão e Negociar usam as mesmas: tela nova dessas áreas também.

- **A aba Dívidas.** Total em aberto, quantas são e quanto já foi pago; a ordem ("Mais perigoso" junta o juro e o tamanho, "Mais perto de cair" é a que mais já andou, guardada em `vio-dord`); um nó por vez. Troca por seta, pelo dedo a partir de 44 pontos pro lado (pra cima e pra baixo a tela rola) ou pelas setas do teclado. Figura, nome, valor, juros e prioridade trocam juntos, e o cartão inteiro abre a dívida. No carrossel a barra é o que falta; na página da dívida, o que já foi pago. Sem nenhuma dívida aparece o convite com o Nó Original; com tudo quitado, o Dito orgulhoso e o histórico.
- **A página da dívida** (`debtView`): situação, nome, valor e progresso; o nó com a história dele; o próximo pagamento ou o plano, com o botão que abre o pagamento; registrar o que já foi pago; os dados, as notas e o histórico.
- **Registrar um pagamento** (`registra`): um toque por vez, e a cena só acontece com o pagamento guardado no servidor. Pagou uma parte: o nó amassa e volta (480 ms). Acabou: ele encolhe e some (570 ms), vem o "Derrotado!" e, 1,9 s depois, o "Dito e feito!"; se a pessoa saiu da página antes, o Dito não aparece. "Valeu, Dito" abre a dívida quitada. Troféu espera a vez dele (`cqPump` e `VIO.segura`, no `web/violeta.js`).
- **Cadastrar e editar** (`debtEdit`): "Como vai pagar" vem antes dos campos que mudam com ele, e trocar de jeito não apaga o que já foi escrito. O que falta aparece junto do campo, e o foco vai pra ele (`DA.falta`).
- **A data** (`abreData`): "Escolher data" é um painel (`<dialog>`) com o calendário da Agenda e "Limpar data". Quem guarda o valor é um `<input type="date">` escondido, então o resto do app lê a data como sempre leu.
- **A Agenda** (`agenda`): a pagar e entradas do mês, o calendário em mês ou semana (começa na segunda), o dia escolhido e até quatro compromissos depois dele, de hoje em diante, sem repetir o dia aberto. Mês sem nada diz isso, diferente de um dia livre. As setas e os dias ficam no lugar de uma vez pra outra: quem usa leitor de tela não perde onde estava.
- **O pagamento** (`PG.pagar`) e o recibo (`PG.pago`): a orientação de que o Pix é no banco vem antes de "Copiar o valor"; o Pix parecido só entra com "Foi sim"; o recibo mostra o valor registrado e o que ainda falta, e continua acessível pelo item feito na Agenda.
- **Servidor lento ou fora do ar:** a página fica como está, com o que a pessoa escreveu, o botão volta e a frase diz que não deu. Resposta que chega depois que a pessoa saiu não abre nada por cima (`DA.aqui`).
- **Valores escondidos** (o olhinho): somem os números, as barras, as descrições pra leitor de tela, os avisos rápidos e o conteúdo dos campos de valor.
- **Movimento:** cada bloco sobe 7 pontos em 420 ms, uma vez só, quando 5% dele aparece; a barra cresce em 700 ms; o nó troca em 445 ms; o dia marcado, em 260 ms; semana e mês, em 285 ms; o painel da data, em 250 ms. Com Reduzir Movimento, tudo já aparece pronto.

Teste: `python3 test/ui_dividas_agenda.py`, depois de `./test/run.sh` (o carrossel, a conta que falha, o toque duplo, o recibo, o calendário, o painel da data, o olhinho e o Reduzir Movimento). `ui_arena.py`, `ui_divida.py`, `ui_negociar.py`, `ui_parcelas.py` e `ui_fila.py` continuam valendo.

## Android, tablet e computador

- **Voltar do celular** (`web/aparelho.js`, só no Android): o voltar fecha o que está por cima, uma camada por vez, com o `CloseWatcher` do Chrome (um vigia por camada aberta; os `<dialog>` já têm o deles). Entre as abas, leva pro Início; do Início, sai do app. Navegador sem `CloseWatcher` continua como era. `GWdev.aparelho.volta()` faz o papel do botão nos testes.
- **Instalar o app** (`PG.instalar`, em `web/fundador.js`): no Android, o botão chama o convite do próprio navegador (`beforeinstallprompt`) quando ele existe; senão, mostra o caminho do menu ⋮. No iPhone, continua o passo a passo do Safari.
- **Biometria e avisos**: os textos seguem o aparelho (Face ID ou Touch ID no iPhone, biometria no resto).
- **Larguras**: conferido de 320 a 1440 px. No tablet e no computador, o app é uma coluna de celular no meio da tela; não existe versão larga.

## Conquistas (Violeta)

A vitrine de troféus, o detalhe de cada meta e a comemoração moram em `web/conquistas.js` e `web/conquistas.css`, que o build injeta depois do `violeta.js` (que expõe as peças em `window.VIO`). Tudo é lido do motor que já existia (`CQD`, `cqEval`, níveis, pontos, datas e o que cada pessoa ganhou); nada mudou nos dados, nas regras nem no servidor.

- Troféus: os quatro "d" (platina, ouro, prata e bronze) em `public/marca/trofeus/`, grandes (`d-<metal>.webp`) e pequenos (`d-<metal>-p.webp`), sem filtro de cor. O ícone vetorial `trophy` (o "d" compacto) aparece na linha do perfil e no aviso de bronze e prata. As taças antigas saíram de todas as telas.
- Página: título e abas presos no topo; cartão com nível, total, pontos e quanto falta (o "d" do cartão abre o troféu mais recente, ou o do metal escolhido; sem troféu, mostra a primeira meta trancada).
- Coleção: os metais são filtros (tocar de novo desfaz), os três últimos (sem os privados), Ver todos, e "Quase lá" com a meta mais perto (mesmo critério do app).
- Metas: os grupos na ordem do app (o de gasto em cuidado só aparece pra quem configurou, com o aviso de que só a pessoa vê), etapas em bolinhas, barra só onde o percentual é de verdade, secretas sem nome nem regra. Voltar do detalhe devolve aba, categoria e rolagem.
- Extras: cartões holográficos ligados à preferência `cqHolo` (o brilho aparece nos cartões dos sonhos), molduras nos níveis 5, 9 e 13 (a atual vira o anel do avatar no Início e no perfil) e o programa de benefícios. Nada de resgate, sorteio ou mudança de saldo.
- Programa de benefícios: os troféus vão contar pra ele, com marcas parceiras. Ele ainda não abriu, então o app mostra só as áreas, com "Em breve", e não promete prêmio, marca, valor nem data (o Dito na conversa também não). Troféu privado fica fora. O link "Ver o que vem aí", no pé da Coleção, leva pra essa parte de Extras.
- Olhinho: esconde valores no texto, nas barras de dinheiro e nos rótulos de acessibilidade.
- Comemoração (ouro e platina): abertura, impacto com faíscas e brilho passando no metal, informação e nível enchendo; troféu privado comemora mais calmo; Esc e o X fecham; com "Reduzir movimento", tudo aparece sem pulo.

Testes: `python3 test/ui_trofeus.py` (servidor zerado) e `python3 test/ui_conquistas.py` (depois do `fotos_violeta.py`).

## Compartilhar uma conquista (o story)

`web/story.js` e `web/story.css`, no fim do script e do estilo. O botão "Compartilhar" fica no detalhe do troféu ganho e na comemoração (`web/conquistas.js`) e abre a página `comp`: a arte, a escolha **Vídeo | Foto** e o botão, que abre o menu do próprio celular com o arquivo pronto.

**Por que não vai direto pro story:** um site não consegue. A Meta só deixa um aplicativo da loja abrir o editor do story já com a imagem (pelo iPhone, com o ID de app do Facebook). Do site, o caminho é o menu de compartilhar (`navigator.share({files})`), e a pessoa toca em Instagram. Quando o app da App Store estiver no ar, dá pra trocar só o `vai()`.

**O que vai escrito:** a assinatura da marca, "a palavra muda, o nome fica" ("Segurou. Desatou."), a conquista, o metal e o dia. A tabela é a `FR`: pra cada troféu, a palavra e o título pra quem está de fora entender. Troféu novo no `CQD` pede uma linha ali (o teste cobra).

**O que nunca vai:** nome da pessoa, quanto ela tem ou deve, nome de dívida, banco. Valor só aparece em "R$ 300 a menos de delivery", e some com o olhinho fechado. Troféu privado (`pv:1`) não tem botão, e `STORY.dados` devolve `null` pra ele.

**Como o vídeo é feito, no aparelho:**

- `public/compartilhar/<metal>.mp4` é o filme em 3D sem letreiro: 1080x1920, 30 quadros por segundo, 195 quadros, H.264 **sem quadro B**, AAC, `+faststart` e sem fragmentos. `public/compartilhar/<metal>.webp` é a mesma cena parada, pra foto.
- `filme()` lê o MP4, `codifica()` abre cada quadro (`VideoDecoder`), escreve em cima (`letreiro()`), grava de novo (`VideoEncoder`, do melhor pro mais simples em `CFG`) e `monta()` devolve o som original no lugar, sem mexer nele. Nada sobe pro servidor.
- Precisa do iOS 16.4 ou mais novo (ou Chrome). Sem isso, vai só a foto. Com "Reduzir movimento", começa na foto.
- O arquivo tem que estar pronto antes do toque: o iPhone só abre o menu de compartilhar dentro do toque. Por isso o vídeo começa a ser feito assim que a página abre, e o botão mostra quanto falta.
- Enquanto isso, o troféu gira na tela: `public/compartilhar/giro-<metal>.mp4`, uma volta em 4 segundos na mesma cena da foto (720x1280, sem som, repetição perfeita), com o letreiro por cima. O canvas da gravação nunca aparece.
- **Preto não passa.** Em iPhone, o quadro decodificado pode cair preto no canvas, ou sair preto do gravador, sem erro nenhum. `codifica()` mede a luz da imagem no primeiro quadro e no meio (`luz()`), abre de volta o que foi gravado (`gravou()`) e, se veio escuro, troca de caminho: pra desenhar, `direto` › `copia` (ImageBitmap) › `numeros` (YUV convertido na mão) › `filme` (um `<video>` escondido, parado em cada quadro, sem o decodificador); pra gravar, `canvas` › `pontos`. O vídeo pronto também é medido antes de entrar na tela, mas só se o troféu que gira sair claro na mesma medida (`mede()`): tem iPhone que mostra o vídeo certo e devolve preto pro canvas. Na dúvida, o vídeo fica; se veio preto mesmo, ele é gravado de novo do outro jeito. Se nada resolver, vai a foto, com o aviso.
- A página é uma tela só: não rola (`.sheet:has(.st-cena)`), e a arte ocupa o que sobra.
- Os tempos do letreiro (`BATE` = 53, a batida do troféu na base) são os do filme. Trocou o filme, confira os dois.

O filme sai do Blender (a mesma malha dos troféus). Um render serve pros quatro metais: a cor do metal entra em código nos três canais e o compositor troca. Os roteiros ficam fora deste repositório, na pasta do projeto.

**Quem compartilha ganha** (também em `web/story.js`):

- Os pontos da conquista valem de novo, uma vez por conquista: bronze +15, prata +30, ouro +90, platina +300. A conta entra no `cqEval`, então nível, molduras e cartões holográficos sobem junto. O botão mostra quanto vale (`STORY.vale`) enquanto ela não foi compartilhada.
- Três troféus (`CQD` `espalhou`): na 1ª, na 5ª e na 15ª conquista compartilhada.
- Com 3 conquistas compartilhadas (`EDN`), libera a **Edição Desatou**: o troféu cromado nas cores da marca, na foto e no vídeo (`public/compartilhar/desatou.mp4`, `.webp` e `-p.webp`, a miniatura sem fundo). Antes disso, ela aparece trancada na página.
- Fica em `settings.espalhou = {'<conquista>:<nível>': 'AAAA-MM-DD'}`. Sem internet, guarda na memória e salva quando ela volta.
- **O app não sabe se a pessoa postou**, só que o menu do celular terminou, ou que ela saiu do app com o menu aberto e voltou (`rastro()`: indo pro Instagram, o iPhone às vezes não responde, ou responde como desistência). Baixar a arte também conta. Por isso o prêmio é só de jogo: nada de dinheiro, vale ou Plus em troca de postagem. A regra 3.2.2(vi) da App Store não deixa exigir ações (avaliar, ver vídeo, baixar outro app e parecidas) em troca de conteúdo ou recompensa. Compartilhar não está escrito lá, mas é o ponto pra olhar na revisão: se implicarem com a edição trancada, é só pôr `EDN` em 0.
- Troféu privado não tem botão, não vale ponto e não conta. Quem não compartilha não perde nada, e o app não fica pedindo: a próxima meta do Início e da conversa nunca é compartilhar.

Testes: `python3 test/ui_compartilhar.py` e `python3 test/ui_espalhou.py`, depois de `./test/run.sh`.

## Sua opinião (os três passos e a leitura)

`web/opiniao.js` e `web/opiniao.css`, no fim do script e do estilo. Meu perfil › **Dar minha opinião** abre três passos: a cara do Dito que combina (1 a 5), de 0 a 10 se recomendaria pra um amigo e o que pode melhorar (temas e texto livre). O caminho inteiro fica na pilha de páginas, então voltar funciona como no resto do app; depois de mandar, ele sai da pilha.

- **O nó do passo 2** são 101 imagens em 3D com fundo transparente, uma a cada décimo de nota (`public/opiniao/no/000.webp` a `100.webp`, 1,3 MB no total): nó apertado no 0, o "d" da marca no 10. A bolinha segue o dedo e, ao soltar, assenta na nota inteira. Quem usa teclado ou leitor de tela mexe num `input range` de verdade, por trás. Os roteiros do Blender ficam fora deste repositório.
- **O que sai do aparelho:** só quando a pessoa toca em Mandar, e só o que está na tela: `{nota, rec, temas, txt, assina, nome, ver}`. Nada do banco, das dívidas ou da conversa. Não passa pelo cofre, e a tela diz quem vai ler. A página de privacidade conta isso também.
- **Sem nome é sem nome:** o servidor não guarda a conta nem a hora, só o dia, numa tabela sem ordem de chegada. O limite de 5 por dia por conta fica na memória, não no banco. E a conta principal não é avisada na hora: as sem nome entram num resumo, uma vez por dia, na primeira volta depois das 19h.
- **Quem lê:** só a conta principal, em Meu perfil › Opiniões. Média das caras, média de 0 a 10, NPS (9 e 10 menos 0 a 6), o gráfico das notas, os temas mais citados e o que escreveram. Vale a última resposta de cada pessoa que assinou; o que a própria conta principal manda é teste e fica fora da conta. "Copiar tudo" leva em texto puro.
- **Quando o app pede:** um cartão no Início, a partir do 3º dia de uso (quem já usava entra contando 1), sem outro pedido na tela. Sem nada urgente, ele entra no lugar do próximo passo; com urgência, vem fino, embaixo do sonho. Em dia de gasto zero ou de conta vencendo, espera, mas não passa do 7º dia. "Agora não" vale 30 dias, quem respondeu descansa 60, e o cartão que ficou 5 dias sem toque sai sozinho. Fica em `settings.opiniao = {em, nao, n}`.

Servidor (`src/worker.js`, tabela `opinioes` no Registry): `POST /api/opiniao` (qualquer conta), `GET /api/opinioes`, `GET /api/opinioes/novas`, `POST /api/opinioes/lidas` e `DELETE /api/opinioes/<id>` (só a conta principal). O aviso no celular não leva nome nem texto e abre `/#opinioes`.

Testes: `node test/api_opiniao.mjs` e `python3 test/ui_opiniao.py`, cada um depois de `./test/run.sh`. No navegador de teste, o cartão do Início só aparece com `localStorage['desatou-opiniao-teste']='1'`.

## Vários bancos

Até 3 bancos por pessoa (o app limita a 1 no grátis; o servidor aceita até 3 pra todo mundo, porque o plano pago ainda não existe de verdade: quando o Plus for cobrado, o limite do grátis tem que ir pro servidor também).

- Todos usam o mesmo acesso da Pluggy (Client ID e Client Secret). Cada banco é uma conexão própria, com o seu Item ID: no Pluggy Passport (passport.pluggy.ai), conecte o banco na Carteira e marque essa conexão em Acesso via API › Conexões na API. No app: Menu › Banco › Adicionar outro banco, só com o Item ID.
- Servidor (`src/pluggy.js`): `meta 'bank'` guarda `{clientId, clientSecret, items:[{itemId, institution}]}` (quem tinha um banco só continua igual). Contas, cartões, faturas, caixinhas e movimentações de todos os bancos vêm juntos, cada um com `connection_id` e `institution`. Se um banco não responde, os outros chegam mesmo assim e o banco com problema vem em `avisos`. Banco novo entra marcado, pra primeira olhada não mandar enxurrada de notificação.
- Dado em dia (`maybeRefresh`): quando a Pluggy está há mais de 4 h sem dado novo de um banco, o servidor pede dado novo (`PATCH /items/<id>`), no máximo uma vez por hora por banco; "Atualizar" no app (`list_connections` com `{atualizar:true}`) baixa isso pra 30 min de dado e 10 min entre pedidos. Se a Pluggy recusa o pedido, espera 24 h. `list_connections` devolve `updating` (a Pluggy está buscando) e `next_sync_at`; o app lê de novo depois de 40 s e de 70 s, até 3 vezes. O item lido duas vezes no mesmo pedido vai uma vez só na Pluggy.
- **O Pluggy Passport (o antigo Meu Pluggy) é um espelho.** Quem conecta por ele recebe dado novo uma vez a cada 24 h, e a Pluggy recusa o pedido de atualização pela API (400 `MEU_PLUGGY_ITEM_UPDATE_NOT_ALLOWED`). O servidor não pede (`espelho` em `src/pluggy.js`), a conexão volta com `daily: true` (`S.bank.diario`) e o app explica como puxar na hora no Pluggy Passport (`PG.meuPluggy`, em `web/avisos.js`). Pra ter dado novo mais vezes por dia, só com conexão direta (plano pago da Pluggy).
- Rotas: `POST /api/bank/config/item {itemId}` junta um banco; `DELETE /api/bank/config/item/<itemId>` tira um. Reconectar com os mesmos códigos mantém os outros bancos.
- Nada conta duas vezes (`marcaInternas`): o pagamento que chega no cartão vira `TRANSFER` (não é entrada); Pix ou TED entre contas da pessoa (mesmo valor, até 1 dia, mesmo dono pelo CPF ou pelo nome) vira `TRANSFER` com `internal:'contas'` nos dois lados; a saída que pagou a fatura continua saída (o aviso "Fatura paga" segue), mas com `internal:'fatura'`, só quando o cartão pago está conectado. Na dúvida, não marca. O CPF e o nome usados na comparação não saem do servidor.
- App (`web/bancos.js` e `web/violeta.js`): saldo somado, cada banco na Minha conta e na página do banco, um cartão por bloco, uma fatura por cartão na agenda, a fatura que vence primeiro no Início, "Entre suas contas" com de onde pra onde, e os gastos do mês sem transferência, sem pagamento de fatura e sem o que foi pra caixinha.
- Nome do banco (`nomeDoBanco`, em `src/pluggy.js`): quem conecta pelo Meu Pluggy recebe um item do conector "MeuPluggy", que não diz qual é o banco. O nome sai, nesta ordem, do conector (quando é o do próprio banco), do código de compensação no começo do `transferNumber` das contas (formato da Pluggy: compe/agência/conta; a tabela `COMPE` tem os bancos mais comuns), da marca no nome do cartão e, por último, do banco da pessoa nas transferências (`paymentData`). O nome achado fica guardado em `items[].institution`; conexão antiga, guardada como "MeuPluggy", se corrige na primeira leitura. Quando nada diz o banco, aparece "Banco", nunca o nome do conector. Banco que não está na tabela: é só acrescentar o código.

Testes: `node test/api.mjs`, `node test/api_banco.mjs` (nome do banco) e `python3 test/ui_bancos.py`.

## Conectar o banco: o guia dos três códigos

`window.GBK`, em `web/itemid.js` e `web/itemid.css`. É a mesma peça nos três lugares: primeiro acesso (`ob`, em `web/onboard.js`), Conectar o banco (`wb`, em `web/patch.js`) e Outro banco (`vb`, em `web/violeta.js`, que só pede o Item ID).

- Os nomes são os do site hoje (dez/2026): o Meu Pluggy virou **Pluggy Passport**; o banco entra na **Carteira**; em **Acesso via API** a pessoa cria um time pessoal, marca o banco e toca em **Criar acesso**; em **Conexões na API**, depois de aparecer **Disponível na API**, o Item ID é o código embaixo do nome do banco. Fonte: https://passport.pluggy.ai/api-guide. Se a Pluggy mudar a tela, é aqui que muda.
- O app não consegue achar o Item ID sozinho: a Pluggy não libera a lista de conexões (`GET /v2/items`) pra conta pessoal.
- Nem toda conta tem Acesso via API ainda. Por isso o guia tem "Não acho Acesso via API", que leva pro extrato.
- O Client Secret só aparece uma vez no site deles: é o primeiro campo, e erro nenhum apaga o que já foi colado. O que foi colado fica só na memória da página (`GBK.zera` limpa quando conecta), nunca no aparelho.
- Colar: o botão lê a área de transferência e `separa()` fica só com o código, mesmo que venha com o rótulo ou com os dois códigos juntos. Se o iPhone não deixar ler, ensina a colar no campo.
- `le(k)` confere antes de mandar (faltando, pela metade, repetido) e `erro(k, x)` põe a resposta do servidor no campo certo. O servidor separa "acesso recusado" (`needs_reauth`) de "o acesso entrou, mas esse Item ID não foi liberado" (`item`).

Teste: `python3 test/ui_itemid.py`, depois de `./test/run.sh`. O banco falso tem o `item-preso` (403).

## O vídeo que ensina a conectar o banco

`web/conecta_video.js`, `web/conecta_video.css` e `public/novidades/ajuda-conectar-banco.mp4` (1080x2340, uns 73 segundos, narrado, com a capa em `.webp`).

- Abre em tela cheia e com som no primeiro toque em "Conectar o banco" (primeiro acesso ou `webBankForm`). É o toque que libera o som no iPhone: `abre()` não pode esperar nada antes do `play()`. Se o aparelho recusar, aparece o botão de tocar.
- "Pular" e o fim do vídeo levam pro guia (`web/itemid.js`), que já está pronto embaixo. O aparelho lembra que já mostrou (`localStorage['desatou-video-banco']`), e daí em diante ele fica num cartão em cima do guia (`.gb`). Em Outro banco, o cartão abre direto na parte do Item ID (`ITEM`, em segundos).
- Fecha com Esc, e por isso também com o voltar do Android.
- O vídeo mostra os três passos, a ordem dos campos e os nomes dos botões do guia. Mudou um deles, aqui ou na Pluggy, o vídeo tem que ser refeito. Trocou o vídeo, troca o nome do arquivo (ele fica 1 dia guardado no aparelho).
- Teste: `python3 test/ui_video_banco.py`, depois de `./test/run.sh`. Nos testes, só abre sozinho com `localStorage['desatou-video-banco-teste'] = '1'`.

## Começar sem banco: extrato em arquivo e saldo contado

Ninguém fica preso no banco. No primeiro acesso há três jeitos (`web/onboard.js`): conectar pelo Pluggy Passport, mandar o extrato ou só contar o saldo. Depois, pelo cartão do Início ou por Minha conta › Adicionar banco ou extrato (`PG.conectar` em `web/caca.js`).

- Extrato (`web/extrato_ler.js`): lê OFX (SGML 1.x e XML 2.x, UTF-8 ou Latin-1) e CSV (vírgula, ponto e vírgula, tab; cabeçalho no meio; valor com sinal, colunas de débito e crédito, coluna D/C, linhas de saldo; data dd/mm/aaaa, aaaa-mm-dd e afins). Acha o banco pelo nome no arquivo, pelo código do banco, pelo nome do arquivo ou pelo jeito do cabeçalho. Conta ou cartão (no cartão, compra é saída mesmo quando o arquivo manda positiva). Recusa PDF e Excel com recado claro. Guarda os últimos 2 anos, até 4000 movimentações por conta, enquanto couber no documento (`LETRAS`: o servidor aceita 500 mil letras, e o cofre aumenta o texto em um terço; se não couber, saem as mais velhas). Vários arquivos de uma vez: `EXTLER.une` junta os da mesma conta sem repetir, e o que não deu certo aparece pelo nome. Roda no aparelho: o arquivo não sai do celular.
- Guarda (`web/extrato.js`): um documento por conta na coleção `extrato` (`{inst, tipo, final, saldo, saldoEm, de, ate, em, arq, t:[[id, data, valor, descrição]]}`), que entra no cofre quando ele está ligado. Mandar de novo a mesma conta junta sem repetir (o id é o FITID do OFX ou um hash da linha). Sem saldo no arquivo, o app pede o saldo de hoje.
- O arquivo vira banco no mesmo formato da Pluggy (`extBancos`, `extTxDe`), então teto, Dia Zero, gastos, conquistas e o Dito funcionam igual. Cada movimentação vai pra janela certa: mês atual em `S.tx`, mês passado em `S.txPrev`, o resto em `S.txHist`. Dinheiro que só muda de lugar segue a regra do servidor (na dúvida, não marca): pagamento que chega no cartão do arquivo, saída que paga fatura quando tem cartão na lista, e Pix entre contas da pessoa só quando o banco escreveu que é entre contas da mesma pessoa.
- Junto com banco conectado, o extrato soma no saldo e não conta no limite de bancos. Sem banco conectado, `S.bank.fonte` é `arquivo`.
- Extrato antigo (Minha conta › Adicionar banco ou extrato › Extrato antigo, ou Seu histórico): quando o banco do arquivo já está conectado, ele entra só como histórico (`hist: true`), num documento à parte. Não vira conta, não soma saldo e só aparece no histórico e nos recaps (`extHistorico`). O app sugere pelo nome do banco, e a pessoa escolhe entre "Já está conectada" e "É outra conta".
- Saldo contado: `settings.saldoManual = {v, at}`; `S.bank.fonte` é `manual`, o teto usa esse saldo e a agenda. O Início mostra "Saldo que você contou", e o Dito pergunta o saldo de novo depois de 20 h.
- Frescor (`frescor()` em `web/violeta.js`): embaixo do cartão do Início e na Minha conta, há quanto tempo o dado chegou ("Atualizado há 3 h", "ontem às 22h", "Extrato até 20 dez", "Você contou hoje às 10h"). Fica vermelho com uma ação quando o banco está há mais de 30 h sem dado novo (Atualizar), o extrato tem 3 dias ou mais (Mandar o novo) ou o saldo contado tem mais de 20 h (Atualizar). Nunca mais "Atualizado às 14h32" sem o dia.

Testes: `node test/extrato.mjs` (sem servidor; arquivos em `test/extratos/`), `node test/api_dia.mjs` e `python3 test/ui_sembanco.py`, depois de `./test/run.sh`. O banco falso aceita `/_set?velho=30` (horas sem dado novo) e `/_set?recusa=item-789`.

## Assinaturas (em Movimentações)

A segunda aba de Movimentações (`web/assinaturas.js`), que também abre pela Minha conta, pelo recado do Dito, pelo aviso no celular (`/#assinaturas`) e por uma saída do extrato que o app reconheceu (etiqueta "Assinatura").

- Quem acha é a caça (`cacar` em `web/caca.js`): a mesma loja, o mesmo valor (até 12% de diferença, por causa do dólar), de 24 a 38 dias entre uma cobrança e outra, e cobrou nos últimos 45 dias. Preço que mudou emenda na mesma série. Serviço conhecido (`SERV`) entra com uma cobrança só, como "Parece assinatura". Loja de compra avulsa precisa de 3 cobranças iguais. Cobrança em dobro: mesma loja, mesmo valor, mesmo dia, a partir de R$ 15, nos últimos 35 dias. Ficam de fora: gasto em cuidado, essencial, Pix e TED pra pessoas, boleto, saque, tarifa, investimento, fatura e parcela.
- A aba: quanto dá por mês e por ano, a escada "de pouquinho em pouquinho", e a lista em ordem de decisão (Vale a pena?, Pra cortar, Você vai manter, Canceladas).
- O diagnóstico de cada uma: quanto custa em um ano, há quanto tempo, quanto subiu, se tem outra do mesmo tipo, o que o dinheiro faria pela dívida ou pelo sonho. **O app não vê se a pessoa usa**: por isso o Dito pergunta, e só opina depois da resposta. Cortar mostra o caminho oficial de cancelamento (`COMO`); quem cancela é a pessoa. Se cobrar de novo, volta pra lista em vermelho.
- Uma vez por ano (`an`), não é assinatura, ou "É uma assinatura" numa saída que o app não pegou: tudo em `settings.assin` (entra no cofre).
- A revisão, uma por uma, da mais cara pra mais barata, grava o dia em `settings.assinRev`. Três meses depois o Dito chama de novo, e o aviso chega no celular.

Teste: `python3 test/ui_assinaturas.py`; `ui_dia.py` e `ui_sembanco.py` passam pela aba. O banco falso aceita `/_set?assin=1`.

## Recaps: o mês, o ano e o histórico

`web/recap.js` faz a conta e as páginas; `web/recap_ano.js`, o ano em telas cheias; `web/recap_som.js`, o som; `web/som_aac.js` e `web/recap_video.js`, o vídeo pra postar.

- De onde vem (`tudo()`): o mês, o mês passado, os 4 meses da caça, o ano que o banco guarda (`S.txAno`, buscado uma vez por sessão e só quando alguém abre uma página que usa) e os extratos antigos. Onde o banco conhece, vale o banco: a mesma movimentação nunca conta duas vezes.
- A conta (`conta('2026-12')` ou `conta('2026')`): estorno desconta do gasto; fatura, investimento, caixinha e Pix entre contas da pessoa ficam de fora; assinatura é um grupo à parte; aluguel por Pix é casa; hotel e passagem são lazer.
- O recap do mês: quanto saiu contra o mês anterior (no mesmo ponto, se o mês está aberto), pra onde foi, o que isso faz com o sonho e os próximos passos (cortar, melhorar, guardar, ficar de olho), com o que muda fazendo tudo, pela conta do roteiro. Só o último mês fechado e o aberto têm próximo passo.
- **A faixa em cima de tudo no Início** (`web/recap_banner.js`, `window.RCB`): do dia 28 de dezembro a 31 de janeiro (`RANO.qual`), a primeira coisa do app chama pro recap do ano. Quem falta mandar extrato vai pro Gere o seu recap; quem tem o ano pronto, pro filme; quem já viu, pro Compartilhar. Some sozinha em 1º de fevereiro. Enquanto ela está no ar, o Dito não repete esse convite no cartão dele. Nos testes, só com `localStorage['desatou-banner-teste'] = '1'`.
- Aparece sozinho nos 3 últimos dias do mês e nos 7 primeiros do seguinte (recado do Dito, topo do Extrato e aviso no celular, `/#recap`). O do ano, de 28 de dezembro a 31 de janeiro (`/#recap-ano`). Conta vencida, dinheiro que caiu e pergunta vêm antes. Depois ficam em Meu perfil › Recaps.
- O recap do ano: um fio de 366 pontos (`P`: posição, altura, grossura, cor, alfa e ligação com o próximo) vira cada tela, do nó ao "d". Cada forma em `F` escreve os pontos no instante `t`; `pinta()` desenha o tubo com a luz do símbolo. Telas sem dado não aparecem. Toque passa, segurar pausa; com reduzir movimento, só a pessoa passa.
- **Gasto que a pessoa marcou como cuidado não aparece em nenhuma tela do ano**, porque dela sai print. O que ela manda pra fora (vídeo ou foto) sai com contagens, sem valor, a não ser que ela ligue, e nunca leva nome, banco, dívida, sonho nem nome de assinatura. No vídeo, saúde, dívida, juros e Pix pra pessoa ficam de fora até sem valor.
- **Gere o seu recap** (`PG.gerar`): os doze meses do ano, os que o app já tem acesos, e um campo que recebe quantos extratos (OFX ou CSV) a pessoa quiser de uma vez. Funciona sem banco conectado. Os extratos entram com `hist: true`: só no histórico, sem virar conta nem mexer em saldo. A partir de três meses já dá pra gerar. PDF ainda não é lido.
- O som (`RSOM`): nada de arquivo de música, tudo é conta. Batida seca a 100 por minuto; compasso de 2,4 s; toda tela dura compassos inteiros, e o que entra na tela entra no tempo (600, 1200, 1800 ms…). As doze notas da corda são os doze meses da pessoa (`notas()`: mês caro, nota aguda; o começo de cada trimestre cai numa nota do acorde). `EV[id]` diz o que soa em cada tela: mudou o horário lá, muda no `cenas()` do `recap_ano.js` também. No app, o relógio do som manda na imagem (`relogio()`), e a tela seguinte já fica marcada pra entrar no fim exato desta. O celular só solta o som dentro de um toque; o botão da tela lembra a escolha (`desatou-recap-som`).
- O vídeo (`RVID.faz`): feito no aparelho da pessoa, em 1080 por 1920, até um minuto (dois compassos por tela, doze telas no máximo). O vídeo não passa pelo servidor. As telas do vídeo são as do `cenas()` do `recap_video.js`, na primeira pessoa. Cada uma é montada fora da vista com o estilo do app (`.ra-fora`), cada pedaço vira uma figura, e a cada quadro o app lê do navegador onde ele estaria naquele instante. Imagem pelo WebCodecs (as mesmas configurações e a mesma conferência de quadro preto do compartilhar conquista), som pelo `SOMAAC` (AAC-LC em JavaScript, igual em todo celular, porque gravar AAC pelo navegador falta em muito aparelho) e mp4 montado em `mp4()`. Termina com a assinatura da marca: a frase sozinha, corte seco, só o logo. Celular sem gravador de vídeo manda a foto.
- Enquanto o recap toca ou o vídeo é feito, a tela fica acesa (`wakeLock`), senão o descanso de tela cortaria no meio.
- Troféus do mês inteiro (Mês mais leve, Sobrou no fim, Corte geral e Tesoura): contam o mês fechado contra o anterior. Os de delivery e de Uber só valem se o gasto do dia a dia também estiver menor.

Testes: `python3 test/ui_recap.py` (o relógio da página anda até o dia 3 do mês que vem; faz o vídeo de verdade, abre e confere tamanho, duração e som), `node test/som.mjs` (o som de todas as telas e o AAC, sem navegador) e `node test/extrato.mjs`.

## Meu nome: score e propostas de acordo

A tela do score (`#nome`), em `web/nome.js` e `web/nome.css`, abre pelo cartão "Seu score" da aba Dívidas e por Meu perfil; as contas, sem tela, em `web/nome_plano.js` (`NPLANO`, roda também no Node). O Desatou não consulta CPF nem score em lugar nenhum: a pessoa anota o número que vê de graça na Serasa.

- Score: `settings.score = [{v, em, at}]`, um por dia (anotar de novo no mesmo dia troca), até 48. Arco com os risquinhos do teto, na cor da faixa da Serasa (0–300 baixo, 301–500 regular, 501–700 bom, 701–1.000 excelente), quanto falta pra próxima faixa, subida desde a última anotação e linha do tempo (`PG.score`). Com o olhinho fechado, nada do score aparece.
- O que mexe no seu score, com o que o app sabe: conta vencida (a mesma do teto), últimas faturas pagas inteiras (pagamentos da fatura no banco), dívida negativada ou protestada (`d.neg`, marcada em `PG.negativadas`), pedido de crédito, cadastro e Cadastro Positivo conferidos (`settings.nomeChk.cad`) e tempo de mercado, cada um com o peso que a Serasa divulga (29, 24, 21, 12, 8 e 6%). Depois, os seis pesos explicados e mitos e verdades (a de "fatura maior sobe mais o score" aparece como sem base: a Serasa não diz isso).
- Propostas de acordo: ficam na própria dívida (`d.ofertas = [{id, devia, vista, entrada, n, parcela, vale, onde, em, st}]`), anotadas em Chegou uma proposta (`PG.ofNova`, também no botão +). O plano (`NPLANO.calc`) cruza a proposta com o dinheiro livre até a próxima entrada (o mesmo do teto, menos o do dia a dia) e a sobra do mês pra dívidas (a do roteiro): quitar hoje, juntar por semana até vencer, aceitar o parcelado, contrapropor (com a mensagem pronta pra copiar) ou deixar pra depois; desconto pequeno com outra dívida cobrando 8% ao mês ou mais manda pagar a cara antes. Nunca conta cheque especial nem cartão como dinheiro pro acordo.
- Fechei o acordo (`PG.acordo`): a dívida vira o valor do acordo, sem juros (`d.acordo`), e os pagamentos vão pra agenda (entrada e parcelas todo mês até a última). Paguei: quita na hora pelo mesmo caminho do "Dito e feito!". Toda proposta mostra o canal oficial, a conferência de quem recebe, o validador de boleto da Serasa e o prazo pra sair da negativação ou do protesto.
- Empréstimos do banco: a ferramenta `open_finance_list_loans` (`src/pluggy.js`, só leitura) traz saldo pra quitar, parcelas pagas e atrasadas, juros ao mês e CET. Aparecem em Achei no seu banco, viram dívida com um toque (`d.loanId`, e o saldo passa a acompanhar o banco) ou são ignorados (`settings.emprIgn`). Banco sem esse produto só não mostra nada.
- O Dito: cartão de próximo passo na tela do score (proposta vencendo, conta vencida, dívida no nome, score velho) e recado no Início quando uma proposta vence em até 3 dias.
- Troféus da família Nome limpo: De olho no score, Subiu de faixa e Score excelente, Acordo fechado e Acordo cumprido, Nome limpo, e três ou seis faturas seguidas pagas inteiras. Troféu não mexe no score; comemora o mesmo hábito.

Testes: `node test/nome.mjs` (o plano, sem servidor) e `python3 test/ui_nome.py` depois de `./test/run.sh`. O banco falso aceita `/_set?empr=1` (um empréstimo com parcelas atrasadas, um financiamento e um já quitado).

## Dito, o gestor

O gestor tem nome e cara: o Dito, um rapaz que saiu das dívidas em poucos anos, de pouquinho em pouquinho. As 25 expressões ficam em `public/dito/` (480 px) e `public/dito/p/` (160 px), em WebP com transparência. Cada tom usa as cinco caras comuns e as do seu grupo (Na lata, Firme e gentil, Calmo, Pistola); gasto em cuidado e momento difícil usam sempre a cara de acolhimento, em qualquer tom.

- Conversa: a cara dele no topo, na abertura e em cada resposta. O modelo começa a resposta com `[cara:…]` (oi, pensando, ideia, comemora, alerta, apoio, confere, ok, quitou); o servidor tira a etiqueta do texto e devolve `cara` à parte, que fica guardada na mensagem. A persona está no `CEREBRO` (`src/ai.js`): ele conta a própria história só quando ajuda, não promete riqueza nem indica investimento e, se perguntarem, diz que é a IA da Desatou.
- Avisos: a cara pelo tipo do aviso e pelo tom.
- Início: ele dá o próximo passo, sempre um só, com um botão (seção "A casa"). O recado do dia (teto passado, cobrança repetida) dá pra fechar: some até o dia seguinte e volta o próximo passo. Gasto em cuidado nunca aparece aqui.
- Primeiro acesso: ele se apresenta, pergunta com a cara de quem escuta, mostra as caras de cada tom e faz as contas no carregamento. Meu perfil › Tom de voz também mostra as caras.
- "Dito e feito!": quando um pagamento quita a dívida, ele entra depois que o monstro cai; um troféu grande da mesma hora espera ele terminar.

- Apresentação: no fim do primeiro acesso, o botão do perfil leva pra uma página em que o Dito se apresenta pelo nome da pessoa e conta a história dele em três linhas (o texto muda um pouco no Pistola). O botão dela entra no app. Em "Refazer as perguntas", só aparece pra quem nunca viu.

Teste: `python3 test/ui_dito.py`.

## Primeiro acesso: dívidas e dinheiro pra cair por áudio

No passo das dívidas, a pessoa grava um áudio (até 2 minutos) ou escreve, fora de ordem. O áudio vira texto no Workers AI (Whisper) e aparece na caixa pra conferir; "Organizar tudo" manda o texto pra `/api/ai/dividas` (Llama no Workers AI, com resposta em JSON fixo), que devolve duas listas: `dividas` e `receber` (nome, valor, dia, todo mês). As dívidas viram monstros. O dinheiro pra cair vira compromisso a receber na agenda, no próximo dia citado (todo mês, se for o caso); sem dia, fica no último dia do mês. O servidor não guarda o áudio nem o texto.

## Tour pelo app (cinco toques depois do primeiro acesso)

`web/tour.js` e `web/tour.css` (no fim do script e do estilo, entre as marcas `/*@tour.js@*/` e `/*@tour.css@*/`). Quando a pessoa termina as perguntas e fecha o "Seu perfil" que abre no fim delas, o Dito mostra o app em cinco passos. Cada passo acende um lugar de verdade da tela (o foco, com um anel que pulsa) e diz uma coisa só. Tocar no foco ou em "Próximo" anda; "Pular" está sempre lá; Esc e o voltar do Android pulam.

- **Os passos, nesta ordem:** 1. o cofre, em Meu perfil (segurança primeiro); 2. os troféus, em Meu perfil (pra que servem: vão contar pro programa de benefícios); 3. o sonho, na aba Sonhos; 4. "O caminho até lá", na mesma aba (o plano e o roteiro); 5. o próximo passo, no Início, com o menu de baixo à vista. São a lista `PASSOS`: pra mudar a ordem, o texto ou o lugar, é ali.
- **Lugar reserva:** cada passo tem uma lista de lugares (`op`), e vale o primeiro que existir na tela. Sem cofre, vale "Dados e privacidade"; sem sonho, a aba vazia; sem "O caminho até lá", a linha "Seu perfil e roteiro" de Meu perfil; sem o cartão do próximo passo, o menu de baixo. Se nenhum existir, o cartão aparece sozinho. O tour nunca prende: se o app trocar de tela por baixo, ele refaz o passo duas vezes e depois fica só com o cartão, e qualquer erro fecha o tour.
- **O que as falas podem dizer:** a do cofre repete "Dados e privacidade" (os dados saem do celular trancados, com uma chave que só existe nos aparelhos da pessoa, e nem quem faz o app consegue ler). Ela não diz que os dados "não saem do celular": com o cofre eles saem trancados, e a conexão do banco e as fotos dos sonhos ficam fora dele. A dos troféus segue o programa de benefícios: vão contar pro programa, sem prêmio, marca, valor ou data. Todo texto do tour é fixo e entra por `textContent`.
- **Quando começa:** só no primeiro acesso de verdade. O `obFinish` põe o tour na fila (`localStorage['desatou-tour']`, com `st: 'pendente'`) quando a conta ainda não tinha perfil; quem já usava o app e refaz as perguntas não é interrompido, e acha o tour em Meu perfil. Na fila, ele espera o app parar: sem página aberta, sem primeiro acesso, sem troféu na tela ou na fila, sem vídeo (novidades ou conectar o banco), sem cofre ou cadeado por cima e sem campo em foco. Com três conferidas seguidas (pouco mais de 1 segundo), começa. Quem já viu ou pulou não vê de novo: fica marcado na conta (`settings.tour`), e não no aparelho, que pode ter sido usado por outra conta.
- **Fechou o app no meio:** na próxima abertura ele retoma do passo em que estava. Com três aberturas ou sete dias sem terminar, ele desiste sozinho.
- **O que ele segura:** enquanto está na fila ou rodando, existe um `#tour` na página, e o convite do cofre espera por ele (`askCofre`, no `public/shim.js`, olha esse seletor). A marca fica mais uns 3 segundos depois do fim, pra pessoa ver o Início antes do convite. A fila dos troféus também espera (o `cqPump` é embrulhado) e anda quando o tour fecha.
- **Rever:** Meu perfil › Tour pelo app. Quem termina cai no Início; quem pula volta pra onde estava.
- **É pra todo mundo desde 29/12/2026:** `PRA_TODOS = true` no `web/tour.js`. Toda conta tem a linha em Meu perfil e o começo sozinho no primeiro acesso. Antes disso ele ficou umas horas só pra conta principal, pra conferência. `PRA_TODOS = false` volta a esconder de quem não é a conta principal, e só com o ok de quem cuida do app. Nos testes (127.0.0.1), ele só começa sozinho com `localStorage['desatou-tour-teste'] = '1'`, e `GWdev.tour.forca(false)` desliga pra uma conta, pra conferir essa trava.
- **Como é desenhado:** o escuro é um SVG com máscara. O furo é um retângulo dentro dela, e abrir ou fechar o foco é a opacidade desse retângulo, então o escuro em volta não pisca. O furo só muda de lugar fechado. O cartão fica embaixo, no alcance do polegar, e sobe quando o alvo não sai de trás dele ou no último passo. Só `transform` e `opacity` se movem; com "Reduzir Movimento" o anel não pulsa e as trocas viram um fade curto. O tour pega todos os toques: a tela de baixo não rola nem abre nada.
- **Quem mexer nas telas que ele aponta** (`#mwVault`, `#mConq`, `#vSonhos .vsh`, `.vcam`, `#vDito .vdito`, `.vdock`): se o seletor mudar, o passo cai no lugar reserva sem avisar. O `test/ui_tour.py` pega isso.

Teste: `python3 test/ui_tour.py`, depois de `./test/run.sh`.

## Reiniciar o app (só a dona, até o lançamento)

No fim do menu, "Reiniciar o app" apaga tudo da conta (documentos, fotos e o que o servidor já viu) e abre o primeiro acesso de novo, com a mesma chave. Dá pra escolher manter o banco conectado. Ficam a conta, a chave, as notificações do aparelho, o cofre e os limites de uso do dia. Rota: `POST /api/reset {bank}` (só a dona; os outros recebem 403). O fim do menu também mostra a versão (data e hora do build). Teste: `python3 test/ui_reiniciar.py`.

## Conta principal

A dona é a primeira conta criada. De 22 a 24/12/2026 existiu uma troca única, por código, pra passar a dona pra conta do celular. O trecho que fazia isso (rota `/api/dona`, tela "Conta principal" e o hash do código) saiu do app em 25/12/2026: o prazo já tinha acabado, e o hash de um código curto, num repositório público, deixava tirar o código em minutos. Se um dia precisar trocar de novo: o código vai num segredo da Cloudflare (nunca no repositório, nem como hash), ou tem pelo menos 128 bits aleatórios.

## Segurança

A auditoria de 25/12/2026 seguiu o roteiro dos 14 testes de Marcos Coladello (https://mvcoladello.dev/artigos/14-testes-de-seguranca). O relatório, com o que foi achado e o que ainda falta, fica no projeto do Claude, no doc `desatou-seguranca.md`. O que o app faz por causa dela:

- **Tentativas erradas no cadastro e na entrada.** O servidor conta os erros por endereço de quem pede: 20 convites que não existem ou 20 chaves erradas em 15 minutos, e daí responde 429 com a espera (`retry-after` e a mensagem "Muitas tentativas seguidas. Tenta de novo em N minutos."), até pra quem mandar o código certo. Acerto não conta, e convite já usado também não (é o erro de quem toca duas vezes). Com convite de 6 letras, isso segura o chute de um endereço só por décadas; antes de um lançamento com centenas de convites em aberto, vale passar o convite pra 8 letras. Guarda só o hash do endereço (no IPv6, da rede /64), na tabela `tent` do `Registry`. As telas de cadastro e de entrada mostram a mensagem do servidor.
- **Tamanho dos pedidos.** O limite conta os bytes que chegam de verdade (`readBytes`), não o que o cabeçalho diz: 2 mil no cadastro e na entrada, 2 MB nos outros, 1,9 MB na foto. Passou, volta 413 (na foto e no áudio, a mensagem de sempre).
- **Conversa com a IA.** O `checkChat` (`src/ai.js`) só deixa passar texto, foto (até 2, em jpeg, png, webp ou gif), chamada e resultado de ferramenta, com teto de letras por mensagem e no total, e monta cada bloco de novo só com os campos conhecidos. Além das 150 conversas por dia, cada conta tem um teto de volume por dia.
- **Avisos.** A inscrição só aceita endereço de serviço de push de navegador (Apple, Google, Mozilla, Microsoft), e o aviso de teste tem limite de 30 por dia.
- **Acesso ao banco guardado fechado.** Com o segredo `BANK_KEY` cadastrado na Cloudflare (tipo Secret, com 24 caracteres ou mais, sorteados), o Client Secret e a chave temporária da Pluggy ficam cifrados no servidor (AES-256-GCM, `src/guarda.js`). O que já estava guardado aberto é fechado na primeira leitura do banco ou na ronda dos avisos. Sem o segredo, tudo segue como antes. **Depois de cadastrado, o segredo não pode ser trocado nem apagado:** o que foi fechado com ele não abre com outro, e cada pessoa teria que conectar o banco de novo (o app pede, com `needs_reauth`).
- **Respostas da API** saem com `nosniff`, além do `no-store` de antes.

### Trocar a chave de acesso

Meu perfil › Chave de acesso › Trocar a chave. A chave nova é sorteada no aparelho e o servidor recebe só o hash dela (`POST /api/chave`). A antiga para de valer na hora, os outros aparelhos saem (voltam pra tela de entrada no primeiro pedido) e os avisos param neles.

Só o **aparelho principal** da conta troca: o que criou a conta. Quem pegou a chave de alguém e entrou em outro aparelho não consegue trocar e deixar a pessoa de fora. O servidor reconhece o aparelho por um cookie que o app não lê (`ga`: `HttpOnly`, `Secure`, `SameSite=Strict`, só em `/api/`) e guarda só o hash dele (tabela `aparelhos` do `Registry`). Nas contas que já existiam antes dessa regra, o principal é o primeiro aparelho que abrir o app depois da publicação. Nos outros aparelhos, o painel da chave mostra só o aviso. São até 5 trocas por dia.

O que o aparelho guarda pelo fim da chave (a chave do cofre no IndexedDB, a cópia dos dados e a trava) muda junto, então o cofre continua abrindo sozinho.

O Meu cuidado também guarda pelo nome da chave: a gaveta dele no IndexedDB `desatou-cuidado` (`k:<nome>` e `d:<nome>`) leva um nome tirado da chave de acesso, e a abertura apaga as gavetas que não são da conta. Por isso a troca copia a gaveta pro nome novo antes de a chave mudar (`levaCuidado`, no `public/shim.js`) e avisa o app com o evento `gw-chave`, na aba que trocou e nas outras. O `web/cuidado.js` ouve o aviso, passa a gravar no nome novo e, se o nome novo estiver vazio (a cópia falhou), grava nele o que está aberto. Nenhum dos dois passa por cima do que já estiver gravado no nome novo. **Quem guardar outra coisa no aparelho com nome tirado da chave de acesso precisa fazer o mesmo** (levar pro nome novo na troca e ouvir o `gw-chave`), senão a troca apaga o que a pessoa guardou.

Antes de pedir a troca, o app guarda a chave nova como pendente (`gestor-token-novo`, com a hora do pedido). Até a troca fechar, essa é a única cópia da chave nova, então:

- se a resposta do servidor se perder, o app confere qual das duas chaves vale no primeiro pedido recusado ou na abertura seguinte, e assume a que vale;
- a pendente só some quando a troca fecha, quando o servidor diz não ao pedido, ou quando ela foi recusada e já passaram 2 minutos (antes disso o pedido ainda pode estar a caminho, e uma segunda troca por cima perderia a primeira);
- enquanto existe pendente, o app não sai da conta sozinho, e "Sair deste aparelho" avisa em vez de sair;
- com duas abas abertas no mesmo navegador, a aba que não trocou passa a usar a chave nova em vez de sair da conta.

Quem mexer no `lostAuth`, no `api()` ou na troca (`public/shim.js`) precisa manter essas quatro regras: quebrar qualquer uma deixa a pessoa de fora da própria conta, sem volta. O `test/ui_chave.py` confere cada uma, e confere também que o Meu cuidado continua no aparelho depois da troca pela tela, da resposta perdida, do pedido atrasado e da cópia que falha com duas abas abertas.

Limite que fica: se o aparelho principal for perdido ou tiver os dados do navegador apagados, a conta continua funcionando com a chave, mas não troca mais. O caminho pra isso (e pra um lançamento aberto) é entrar com passkey e ter uma sessão por aparelho.

Testes: `node test/api_seguranca.mjs` (o roteiro inteiro contra o servidor local), `node test/api_banco_guarda.mjs` (o segredo do banco: sobe o servidor quatro vezes sozinho, não precisa do `run.sh` antes), `python3 test/ui_chave.py` (a troca da chave em dois navegadores, com o cofre ligado) e `python3 test/ui_xss.py` (a varredura de XSS, abaixo). O `./test/run.sh` sobe com um `BANK_KEY` de mentira; `BANK_KEY= ./test/run.sh` sobe sem ele e `MANTEM=1 ./test/run.sh` guarda os dados da rodada anterior.

### Varredura de XSS

`python3 test/ui_xss.py` (depois de `./test/run.sh`, uns 4 minutos) põe um texto com HTML em tudo o que chega de fora (descrição do movimento, nome de quem mandou e de quem recebeu o Pix, nome da loja, da conta, do cartão, do banco e do empréstimo), em tudo o que a pessoa digita (dívida, chave Pix, sonho, gasto, compromisso, nome do perfil, gasto em cuidado, o motivo e o contato do Meu cuidado, mensagem na conversa), no título e no texto dos avisos, e no que vem de outra conta (nome de quem está na família, conta da casa, gasto, sonho e monstro em dupla, e a opinião que a conta principal lê: texto, nome, versão e temas). Depois passa pelas abas (Início, Dívidas, Agenda, Sonhos, a conversa e o score), pelas páginas (`PG`), pelo formulário e pela página de cada dívida, pelos sonhos (a página de cada um, o Guardar e as três respostas de "o que afasta o sonho"), pelo menu do perfil, pela página dos avisos (o sino), pelas páginas do Meu cuidado, pela divisão da entrada, pelos convites, pela família nas duas contas e pela leitura das opiniões. Ficam de fora as páginas que dependem de um acordo já feito (`acordo`, `ofVer`) e a `extratoConta`.

Passa se, em nenhuma tela, o texto rodou, virou `<img>` ou deixou um atributo `on...` em algum elemento, e se ele apareceu escrito onde devia (senão a varredura não estaria olhando pra nada). Antes de começar, o teste põe o mesmo texto como HTML de propósito e confere que o detector pega.

**Tela nova que mostra texto de fora ou digitado: acrescente a página na lista do teste e rode.** O banco de mentira troca os nomes de conta, cartão, banco e empréstimo com `GET /_nomes?t=...` (`test/mock.mjs`).

## Teto de hoje e Dia Zero

O teto de hoje é o gasto livre que cabe no dia (`teto()` e `grana()` em `web/violeta.js`).

- Gasto livre é tudo que sai e não é essencial. Essencial: mercado pra cozinhar, remédio, contas da casa (luz, água, gás, internet, telefone, aluguel), transporte público, impostos e boletos, e cada saída que a pessoa respondeu que era essencial. Dinheiro entre as próprias contas, fatura e o que vai pra caixinha não contam.
- O teto nunca passa do dinheiro de verdade: o saldo da conta (sem as caixinhas) menos as contas vencidas (fatura, e agenda dos últimos 15 dias que não foi marcada como paga) e as que vencem até a próxima entrada da agenda, dividido pelos dias até lá (30, se não tem entrada prevista). Dentro disso, segue o ritmo do orçamento de comida e transporte do mês.
- Abaixo de R$ 5 por dia, é Dia Zero: o Início mostra R$ 0,00, a página do teto mostra o porquê pela causa real (o saldo não cobre o que venceu, não cobre as contas até a entrada, ou sobra menos de R$ 5 por dia), as prioridades de hoje (só exemplos, sem bloqueio) e não dá pra subir o teto na mão. Enquanto o banco carrega, não é Dia Zero.
- O app guarda o começo e o fim do Dia Zero (`zero` no estado). Gasto livre feito num Dia Zero (até 3 dias atrás) vira pergunta do Dito no Início, no tom da pessoa, com valor e destinatário: "Era essencial" ou "Não precisava". A resposta vale só pra aquela saída (`zeroResp`, pelo id da transação): essencial fica no extrato e sai do teto; o favorecido não vira regra e nada é lançado de novo. Os botões travam enquanto grava; se falhar, a pergunta fica e dá pra tentar de novo. Depois de gravar, o mesmo cartão troca a cara e a frase.
- O rosto do Dito é um componente (`ditoFace` em `web/dito.js`): moldura de tamanho fixo, cabeça parada e transparente, imagem de reserva; um renderizador 3D pode ocupar o mesmo lugar.
- No celular, o servidor avisa na hora ("Hoje é dia de gasto zero. Precisava?") quando sai gasto livre. Com o cofre ligado, o app manda só se o dia é zero. Uma entrada de dinheiro de verdade desliga o aviso até o app fazer a conta de novo. O gasto em cuidado continua com o aviso cuidadoso de sempre.
- Visual: fundo liso #09090D, cartões #18181E e a mensagem do Dito #1D1D24, sem luz roxa atrás de telas, páginas, avisos e imagens. O roxo fica no cartão do saldo, nas ações e nos indicadores.

Teste: `python3 test/ui_zero.py`, `python3 test/ui_zero_telas.py` (320, 360, 390 e 430 de largura, texto ampliado, valores ocultos, nome comprido, milhares, saldo negativo e sem dados) e `node test/api_zero.mjs`, depois de `./test/run.sh`. O banco falso aceita `/_set?saldo=3&vence=5&fatura=1850.4` (saldo da conta, fatura vencida há 5 dias e o valor dela).

## Abertura e atualizar o Início (o "d")

Pacote de movimento V4: `public/movimento/` (`desatou.js` e as três folhas de quadros em WebP), ligado ao app por `web/movimento.js` e `web/movimento.css`.

- Abertura: a tela de lançamento é só o roxo `#34116C`, sem nome, halo nem degradê. Com a primeira tela já montada (Início, primeiro acesso ou entrar) e os dados carregando junto, o "d" se desenha, fecha a curva e abre pra ela em 2,2 s. Roda uma vez por abertura do app: não repete ao voltar do fundo nem ao recarregar na mesma sessão. Avisos e troféus esperam a abertura acabar. Com "Reduzir movimento", ou se as imagens não chegarem em 1,8 s, o app abre direto.
- Atualizar: puxar o Início pra baixo mostra o "d" acompanhando o dedo; soltar depois do limite atualiza de verdade (dados da conta e bancos). O "d" só diz "Atualizado" quando o banco respondeu. Se não respondeu, fica o saldo de antes, com aviso. Só puxa quando o dedo começa no próprio Início, não numa página, aviso ou comemoração por cima. Pra leitor de tela, tem o botão "Atualizar o Início". O puxar antigo saiu do `violeta.js`.
- Banco: numa falha que o app tenta de novo sozinho, o saldo de antes não some mais da tela.
- App do iPhone (Capacitor): a tela de abertura nativa precisa ser do mesmo roxo `#34116C`, pra não piscar outra cor antes do "d".

Teste: `python3 test/ui_abertura.py`, depois de `./test/run.sh`.

## Acabamento: interação e movimento

Uma passada no app inteiro, filmando cada transição quadro a quadro e simulando a área segura do iPhone (ilha em cima, barra embaixo). O desenho não mudou (cores, formas, medidas, textos); fecharam as costuras. Tudo em `web/violeta.css` e `web/violeta.js`, mais uma linha em `web/dito.js`.

- **Primeira pintura.** O visual completo só chega no fim do `index.html`, depois do script. Até lá, a tela de lançamento antiga (preta, com anel e dois textos) aparecia por um instante antes do roxo. Agora `web/critico.css` vai no `<head>` (`<style id="v-critico">`) e ela já nasce roxa e vazia. O `public/shim.js` põe o mesmo estilo se um build deixar o trecho de fora.
- **Atrás do relógio.** O aviso de troféu (`#cqPop`), vazio e parado, ficava visível atrás da barra de status no app instalado (a área segura empurrava ele pra dentro da tela): agora fica invisível e fora da tela até entrar. E o conteúdo que rola some antes de encostar no relógio (`.vedge`, só onde existe área segura).
- **Abas.** A base ainda tocava a animação antiga (`rise`, começando do transparente) por baixo da nova, e a troca passava por dois quadros vazios. Agora a tela que sai fica 110 ms por cima, no lugar, e a que entra chega do lado da aba tocada; o ícone da aba dá um pulinho. Tocar na aba em que você já está leva pro topo.
- **Arena, golpe e Agenda.** Refeitos no desenho novo (seção "Dívidas e Agenda"). Do que existia antes, continua: o nó respira (estica pra cima, pés no chão), mais rápido quanto mais bravo (`data-fu`, de Dormindo a Em chamas), e o troféu espera a cena acabar (`cqPump`, no `web/violeta.js`): a tela se atualiza antes de o servidor responder, e sem a espera o troféu abria antes do nó cair. Isso só aparece com demora de rede de verdade: no teste local o servidor responde em 10 ms.
- **Olhinho.** Os valores grandes entram desfocados e focam; o ícone troca com um pulinho.
- **Banco lido de novo.** Com uma leitura boa na tela, reler o banco (rotina de 40 e 70 s, puxar pra atualizar) não troca mais o saldo por esqueleto, o teto por traço, nem faz o recado do Dito sumir e voltar: fica tudo onde está (`relendo()`), e o número rola pro valor novo quando chega. Na primeira leitura, o esqueleto continua.
- **Conversa.** O título fica preso abaixo da barra de status, com fundo (antes subia pra baixo do relógio e o Voltar ficava fora de alcance). Com a conversa andando, as sugestões viram uma fileira de arrastar pro lado (empilhadas, cobriam as últimas mensagens) e o fim da conversa respeita a altura de verdade da caixa de escrever (`--vcomp`). Mensagem nova sobe do campo; a resposta chega de leve.
- **Primeiro acesso.** O passo que sai vai embora pro lado enquanto o novo chega (antes era corte seco), e o botão de baixo só troca no lugar quando os dois passos têm botão.
- **Caiu dinheiro.** O valor responde a cada tecla; tecla que não cabe (limite, terceira casa) balança.

Toda animação nova passa por `an()`, que nunca derruba o que vem depois: num Safari que não entende as molas (`linear()`, antes do 17.2), ela só não acontece.

Pra ver como no iPhone instalado: `python3 test/olhar.py /tmp/x/o 393 --ilha shot:inicio` (a área segura só aparece assim; foi como a pílula atrás do relógio e o título da conversa apareceram).

Teste da ordem do troféu: `python3 test/ui_fila.py`, depois de `./test/run.sh`. Ele põe 150 ms de demora de rede, paga uma parte de uma dívida e quita outra, e confere que o aviso só desce depois do golpe e, na quitação, depois do "Dito e feito!" fechar.

## Reais nos campos de valor

Todo campo de dinheiro mostra o R$ e o ponto de milhar enquanto a pessoa digita, pra 8.000 não se confundir com 80.000, do mesmo jeito do teclado do "Caiu dinheiro". A vírgula dos centavos entra quando ela digita, com até duas casas e até nove dígitos antes dela (`VAL`, no `web/violeta.js`).

- Campo de dinheiro é todo `input` com `inputmode="decimal"`, menos o de juros (`#dfJur`, que é porcentagem). Pra deixar outro campo de fora, `data-cru`. Campo novo com `inputmode="decimal"` já entra na regra.
- Dentro de `<label class="money">` (primeiro acesso) o R$ já vem ao lado, então o campo fica só com o número. Nos outros, o R$ entra no próprio campo, como o exemplo "R$ 0" já mostrava.
- O app continua lendo com `num()` (e `nb()` na aba Score), que já entendiam "R$ 8.000,50". Nada mudou em como o valor é guardado.
- Valor que o app traz preenchido (editar dívida, sonho, conta) entra formatado. Em Dívidas e Agenda (`data-cash`) os centavos aparecem sempre; ao tocar no campo, o ",00" sai pra pessoa escrever por cima, e volta quando ela sai. Valor colado ou preenchido de uma vez vale pela leitura do `num()`, que entende 1.234,56 e 1234.56.
- Ponto digitado: tem teclado de número que só traz o ponto (alguns Android, iPhone com a região de fora do Brasil), então ele vale como vírgula (12.50 vira 12,50) e vira milhar se vierem três números depois dele (8.000 é oito mil). É a mesma leitura do `num()`. Com a vírgula já no campo, o ponto não faz nada.
- Apagar em cima do ponto apaga o número de antes. Saldo de conta aceita negativo; os outros campos não.

Teste: `python3 test/ui_valor.py`, depois de `./test/run.sh`.

## Seu perfil e roteiro

Página do perfil mais a fundo (`web/plano.js` e `web/plano.css`): o perfil e os traços, como a pessoa está hoje e o roteiro de 3 meses, 6 meses, 1 ano, 3 anos e 5 anos, feito com as respostas do primeiro acesso (renda, quanto sobra, renda que varia, nascimento) e com as dívidas e sonhos do app. Abre sozinha no fim do primeiro acesso (depois do Dito) e fica em Meu perfil (o perfil embaixo do nome e a linha "Seu perfil e roteiro").

**As três abas (desenho 08-01).** `web/plano.js` faz as contas e escreve o que vai em Hoje e em Roteiro; `web/raiox_tela.js` escreve a aba Raio-X; `web/perfil.js` e `web/perfil.css` têm as peças (título, linha, dobra, barras) e o movimento.

- Hoje: O que pagar até o fim do mês do plano (com "Mudar o dia"), os quatro números, a média do banco e Onde gastar. A conta grave em atraso, quando o Raio-X aponta uma (`antes`, em `web/raiox.js`), é o primeiro pagamento, em destaque e com o motivo; ela entra uma vez só na soma. Sem isso, ninguém ganha destaque. O que passa de oito pagamentos fica em "Mais N pagamentos". O cartão do prazo que não cabe vem logo depois dos pagamentos.
- Raio-X: a nota no anel, as quatro frentes, "Como a nota é calculada", Sua fase, o que mais pede atenção e E se…
- Roteiro: as três datas, O que mudou, Pra sair em até 2 anos, Cada dívida, os cinco marcos, Onde investir, Como fiz as contas e Refazer as perguntas.
- O botão de ajuda tem o recado do Dito, os três itens do perfil e um atalho pra refazer as perguntas. Na primeira vez, o recado também aparece antes das abas.
- A aba, as dobras, o ponto da rolagem e o que já foi lido ficam guardados enquanto a página está na pilha: voltar de um detalhe cai no mesmo lugar. Fechou e abriu, começa em Hoje. `PG.plano({aba:'raiox'})` e `PG.roteiro()` abrem numa aba (é por onde entram as Novidades e o "Ver o roteiro" da dívida).
- Enquanto os meses do banco não chegam (`chegando()`), a página guarda o lugar dos valores em vez de mostrar conta provisória, e se completa sozinha. Espera no máximo 12 segundos. Com o banco fora, aparece o mesmo recado do Início, com "Tentar de novo".
- Movimento: a pílula corre de uma aba pra outra em 320 ms e muda de destino no meio sem pular; a nota e as barras contam em até 820 ms com um relógio só, sem mexer no valor que está no HTML; os marcos chegam uma vez por visita (um `IntersectionObserver` pra todos); as dobras invertem da altura em que estão; os painéis de baixo são um `<dialog>`. Dinheiro não anima. Com "Reduzir Movimento", em segundo plano ou ao sair da página, tudo vai pro estado final.
- O texto cresce com o tamanho da letra do iPhone (`--vpf-r`, medido com `-apple-system-body`). Acima de 18 na base de 16, as abas empilham e deixam de ficar presas no alto.
- Nesta página, estimativa também sai com centavos (R$ 4.800,00). Nas outras telas, não.

Teste da tela: `python3 test/ui_perfil.py`, depois de `./test/run.sh`.

As contas:

- Plano: o dinheiro do plano é o que sobra de verdade, todo mês (a sobra medida no banco, misturada com o que a pessoa contou). A meta de separar 10% da renda não entra na conta: aparece como "E se você separar…", com a data que mudaria. Esse dinheiro segue a regra de dividir entrada (padrão 70% dívidas, 20% reserva até o colchão, 10% sonho); colchão cheio, a parte dele vai pras dívidas. Sem dívida: reserva completa (3 meses de gastos, 6 se a renda varia), depois o sonho, depois o futuro.
- Mês a mês (t=0 é o mês de agora; até o dia 20 o plano começa neste mês, depois no que vem, e neste mês desconta o que já foi pago). Parcelas seguem nas datas delas, fora do plano (já estão no orçamento); quando uma acaba, o valor dela vai pro plano. Do dinheiro do plano sai primeiro o que não pode atrasar, depois o prazo ou o valor por mês que a pessoa escolheu (e os acordos), e o resto segue a regra, com as dívidas na ordem do nível de prioridade e do juro. O que a pessoa escolheu é pago inteiro, como na agenda; o que passar do que sobra fica em `faltou` e `falta` (por mês). Financiamento e consignado sem parcelas anotadas ficam fora da conta.
- Renda medida: os meses fechados do banco (`mede()`: dado do mês quase todo, sem transferência entre as próprias contas, resgate, empréstimo ou estorno). A sobra é entrada menos saída, sem contar o que foi pago de dívida pelo plano. Com 1 mês, metade do que a pessoa contou e metade do banco; com 2, 75% do banco; com 3 ou mais, só o banco. O dia do plano é o dia seguinte ao que o dinheiro cai (`rendaDia()`): o dia que a pessoa escolheu em "Mudar o dia" (`settings.diaRenda`); senão, a entrada que se repete em 2 meses ou mais e pesa mais, juntando por quem pagou (um freela grande que caiu uma vez não conta); senão, o "a receber" fixo da agenda; senão, a entrada que parece salário (SALÁRIO, FOLHA, PROVENTOS) ou a maior; sem nada, dia 10.
- O que mudou compara com a foto guardada em `settings.roteiro`, trocada a cada 14 dias e só depois que a pessoa abre o Roteiro. Cada dívida mostra quanto por mês, de quando a quando, e o mês em que acaba. Pra sair em até 2 anos (quanto falta por mês, com os atalhos) aparece quando o plano passa disso.
- Prazo que não cabe (`prazos()`): quando o prazo ou o valor por mês que a pessoa escolheu passa do que sobra, a página mostra quanto falta por mês, onde dá pra achar (os gastos de comida e transporte do mês passado, a Caça-assinatura, dinheiro extra), quando ela acaba se o Dito cuidar dela, e o prazo mais perto que cabe (o menor número de meses em que nenhum mês fica faltando), com "Mudar o prazo pra…". Se nenhum prazo cabe (o que não pode atrasar leva o que sobra), oferece "Deixar o Dito decidir".
- A conta de cada dívida (`cron()`): os meses que o plano paga, juntados em trechos de mesmo valor ("R$ 800 por mês de abr/27 a jun/28 e R$ 1.000 por mês de jul/28 a fev/29"), e o "De onde vem essa conta" (`porque()`): o que sobra, o dia, o que vem antes dela e o colchão.
- Conta simples: sem juros novos (as dívidas caras renegociadas no começo) e sem rendimento. As estimativas são arredondadas pro real; o que a pessoa combinou (a parcela, o prazo) fica com os centavos de verdade.
- `window.PLANO.agora()` devolve o plano pronto (memorizado) pra agenda, a página da dívida e o formulário, com `ap` (os prazos que não cabem), `cron`, `txt`, `porque` e `renda`. O chat recebe `plano_do_dito` (o dia que o dinheiro cai, o dia dos pagamentos, o que sobra pro plano e os prazos que não cabem).
- Onde gastar: pra viver, pra você (5% da renda) e pro plano. Onde investir: o caminho do dinheiro (colchão, dívidas caras, reserva, sonhos, futuro) e regras de ouro, como educação financeira. O Dito não indica investimento nem produto.
- E se: separar 10% da renda, R$ 100 a mais por mês e um dinheiro extra do tamanho da renda, calculados com a mesma conta.

Perfis: o estado de hoje ("no vermelho") passou a pesar menos que o jeito de lidar com o dinheiro, e o empate fica com o perfil de comportamento. Antes, quase todo mundo com dívida saía Recomeço.

### Troféus d (visual Violeta)

Os quatro d são renders do Blender (`gestor-app/3d/trofeus_d_desatou.blend`, no Mac de desenvolvimento). Em `public/marca/trofeus/`: `d-<metal>.webp` (parado), `d-<metal>-p.webp` (pequeno) e `giro/<metal>/00..95.webp` (uma volta, 3,75° por quadro). A função `giro()` em `web/conquistas.js` toca a volta na comemoração e no detalhe do troféu ganho; sem internet ou com "Reduzir movimento", fica a imagem parada.

## O cérebro do Dito: base de conhecimento, Raio-X e ronda

Três peças que andam juntas. A base guarda o que o Dito sabe, o Raio-X estuda cada pessoa com essa base e a ronda mantém a base em dia.

**A base (`saber/`).** Nasceu da pesquisa "o que é um gestor financeiro" (doc do projeto, 24/12/2026).

- `nucleo.json`: o que tem que estar certo. Os princípios, a triagem pela consequência de não pagar (1 tira casa, luz ou liberdade; 2 tira o bem ou desconta direto; 3 pesa no nome; 4 dá pra combinar), as quatro frentes com os pesos (gastar 30, guardar 20, dever 30, planejar 20), as sete fases com os passos e o teto da nota, os limites e pra onde encaminhar. Só muda com o ok de quem cuida do app.
- `fatos.json`: fatos com data (juros médios do Banco Central, salário mínimo, regras do cartão, Lei do Superendividamento, programas, retrato do país). Cada fato tem `origem`, `fonte`, `conferido_em` e `revisar_ate`. `situacao` diz se vale (`vigente`), se só foi anunciado ou se já acabou. Fato com `codigo` tem uma constante igual no app (`MSALMIN`, os juros em `MFAM`), e o teste confere as duas.
- `dividas.json`: o catálogo de tipos de dívida. Cada tipo tem a consequência, as palavras que aparecem no nome (palavra inteira, sem acento) e as saídas. Dívida que não bate com nada sai como desconhecida, e o Dito pergunta quem cobra. Nas palavras, vale mais o nome comum da coisa ("internet", "celular") que nome de empresa: o repositório é público, e a conferência de dado pessoal do build completo recusa algumas palavras (o nome de uma operadora saiu do catálogo por isso).
- `manual.md`: o manual do Dito pra conversa. O gerador preenche as fases, a triagem, os limites e os fatos.
- `node saber/gera.mjs` confere tudo e gera `web/saber.js` (vai dentro do app, sem os endereços das fontes) e `src/saber.js` (o `MANUAL`, que vai junto com o `CEREBRO` em toda conversa: `src/ai.js`). `--confere` só verifica; `--vencidos` lista o que está na hora de revisar.

**O Raio-X (`web/raiox.js`, a conta; `web/raiox_tela.js`, a cola e a tela; `web/raiox.css`).** Estuda a pessoa com os dados dela, no aparelho dela. Nada sai dali.

- Entra o que o app já sabe: renda e sobra (do banco ou do que a pessoa contou), cada dívida com o tipo do catálogo, o que o roteiro calculou (`PLANO.agora()`), a fatura, a reserva e os pagamentos combinados dos últimos 60 dias.
- Saem os indicadores em proporção da renda (sobra, parcelas, dívida em meses de renda, reserva em meses de gastos), as quatro frentes de 0 a 100, a nota, a faixa e a fase. Como tudo é proporção, a mesma conta serve pra quem ganha um salário mínimo e pra quem ganha trinta.
- As fases, na ordem em que são testadas: Primeiro respirar (não sobra nada com dívida esperando, ou atraso grave que não cabe no mês), Destravar (as dívidas passam de cinco anos), Estancar o juro (rotativo, cheque especial ou dívida cara sem acordo, a partir de 6% ao mês), Atacar na ordem, Reta final (até seis meses), Montar a reserva e Fazer o dinheiro render. A fase põe teto na nota: 44 nas duas primeiras, 64 em Estancar e 84 nas três seguintes. A última faixa é só de quem não tem dívida pra atacar e fechou a reserva.
- Junto vêm: a triagem (onde a prioridade que a pessoa escolheu não bate com a consequência; é sugestão, quem decide é ela), a vitória rápida (dívida pequena da fila que acaba em até três meses), os alertas (rotativo e cheque especial com o custo por mês pela taxa da base, a regra nova do limite do cartão, parcela demais, mês sem folga), pra onde encaminhar (Procon e Defensoria, contador, profissional certificado, CVV só na fase de aperto) e o passo menor quando menos da metade dos pagamentos combinados saiu.
- Na tela, é a aba Raio-X de "Seu perfil". A conta grave em atraso não se repete ali: ela é o primeiro pagamento da aba Hoje (`antes`). Na conversa, vai como `raio_x` dentro de `ler_situacao`, logo depois de `hoje` (os nomes das dívidas passam pelo `safeTxt`). O `CEREBRO` manda partir dele, e isso vale nas duas conversas. Com o Claude, vai junto o manual inteiro (`MANUAL`). Na versão de teste (o modelo aberto da Cloudflare), o manual não vai, pra não gastar a cota grátis: o Dito recebe o `raio_x` pronto e o `CEREBRO`. O `raio_x` vai no começo porque essa versão corta a situação em 20 mil letras.
- Uma foto por mês fica só no aparelho (`localStorage`, chave `vio-raiox`): nota, frentes, fase e o combinado cumprido, sem valor em reais. Serve pro "subiu tantos pontos desde novembro". Some no "Reiniciar o app".
- **Todo mundo vê desde 25/12/2026.** Em `web/raiox_tela.js`, `PRA_TODOS = true`. Com `false`, só a conta principal vê. Com a trava fechada, quem entrou por convite não vê a aba, a conversa não recebe o `raio_x` e nada é guardado.

**A ronda (`saber/APRENDER.md`).** Uma tarefa agendada, toda semana, confere os fatos que venceram, procura regra, juro, golpe e tipo de dívida novos, atualiza `fatos.json` e `dividas.json`, roda os testes e deixa um pedido de mudança no ramo `ronda`. Ela não publica: quem aceita é quem cuida do app. Mudança no núcleo vai como proposta separada. O diário fica em `saber/novidades.md`.

Arquivo novo em `web/` entra no `public/index.html` pela lista `NOVOS` do `test/monta.py` (depois do primeiro commit, segue como os outros).

Testes: `node test/saber.mjs` e `node test/raiox.mjs` (sem servidor), `python3 test/ui_raiox.py`, depois de `./test/run.sh`, e `python3 test/ui_raiox_gratis.py`, depois de `./test/run.sh cf` (o `raio_x` chegando inteiro na conversa de teste). No navegador de teste, `GWdev.raiox` tem `liga(true|false|null)`, `agora()`, `coleta()`, `chat()` e `situacao()`.

## Prioridade, como vai pagar e a agenda das dívidas

`web/divida.js` e `web/divida.css`.

- Prioridade em quatro níveis no lugar do número (`d.nivel`): Não pode atrasar, Até a semana que vem, Este mês, Pode esperar. Dívida antiga sem nível: a marcada "não pode atrasar" vira o nível 1, o resto "Este mês", e o número antigo desempata. O nível 1 liga o `urgent` e vai pro topo do plano.
- Vence em: o campo de data fica logo depois do valor, em toda dívida. O que ele quer dizer depende de como vai pagar: com Dito decide é o dia que ela tem que estar paga (o app divide até lá); com Parcelado, o dia da próxima parcela; com Por mês, o do primeiro pagamento. Cada jeito guarda a sua data no formulário, então trocar de jeito não leva a data de um pro outro. Um recado logo embaixo diz o que vai acontecer.
- Como vai pagar (`d.forma`): Dito decide (o padrão: sem data, o roteiro decide quanto vai pra ela no mês; com a data em Vence em, fica guardado como `forma: 'mensal'`, `mesFixo: 'ate'` e `ate`, e o valor do mês é o que falta ÷ os meses até lá), Parcelado (`parcN` parcelas que faltam de `parcV`, a próxima em `nextDue`) ou Por mês (`mesV` por mês, `mesFixo: 'v'`). O primeiro pagamento sai no dia do plano; o do mês do prazo nunca passa da data (data perto do dia do plano: 1 pagamento, no dia que vence). Quando foi o app que escolheu a data (`diaAuto`), o mês fica e o dia acompanha o dia do plano. Dívida "Dito decide" com uma data a mais de 45 dias no `nextDue` (o campo "Vence em" da versão de antes) conta como prazo, e o primeiro Paguei ou o formulário guardam do jeito novo.
- Agenda: cada pagamento vira um item sem ficar guardado (`itemsBetween` junta os das dívidas: sai das dívidas e do roteiro, sempre em dia). Parcelado e por mês: um por mês até o último. Dito decide: o valor do plano deste mês e do que vem, que nunca aparece atrasado e não vira aviso de "vence amanhã". Se a pessoa já pôs o mesmo pagamento na agenda à mão, não repete; dívida com acordo fechado usa os itens do acordo.
- Página do pagamento (`PG.pagar`, em `web/dividas_agenda.js`): quanto, quando, copiar o valor e a chave Pix ou o código do boleto (campo novo, opcional), e o Paguei, que registra pelo `payDebt`, anda a parcela e guarda em `d.payments` `{v, at, on, k, tx}`. O app só lê o banco: um Pix que sai com o mesmo valor (até 1% ou R$ 0,50) perto do vencimento (7 dias antes ou depois) aparece como "Vi um Pix… Foi esse pagamento?"; "Não foi" guarda em `d.pixNao`, e um Pix já usado não serve pra outro pagamento.
- Página da dívida: o nível e como ela está sendo paga (quanto por mês, de quando a quando, o próximo pagamento e, se não cabe no que sobra, quanto falta), com "De onde vem essa conta". A lista embaixo mostra o prazo de verdade e o nível. O chat recebe uma frase com isso (`como_paga`).

## Parcelas no cartão

`web/parcelas.js` (a página usa as peças do `web/dividas_agenda.js`). O app acha sozinho as compras parceladas no cartão, sem a pessoa digitar nada.

- De onde vem: pela Pluggy, o servidor guarda na transação `parcela` `{n, de, total}` e `fatura_id` (da `creditCardMetadata`); sem isso, pelo texto da compra ("PARC 07/12", "Parcela 7 de 12" ou "7/12" no fim). Só conta saída de cartão.
- Junta as parcelas da mesma compra pela loja, o número de parcelas, o valor (até 2% de diferença) e o mês da compra (até 1 mês de diferença), como a documentação da Pluggy recomenda. A parcela de agora é a maior que já caiu; a próxima vem na fatura seguinte à que tem a de agora (pela fatura fechada mais recente do cartão).
- Entra no roteiro como parcela (fora do plano até acabar; depois o valor vai pro plano) e na agenda como "Parcelas no cartão", um item por cartão e por mês, só nos meses que ainda não têm fatura (a fatura de agora já soma tudo). Esses itens não entram no teto nem viram aviso.
- Compra que parece uma dívida parcelada já cadastrada (mesmo valor, as mesmas parcelas faltando, até 1 de diferença) não conta duas vezes: a página pergunta "É ela?". Com "É ela", a dívida guarda `naFatura` `{k, acc}`, as parcelas dela aparecem como "na fatura" (sem Paguei) e ela anda sozinha: cada parcela que cai no cartão conta como paga, e a última quita a dívida.
- "Não é parcela" esconde a compra (`settings.parcIgn`); "Não é" guarda o par recusado (`settings.parcNao`).
- Onde aparece: página Parcelas no cartão (`PG.parcelas`), um cartão na aba Dívidas, Cada dívida no roteiro e a agenda.

Teste: `python3 test/ui_parcelas.py`, depois de `./test/run.sh`.

Teste da conta do roteiro (prazo, o que não cabe, o dia que o dinheiro cai e o "Mudar o dia"): `python3 test/ui_conta.py`, depois de `./test/run.sh`.

## Seus convites (só a conta principal)

Meu perfil › Seus convites (`web/painel.js`, `web/painel.css`): quem abriu o link, quem entrou, quem está usando (abriu nos últimos 3 dias) e, por pessoa, tempo por dia, aberturas, toques e as etapas (instalou, respondeu as perguntas, banco, notificações, cofre). Dá pra pôr nome em cada convite e marcar conta de teste, que sai da contagem.

- Medição (`public/shim.js`): o app manda `POST /api/uso` a cada minuto e ao sair, com segundos na tela, toques e aberturas. O tempo para de contar depois de 1 minuto sem mexer. Não manda qual tela nem o que foi tocado. A conta principal não é medida. Guarda 90 dias.
- `POST /api/convite/visto` marca o link aberto (sem chave; responde igual pra qualquer código). `GET /api/painel` e `PATCH /api/painel/<convite>` são só da dona.
- O painel nunca devolve dado da pessoa. Quem entra é avisado na tela do convite e em "Seus dados são seus".
- **Revogar um convite:** na página de um convite que ninguém usou, "Revogar o convite", com dois toques. `DELETE /api/invite/<código>`, só da conta principal: o convite é apagado, então o código e o link param de valer na hora, e quem tentar entrar recebe o mesmo "Não achei esse convite" de um código que não existe. Quem já entrou não é afetado: convite usado responde 409 (`usado`) e a pessoa continua dentro. Convite de fundador não se revoga por aqui (responde 404), porque é dele e conta nos 3. Se a pessoa entrar enquanto a página estiver aberta, o app avisa e mostra que ela entrou.
- Time fundador: a linha da pessoa mostra a etiqueta, e a página dela traz o cartão do fundador (desde quando, o Plus garantido e os convites usados) e a etapa dos 7 dias. Quem entrou pelo convite de um fundador não aparece na lista, só no número do resumo.
- Página nova não pode ter "Carregando…" no texto: o `openSheet` trata como tela passageira e tira do voltar.

Testes: `node test/api_painel.mjs` e `python3 test/ui_painel.py`, cada um com o servidor zerado.

## Convite no iPhone

O iPhone separa os dados do Safari e os do app da Tela de Início: o código que o link do convite guardou no Safari não aparecia no app aberto pelo ícone, e a pessoa tocava em "Criar meu acesso" com o campo vazio. Agora (`public/shim.js`):

- O código vai também num cookie (`desatou-convite`, 30 dias), que o iPhone copia quando a pessoa adiciona o ícone, fica no endereço e entra no manifesto: sem conta, a página aponta pra `GET /api/manifest?convite=<código>`, que abre o app em `/?convite=<código>`.
- No Safari, o cartão de instalar mostra o código, com "Copiar o código". No ícone, o campo diz "Seu código" (o exemplo antigo parecia um código de verdade) e tem "Colar", que tira o código da mensagem inteira ou do link copiados. Colar a mensagem no próprio campo também deixa só o código.
- Campo vazio: quem decide é o servidor (a primeira conta de um app novo entra sem convite); com dona, ele recusa e o app pede o código. O servidor separa convite que não existe (`invite`) de convite já usado (`invite_used`), e cada um tem o seu aviso.
- Quem entrou pelo Safari e depois adicionou o ícone entra direto: o cookie da conta (`gt`, que já existia pras fotos) vem junto, e `GET /api/a/sessao` devolve a chave. Sair apaga esse cookie (`POST /api/a/sair`) e marca `desatou-saiu`, pra conta não voltar sozinha.
- Um pedido feito antes de a conta voltar não derruba a conta: o app só sai quando a chave recusada é a de agora.

Teste: `python3 test/ui_convite.py`, depois de `./test/run.sh`.

## Time fundador

Quem entrou por convite da conta principal vira fundador ao fazer 6 etapas até 31/01/2027, 23h59 de São Paulo (`FUND_ATE` em `src/worker.js`): instalar na Tela de Início, responder as perguntas, conectar o banco ou mandar um extrato, ligar os avisos, ligar o cofre e usar o app em 7 dias (dia com abertura ou com 20 s de tela, pela medição de uso).

- Prêmio: 1 ano de Plus, 3 convites e o troféu de ouro "Time fundador". Quem entra pelo convite de um fundador ganha 6 meses de Plus e não convida. Só a conta principal (sem limite) e os fundadores (até 3) criam convites.
- Os meses de Plus contam a partir da variável `PLUS_DESDE` da Cloudflare (data ISO; ainda sem valor), ou da data do prêmio, se for depois. No beta todo mundo usa tudo; o registro (`plus_meses`, `plus_em`, `plus_por`) serve pra quando o Plus for cobrado.
- Servidor: `GET /api/fundador` devolve a situação (candidato, fundador, convidado, encerrado, fora ou dona), o prazo, as etapas e os convites. As etapas saem dos sinais do espaço da pessoa (perfil, banco ou extrato, avisos, cofre) e dos dias de uso. Quem completa vira fundador na hora; os convites dele levam o tipo `fundador` e a marca de usado.
- App (`web/fundador.js`, `web/fundador.css`): plaquinha no topo do Início ("3 de 6", depois "3 convites"), no lugar da data, e página Time fundador (Meu perfil) com o prêmio, as etapas com o botão de cada uma e os 3 convites pra criar e mandar. Quem chegou pelo convite de um fundador vê uma vez o presente dos 6 meses.
- iPhone que não recebe notificação (abaixo do iOS 16.4): o app avisa na medição de uso (`sempush` no `POST /api/uso`), a etapa das notificações conta como feita e vem com `nao: true`, pra tela dizer o motivo. Vale o último aparelho em que a pessoa abriu.
- Teste: `node test/api_fundador.mjs` e `python3 test/ui_fundador.py`, depois de `./test/run.sh`. Só no servidor de teste (`DEV_PUSH=1`) existe `POST /api/_dev`, que mexe nos dias de uso, no prazo e no começo do Plus.

## Conversa enquanto a IA não liga

Sem a chave da Anthropic, `/api/me` devolve `ia: false` e a aba da conversa mostra o Dito se apresentando pelo nome da pessoa: ainda não está ligado, chega em janeiro (depois de 1º de fevereiro, "Logo"), o que vai fazer ali (tirar dúvida, planejar, anotar, ler uma foto, explicar) e o que já funciona. Pergunta escrita nesse tempo recebe uma resposta pronta, sem chamar a IA e sem ficar guardada. Com a chave cadastrada, a conversa volta ao normal na próxima abertura.

Teste: `python3 test/ui_chat_off.py`, depois de `./test/run.sh`.

## Conversa na versão de teste (de graça, só a conta principal)

Enquanto a chave da Anthropic não entra, a conta principal conversa com um modelo aberto da própria Cloudflare (Workers AI, `@cf/meta/llama-3.3-70b-instruct-fp8-fast`, o mesmo que já lê as dívidas no primeiro acesso), que cabe na cota grátis da Cloudflare. As outras contas continuam com o Dito se apresentando. Com a chave cadastrada, todo mundo passa pro Claude sozinho; a variável `CHAT_GRATIS=0` desliga a versão de teste.

- `/api/me` devolve `ia: true` e `iaTeste: true` pra conta principal. O app não muda: é a conversa de sempre.
- `chatGratis` (`src/ai.js`): na primeira volta de cada pergunta, o servidor pede `ler_situacao` ao aparelho sem chamar o modelo. Depois a conversa vai em texto (`paraTexto`): os dados mais novos de cada ferramenta entre `<dados ferramenta="...">` (a situação cortada em 20 mil letras), foto vira um aviso, e o pedido de responder a última mensagem. O cérebro é o mesmo (`CEREBRO`), com uma nota de versão de teste.
- O modelo só tem `ler_transacoes` e `registrar_pagamento` (que o app confirma na tela); não salva nota, compromisso nem sonho, e não vê foto. Chamada escrita como texto vira ferramenta; depois de 3 voltas, só texto; se o modelo recusar o formato das ferramentas, responde sem elas. Markdown e a etiqueta da cara saem do texto.
- Limite: 20 respostas do modelo por dia (umas 15 a 20 perguntas; pedir a situação não conta), pra caber nos 10 mil Neurons grátis por dia da Cloudflare e sobrar pro áudio e pro primeiro acesso de quem foi convidado. Cota da Cloudflare acabada vira "A cota grátis de IA de hoje acabou".

Testes: `node test/api_chat_gratis.mjs` e `python3 test/ui_chat_gratis.py`, cada um depois de `./test/run.sh cf` (a IA de teste vira a versão de teste, com um modelo de mentira que mostra o que chegou nele).

## Negociar (falar com quem você deve)

`web/negociar.js` (no fim do script, depois do `raiox_tela.js`, com as marcas `/*@negociar.js@*/`), com as peças do `web/dividas_agenda.js`. Quem deve costuma sumir de vergonha; a página tira o "não sei quanto oferecer" e o "não sei o que falar".

- Entra pela aba Dívidas (cartão "Negociar", antes das parcelas no cartão) e pelo botão "Negociar com quem cobra" na página de cada dívida. Parcelado, acordo e compra parcelada no cartão ficam de fora.
- Quanto oferecer (`ngPropostas`), com noção:
  - Em degraus: o que cabe agora e quando aumenta. `ngSim` anda mês a mês como o plano: as parcelas seguem nas datas delas e, quando uma acaba, o valor dela entra no que sobra; o que já tem valor por mês combinado fica reservado. 80% do que sobra vai pras propostas (20% é a folga pra cumprir). Pra todo mundo (o padrão): metade vai pra todas, pelo tamanho da dívida, se der pelo menos 1% de cada uma por mês (R$ 50 no mínimo), e o resto na ordem do plano. Quando sobra mais (uma parcela, um prazo ou uma dívida acaba), o a mais é repartido do mesmo jeito, só quando faz diferença (R$ 50 e 10% do que dá), de R$ 10 em 10. Os valores só sobem. Do jeito do roteiro: uma de cada vez, com os valores do plano (`PLANO.agora().cron`).
  - Prazo com noção: se nem em degraus quitar em 2 anos (`NGLIM`), a proposta vira um acordo de 12 meses (`NGTEMP`), com o mês de rever, e a página explica o porquê e o caminho (pedir desconto pra quitar, cortar o que der, aumentar o que entra).
  - Se não sobra pra uma dívida nos próximos 12 meses, a proposta é avisar e dizer quando volta a falar; se sobra mais pra frente, a mensagem diz o mês em que começa. Dívida com prazo ou valor por mês entra com o valor dela.
- A mensagem (`ngTexto`): propor acordo, voltar a falar depois de sumir ou pedir fôlego, com os degraus ("R$ 500 por mês a partir de 10 de janeiro e R$ 1.000 a partir de julho") e quando quita, ou o mês de rever. A pessoa pode mudar o texto; "Mandar" abre a folha de compartilhar do celular (sem ela, o WhatsApp) e "Copiar" copia.
- "Já mandei" guarda o contato em `d.contatos` `[{at, tipo}]`. "Fechou acordo?" põe o combinado no plano: "Fechou assim" guarda os degraus em `d.degraus` `[{de: 'AAAA-MM', v}]` (Por mês, `mesFixo: 'v'`, `mesV` com o primeiro valor); "outro valor" guarda um valor só. O primeiro pagamento vai em `nextDue` e `d.negociado` `{em, v, degraus?, rever?}`.
- Acordo em degraus no resto do app: `dvMes` devolve o valor de cada mês (`vAt`), a agenda paga cada mês com o valor do degrau, o plano (`simula`) também, e o cartão da dívida diz quando sobe e o mês de rever. Mudar o jeito de pagar ou o valor por mês no formulário desfaz os degraus.
- Cuidar da cabeça: dívida não diz quem a pessoa é, a cobrança não pode expor, ameaçar ou constranger (CDC, art. 42), a lei do superendividamento (Lei 14.181/2021, plano de até 5 anos guardando o mínimo pra viver, pelo Procon ou pela Defensoria) e o CVV (188).
- O Dito sabe disso (seção "Negociar e sair da dívida de cabeça erguida" do `CEREBRO`, com a proposta com noção) e recebe as mesmas propostas em `plano_do_dito.propostas_pra_negociar`: os degraus, `quita_em` ou `acordo_de_12_meses` (com `rever_em`).

Teste: `python3 test/ui_negociar.py`, depois de `./test/run.sh`.

## Família (dividir a casa sem misturar o resto)

`web/familia.js` e `web/familia.css` (no fim do script e do estilo, com as marcas `/*@familia.js@*/` e `/*@familia.css@*/`). No servidor, o `FamiliaDO` (um por família, migração `v2`) e as tabelas `fam_membros` e `fam_convites` do `Registry`. Fica em Meu perfil › Família.

- O que fica junto: contas da casa (meio a meio, pela renda ou uma pessoa paga tudo), o "Eu paguei" de cada mês, gastos da casa (mercado, farmácia), sonho e monstro em dupla, e a renda de quem quiser mostrar. O acerto do mês diz quem passa quanto pra quem, com o menor número de Pix. Saldo, teto de hoje, gasto em cuidado e a conversa com o Dito continuam de cada um.
- Entrar: um cria o código (`DESATA-XXXX-XXXX-XXXX`: 12 letras e números, sem os que se confundem, uns 60 bits), que vale 48 horas e uma vez só, e manda pelo WhatsApp com o link `/#familia=...`. O código vai depois do #, que não chega no servidor. O outro digita (ou abre o link), vê de quem é a família e o que vai ser dividido, e confirma. Cabem até 5 pessoas (`FAM_MAX`, contando os códigos em aberto). Quando o Plus for cobrado, o grátis fica com o casal (`FAM_GRATIS`, ainda sem trava).
- Cofre da família: a chave (AES-GCM, 256 bits) nasce no aparelho de quem cria. No convite, ela vai embrulhada com uma chave tirada do código (PBKDF2-SHA-256, 600 mil voltas, com a busca no sal), junto com o nome de quem chamou. O servidor guarda só a busca (o SHA-256 do código) e o embrulho. Cada documento vai cifrado, com a família, a coleção e o id como dado associado, e o servidor guarda `{col, id, by, at, iv, ct}`. A chave fica no `localStorage` (`desatou-familia-k:<fid>`) e, com o cofre ligado, também nas configurações, que o cofre cifra, pra ir junto pros outros aparelhos da pessoa.
- O que é de quem: contas, sonhos, monstros e `casa` são da família (qualquer um muda). O nome (`membros`), a renda, os pagamentos (`pagos`), os gastos, o que cada um pôs no sonho (`aportes`) e os golpes no monstro (`golpes`) são de quem anotou: só ele muda ou apaga.
- Sair: não precisa do aceite de ninguém. Na hora, o que a pessoa anotou some pra todo mundo e ela perde o acesso. A família que fica com uma pessoa só é desfeita, e tudo é apagado. Reiniciar o app também tira a pessoa da família.
- Troféus: Monstro em dupla e Sonho em dupla (grupo Família), quando a dívida cai ou o sonho chega.
- Rotas: `GET /api/familia`, `POST /api/familia/convite` (`{busca, emb}`), `GET` e `DELETE /api/familia/convite/<busca>`, `POST /api/familia/entrar` (`{busca}`), `PUT` e `DELETE /api/familia/doc/<col>/<id>` (`{iv, ct}`) e `POST /api/familia/sair`. Por dia, cada conta cria até 12 códigos e consulta até 40.

Testes: `node test/api_familia.mjs` e `python3 test/ui_familia.py` (duas contas, o link, o acerto, os troféus e sair), cada um depois de `./test/run.sh`.

## Avisos no celular (a vigia do banco)

A pessoa tem que saber o que entrou e o que saiu sem abrir o app.

- **A vigia (`checkin`, em `src/worker.js`):** o cron do `wrangler.toml` roda de 15 em 15 minutos; o servidor só trabalha das 7h às 23h de São Paulo. Pra cada conta com banco e aparelho inscrito, primeiro pergunta só a hora do último dado de cada banco (`estadoDe`, um pedido por banco). Mudou desde a última volta: lê as movimentações, compara com as já vistas (`seen`) e avisa do que é novo. Não mudou: para por aí. A cada 6 h lê tudo de novo, por garantia. A primeira olhada só marca o que já existe.
- **O que vira aviso (`src/alerts.js`):** entrada e saída a partir de R$ 20 (`MIN`), com de quem veio ou pra onde foi, inclusive compra no cartão; comida e transporte com o total do mês; a pergunta do dia de gasto zero. Mais de 3 de uma vez vira resumo. O gasto em cuidado chega como "O Dito deixou um recado", sem nome, sem valor e sem dizer do que se trata, pra ninguém ler na tela bloqueada; o dinheiro que volta dele chega sem nome.
- **Os lembretes (`lembretes`, em `src/alerts.js`):** a revisão das assinaturas de 3 em 3 meses, o recap do mês (dias 1 a 7) e o do ano (1 a 10 de janeiro). No máximo um por dia, das 10h às 20h, sem valor e sem nome de nada. Com o cofre ligado, o app manda pro servidor só a data da próxima revisão.
- **Aviso que não chegou:** falha de passagem (rede, 429, 5xx) vai pra fila (`fila`) e sai na volta seguinte, por até 12 h. Aparelho que não existe mais (404, 410) ou inscrição com chave velha (`VapidPkHashMismatch`, `BadDeviceToken`) sai da lista e o endereço fica em `mortos`; quando o app abre e manda o mesmo endereço, o servidor responde `{morto: true}` e o app pede um novo.
- **A leitura parou (`saude`, `avisoBanco`):** conexão expirada, 48 h sem dado novo ou conexão a 7 dias de vencer viram aviso, um por problema e por banco, de novo só depois de 3 dias. Pluggy fora do ar por um momento não assusta.
- **No app (`web/avisos.js`):** cartão no Início (no lugar do próximo passo, ou embaixo do sonho quando tem coisa urgente) enquanto os avisos estão desligados neste aparelho (trocar o ícone da Tela de Início zera a permissão no iPhone, sem avisar), com "agora não" por 7 dias. Toda vez que o app abre com a permissão dada, ele confere a inscrição e refaz se sumiu (`webPushSync`, em `web/patch.js`). A página Notificações mostra a última olhada, o último dado que o banco mandou e o último aviso que saiu (`GET /api/push/estado`).
- Nos testes, o cartão só aparece com `localStorage['desatou-avisos-teste'] = '1'`.
- Testes, cada um depois de `./test/run.sh`: `node test/api_vigia.mjs` e `python3 test/ui_avisos.py`. O banco de mentira ganhou `/_set?fixo=<hora do último dado>`, `caiu=1`, `consent=<data>` e `/_pusherro?code=503&n=1`.

## Caiu dinheiro: pra onde vai

Uma conta só (`entConta`, em `web/entrada.js`) pro aviso de entrada, pra página Dividir entrada e pra conversa (`ordem_pra_pagar`).

- **Nunca pede pra separar mais do que caiu.** Quando não cobre, diz quanto falta. Se uma parte já saiu da conta, divide só o que ficou; se saiu tudo, não manda separar nada.
- **A ordem é pela consequência de atrasar** (`entGrupo`, com o catálogo do `SABER`): 0 casa, luz, pensão e cartão marcado "Não pode atrasar"; 1 cartão e fatura; 2 o que a pessoa marcou "Não pode atrasar"; 3 o resto com data; 4 o plano do Dito e o que pode esperar. Dentro do grupo, pela data. Entram as contas com data até a próxima entrada marcada (no mínimo 15 dias; sem entrada marcada, 30).
- **O saldo que já estava na conta cobre primeiro**, e o que caiu continua de onde ele parou. A antiga divisão de 70, 20 e 10 vale só pro que sobrar.
- O toque em Dividir no aviso ou na movimentação abre a divisão direto, com o valor certo. O texto do aviso de entrada não lido é refeito na hora de mostrar, com o que a pessoa tem agora.
- **"Esse dinheiro não é meu":** no aviso, na divisão e na movimentação. Fica em `settings.passou` `{id: dia}` e a movimentação vira `TRANSFER` com `internal: 'passou'` (`gtPassou`, em `web/gasto.js`): não conta como entrada, gasto, renda nem teto. Marcar uma entrada leva junto a saída do mesmo valor nos 2 dias seguintes. Gasto em cuidado não tem essa opção. Dá pra desfazer na movimentação.
- Teste: `python3 test/ui_caiu.py`, depois de `./test/run.sh`.

## Meu cuidado (o Pix que se repete e o hábito que a pessoa quer mudar)

`web/cuidado.js` e `web/cuidado.css`, no fim do script e do estilo. É o assunto mais sensível do app: antes de mexer aqui, leia as regras.

**Regras da casa**

- O app nunca diz que um Pix é vício: pode ser aluguel, mãe, empréstimo. Ele pergunta o que é, e "Um hábito que eu quero mudar" é uma das respostas. Não pergunta se é ilícito.
- A pergunta só aparece dentro do app. Notificação, aviso e cartão do Início saem sem nome, sem valor e sem dizer do que se trata.
- Sem sermão, sem piada, sem tom pistola, sem confete, sem vermelho. Um tropeço não zera o caminho.
- O app não é tratamento, e diz isso. A página de ajuda leva pra serviço de graça, e quem bebe todo dia ou usa calmante lê que não deve parar de uma vez sozinho.

**O que percebe (`acha`), no aparelho:** saída por transferência pra mesma pessoa em 3 dias diferentes ou mais, em 30 dias, com soma que pesa (5% da renda, entre R$ 150 e R$ 500; R$ 200 sem renda; o mesmo valor 3 vezes baixa o piso pra 60%). Não pergunta do que já sabe o que é: categoria escolhida, essencial, dívida ou conta da agenda com o mesmo nome, a própria pessoa. Uma pergunta por vez, no máximo uma por semana; "Agora não" espera 14 dias e, na segunda vez, encerra.

**O caminho:** a pergunta (`cdPix`) › Conta pro Dito (`cdConta`, `cdMeta`, `cdOnde`, `cdHora`) › Meu cuidado (`PG.cuidado`), com os dias sem, o que volta pro plano, "Tô com vontade agora" (10 minutos com o Dito, 5 pra cigarro, com a respiração, as palavras da pessoa e quem ela escolheu), o freio no Pix e a ajuda. Também entra pelo perfil ("Conta pro Dito") e pelo combinado do primeiro acesso.

**Onde cada coisa fica**

- Só neste aparelho, trancado (IndexedDB `desatou-cuidado`, AES-GCM com chave que não dá pra exportar): o que é, o motivo, o contato, o que a pessoa anotou, as horas de vontade e a resposta sobre cada Pix. Não vai pro servidor, pra cópia dos dados, pra família, pro painel nem pra IA. Some quando ela sai da conta. A gaveta leva um nome tirado da chave de acesso; trocar a chave não apaga, porque a troca leva a gaveta pro nome novo (seção "Trocar a chave de acesso").
- Nos dados da conta (`settings.cuidado`): `{v: 2, m: a meta, em: o dia em que começou, s: sal, h: [códigos de quem recebe], x: [saídas que não foram isso]}`, e o limite em `budgets.cuid`. O código é `sha256(sal + ':' + nome só com letras)`. Ele tira o nome de vista, mas não é segredo pra quem tem o extrato: o servidor lê o banco e refaz a conta, e é assim que o aviso sai neutro. O segredo de verdade é o que nunca sai do aparelho.
- `chavePix` (`src/alerts.js`) e `cdChave` (`web/cuidado.js`) têm que dar o mesmo resultado; o teste confere.
- A conversa recebe só a meta e a conta de dias, e nem os dias se a pessoa anotou algo no aparelho. O nome de quem recebe sai como "gasto em cuidado".
- O jeito antigo (`settings.cuidado.busca`, uma palavra do extrato) continua valendo; "Esconder", em Quem recebe, troca a palavra pelos códigos.

**Telefones e regras** (CAPS, NA 132, AA, Jogadores Anônimos, SUS por vídeo, parar de fumar, limite do Pix) vêm de `saber/fatos.json`, tema `apoio`, e a ronda confere. Os links dos sites ficam em `SITE`, no `cuidado.js`, porque a base não leva endereço pro app.

**De onde vêm os tempos da vontade:** "quase sempre em menos de 30 minutos" é da técnica de surfar a vontade (Alan Marlatt, prevenção de recaída); "uns 5 minutos", do cigarro, é do INCA. O aviso de não parar de uma vez vale pra bebida todo dia e calmante, porque a falta de repente pode dar convulsão.

Teste: `python3 test/ui_cuidado.py`, depois de `./test/run.sh`. A parte do servidor está em `test/api.mjs` e `test/api_cofre.mjs`. Nos testes, só nomes inventados.

## Novidades (o aviso das atualizações grandes)

`web/novidades.js` e `web/novidades.css` (no fim do script e do estilo, entre as marcas `/*@novidades.js@*/` e `/*@novidades.css@*/`). Quando sai uma leva grande, o app **já abre no vídeo** de apresentação, em tela cheia, sem o Início aparecer antes; depois dele vem a lista do que mudou, com um atalho pra cada coisa. Meu perfil › Novidades mostra tudo de novo. O nome da peça é **vídeo de atualização**: toda leva grande tem o seu.

- Uma leva é um item de `LEVAS` (a mais nova primeiro): `id` (ex.: `2026-12`), `mes`, `titulo`, `pra`, `desde`, `video`, `capa` e `itens` (`k` é a página que o atalho abre, `PG[k]`; `se` esconde o item de quem não tem aquilo).
- `pra: 'dona'` deixa a leva só pra conta principal, pra conferir no celular; `pra: 'todos'` manda pra todo mundo. As três de dezembro estão pra todo mundo, cada uma com o seu vídeo de 30 segundos: `2026-12` (família, negociar, Raio-X e parcelas, desde 25/12/2026), `2026-12-cuidado` (Meu cuidado, desde 27/12/2026) e `2026-12-compartilhar` (compartilhar conquistas e o Seu perfil novo, desde 28/12/2026).
- Um vídeo por abertura, sempre o da leva mais nova. Se tem leva anterior com vídeo que a pessoa não viu, ela entra no fim da lista, em "Você ainda não viu", com um botão pra ver; assim ninguém perde a de antes e ninguém pega dois vídeos seguidos.
- Quem vê: quem fez o primeiro acesso antes de `desde` (`perfil.at`). Quem chega depois já encontra tudo pronto. O que foi visto fica em `settings.novidades.visto` (o cofre tranca). Uma leva vista sem vídeo aparece de novo, uma vez, quando o vídeo chega.
- Quando abre: só na abertura do app. `web/novidades.js` embrulha `launchDone`: a camada roxa de lançamento fica até saber se tem leva pra ver; se tem, o vídeo entra no lugar da abertura pelo "d", e troféus e avisos esperam ele fechar. Com o servidor lento, usa o que o aparelho lembrava; sem nada guardado, segura o roxo mais uns 5 segundos e, se não souber, abre normal e deixa o vídeo pra próxima (nunca por cima do Início já aberto). Com a trava do Face ID, o vídeo espera destrancar. Nos testes (127.0.0.1), só abre sozinho com `localStorage['desatou-novidades-teste'] = '1'`.
- O vídeo: em `public/novidades/`, vertical de tela cheia (1080x2340), até 30 segundos, H.264 com AAC, `+faststart`, até uns 10 MB, e a capa `.webp` (o primeiro quadro). O que importa fica nos 1080x1920 do meio: tela mais curta corta em cima e embaixo; em tela larga ele fica no meio, de alto a baixo. Passa pelo Worker com "Range" (`/novidades/*` em `run_worker_first`), como o dos monstros, e fica 1 dia guardado no aparelho: trocou o vídeo, troca o nome do arquivo. Começa sozinho e sem som (o iPhone só deixa assim). No modo de pouca energia o iPhone recusa até isso; aí entra o `cinema` (no `novidades.js`): o app lê o MP4, decodifica com WebCodecs (iOS 16.4 ou mais novo) e desenha os quadros num canvas, sem botão de tocar. Tocou na tela ou ligou o som, o vídeo de verdade assume do mesmo ponto. O botão de tocar só aparece se nem isso der. O som e o "Pular" ficam pequenos por cima; tocar no vídeo pausa; saiu e voltou, continua. Com "reduzir movimento", vai direto pra lista e o vídeo fica num botão. Sem o arquivo, vai direto pra lista.
- `confere: '<nome>'` numa leva faz só a conta principal ver de novo, uma vez, pra conferir uma troca no celular.
- Atalho que não é página: `irInicio`, `irSonhos` e `irDividas` levam pra aba, e `irTour` abre o tour por `window.TOUR.abre` (no começo do `web/novidades.js`).
- Pra soltar o vídeo: ponha os dois arquivos em `public/novidades/`, preencha `video` e `capa` da leva e troque `pra` pra `'todos'`.

Teste: `python3 test/ui_novidades.py`, depois de `./test/run.sh`.

## Gasto na mão, categorias e tetos

`web/gasto.js` e `web/gasto.css`, depois das parcelas (usa `window.VIO`). No servidor, a coleção `gastos` entrou em `COLS`.

- **Gasto na mão:** o + abre "Novo gasto": o valor no teclado do "Caiu dinheiro", depois o que foi, a categoria (escolhida pelo nome enquanto a pessoa digita), como pagou (dinheiro vivo, Pix ou cartão) e quando. Fica na coleção `gastos` (`{v, nome, cat, on, pago, hora, at}`), entra no cofre e vira movimentação no formato do banco (`manual: true`, `account_type: 'CASH'`, `transaction_id: 'man-<id>'`): teto de hoje, Dia Zero, gastos por categoria, a conversa e os troféus enxergam igual. A movimentação anotada abre com Editar e Apagar.
- **Não conta duas vezes:** `S.tx`, `S.txPrev` e `S.txHist` passaram a ser propriedades (`Object.defineProperty` no `gasto.js`): quem grava nelas grava a lista do banco, e quem lê recebe a lista com os gastos anotados na janela certa. Gasto pago no Pix ou no cartão some quando o banco mostra uma saída do mesmo valor, do dia anterior até 5 dias depois (Pix só em conta, cartão só em cartão), e a saída do banco fica com a categoria anotada (`GT_PAR`). Dinheiro vivo nunca casa com o banco.
- **Saldo contado:** o que foi anotado depois da contagem sai do saldo (`extSemBanco` embrulhado, `S.bank.gastoDesde`).
- **Categorias** (`GC`): Delivery, Alimentação, Mercado, Transporte, Casa e contas, Saúde, Compras, Lazer e assinaturas, Educação, Outros, e Cuidado pra quem usa o Meu cuidado. Os rótulos que já existiam continuam os mesmos. Cada uma diz se é essencial ou livre (transporte segue a regra antiga: ônibus é essencial, corrida não) e em qual teto antigo entra (`kind`).
- **Trocar a categoria:** a página da movimentação ganhou a linha "Categoria", que abre a lista. "Sempre que for <loja>" (ligado, menos em Pix pra pessoa) grava em `settings.catLoja` (pelo nome limpo da loja); desligado, só aquela saída, em `settings.catTx`. "Voltar pro que o app escolhia" apaga as duas. Os ganchos no `violeta.js` são três linhas: `CATX.cat` no começo do `txCat`, `CATX.auto` antes de Pix e Cartão (assinaturas, lojas, contas da casa e cursos que o app não separava) e `CATX.tipo` no `gastoTipo`. O `kind` global também respeita a escolha.
- **Tetos:** comida e transporte continuam em `settings.budgets` e fazem o ritmo do teto de hoje (agora dá pra mudar: Tetos do mês, ou tocar na categoria na página do teto). Delivery, compras, lazer, casa, saúde, educação e outros ficam em `settings.tetosCat` e só acompanham. "Gastos por categoria" agrupa pela categoria e mostra cada uma contra o seu teto.

Teste: `python3 test/ui_gasto.py`, depois de `./test/run.sh`.

## O Pix que paga a dívida

Fica em `web/pixdivida.js` e roda no aparelho. Compara quem recebeu o Pix com `d.recebe` ("Quem recebe o Pix", no formulário) ou, sem isso, com o nome da dívida. Nome inteiro igual: abate sozinho, avisa e deixa Desfazer. Só o primeiro nome, duas dívidas com a mesma pessoa, ou dívida mexida depois do Pix: pergunta, no Início e na página da dívida. O mesmo Pix nunca conta duas vezes (`payments[].tx`), e o que foi registrado na mão com o mesmo valor não entra de novo. Vai até 10 dias pra trás. A conversa recebe o resumo em `o_que_aconteceu`. Por enquanto só liga na conta principal (`PRA_TODOS`). Teste: `test/ui_pixdivida.py`.
