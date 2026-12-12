# Divulgação do ÓRBITA — checklist

O repositório tem ~913 MB, sem descrição, tópicos ou homepage no GitHub, e 0 estrelas.
Quem chega não entende em 10 segundos o que é o jogo nem onde baixar. Este checklist
resolve a vitrine; o peso é resolvido por `scripts/emagrecer-repo.sh`.

## No GitHub (Settings / engrenagem da página do repo)

- **Description:** `Exploração espacial em português: desça a mundos desconhecidos ligado à nave por um umbilical, colete, e decida quando voltar. Android e navegador, offline.`
- **Website:** link da Release mais recente (ou da versão web, se publicar o `index.html`).
- **Topics:** `game`, `space-exploration`, `roguelite`, `javascript`, `canvas`, `android`, `offline`, `portuguese`, `indie-game`
- **Social preview** (Settings → Social preview): uma imagem 1280×640 com o explorador e o umbilical — é o que aparece ao compartilhar o link.

## Release

- APK só nos Releases (o README já aponta para lá); não versionar `.apk` no git.
- Notas da release em português, com: o que mudou, tamanho, Android mínimo, e o convite de playtest abaixo.
- Antes de publicar: `python3 build.py` num clone completo e conferir o `index.html` regenerado.

## Convite de playtest (copiar e colar)

> Estou terminando o ÓRBITA, um jogo de exploração espacial em português (Android/navegador, offline).
> Preciso de 5 pessoas para jogar o capítulo 1 sem ajuda e me dizer: quanto tempo levou,
> onde travou e onde entediou. Sem compromisso de terminar a campanha.
> Download: https://github.com/Urcodione/orbita/releases

## Decisões que são do autor

1. **Reescrever o histórico** para remover promo/APK de todos os commits antigos?
   Ganho: clone cai de ~913 MB para a casa das dezenas de MB. Custo: hashes mudam,
   force-push, clones existentes precisam reclonar. Comandos prontos em
   `scripts/emagrecer-repo.sh --historico`.
2. **Licença:** hoje código MIT + arte CC BY 4.0 — qualquer pessoa pode reusar
   comercialmente com atribuição. Se a ideia é vender o jogo um dia, decidir antes
   de divulgar; depois de divulgado, trocar a licença não revoga cópias já obtidas.
3. **Arte do ícone de exploração** ainda desenha um rover; trocar pelo explorador
   de traje com umbilical antes das capturas de divulgação.
