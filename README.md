# Gestor

App de dinheiro que funciona como site instalado na Tela de Início do iPhone, com notificação.

- **Servidor:** um Worker da Cloudflare (`src/worker.js`) com Durable Objects. Cada pessoa tem o próprio espaço de dados; ninguém lê o de ninguém pelo app.
- **Banco:** só leitura, pela Pluggy (Meu Pluggy › Acesso à API). Os códigos ficam no espaço de cada pessoa e nunca voltam pro app.
- **Notificações:** Web Push (iPhone 16.4+ com o app instalado). A rotina olha o banco de 2 em 2 horas, das 8h36 às 20h36 de São Paulo.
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
```

## Atualizar o app

`public/index.html` é gerado a partir do app original, sem nenhum dado pessoal: banco trocado pela Pluggy, conversa escondida e as telas novas do site (`web/patch.js`) ligadas.

## Arena

Cada dívida vira um monstro na aba Dívidas (`web/patch.js`, parte "arena"). O tipo da dívida escolhe o bicho, os juros decidem a fúria e o que falta pagar, dividido pela renda do perfil, decide o tamanho. Pagamento é golpe; quitou, ele cai.

Os monstros são imagens paradas (WebP com transparência, 768×768) em `public/monstros/<família>/<tamanho>.webp`. Família pelo tipo da dívida: `fogo` (cartão, cheque especial), `lama` (empréstimo, consignado, financiamento), `ogro` (carnê, imposto, dívida com alguém), `sujeira` (conta atrasada, outra). Tamanho pela forma: `no` (Bichinho e Submonstro), `no-duplo` (Monstro), `bololo` (Monstrão), `no-cego` (Bicho de sete cabeças).

## Troféus 3D

Os troféus da aba Conquistas usam os renders 3D de `public/trofeus/`: `bronze.webp`, `prata.webp`, `ouro.webp` e `especial.webp` (o verde, que é a platina) como ícones, e `ouro/` e `especial/` com 48 quadros do giro (7,5° cada). Quando a pessoa ganha um troféu de ouro ou de platina, a comemoração entra sozinha em tela cheia, como um vídeo: o troféu chega girando, pousa e mostra o nome. Não tem nada pra arrastar ou tocar. Bronze e prata continuam com o aviso pequeno, já com o ícone 3D.

## Cofre

Com o cofre ligado (Menu › Cofre; por enquanto só a dona vê, pra testar), os dados saem do aparelho trancados. O que tranca é uma chave de dados aleatória (AES-256-GCM), e essa chave fica guardada de dois jeitos: embrulhada pela passkey do aparelho (WebAuthn com a extensão PRF, que entrega 32 bytes fixos da passkey depois do Face ID) e embrulhada pelo código de recuperação que a pessoa anota. O servidor guarda só os embrulhos e os documentos cifrados (`{"$c":1,"iv","ct"}`, com o lugar do documento junto como dado autenticado), e recusa documento aberto enquanto o cofre estiver ligado. No aparelho, a chave fica no IndexedDB sem poder ser exportada, e o cache local também vai cifrado.

Ligar e desligar trocam todos os documentos de uma vez (`/api/vault/on` e `/api/vault/off`), só se a lista de documentos for a mesma que está no servidor. Depois de ligar, o app relê tudo, abre com a chave nova e compara com o que mandou; se não bater, desfaz sozinho.

Ficam de fora, por enquanto: a conexão com o banco (o servidor precisa dela pra mandar os avisos) e as fotos dos sonhos. Pros avisos, o servidor recebe só o tom, os tetos e as palavras do "gasto em cuidado" embaralhadas com sha-256 (`/api/pushcfg`).

Testes: `node test/api_cofre.mjs` (servidor) e `python3 test/ui_cofre.py` (no navegador, com uma passkey de mentira), os dois depois de `./test/run.sh`.

## Conversa com o gestor
A aba do gestor usa o Claude (modelo `claude-haiku-5-5`) pela API da Anthropic. O cérebro do gestor fica em `src/ai.js` (`CEREBRO`). As ferramentas (ler a situação, salvar nota, pôr na agenda) rodam no aparelho da pessoa, então o cofre continua valendo.
Pra ligar: crie a chave em platform.claude.com e cadastre na Cloudflare como segredo `ANTHROPIC_API_KEY` (Workers › gestor › Settings › Variables and Secrets). Sem a chave, o app responde que o gestor ainda está sendo ligado.

## Visual Violeta (Desatou)

O visual novo é uma camada por cima do app: `web/violeta.css` (cores, superfícies, componentes, páginas e primeiro acesso) e `web/violeta.js` (telas, páginas e movimento). O build injeta os dois por último, depois de `patch.js` e `onboard.js`; o `web/motion.js` antigo saiu do build, porque o movimento novo mora no `violeta.js` (inclusive o `GWhap`, a vibração do troféu e o puxar pra atualizar). Dados, regras, banco, cofre e servidor não mudaram.

- Cores: fundo `#09090D`, superfícies `#18171E`, texto branco e `#B2ADBD`, lilás `#CEB7FF` com texto escuro nos botões principais, menta pra entradas e confirmações, coral pra alertas e atrasos. O amarelo antigo saiu (inclusive da paleta dos sonhos e dos perfis). Estado aparece em texto, não só na cor ("Vence hoje", "Atrasada", "Venceu há 3 dias").
- Vidro só no cartão do saldo, na barra de abas, no rótulo do sonho e no aviso rápido (toast).
- Ícones: os 55 da Desatou, desenhados por código (`VI(nome, tamanho)`), mais `minus`, `download` e `info` no mesmo traço.
- Marca: `public/marca/` (o "d" 3D, a marca horizontal e a vertical, o troféu e o letreiro em vetor).
- Abas: Início, Agenda e Dívidas com o + ao lado. A Conversa abre pela esfera colorida.
- Páginas: tudo o que era folha de baixo virou página inteira, com voltar, título no meio e botão principal embaixo. Abrir uma página por cima de outra empilha; voltar (botão, Esc ou puxar da borda esquerda) desempilha. Uma página antiga sem título que se abre por cima da mesma página só atualiza no lugar, e tela de "Conferindo…" não fica no histórico.
- Movimento: toque afunda rápido (140 ms) e volta na mola; páginas entram em 460 ms na curva de navegação do iOS; abas trocam em 220 ms com a pílula deslizando; listas entram em cascata; números contam até o valor novo; barras enchem; o nó da arena sai pro lado enquanto o próximo entra; aviso sai arrastando pro lado. Com "Reduzir movimento" ligado, tudo vira troca simples; com "Reduzir transparência", o vidro vira cor sólida.
- Primeiro acesso: o fluxo é o mesmo; o `violeta.js` só redesenha cada passo depois do `obRender` (contador, esfera com o assunto, opções com ícone e marcação, tons na ordem Na lata, Firme e gentil, Calmo, Pistola).
- Entrar: o convite virou um bilhete ("Convite pessoal"); a chave de acesso usa o mesmo bilhete.

Testes, depois de `./test/run.sh`: `python3 test/ui.py`, `ui_entrada.py`, `ui_arena.py`, `ui_chat.py`, `ui_cofre.py`, `ui_trofeus.py`, `ui_movimento.py` (pílula, voltar puxando da borda, aviso saindo no deslize) e `ui_import.py <cópia.json>`. Pra ver as telas: `python3 test/fotos_violeta.py /tmp/x/d` (faz o primeiro acesso inteiro e fotografa as telas e páginas); `test/olhar.py` e `test/filme.py` reaproveitam a conta salva pra fotos rápidas e pra filmar uma transição quadro a quadro.

## Conquistas (Violeta)

A vitrine de troféus, o detalhe de cada meta e a comemoração moram em `web/conquistas.js` e `web/conquistas.css`, que o build injeta depois do `violeta.js` (que expõe as peças em `window.VIO`). Tudo é lido do motor que já existia (`CQD`, `cqEval`, níveis, pontos, datas e o que cada pessoa ganhou); nada mudou nos dados, nas regras nem no servidor.

- Troféus: os quatro "d" (platina, ouro, prata e bronze) em `public/marca/trofeus/`, grandes (`d-<metal>.webp`) e pequenos (`d-<metal>-p.webp`), sem filtro de cor. O ícone vetorial `trophy` (o "d" compacto) aparece na linha do perfil e no aviso de bronze e prata. As taças antigas saíram de todas as telas.
- Página: título e abas presos no topo; cartão com nível, total, pontos e quanto falta (o "d" do cartão abre o troféu mais recente, ou o do metal escolhido; sem troféu, mostra a primeira meta trancada).
- Coleção: os metais são filtros (tocar de novo desfaz), os três últimos (sem os privados), Ver todos, e "Quase lá" com a meta mais perto (mesmo critério do app).
- Metas: os grupos na ordem do app (o de gasto em cuidado só aparece pra quem configurou, com o aviso de que só a pessoa vê), etapas em bolinhas, barra só onde o percentual é de verdade, secretas sem nome nem regra. Voltar do detalhe devolve aba, categoria e rolagem.
- Extras: cartões holográficos ligados à preferência `cqHolo` (o brilho aparece nos cartões dos sonhos), molduras nos níveis 5, 9 e 13 (a atual vira o anel do avatar no Início e no perfil), selos "Em breve". Nada de resgate, sorteio ou mudança de saldo.
- Olhinho: esconde valores no texto, nas barras de dinheiro e nos rótulos de acessibilidade.
- Comemoração (ouro e platina): abertura, impacto com faíscas e brilho passando no metal, informação e nível enchendo; troféu privado comemora mais calmo; Esc e o X fecham; com "Reduzir movimento", tudo aparece sem pulo.

Testes: `python3 test/ui_trofeus.py` (servidor zerado) e `python3 test/ui_conquistas.py` (depois do `fotos_violeta.py`).
