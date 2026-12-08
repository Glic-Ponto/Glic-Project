# Atualizar uma instalação antiga do MySQL

`GLIC_BD.sql` cria uma instalação nova e vazia; não migra nem sobrescreve dados existentes. Para atualizar um schema antigo sem perder registros:

1. Pare as gravações da aplicação e faça um dump completo, incluindo triggers, eventos e rotinas. Guarde-o fora do repositório e confira o SHA-256.
2. Identifique o estado real do schema. Não escolha a migração somente pelo número da etapa:

   ```sql
   SELECT TABLE_NAME FROM information_schema.tables
   WHERE table_schema = DATABASE() AND table_type = 'BASE TABLE';
   SELECT TABLE_NAME, COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE
   FROM information_schema.columns WHERE table_schema = DATABASE();
   SELECT TABLE_NAME, INDEX_NAME, COLUMN_NAME, NON_UNIQUE
   FROM information_schema.statistics WHERE table_schema = DATABASE();
   SELECT TABLE_NAME, CONSTRAINT_NAME, COLUMN_NAME, REFERENCED_TABLE_NAME,
          REFERENCED_COLUMN_NAME
   FROM information_schema.key_column_usage
   WHERE table_schema = DATABASE() AND REFERENCED_TABLE_NAME IS NOT NULL;
   ```

3. Restaure o dump em um schema de validação e aplique somente as mudanças ausentes, na ordem abaixo. Cada bloco é de execução única e corresponde ao modelo aprovado das Etapas 2, regras aprovadas e 3. Se uma coluna, índice, tabela ou restrição já existir, compare a definição completa com `GLIC_BD.sql`; pule somente o objeto que já estiver correto. Não execute um `ALTER` repetido nem use `GLIC_BD.sql` no banco com dados.
4. Inicie o backend contra a cópia restaurada com `spring.jpa.hibernate.ddl-auto=validate`. Confira dados, chaves estrangeiras, índices e saldos antes de programar a mesma atualização para o banco operacional.
5. Bancos que já receberam parte das mudanças precisam de um plano objeto a objeto. DDL do MySQL pode confirmar operações implicitamente; mantenha backup e janela de manutenção. As mudanças abaixo preservam linhas existentes e não recalculam saldos históricos.

## Etapa 2 — dados de venda e serviços

Execute no schema antigo após confirmar que todos estes objetos ainda estão ausentes:

```sql
ALTER TABLE venda
  ADD COLUMN codigo VARCHAR(36) NULL,
  ADD COLUMN vendedor_nome VARCHAR(100) NULL,
  ADD COLUMN status VARCHAR(30) NULL,
  ADD COLUMN cliente_nome VARCHAR(80) NULL,
  ADD COLUMN cliente_telefone VARCHAR(20) NULL,
  ADD COLUMN veiculo_modelo VARCHAR(80) NULL,
  ADD COLUMN veiculo_tipo VARCHAR(40) NULL,
  ADD COLUMN veiculo_ano VARCHAR(4) NULL,
  ADD COLUMN veiculo_cor VARCHAR(30) NULL,
  ADD COLUMN veiculo_placa VARCHAR(8) NULL,
  ADD COLUMN parcelas INT NULL,
  ADD COLUMN pagamento_confirmado BOOLEAN NULL,
  ADD COLUMN valor_parcela DECIMAL(10,2) NULL,
  ADD COLUMN total_cobrado DECIMAL(10,2) NULL,
  ADD COLUMN pagamento_com_juros BOOLEAN NULL;

ALTER TABLE venda MODIFY forma_pagamento VARCHAR(30) NULL;
ALTER TABLE venda MODIFY observacao VARCHAR(300) NULL;
CREATE UNIQUE INDEX uk_venda_codigo ON venda(codigo);

ALTER TABLE item_venda
  MODIFY id_produto INT NULL,
  ADD COLUMN tipo VARCHAR(20) NULL,
  ADD COLUMN nome_snapshot VARCHAR(100) NULL,
  ADD COLUMN categoria_snapshot VARCHAR(100) NULL,
  ADD COLUMN detalhe VARCHAR(120) NULL,
  ADD COLUMN tipo_veiculo VARCHAR(40) NULL,
  ADD COLUMN area_aplicacao VARCHAR(100) NULL,
  ADD COLUMN configuracao_valor VARCHAR(30) NULL;

ALTER TABLE movimentacao_financeira MODIFY forma_pagamento VARCHAR(30) NULL;

CREATE TABLE saida_estoque (
  id_saida INT AUTO_INCREMENT PRIMARY KEY,
  id_venda INT NOT NULL,
  id_item_venda INT NOT NULL,
  id_produto INT NOT NULL,
  id_usuario INT NOT NULL,
  data_saida DATETIME NOT NULL,
  quantidade INT NOT NULL,
  CONSTRAINT uk_saida_item UNIQUE (id_item_venda),
  CONSTRAINT fk_saida_venda FOREIGN KEY (id_venda) REFERENCES venda(id_venda),
  CONSTRAINT fk_saida_item FOREIGN KEY (id_item_venda) REFERENCES item_venda(id_item_venda),
  CONSTRAINT fk_saida_produto FOREIGN KEY (id_produto) REFERENCES produto(id_produto),
  CONSTRAINT fk_saida_usuario FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario)
);
```

Vendas antigas mantêm os valores existentes. `status` nulo representa uma venda legada.

## Etapa 2 — confirmação posterior de pagamento

Depois do bloco anterior, e somente se estes campos e a FK não existirem:

```sql
ALTER TABLE venda
  ADD COLUMN data_pagamento DATETIME NULL,
  ADD COLUMN id_usuario_pagamento INT NULL,
  ADD CONSTRAINT fk_venda_usuario_pagamento
    FOREIGN KEY (id_usuario_pagamento) REFERENCES usuario(id_usuario);
```

Vendas antigas não recebem uma data de pagamento inventada; `data_pagamento` fica nula.

## Etapa 3 — estoque

Depois das mudanças da Etapa 2, e somente se os objetos abaixo não existirem:

```sql
ALTER TABLE entrada_estoque
  ADD COLUMN id_usuario INT NULL,
  ADD COLUMN chave_operacao VARCHAR(36) NULL,
  ADD CONSTRAINT fk_entrada_usuario FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario),
  ADD CONSTRAINT uk_entrada_chave UNIQUE (chave_operacao);

CREATE TABLE ajuste_estoque (
  id_ajuste INT AUTO_INCREMENT PRIMARY KEY,
  id_produto INT NOT NULL,
  id_usuario INT NOT NULL,
  data_ajuste DATETIME NOT NULL,
  tipo VARCHAR(20) NOT NULL,
  quantidade_anterior INT NOT NULL,
  quantidade_nova INT NOT NULL,
  motivo VARCHAR(200) NOT NULL,
  chave_operacao VARCHAR(36) NOT NULL,
  CONSTRAINT fk_ajuste_produto FOREIGN KEY (id_produto) REFERENCES produto(id_produto),
  CONSTRAINT fk_ajuste_usuario FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario),
  CONSTRAINT uk_ajuste_chave UNIQUE (chave_operacao)
);
```

Entradas históricas continuam com `id_usuario` e `chave_operacao` nulos quando essa informação não existia. Não reconstrua saldos antigos a partir de um histórico parcial.
