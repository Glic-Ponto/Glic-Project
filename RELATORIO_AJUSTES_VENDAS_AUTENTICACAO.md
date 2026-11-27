# Relatório de alterações — Vendas, H2 e autenticação

**Projeto:** Glic — Gestão Automotiva  
**Data do relatório:** 26/11/2026  
**Escopo:** ajustes no módulo de vendas, persistência de orçamento e comprovante, dados de demonstração H2 e sessão de autenticação.

## Resumo

O fluxo de vendas foi ajustado para registrar dados informados do cliente e do veículo, carregar produtos e serviços do backend e diferenciar orçamentos de vendas efetivamente pagas. O backend ganhou um perfil `demo` com banco H2 e dados de demonstração. A autenticação passou a validar e manter a sessão do servidor entre atualizações de página, com suporte explícito a logout.

As telas e documentos foram alinhados às imagens fornecidas: seleção visual da categoria do serviço, campos de tipo de veículo e área, etapas de venda e pagamento, resumo da operação e documentos próprios para orçamento e comprovante.

## O que mudou

### Frontend de vendas

- A tela de nova venda busca os produtos e o catálogo de serviços da API em vez de depender de catálogo fixo no frontend.
- Os dados do cliente e veículo são preenchidos manualmente: nome, telefone, modelo e placa. Esses dados seguem junto com a operação para persistência.
- A configuração de serviço usa categorias visuais e opções de tipo de veículo e área de aplicação.
- Itens de serviço são incluídos com identificador e valor obtidos do catálogo.
- O usuário pode salvar um orçamento ou avançar para o pagamento de uma venda.
- Os meios de pagamento distinguem crédito, débito, Pix e dinheiro.
- A listagem de vendas identifica orçamentos e permite abrir o documento correspondente.

### Orçamentos, vendas e documentos

- Orçamento é persistido com status `ORCAMENTO` e sem pagamento associado.
- Venda paga é persistida com status `FINALIZADA` e dados de pagamento.
- O documento compartilhado apresenta comprovante ou orçamento conforme o status, com indicação visual correspondente, dados do cliente/veículo, itens, quantidades, valores e totais.
- O orçamento não exibe pagamento como recebido; o comprovante identifica o meio de pagamento.
- Os documentos exibem aviso de documento não fiscal e foram preparados para impressão.

### Backend e persistência

- Foi criado o catálogo persistente de serviços e seu endpoint `GET /servicos`.
- Venda e itens passam a guardar referências e snapshots necessários para preservar os dados da operação.
- O backend valida o status, exige pagamento para venda finalizada e verifica os itens contra o catálogo e disponibilidade.
- Apenas vendas finalizadas movimentam estoque e geram registro financeiro. Orçamentos não reduzem estoque nem entram como receita.
- Foi removido o comportamento de criar produto automaticamente quando um item não é reconhecido.
- O dashboard exclui orçamentos dos valores de receita.

### Dados de demonstração H2

- Foi criado o perfil Spring `demo`, configurado com H2 em memória e geração do schema apropriada para demonstração.
- O inicializador de dados foi restrito ao perfil `demo`; a configuração padrão MySQL não foi substituída.
- O catálogo de demonstração contém 12 produtos e 6 serviços, além de usuários, movimentações de estoque, despesas e operações de exemplo.
- Os exemplos incluem vendas pagas e um orçamento sem pagamento. O orçamento de exemplo não provoca baixa de estoque nem geração de receita.
- O estoque inicial foi reconciliado com entradas e vendas de exemplo para que os saldos finais do catálogo correspondam aos valores definidos para demonstração.
- O README recebeu instruções para iniciar a aplicação nesse perfil e usar o frontend.

### Autenticação e sessão

- As chamadas de API incluem credenciais de sessão (`credentials: include`).
- A inicialização do contexto de autenticação consulta a sessão do servidor e evita tratar indisponibilidade de rede como logout confirmado.
- O fluxo de login preserva a rota desejada durante o redirecionamento.
- O backend cria/rotaciona a sessão no login, expõe consulta de sessão e endpoint de logout.
- A criação de venda identifica o vendedor pela sessão autenticada.
- A navegação de saída chama o endpoint do servidor para invalidar a sessão.

## Verificações executadas e resultados

| Verificação | Resultado | Observação |
|---|---|---|
| Build do frontend (`npm run build -- --configLoader runner`) | **Passou** | O Vite compilou o frontend. Foi exibido aviso de bundle principal grande (aprox. 671 KB). |
| Validação do comprovante (`npm run validate:receipt`) | **Passou** | Validação do fluxo/documento de comprovante. |
| Validação de estoque/fornecedor (`npm run validate:stock`) | **Passou** | Validação do comportamento relacionado ao estoque. |
| Compilação do backend (`mvn compile`) | **Passou** | Executada com Maven em cache porque o comando Maven do sistema não estava disponível. |
| Inicialização do backend no perfil `demo` e smoke test HTTP | **Passou** | Inicialização local em porta alternativa 8081. Login, consulta de sessão e catálogos responderam. |
| Catálogos H2 | **Passou** | API retornou 12 produtos e 6 serviços. Foram observadas 6 vendas de exemplo, incluindo 1 orçamento sem pagamento. |
| Persistência de orçamento | **Passou** | Criou orçamento de teste com dois itens e snapshots de cliente/placa; status `ORCAMENTO`, sem pagamento e sem alteração em estoque ou receita. |
| Persistência de venda paga | **Passou** | Criou venda Pix de teste; estoque do produto foi reduzido e a receita foi incrementada. |
| Logout | **Passou** | Após logout, a consulta de sessão retornou HTTP 401. |
| Saldos de estoque semeados | **Passou** | API retornou `[12, 5, 4, 6, 8, 3, 10, 7, 2, 20, 0, 1]` para os 12 produtos do catálogo de demonstração. |
| `mvn test` (suíte automatizada do backend) | **Não concluído** | A compilação dos testes foi bloqueada por `AccessDeniedException` ao ler um JAR no repositório Maven local do usuário. |
| Conferência visual automatizada no navegador | **Não concluída** | A aba já aberta mostrou “Não foi possível verificar a sessão” porque a API disponível na porta padrão não estava acessível/configurada para aquela página. O smoke test foi feito diretamente contra o backend na porta 8081. |

## Problemas encontrados

1. **Maven do sistema indisponível:** o comando `mvn` não estava instalado/disponível no ambiente. Foi usado o Maven em cache para compilar o backend.
2. **Acesso ao cache Maven ao executar testes:** `mvn test` não conseguiu compilar a suíte por acesso negado a `spring-boot-jdbc-4.1.1.jar` em `C:\Users\USER\.m2\repository`. Assim, os testes automatizados Java não têm resultado confirmado.
3. **Backend não acessível na porta padrão da aba do navegador:** a página aberta no browser não conseguiu validar sessão. Para verificar os fluxos de backend, a aplicação de demonstração foi iniciada em porta alternativa e chamada via HTTP; isso validou as operações da API, mas não substitui a inspeção visual ponta a ponta do frontend.
4. **Aviso de tamanho no build:** o bundle principal do frontend ficou em aproximadamente 671 KB, acima do limite de aviso do Vite. A compilação, contudo, terminou com sucesso.

## Resultado esperado e resultado alcançado

| Aspecto | Resultado esperado | Resultado alcançado |
|---|---|---|
| Dados de demonstração | H2 isolado no perfil de demonstração, com catálogo utilizável e sem ativar seed em produção | Perfil `demo` criado; API confirmou 12 produtos e 6 serviços, além dos dados de exemplo. Configuração padrão MySQL permaneceu separada. |
| Dados de venda | Armazenar cliente e veículo informados manualmente em cada operação | DTOs, entidades, serviços e tela foram ajustados para enviar e persistir snapshots do cliente, telefone, veículo e placa. O smoke test confirmou esses dados no orçamento. |
| Orçamento | Salvar e consultar a proposta sem caracterizá-la como venda paga | Status `ORCAMENTO`, pagamento nulo, documento próprio e disponibilidade na listagem. O smoke test confirmou ausência de mudança de estoque e receita. |
| Venda paga | Confirmar recebimento, movimentar estoque e registrar receita | Venda Pix de teste foi persistida e refletiu redução de estoque e incremento de receita. |
| Documento | Emitir comprovante de venda ou orçamento com dados e totais adequados | Componente compartilhado implementado com conteúdo condicionado ao status e estilo de impressão. A validação do comprovante passou; inspeção visual real no navegador permaneceu pendente. |
| Autenticação | Manter sessão após refresh, respeitar rota protegida e encerrar sessão no logout | Endpoints e contexto frontend implementados; login/sessão/logout validados por HTTP. A integração visual com a aba existente não foi confirmada. |
| Qualidade | Compilar e executar verificações disponíveis | Build frontend, duas validações frontend e compilação backend passaram. Suíte Maven de testes ficou bloqueada pelo acesso ao cache. |

## Limitações e próximos passos

- Executar novamente `mvn test` em ambiente que tenha acesso de leitura ao repositório Maven local (ou com dependências restauradas em cache acessível).
- Iniciar frontend e backend juntos em suas portas configuradas e conferir visualmente login, nova venda, pagamento, orçamento, documentos e atualização após refresh.
- Considerar divisão/carregamento sob demanda do bundle para remover o aviso de tamanho do Vite.

As validações de integração realizadas foram testes locais de demonstração; não representam publicação ou validação em produção.

## Detalhamento técnico dos fluxos

### Criação de orçamento

1. A tela carrega o catálogo de produtos e serviços da API.
2. O operador informa os dados do cliente e do veículo e seleciona produtos e serviços.
3. Ao salvar orçamento, o frontend envia o status `ORCAMENTO`, itens e snapshots dos dados informados.
4. O backend valida os itens e grava a venda sem pagamento. Não cria movimentação financeira e não baixa estoque.
5. A listagem identifica o orçamento e abre o documento com o estado “Aguardando aprovação”.

### Confirmação de venda paga

1. O operador revisa o resumo e seleciona o método de pagamento.
2. O frontend envia o status `FINALIZADA`, método e valor recebido, além dos itens e dados do cliente/veículo.
3. O backend exige método e valor de pagamento, valida preço/estoque dos produtos e registra a venda.
4. Para uma venda finalizada, produtos geram baixa de estoque e a operação gera registro financeiro. Serviços são itens cobrados, mas não são produtos de estoque.
5. A tela de conclusão oferece acesso ao comprovante, que mostra o método de pagamento e os totais.

### Sessão

- O browser precisa aceitar cookies de sessão entre frontend e API. As chamadas usam `credentials: include`.
- O endpoint de sessão é consultado no carregamento da aplicação. Quando o serviço está indisponível, a interface informa a falha de verificação em vez de assumir que a sessão foi encerrada.
- A rota de destino é guardada durante o redirecionamento para login e retomada após autenticar.
- O backend associa a operação ao usuário autenticado na sessão, em vez de confiar em um vendedor informado livremente no payload.

## Arquivos e áreas alteradas

### Frontend

- `a_frontend/glic_frontend/src/pages/NovaVenda/`: etapas, entrada dos dados manuais, configuração de serviço, seleção dos itens, pagamento e resumo.
- `a_frontend/glic_frontend/src/pages/Vendas/`: listagem e apresentação do estado de orçamento.
- `a_frontend/glic_frontend/src/pages/ComprovanteVenda/` e `src/components/vendas/ComprovanteVenda.*`: documento comum de orçamento e comprovante.
- `a_frontend/glic_frontend/src/services/vendasService.js`, `servicosService.js`, `estoqueService.js`: integração dos catálogos e operações com API.
- `a_frontend/glic_frontend/src/services/api.js`, `authService.js`, `src/contexts/AuthContext.jsx`, `src/routes/RotaPrivada.jsx`: sessão, chamadas autenticadas, rota protegida e logout.
- `a_frontend/glic_frontend/src/components/layout/`: cabeçalho e menu relacionados à navegação/sessão.
- `a_frontend/glic_frontend/src/constants/vendas.js`: remoção dos dados de catálogo genéricos que deixaram de ser a fonte do fluxo.
- `a_frontend/glic_frontend/validation/`: scripts de validação de comprovante e comportamento de estoque.

### Backend

- `b_backend/glic/src/main/resources/application-demo.properties`: configurações do perfil H2 demonstrativo.
- `b_backend/glic/src/main/java/school/sptech/glic/config/DataInitializer.java`: dados de demonstração restritos ao perfil `demo`.
- `controller/ServicoController.java`, `entity/Servico.java`, `repository/ServicoRepository.java`, `dto/ServicoResponseDto.java`: catálogo e endpoint de serviços.
- `controller/VendaController.java`, `service/VendaService.java`, `entity/Venda.java`, `entity/ItemVenda.java` e DTOs de venda/itens: regras e persistência dos estados, pagamentos e snapshots.
- `controller/UsuarioController.java`, `service/UsuarioService.java`: login, consulta de sessão, associação do usuário e logout.
- `service/DashboardService.java`: exclusão de orçamentos das métricas de receita.
- `GlicApplicationTests.java`: configuração de perfil demo para o contexto de testes da aplicação.
- `README.md`: instruções de execução local do perfil demonstrativo.

## Contratos e dados relevantes

- Catálogo de serviço: `GET /servicos`.
- Sessão autenticada: `GET /usuarios/sessao`.
- Encerramento da sessão: `POST /usuarios/logout`.
- Criação de venda/orçamento: `POST /vendas` com o usuário vendedor obtido da sessão.
- Estado de orçamento: `ORCAMENTO`; estado de venda paga: `FINALIZADA`.
- Métodos de cartão foram separados entre `CARTAO_CREDITO` e `CARTAO_DEBITO`; Pix e dinheiro também são representados separadamente.
- Os itens carregam referência ao produto ou serviço e dados históricos de descrição/valor necessários ao documento. O cliente/veículo é guardado como snapshot, para o documento refletir os dados capturados naquela operação.
- A configuração de demonstração usa H2 em memória. Uma reinicialização destrói o estado de execução e repopula os dados seed; não é armazenamento durável.

## Como reproduzir o ambiente demonstrativo

Os comandos abaixo estão documentados no `README.md`. Abra terminais separados a partir da raiz do repositório.

```powershell
cd b_backend/glic
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=demo"
```

```powershell
cd a_frontend/glic_frontend
npm run dev
```

O README lista três usuários locais de demonstração, todos com a senha `Glic123!`: `gestor@glic.local`, `funcionario@glic.local` e `admin@glic.local`. Essas credenciais são apenas para ambiente local de demonstração; não devem ser reutilizadas como credenciais de produção. O console H2 no perfil demo usa JDBC URL `jdbc:h2:mem:glicdb-demo`, usuário `sa` e senha vazia.

## Interpretação dos resultados de teste

- **Build aprovado** confirma que o bundle de produção do frontend foi gerado, mas não prova que todas as telas foram exercitadas no navegador.
- **Scripts de validação aprovados** verificam os cenários cobertos pelos scripts indicados; não substituem testes unitários/integrados completos.
- **Smoke test HTTP aprovado** confirma os caminhos chamados diretamente no backend demo (login, leitura de sessão, catálogos, criação de orçamento/venda e logout) e as verificações de estoque/receita descritas acima.
- **Compilação backend aprovada** confirma compilação do código principal, mas não a compilação/executação da suíte de testes.
- **`mvn test` bloqueado** é um resultado inconclusivo, não uma falha funcional afirmada: a execução parou por acesso negado a uma dependência no cache Maven antes de concluir os testes.
- **Conferência visual pendente** significa que os layouts e interações ainda precisam ser percorridos com frontend e backend em execução conjunta. O estado observado na aba existente não foi usado para concluir que o fluxo de autenticação visual está correto ou incorreto.

## Itens a conferir antes de integrar/publicar

1. Rodar a suíte Maven em ambiente com dependências acessíveis e registrar o resultado completo.
2. Validar pelo navegador as larguras desktop e responsiva, principalmente a tela de pagamento, painel de resumo, documentos e impressão.
3. Confirmar no ambiente integrado que a URL base da API e CORS apontam para as origens reais do frontend, com cookies de sessão habilitados em desenvolvimento e produção.
4. Validar autenticação, refresh, expiração de sessão, acesso direto a rota protegida e logout com as configurações finais de cookie/proxy/HTTPS do ambiente-alvo.
5. Confirmar com regras do negócio os dados seed, permissões dos três usuários demonstrativos, preços e saldos finais antes de usar a demo em apresentação.
6. Manter o perfil `demo` desativado em produção; o inicializador é condicionado a esse perfil. O banco H2 em memória não deve ser usado como persistência de produção.
7. Avaliar divisão do bundle frontend para reduzir o aviso de tamanho de aproximadamente 671 KB.

## Observação sobre os artefatos gerados

O build de frontend gerou arquivos em `dist` durante a verificação. Os bundles gerados para o teste foram removidos/restaurados para não incluí-los como entregáveis deste relatório; o estado reportado aqui descreve as alterações de código-fonte e documentação. O relatório não representa commit, publicação ou implantação.
