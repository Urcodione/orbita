# ÓRBITA — Fronteiras desconhecidas

**Explore mundos alienígenas, prepare sua nave e encontre o caminho de volta.**

Um jogo de exploração espacial em português, com arte ilustrada, expedições 2D, gestão de recursos e uma campanha entre sistemas e galáxias. Jogável offline no Android e no navegador. Projeto em desenvolvimento: teste, conte o que funcionou e ajude a decidir os próximos passos.

**[Baixar APK 1.2.1](https://github.com/Urcodione/orbita/releases/download/v1.2.1/orbita-1.2.1.apk)** · [Notas da versão](https://github.com/Urcodione/orbita/releases/tag/v1.2.1) · [Reportar um problema](https://github.com/Urcodione/orbita/issues/new/choose) · [Fazer um fork](https://github.com/Urcodione/orbita/fork)

<p align="center">
  <img src="docs/images/planeta.png" width="190" alt="Tela de exploração orbital do planeta Auralis">
  <img src="docs/images/sistema.png" width="190" alt="Mapa de Porto Boreal com planetas, entreposto e Olho de Íris">
  <img src="docs/images/nave.png" width="190" alt="Nave de exploração com casco claro, detalhes dourados e cabine azul">
</p>

## Uma saída, muitas escolhas

Analise um planeta, escolha onde pousar e entre em campo com um humanoide conectado à nave por um umbilical. Revele o terreno, colete materiais e decida quando retornar: a carga só fica segura depois da extração.

<p align="center">
  <img src="docs/images/exploracao.png" width="390" alt="Cenário florestal 2D com explorador, umbilical, nave pousada e depósitos no solo">
</p>

*Capturas do jogo e do cenário renderizado; a imagem de campo mostra o terreno revelado para apresentar a arte.*

- **10 biomas:** florestas, gelo, desertos, oceanos, cristais, ambientes vulcânicos, magma, gás, toxicidade e mundos errantes.
- **Uma frota para descobrir:** 10 modelos de nave, equipamentos, oficina e melhorias que abrem novas possibilidades de viagem.
- **16 espécies únicas:** fauna e flora com ferramentas de captura, pesquisa e runas de xenobiologia.
- **Civilizações e entrepostos:** comércio, serviços, reputação e atividades próprias.
- **Viveiro e cartografia:** estude registros vivos e mudas por traços permanentes, ou gaste dados e Lumes para revelar o terreno de um local antes de descer.
- **O Coro do Limiar:** uma campanha de descobertas, tecnologias antigas e travessias entre galáxias.
- **Progresso local:** salvamento no aparelho ou navegador, com importação e exportação pelo menu.

## Jogue no celular

1. Abra a [release 1.2.1](https://github.com/Urcodione/orbita/releases/tag/v1.2.1) no celular e baixe **orbita-1.2.1.apk** em **Assets**.
2. Abra o arquivo e permita a instalação por esse navegador ou gerenciador de arquivos, caso o Android solicite.
3. Inicie a jornada e siga o tutorial dos quatro ambientes de Prisma.

**Android 8.0 ou superior · tela em pé · offline · português.** Esta é uma versão de testes distribuída diretamente pelo GitHub, fora da Play Store. A 1.2.1 pode atualizar a 1.2.0 com a mesma assinatura. Exporte sua partida antes de desinstalar uma versão existente.

O **umbilical não tem comprimento máximo**: nenhuma coleta fica inalcançável por causa do cabo. Em vez disso ele tem **folga** — setores a partir do pouso que o explorador cobre sem tensão. Além da folga, cada setor custa +1 de energia, e módulos de sobrevivência aumentam a folga. A expansão das revisitas fica para versões futuras.

## Execute no navegador

Clone o projeto e abra `orbit-explorer/index.html` no navegador. O arquivo já inclui o jogo e suas imagens. Se preferir um servidor local:

```bash
git clone https://github.com/Urcodione/orbita.git
cd orbita/orbit-explorer
python3 -m http.server 8765
```

Abra **http://localhost:8765**. Toque em setores vizinhos ou use **WASD/setas** para se mover durante a exploração. Consulte o [guia do jogo](orbit-explorer/LEIA-ME.md) para equipamentos, viagens e coleta.

## Ajude a construir Órbita

Feedback de quem joga é especialmente útil agora: fluidez em celulares, clareza do tutorial, leitura dos cenários, encaixe dos botões e equilíbrio das expedições.

- **Encontrou um bug?** [Abra uma issue](https://github.com/Urcodione/orbita/issues/new/choose) com versão do jogo, aparelho, sistema, passos para reproduzir e resultado esperado. Capturas ou vídeos ajudam.
- **Tem uma ideia?** Explique qual experiência você quer melhorar e como a mudança ajudaria quem joga.
- **Quer contribuir com código?** Faça um fork, crie uma branch e envie um pull request com o problema, a solução e os testes realizados. Para mudanças grandes, abra uma issue primeiro.

Leia [CONTRIBUTING.md](CONTRIBUTING.md). Issues e pull requests em português ou inglês são bem-vindos. Se quiser acompanhar a evolução, deixe uma estrela no repositório.

## Desenvolvimento

O jogo usa **JavaScript, HTML/CSS e Canvas 2D**, com um empacotador em Python e um aplicativo Android que carrega o conteúdo offline.

```bash
cd orbit-explorer
python3 build.py       # recria index.html a partir dos fontes e assets
node --test *.test.cjs # testes de lógica, em um shell com expansão de curingas
```

Para testes de interface, instale as dependências de `orbit-explorer/qa` com `npm ci` e o Chromium com `npx playwright install chromium` nessa pasta. Os scripts de navegador ficam em `qa/`; alguns exigem o servidor local na porta 8765. O preload `qa/browser-runtime.cjs` seleciona o Chromium instalado. Instruções de empacotamento e assinatura estão em [Android](orbit-explorer/android/LEIA-ME.md).

| Caminho | Conteúdo |
| --- | --- |
| `orbit-explorer/engine.js` | Estado, ações e regras principais |
| `orbit-explorer/ui.js` | Interface e navegação |
| `orbit-explorer/prisma-scene.js` | Cenários 2D, explorador, névoa e umbilical |
| `orbit-explorer/assets/` | Artes usadas pelo jogo e seus arquivos de origem |
| `orbit-explorer/qa/` | Testes de interface e ferramentas de preparação |
| `orbit-explorer/android/` | Aplicativo e scripts de build Android |

## Licenças

- **Código e documentação: [MIT](LICENSE).** Você pode fazer forks, modificar, distribuir e usar comercialmente, preservando o aviso de autoria e a licença.
- **Artes: [CC BY 4.0](ART-LICENSE.md).** Você pode reutilizar, adaptar e distribuir, inclusive comercialmente, dando crédito, vinculando a licença e indicando alterações.

As duas licenças continuam valendo separadamente no HTML e no APK que combinam código e arte. Componentes de terceiros conservam suas próprias licenças. Veja os [créditos, escopo e origem das artes](ART-LICENSE.md) e o [texto integral da CC BY 4.0](LICENSE-ART).
