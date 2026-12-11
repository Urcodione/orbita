# Release 1.1.0 — 04/12/2026

Prévia jogável da exploração 2D nos quatro ambientes de Prisma: bosque, geleira, forja vulcânica e plataforma no mar de nuvens. Fundos pintados separados, nave fixa, humanoide direcional, mangueira no trajeto visitado, névoa por área revelada e clima em camada sobre o terreno.

Implementação isolada em prisma-scene.js; expedition-scene.js delega apenas quando trainingPrisma está ativo. Nenhum novo formato de save: mangueira e névoa reconstruídas a partir dos dados existentes. Retorno automático segue a rota conhecida, sem cortar paredes. O renderer para quando não há movimento ou tempestade.

Assets gerados com image_gen integrado. Fundos e masters em assets/prisma-* e assets/src/prisma, com prompts e script de conversão para WebP. Personagem em atlas PNG transparente 2x2.

Validação: release-1.1.0-unit.log (110testes), release-1.1.0-prisma.log (tutorial4regiões320/360 e reload), release-1.1.0-isometric.log (exploração foraPrisma), release-1.1.0-mobile.log (15fluxos), release-1.1.0-build.log e release-1.1.0-android.log (pacote/primeiraabertura).

Capturas: campaign-artifacts/tutorial-region-{0,1,2,3}-{320,360}.png.

Escopo futuro: aprimorar alcance da mangueira, reabrir áreas e revisitar locais ainda não implementado. Nenhum teste em aparelho Android físico nesta rodada; APK entregue para validação do usuário.
