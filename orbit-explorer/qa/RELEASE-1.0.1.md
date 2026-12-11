# Revisão global e release 1.0.1 — 03/12/2026

Versão Android 1.0.1, build 23, orientação retrato. Revisão iniciada em 21/11 e concluída em 03/12.

Correções incluídas: nave de extração separada da sonda; rover terrestre na Forja e texto do tutorial coerente com cada clima; normalização da campanha ao sair de Prisma, mantendo o save estável após recarregar; mapas em paisagem no navegador com cartão lateral e alvos clicáveis livres. O Android permanece em pé.

Validação executada:
- 105/105 testes de lógica: global-2026-11-21-unit.log.
- 15/15 fluxos mobile, incluindo salvar/reabrir, coleta, extração, equipamento, oficina, viagem, dobra, resgate e foco: global-2026-11-21-mobile.log.
- Tutorial completo em 320 e 360 px, quatro regiões e reload: global-2026-11-21-prisma.log.
- Tema e telas principais em 320, 390 e 1440 px: global-2026-11-21-diorama.log.
- Cartografia, dez biomas, portal, alvos e recursos preservados: global-2026-11-21-cartography.log.
- Orientação: 30 combinações de telas/tamanhos, incluindo paisagem568x320,736x414,844x390 e retorno a retrato: release-1.0.1-orientation.log.
- Exploração com animações, alinhamento isométrico, movimento real e rejeição de cliques fora das casas: release-1.0.1-isometric.log.

Evidências visuais em diorama-artifacts, cartography-artifacts, campaign-artifacts e orientation-artifacts. Ícone de pintura ainda usa ilustração simples legada, compatível funcionalmente; não houve reformulação de todos os ícones nesta rodada.

Pacote de teste local, sem publicação. Não houve instalação em aparelho Android físico; o teste de primeira abertura utiliza o HTML extraído do APK em navegador isolado. Arte, jogo e save local funcionam offline. Build e teste do pacote registrados em release-1.0.1-build.log e release-1.0.1-android.log.

Build concluído e assinatura v2/v3 aprovada. Primeira abertura do conteúdo real do APK aprovada em duas larguras, incluindo introdução, início da jornada, save/reload e ausência de assets de rede.
