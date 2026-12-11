# Cartografia v2 — implementação e revisão

Segunda passagem de sistemas, galáxia e dobra a partir da imagem aprovada
`../../exemplos/conceitos-2026-11-16/orbita-sistema-estelar.png`.

## Resultado

- Sistemas: planetas com escala e profundidade distintas, primeiro plano amplo, órbitas finas e luz central localizada. A névoa procedural foi reduzida para preservar o relevo pintado dos dez biomas.
- Entreposto: sprite próprio de bronze e cobre, terraços, janelas âmbar e estandarte.
- Olho de Íris: estrutura antiga com oito núcleos e abertura violeta; tamanho ampliado no mapa e retrato no painel da campanha.
- Galáxia: disco espiral de alta resolução, estrelas de sistemas e entreposto local.
- Dobra: nebulosa, buraco negro e fenda dimensional com pinturas independentes.
- O cartão contextual ocupa apenas seu canto no desktop. Desenho, botões e legendas compartilham a geometria, com exclusão do cartão e alvos mínimos de 44 px. As legendas são medidas no DOM, incluindo padding, transformação do texto, espaçamento e quebra de linha.
- Regras, ações de viagem, custos, descoberta e salvamentos foram preservados. O build offline incorpora as seis novas pinturas.

## Fontes

Masters e prompts completos em `assets/src/cartography-v2/`, produzidos com ImageGen integrado.
`qa/prepare-cartography-art.py` converte os PNGs para WebP preservando transparência;
`build.py` incorpora esses assets ao HTML.

## Validação concluída

- `node --test *.test.cjs`: 104 testes passaram.
- `qa/universe-browser-test.cjs`: 11 verificações passaram, incluindo viagens, proteção, fabricação, salvamento e migração.
- `qa/cartography-review.cjs`: 29 verificações, 32 capturas, 10 biomas e 91 legendas verificadas nos seus limites reais. Viewports 320×568, 390×844 e 1440×900. Inspecionar mapas e portal não consome recursos. Nenhum destino desconhecido revela planetas.
- Zero erros de execução no navegador.
- Inspeção visual: sistema, galáxia, dobra, portal, mundos cristalinos/corrosivos e layouts de celular. Corrigidos o portal pequeno e o rótulo Porto Boreal que quebrava além de sua moldura.

Resultados em `qa/cartography-artifacts/review.json`, `qa/cartography-artifacts/unit-tests.log` e `qa/universe-artifacts/report.json`.

## Reproduzir

No diretório `orbit-explorer`:

```sh
python3 build.py
node --test *.test.cjs
node --require ./qa/browser-runtime.cjs qa/universe-browser-test.cjs
node qa/cartography-review.cjs
```
