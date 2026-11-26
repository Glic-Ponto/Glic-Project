# Produto

<!-- impeccable:product-schema 1 -->

## Platform

web

## Usuários

A Oficina DSom comercializa e instala acessórios automotivos, como centrais multimídia e películas. A equipe usa o sistema diariamente na própria oficina.

- **Funcionário** registra vendas, consulta produtos, verifica a disponibilidade e gerencia o estoque.
- **Gestor** tem acesso a todas as funções do Funcionário, gerencia usuários e acompanha indicadores financeiros e operacionais.

## Propósito

Centralizar a operação da Oficina DSom e reduzir os controles manuais. A equipe deve conseguir registrar uma venda e consultar seus efeitos no estoque e nos resultados sem repetir lançamentos.

## Posicionamento

Sistema de gestão desenvolvido exclusivamente para o fluxo da Oficina DSom. A mesma interface reúne vendas, estoque e finanças. Ao finalizar uma venda, o sistema deve atualizar as quantidades dos produtos vendidos, registrar a movimentação financeira e refletir os resultados nos indicadores do Dashboard.

## Capacidades e restrições

- Registrar vendas de produtos e serviços automotivos.
- Cadastrar e editar produtos com marcas e categorias livres. Gerar os filtros de estoque dinamicamente a partir dos dados cadastrados.
- Usar o Dashboard como área central de acompanhamento financeiro, com indicadores e gráficos filtráveis por período.
- Manter dois perfis de acesso na experiência do produto, Funcionário e Gestor. O Gestor herda as permissões operacionais e recebe permissões administrativas adicionais.
- Exigir autenticação para alternar entre contas.
- Preservar o front-end em React 18 com Vite 6, o back-end em Java com Spring Boot, a arquitetura modular, os componentes reutilizáveis e as funcionalidades existentes. Usar dados mock temporariamente enquanto a integração com APIs e banco de dados estiver em desenvolvimento.
- Implementar autenticação e autorização seguras na integração com o Spring Boot.

## Compromissos de marca

A interface usa exclusivamente a identidade comercial da Oficina DSom, com o logotipo oficial e uma base visual em branco, cinza e vermelho. Cores complementares são permitidas quando ajudam a interface. A GLIC é a equipe desenvolvedora. O nome e a marca GLIC ficam fora da identificação comercial exibida nas telas.

## Evidências disponíveis

- Logotipo da Oficina DSom em `a_frontend/glic_frontend/public/assets/logo-oficina-dsom.png`.
- Capturas de validação da interface em `a_frontend/glic_frontend/validation/evidence/`.
- Os protótipos existentes são referência de fidelidade. O link oficial ficou em aberto.

## Princípios de produto

- Registrar a venda uma vez e refletir seus efeitos no estoque e nos resultados.
- Priorizar a agilidade nas tarefas diárias da oficina e manter a interface compacta, bem distribuída e consistente entre páginas.
- Dar ao Gestor acesso à operação cotidiana e aos recursos administrativos de que precisa.
- Preservar as regras de negócio e a arquitetura ao evoluir a interface.

## Acessibilidade e inclusão

Garantir responsividade em diferentes resoluções, legibilidade, contraste e navegação por teclado. Validar os formulários e exibir mensagens de erro que ajudem a identificar e corrigir o problema.
