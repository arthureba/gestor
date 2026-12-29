# O app no motor do iOS 15

O Safari do iOS 15.4 a 15.6 e o WebKit 2.36 do Linux saíram do mesmo código. Aqui, os testes de tela do app (os `test/ui_*.py`) rodam dentro dele, sem mudar nada nos testes: a pasta `playwright/` finge ser o Playwright e conversa com o WebKit antigo.

Foi assim que apareceu, em 29/12/2026, por que o app abria preto em todo iPhone abaixo do iOS 17.4.

## Instalar (Ubuntu 24.04)

O WebKit 2.36 mora na versão 22.04 do Ubuntu. Isto põe só ele, sem trocar o resto do sistema:

```
cat > /etc/apt/sources.list.d/jammy-webkit.sources <<FIM
Types: deb
URIs: http://archive.ubuntu.com/ubuntu/
Suites: jammy
Components: main universe
Signed-By: /usr/share/keyrings/ubuntu-archive-keyring.gpg
FIM
printf 'Package: *\nPin: release n=jammy\nPin-Priority: 50\n' > /etc/apt/preferences.d/jammy-webkit
apt-get update
apt-get install -y --no-install-recommends libwebkit2gtk-4.0-37=2.36.0-2ubuntu1 libjavascriptcoregtk-4.0-18=2.36.0-2ubuntu1 webkit2gtk-driver=2.36.0-2ubuntu1 gstreamer1.0-plugins-base gstreamer1.0-plugins-good gstreamer1.0-libav dbus-x11 xvfb
```

## Usar

```
./test/run.sh
PYTHONPATH=test/ios15 python3 test/ui.py
```

- O aparelho de mentira diz que é um iPhone com iOS 15.8.8, e a página perde o que o Safari dele não tem (notificação, WebCodecs, `overflow:clip`, `@container` e outros).
- `TESTE_PUSH=1` deixa o teste que fala de notificação seguir até o fim: o motor continua sendo o antigo, mas a página acha que recebe aviso.
- `ANOTA=<arquivo>` olha a página a cada foto e a cada pausa do teste e escreve ali o que costuma quebrar nesse motor: grade esticada por cima do bloco de baixo, peça que ficou sem tamanho e página mais larga que a tela.

## O que ele não faz

- Não é um iPhone: não tem Face ID, Touch ID, teclado do iPhone, área segura, microfone nem placa de som. A chave de acesso é de mentira.
- "Movimento reduzido" (`emulate_media`) só liga no que o app pergunta pelo `matchMedia`; a parte do CSS não muda.
- O dedo é de mentira: arrasta o que o app escuta, mas não rola a página.
