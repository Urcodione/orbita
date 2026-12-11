# Conferência de orientação e tema — 2026-11-18

Android: manifesto 1.0.0 (22), screenOrientation=portrait. Verificação estática, sem aparelho físico.

Revisão executada em navegador: sistema, galáxia, dobra, nave e exploração em 390x844, 320x568 e 844x390. Tema final com fundo rgb(7,18,15) e tipografia Georgia presente nas 15 combinações; nenhum erro JavaScript e nenhum transbordamento horizontal.

Em retrato: nenhum destino do mapa coberto nas larguras verificadas.

Inconsistência confirmada em paisagem 844x390: cartão de contexto ocupa a área do mapa e cobre centros de destinos nos três níveis. Captura: orientation-artifacts/system-844.png. O teste de orientação anterior verificava somente a introdução; foi ampliado para as telas reais. O problema continua aberto; não houve alteração de produção ou regeneração do APK nesta conferência.

Exploração: teste com animações habilitadas passou para alinhamento dos controles isométricos, movimento real, consumo de energia e rejeição de cliques fora das casas. Isso não comprova por si só a qualidade visual de todas as direções e partículas do rover.

Evidências: orientation-artifacts/review.json, check-orientation.log e check-isometric.log. Revisão anterior de lançamento cobre 10 biomas e telas adicionais (diorama-artifacts/review.json e cartography-artifacts/review.json).
