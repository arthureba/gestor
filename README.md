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
