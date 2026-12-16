# Órbita — plano de finalização

Decisões de desenho fechadas em 11/12/2026, a partir da revisão de ideia, comércio, missões e coerência.
Este documento é a referência para quem (humano ou agente) continuar o jogo: não reabrir sem motivo novo.

## Cânone

1. **Protagonista é o explorador humanoide de traje**, ligado à nave pelo umbilical. Na água, traje
   submersível; em gigante gasoso, sonda guiada pelo mesmo cabo. O rover foi aposentado porque não tinha
   movimento; restam apenas identificadores internos (`roverDirection`, ícone `rover`) e a cena legada.
   Pendência visual: o ícone de exploração ainda desenha um rover — trocar a arte do atlas de controles.
2. **Umbilical tem folga, não comprimento máximo.** Nenhuma coleta única pode ficar inalcançável por
   causa do cabo. Folga inicial de 6 setores a partir do pouso; além dela, cada setor custa +1 de
   energia (tensão). Módulos de sobrevivência aumentam a folga (Abrigo Caminhante +1, Abrigo da
   Memória +2). A simulação de Prisma é isenta. A reserva base subiu de 24 para 28 para compensar.
3. **Andorinha é o primeiro casco e o nome da partida, não uma exigência da história.** O Coro pertence
   à expedição: módulos, runas e pintura acompanham o explorador ao trocar de casco, e a travessia pode
   ser feita em qualquer nave com os oito instalados.
4. **Fauna viaja como registro vivo, flora como muda.** Nenhum animal é retirado do mundo nem vendido
   como espécime; o comércio vende conhecimento e cultivo. Isso alinha o mercado ao tema da campanha
   (não capturar a Náia, não arrancar a Flor da Véspera).
5. **Duas vias para uma nave, papéis distintos.** Viajante = acaso e preço cheio. Aliança com 80 de
   reputação = encomenda garantida do casco daquele povo, com 20% de desconto.

## Naves e dinheiro (o excedente do capítulo 4–5)

As naves nasceram como chaves para mundos específicos e viraram ralo de Lumes quando os agentes
detectaram sobra de dinheiro. Ralo não é função: se a nave só existe para gastar, ela parece cara;
se ela abre mundos, ela parece desejável. Direção:

- **Oferta do viajante ponderada pelos mundos bloqueados da galáxia** (`fleetUnlocks` já calcula isso):
  ele tende a trazer o casco que abre o que o jogador está vendo fechado, e o cartão diz quantos mundos abre.
- **Gastos recorrentes opcionais ligados a decisão**, em vez de preço maior ou taxa de manutenção:
  cartografia (dados + Lumes revelam um local antes de descer), seguro de carga (metade volta ao
  evacuar), drone de revisita (recolhe depósitos de local concluído), estudo de espécies (abaixo) e
  projetos de facção que devolvem serviço (viveiro produz oxigênio, farol revela sinais, observatório
  desconta cartografia).
- **Dados de pesquisa precisam de ralo próprio**: hoje acumulam milhares sem uso. Estudo de espécies e
  cartografia consomem dados; nenhuma árvore de pesquisa grande.
- Não inflar preços nem criar imposto de manutenção: o princípio de `CAMPANHA-RITMO.md` continua valendo.

## Fauna e flora secundárias

Hoje são carga de venda. Para virarem sistema:

- **Estudo de campo**: cada registro/muda pode ser estudado uma vez (dados + Lumes) e concede um traço
  permanente pequeno e temático (medusa: +reserva submersa; flor de brasa: +proteção térmica; arraia:
  sonda mais barata; raposa: scanner de fauna). O viveiro de bordo mostra o que já foi estudado.
- **Encomendas e missões de facção pedem a espécie do bioma daquele povo**, com ação no terreno
  (registrar no local, não só entregar do estoque).
- As 16 espécies únicas de xenobiologia continuam sendo a camada rara; as 6 comuns são a camada de
  cultivo/registro. Não misturar os dois papéis.

## O que é "terminar"

Congelar conteúdo novo. O jogo termina quando:

1. Um jogador novo conclui o tutorial e o capítulo 1 sem ajuda, em tempo medido (playtest humano, 5 pessoas).
2. Uma campanha completa humana é cronometrada e o ritmo é ajustado por decisão/variedade, não por quota.
3. Comércio e missões secundárias têm pelo menos um uso além de vender/entregar (estudo, projeto, cartografia).
4. Repositório enxuto: promo e APK fora do git (Releases), imagens geradas duplicadas removidas,
   descrição e tópicos no GitHub. Hoje são ~913 MB e o clone é a primeira fricção de quem quer testar.
5. Decisão explícita de licença: MIT + CC BY permitem uso comercial por terceiros.

## Sequência de MRs sugerida

1. **Coerência e umbilical** (esta): cânone do explorador, folga/tensão, registros e mudas,
   encomenda de aliado, Coro da expedição, migração de saves de missão.
2. **Estudo de espécies + cartografia** (feito): viveiro de bordo com traço permanente por espécie comum (60–180 dados, 90–270 Lumes e 1 unidade, por raridade) e cartografia de local (25 dados e 40 Lumes por dificuldade) revelando o terreno antes da descida. Seguro de carga, drone de revisita e projetos de facção continuam como gastos opcionais seguintes.
3. **Viajante ponderado por mundos bloqueados** e projetos de facção com serviço de retorno.
4. **Missões de facção no terreno** e encomendas com destino/escolha (feito): aliança exige extração nesta galáxia e a etapa final exige o material do povo coletado em campo aqui; encomendas têm destino em outro sistema, bônus de rota, aceite/abandono e entrega só no destino.
5. **Enxugar repositório** e preparar divulgação (preparado): `.gitignore` cobre promo, imagens geradas e APK; `scripts/emagrecer-repo.sh` tira do índice sem apagar do disco e imprime os comandos de reescrita de histórico; `orbit-explorer/DIVULGACAO.md` traz descrição, tópicos, social preview, convite de playtest e decisões pendentes (histórico, licença, ícone). Executar a etapa 1 e decidir a etapa 2 é do Felipe.

## Pós-simulação (2026-12-13): as 7 melhorias

A simulação com bot (12 partidas) gerou 7 melhorias, implementadas em PRs empilhados a pedido do Felipe:

6. **Saída garantida + reboque**: top-up de saída no craft do capítulo (células da rota mais barata, oxigênio 60%, combustível 50%) e reboque disponível na espiral de suprimento.
7. **Ralo de dados e sistemas no caminho**: cartografia paga em dados (60/dificuldade), leitura de sistema por 90 dados, dica do viveiro na primeira espécie, rota prioritária em dobro no capítulo 2.
8. **Prêmio de mundo hostil + umbilical**: bônus de núcleo por perigo do bioma; folga inicial 5 com reserva base 32 de compensação.
9. **Espinha variada nos capítulos 6–8**: baliza única em metade dos locais, operação garantida com tipo por capítulo.

Números novos são escolha de Muse, sinalizados para revisão do Felipe. Validação: suíte completa + nova rodada da mesma simulação.

10. **Mapa unificado** (MR15): zoom contínuo universo → galáxia → sistema substituindo os três menus, com a arte única de cada planeta (skin do bioma), sistema (estrela) e galáxia (forma por tipo, silhueta derivada da forma real) e descobrimento preservado em toda escala. Protótipo aprovado pelo Felipe em 2026-12-16 antes da integração.
