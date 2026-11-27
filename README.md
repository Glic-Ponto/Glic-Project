# Glic-Ponto

## Ambiente demonstrativo de vendas

O backend continua usando MySQL por padrao. Para executar o H2 com dados locais de demonstracao, ative o perfil `demo`:

```powershell
cd b_backend/glic
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=demo"
```

O perfil usa H2 em memoria com `create-drop`. O seed, exclusivo do perfil `demo`, inclui 12 produtos, 6 servicos, 3 usuarios, 5 vendas pagas, 1 orcamento, 3 entradas de estoque e 3 despesas. Como o banco em memoria recria as tabelas ao iniciar, os dados aparecem novamente apos cada reinicializacao e nao se duplicam durante o mesmo ciclo do banco.

Credenciais demonstrativas locais:

- `gestor@glic.local` / `Glic123!` (gerente)
- `funcionario@glic.local` / `Glic123!`
- `admin@glic.local` / `Glic123!`

Em outro terminal, inicie o frontend:

```powershell
cd a_frontend/glic_frontend
npm run dev
```

O console H2 fica em `/h2-console` no perfil `demo`, com JDBC URL `jdbc:h2:mem:glicdb-demo`, usuario `sa` e senha vazia.