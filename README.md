# OficinaDSom — GLIC

Aplicação local para operação de uma oficina de som automotivo. Reúne cadastro e gestão de usuários, catálogo e estoque, vendas, orçamentos, comprovantes não fiscais e um dashboard conectado à API.

## Tecnologias

- Frontend: React 18, React Router, Vite 6, Recharts e Lucide.
- Backend: Java 21, Spring Boot, Spring MVC, Spring Data JPA e Hibernate.
- Banco: MySQL 8. O perfil demonstrativo usa H2 em memória.
- Testes: JUnit/Spring Boot Test e scripts Node do frontend.

## Pré-requisitos

- Git.
- Node.js 20 ou superior e npm.
- JDK 21.
- Apache Maven 3.9.x.
- MySQL Server 8.x para a execução integrada.

## Banco MySQL novo

O script canônico é `c_bd/GLIC_BD.sql`. Faça backup antes de qualquer operação em um banco existente. Para uma instalação nova, execute o script com um usuário MySQL autorizado a criar o schema `glic`:

```powershell
mysql -u <usuario_mysql> -p < c_bd/GLIC_BD.sql
```

O script cria as tabelas e relacionamentos vazios. Não o use para atualizar um banco que já contém dados: siga [`c_bd/ATUALIZAR_BANCO_EXISTENTE.md`](c_bd/ATUALIZAR_BANCO_EXISTENTE.md).

## Configuração e execução

O backend já inclui valores padrão exclusivamente para desenvolvimento local, com conexão ao MySQL em `localhost:3306/glic`. As variáveis `GLIC_DATABASE_URL`, `GLIC_DATABASE_USER` e `GLIC_DATABASE_PASSWORD` são opcionais e sobrescrevem esses defaults quando definidas. Não use os valores padrão em produção.

Para usar outra conta ou servidor, configure as variáveis apenas na sessão PowerShell atual:

```powershell
$env:GLIC_DATABASE_URL = "jdbc:mysql://localhost:3306/glic?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=America/Sao_Paulo"
$env:GLIC_DATABASE_USER = "<usuario_mysql>"
$env:GLIC_DATABASE_PASSWORD = "<senha_mysql>"
```

Não grave credenciais pessoais ou de produção no código, README ou Git. Os defaults no `application.properties` são somente para desenvolvimento local.

Instale as dependências do frontend e inicie a API e a interface em terminais separados:

```powershell
cd a_frontend/glic_frontend
npm ci
npm run dev -- --host 127.0.0.1 --port 5173
```

```powershell
cd b_backend/glic
mvn spring-boot:run
```

A interface fica em `http://localhost:5173` e a API em `http://localhost:8080`. O frontend usa `http://localhost:8080` por padrão. Para outro endereço, defina `VITE_API_URL` antes de iniciar o Vite.

O Hibernate usa `ddl-auto=validate`: crie o schema pelo script antes de iniciar o backend. O inicializador de demonstração fica desativado por padrão.

## Perfil demonstrativo

Para executar com H2 e seed demonstrativo, sem conectar ao MySQL principal:

```powershell
cd b_backend/glic
mvn spring-boot:run "-Dspring-boot.run.profiles=demo"
```

O perfil `demo` usa `jdbc:h2:mem`, cria e descarta o banco ao encerrar o processo e habilita os dados de exemplo. Não use esse perfil para validar persistência entre reinícios.

## Testes e build

```powershell
cd b_backend/glic
mvn test
```

```powershell
cd a_frontend/glic_frontend
npm run validate:receipt
npm run validate:sales
npm run validate:stock
npm run build
```

Os testes Maven usam H2 isolado. Eles não substituem a validação de integração contra um MySQL criado pelo script canônico.

## Funcionalidades principais

- Login, cadastro, sessão na aba, troca de conta, perfil e gestão administrativa de usuários.
- Catálogo de produtos, imagens, saldo de estoque, entradas, ajustes e histórico de movimentações.
- Vendas de produtos e serviços, descontos, rascunhos, orçamentos e confirmação posterior de pagamento.
- Baixa de estoque e lançamento de receita em venda paga.
- Histórico de vendas, documentos de orçamento e comprovante não fiscal.
- Dashboard e filtros conectados aos dados persistidos.

## Limitações conhecidas

- A API ainda não aplica autenticação/autorização de servidor; as proteções de rota do frontend não substituem essa camada.
- As senhas ainda são armazenadas sem hash; use somente dados locais de demonstração até a implementação da autenticação apropriada.
- Não há fluxo de pagamento parcial, cancelamento/estorno ou tela de Financeiro.
- Dados de produtos e imagens são armazenados no banco; dimensões e tamanho das imagens devem ser limitados pelo uso operacional.
- A aplicação é preparada para execução local; não há configuração de implantação em produção neste repositório.

## Próxima sprint

- Tela de Financeiro e operações de estorno/cancelamento, após definição das regras.
- Autenticação e autorização no backend, incluindo armazenamento seguro de senhas.
- Publicação e integração das alterações do dashboard mantidas pelo outro integrante da equipe.

## Atualização do repositório

Os relatórios de etapas anteriores são históricos de desenvolvimento e foram preservados fora do repositório. O `RELATORIO_ETAPA_06.md` registra a validação desta consolidação.
