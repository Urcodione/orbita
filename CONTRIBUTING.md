# Contribuindo com Órbita

Obrigado por testar o jogo. Relatos reproduzíveis, sugestões de interface e pequenas correções ajudam a evoluir o projeto.

## Bugs e sugestões

Use os modelos na aba Issues. Informe a versão do APK ou o commit, aparelho, sistema e passos para reproduzir. Explique o esperado e o que aconteceu. Para problemas de desempenho, indique se aparecem na primeira entrada ou também nas seguintes. Não envie senhas, chaves de assinatura ou dados pessoais; revise qualquer save antes de anexá-lo.

## Pull requests

1. Faça um fork e crie uma branch para uma mudança específica.
2. Edite os arquivos-fonte em `orbit-explorer/`; `index.html` é gerado por `python3 build.py`.
3. Rode `node --test *.test.cjs` nessa pasta. Para mudanças visuais, confira telas pequenas, orientação, tutorial e áreas de toque. Inclua uma captura quando ajudar a revisão.
4. Abra o PR descrevendo o problema, a solução, os testes e eventuais limitações. Relacione a issue, se houver.

Preserve saves existentes e mantenha texto e ações coerentes com o português do jogo. Mudanças amplas de mecânica ou direção visual devem começar por uma issue.

Dependências, logs, capturas temporárias, credenciais e chaves de assinatura não devem entrar no commit. Novos assets devem registrar sua origem e condições de uso; imagens de terceiros precisam de autorização compatível.

## Licenças das contribuições

Ao enviar uma contribuição para incorporação ao projeto, disponibilize seu código e documentação sob [MIT](LICENSE) e suas artes sob [CC BY 4.0](ART-LICENSE.md). Você mantém a titularidade de sua contribuição; não é necessária cessão de direitos ao mantenedor.

Envie apenas material que você possa licenciar nesses termos. Identifique dependências e arquivos de terceiros e preserve seus avisos. Para artes, registre a origem e os créditos, incluindo o uso de ferramentas de IA quando pertinente. Se houver uma exceção de licenciamento, discuta-a na issue ou no PR antes da incorporação.
