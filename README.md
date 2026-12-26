# Órbita — Fronteiras desconhecidas

**In English:** [Órbita — Unknown Frontiers](#orbita--unknown-frontiers-english) · **En español:** el juego incluye español (selector PT / ES / EN en la pantalla principal).


![Órbita 2.0. Um explorador e sua nave diante de um planeta com anéis](docs/images/social-preview.jpg)

**[Baixar para Android · 2.0.0](https://github.com/Urcodione/orbita/releases/download/v2.0.0/orbita-2.0.0.apk)** · [Notas da versão](https://github.com/Urcodione/orbita/releases/tag/v2.0.0) · [Reportar um problema](https://github.com/Urcodione/orbita/issues/new/choose) · [Fazer um fork](https://github.com/Urcodione/orbita/fork)

Você está a poucos passos da nave quando o scanner aponta um sinal no meio da mata. Dá para chegar lá. A dúvida é se ainda vai sobrar energia para voltar com a carga.

Órbita é um jogo de exploração espacial em português. Você pilota a nave, escolhe onde pousar e sai a pé, ligado a ela por um umbilical. A campanha começa em Prisma e atravessa oito galáxias. Funciona offline no Android e no navegador.

<p align="center">
  <img src="docs/images/planeta.png" width="30%" alt="Auralis vista da órbita, com a próxima missão no topo">
  <img src="docs/images/exploracao.png" width="30%" alt="Explorador em campo no Bosque luminoso">
  <img src="docs/images/nave.png" width="30%" alt="Vista externa da nave de exploração">
</p>

## O que mudou na 2.0

Toque em uma galáxia para abri-la e em uma estrela para ver seus planetas. Uma rota de dobra mostra o fenômeno que você viu na miniatura. Para descobrir o que há do outro lado, você precisa fazer o salto.

O jogo lembra de onde você veio ao abrir uma receita pela missão. Se faltar uma peça, dá para consultar o componente, voltar à receita e retomar a missão. A indicação do próximo passo também muda quando você encontra o sinal que procurava.

<p align="center">
  <img src="docs/images/sistema.png" width="30%" alt="Sistema de Porto Boreal com planetas e entreposto">
  <img src="docs/images/galaxia.png" width="30%" alt="Sistemas do Véu de Íris e estrelas ainda sem leitura">
  <img src="docs/images/nebulosa.png" width="30%" alt="Prévia de uma rota de dobra pela nebulosa verde">
</p>

As seis imagens são capturas do jogo. A ilustração de capa foi feita para esta versão.

## Jogar

**Android 8 ou superior** · Use o celular em pé. Baixe o [APK na página da versão](https://github.com/Urcodione/orbita/releases/tag/v2.0.0) e abra o arquivo. O jogo é distribuído pelo GitHub, fora da Play Store. Se já joga, exporte a partida em **Menu → Partida segura** antes de atualizar. Instale sobre a versão anterior para manter os dados locais.

**Navegador** · [Baixe o projeto](https://github.com/Urcodione/orbita/archive/refs/tags/v2.0.0.zip), extraia o ZIP e abra `orbit-explorer/index.html`. Se preferir, use um servidor local.

```bash
git clone --depth 1 https://github.com/Urcodione/orbita.git
cd orbita/orbit-explorer
python3 -m http.server 8765 --bind 127.0.0.1
```

Abra [o jogo local](http://127.0.0.1:8765/). No campo, toque em um setor vizinho ou use WASD ou as setas. O cabo alcança todo o terreno. Passar da folga custa energia extra por setor. A carga só fica segura quando você volta e faz a extração.

O progresso fica no aparelho ou no navegador. Use a exportação e a importação para trocar de dispositivo. O [guia do jogo](orbit-explorer/LEIA-ME.md) explica as viagens, a oficina e a exploração.

## Como o projeto foi feito

A ideia original é minha. Usei IA para desenvolver o jogo, criar as ilustrações e testar a campanha. Agora quero ver como outras pessoas jogam. Onde você ficou sem saber o que fazer? Em que momento faltou energia ou sobrou recurso demais? Se puder contar o que aconteceu, [abra uma issue](https://github.com/Urcodione/orbita/issues/new/choose). Para travamentos, inclua o modelo do aparelho, a versão do jogo e o caminho até a tela.

## Trabalhar no código

Veja [como contribuir](CONTRIBUTING.md). O jogo usa JavaScript, HTML, CSS e Canvas 2D. O aplicativo Android carrega o mesmo jogo offline. Edite os fontes em `orbit-explorer`. O arquivo `index.html` é gerado.

```bash
# A partir da raiz do repositório
cd orbit-explorer
python3 build.py
node --test *.test.cjs

# Testes da interface em Chromium
cd qa
npm ci
npx playwright install chromium
node back-2.cjs
node chart-hf.cjs
```

O motor está em [engine.js](orbit-explorer/engine.js), a navegação em [ui.js](orbit-explorer/ui.js) e os cenários em [prisma-scene.js](orbit-explorer/prisma-scene.js). Para gerar uma APK com sua própria assinatura, consulte o [guia Android](orbit-explorer/android/LEIA-ME.md).

## Licenças

O [código e a documentação usam MIT](LICENSE). As [artes usam CC BY 4.0](ART-LICENSE.md). Ao reutilizar imagens, dê crédito, inclua o [link da licença](https://creativecommons.org/licenses/by/4.0/) e indique as alterações. Materiais de terceiros mantêm seus próprios avisos.

---

## Órbita — Unknown Frontiers (English)

You are a few steps from your ship when the scanner points to a signal in the middle of the forest. You can reach it. The question is whether enough energy will remain to bring the cargo back.

Órbita is a space-exploration game, now playable in **Portuguese, Spanish and English** — switch anytime with the PT / ES / EN selector on the main screen, or in the options. You pilot a modular ship, choose where to land, and step out on foot, tethered to the ship by an umbilical. Cargo is only safe once you extract it, so every expedition is a decision about when to turn back.

The campaign, **The Choir of the Threshold**, starts on Prisma and crosses eight galaxies: eight discoveries, eight modules, and a signal from the lost ark *Aurora* that arrived before it was sent. Along the way there are ten biomes with living weather, ten ships to find and fly, alien species to study, outposts to trade with, three peoples to earn the trust of, and a single continuous zoom map from universe to planet surface — discovery is never given away: unscanned systems hide their worlds, and future galaxies are nameless silhouettes until you jump.

**Play:** Android 8+ (portrait, offline, distributed via GitHub Releases — see the download link at the top) or in the browser by opening `orbit-explorer/index.html` from a clone/ZIP, or serving it locally:

```bash
git clone --depth 1 https://github.com/Urcodione/orbita.git
cd orbita/orbit-explorer
python3 -m http.server 8765 --bind 127.0.0.1
```

No account, no network, no ads: saves stay on your device and can be exported/imported from the menu. Built with plain JavaScript, Canvas 2D and a Python packager. Contributions, playtest reports and translation fixes are welcome — open an issue or a pull request. Code and docs are MIT; artwork is CC BY 4.0 (see the license notes in the Portuguese section above).
