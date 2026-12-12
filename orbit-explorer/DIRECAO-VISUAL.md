# Órbita — dioramas, cobre e luz âmbar

Direção aprovada em 16/11/2026 a partir das duas imagens de exploração e sistema estelar em `../../exemplos/conceitos-2026-11-16/`. A referência inicial combina câmera isométrica, materiais foscos, miniaturas detalhadas, sombras verde-escuras e luz quente.

## Linguagem comum

- Fundo verde-carvão, painéis verde-escuros, bordas finas de bronze, letras marfim e ações em âmbar. Violeta continua identificando os sinais vivos e a tecnologia do Coro; cores de risco, bioma e raridade mantêm seu significado.
- Planetas com relevo pintado, rocha esculpida, costas, nuvens e florestas; iluminação lateral e órbitas elípticas constroem a profundidade do mapa. Os alvos acessíveis acompanham as posições desenhadas.
- Terreno de expedição projetado em isometria. Texturas contínuas, objetos separados, névoa e explorador são desenhados conforme o estado real dos setores. Cliques e botões acessíveis usam a mesma projeção da imagem.
- Cerâmica marfim, vidro turquesa e cobre continuam identificando a Andorinha e a frota. Interior, módulos, runas e pintura mantêm seus encaixes e funções.
- Ambientes internos apresentam máquinas, caixas, instrumentos e terrários com luz âmbar e volume de miniatura. A introdução e o desfecho usam a mesma família de materiais.
- Computadores aproveitam a tela ampla com HUD superior, ações contextuais e abas na base. Celulares mantêm controles de toque, painéis paginados e tela fixa sem rolagem.

## Fontes e integração

`art-direction.css` é a camada final do tema. Os renderizadores continuam em `scene.js`, `illustrated-scenes.js` e `expedition-scene.js`. As regras e os salvamentos não dependem do tema.

Os PNGs gerados ficam em `assets/src/diorama/`, junto dos prompts e da origem. `qa/prepare-diorama-art.py` prepara WebP e recortes dos atlas; requer Pillow, como os outros preparadores do projeto. `python3 build.py` incorpora tudo em `index.html`, sem dependências de rede em execução. Os assets anteriores são preservados como fontes e para compatibilidade dos renderizadores.

### Cartografia — segunda passagem

A referência direta dos mapas é `orbita-sistema-estelar.png`: mundos de primeiro plano grandes, corpos distantes menores, sol âmbar e um entreposto de cobre com terraços, janelas iluminadas e estandarte. O Olho de Íris tem uma estrutura antiga espessa, oito núcleos e abertura violeta. A galáxia usa um disco espiral amplo; nebulosa, buraco negro e fenda têm pinturas independentes na Dobra.

Os seis masters e prompts desta passagem ficam em `assets/src/cartography-v2/`. `qa/prepare-cartography-art.py` converte para WebP preservando a transparência. Os objetos continuam sendo compostos individualmente sobre o mapa dinâmico; nenhuma tela conceitual é usada como mapa estático. O cartão contextual reserva apenas seu próprio canto no computador e as ações continuam explícitas antes de uma viagem.

## Critérios de manutenção

### Exploração 2D global — 2026-12-06

Todos os planetas usam cenário fixo e explorador humanoide ligado à nave. Os quatro cenários de Prisma permanecem; os seis demais biomas usam `worlds-2d-atlas.webp`. Névoa, clima, obstáculos e depósitos são compostos na mesma projeção das áreas de toque. As naves pousadas respeitam o modelo ativo da frota e têm altura visual de 1,95 vezes a célula do explorador.

Os 16 espécimes únicos usam sua arte individual com raízes/pés ancorados à célula. A distribuição existente é preservada: quando não há bioma nativo disponível na galáxia, o exemplar recebe um refúgio de solo nativo, sem tornar a coleção inacessível. Recursos usam rochas/cristais pintados com contato no solo. A auditoria `qa/worlds-2d-review.cjs` cobre os 10 biomas, 16 únicos e 10 modelos de nave.

- Novos cenários devem manter materiais táteis, exposição controlada e luz quente pontual. A variedade de ambientes vem do bioma e da história.
- A arte nunca deve mostrar como coletado, acessível ou conhecido algo que as regras ainda não revelaram.
- Mudanças de escala devem manter a coincidência entre desenhos, foco de teclado e áreas de toque.
- Respeitar movimento reduzido; cachear as camadas estáticas e carregar imagens sob demanda.
- Revalidar telas pequenas, projeção, retorno à nave, catálogo, fabricação, comparação e instalação de módulos após mudanças de layout.

Os testes de projeção estão em `field-isometric.test.cjs` e `navigation-layout.test.cjs`. Os fluxos reais continuam cobertos pelas suítes em `qa/`. `node --require ./qa/browser-runtime.cjs qa/navigation-browser-test.cjs` permite usar Chromium já instalado ou `CHROME_BIN` quando o caminho legado do Chrome não existe.
