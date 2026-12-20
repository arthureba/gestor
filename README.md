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

Os vídeos ficam em `public/monstros/<bicho>/`: `parado`, `apanhando`, `critico` e `derrotado`, cada um em `.mov` (HEVC com transparência, pro iPhone e o Safari) e `.webm` (VP9 com transparência, pros outros navegadores), mais `parado.webp` como imagem parada. Por enquanto só o Bocão (cartão) tem vídeo; os outros aparecem como silhueta.

## Troféus 3D

Os troféus da aba Conquistas usam os renders 3D de `public/trofeus/`: `bronze.webp`, `prata.webp`, `ouro.webp` e `especial.webp` (o verde, que é a platina) como ícones, e `ouro/` e `especial/` com 48 quadros do giro (7,5° cada). Quando a pessoa ganha um troféu de ouro ou de platina, a comemoração entra sozinha em tela cheia, como um vídeo: o troféu chega girando, pousa e mostra o nome. Não tem nada pra arrastar ou tocar. Bronze e prata continuam com o aviso pequeno, já com o ícone 3D.
