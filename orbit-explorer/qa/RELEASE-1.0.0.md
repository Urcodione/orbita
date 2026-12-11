# Conferência da versão 1.0.0

Build Android 22, Android 8.0+, orientação retrato, jogo offline.

Tema de diorama conferido nas telas de sistema, galáxia, dobra, nave, interior, oficina, menu, catálogo, expedição e entreposto. Capturas e verificações de execução em 1440, 390 e 320 pixels em qa/diorama-artifacts e qa/cartography-artifacts.

Corrigida a sincronização imediata dos alvos clicáveis do mapa após recriar seus controles: fitStage prepara a navegação antes do próximo quadro da animação. Isso evita que o Olho de Íris conserve temporariamente a posição CSS anterior, sobreposta ao cartão do planeta.

Validação: suíte geral 104/104; teste de layout da navegação aprovado após a correção; revisão diorama aprovada. Resultado detalhado da cartografia em cartography-artifacts/review.json e release-1.0.0-cartography.log.

APK: android/dist/orbita-1.0.0.apk. Conteúdo offline e hash conferidos; assinatura v2/v3 validada. Nenhuma partida ou arquivo de QA empacotado. Não foi feita instalação em aparelho Android físico nesta rodada.

A chave anterior não estava disponível; o APK usa nova chave local de teste. Exporte a partida antes de desinstalar uma versão anterior. Preserve android/.private/orbita-test.jks para builds seguintes.
`nCartografia final: APROVADA — sistema/galáxia/dobra em três larguras, painel do portal, dez biomas em desktop e celular, alvos clicáveis, legendas e recursos preservados.
