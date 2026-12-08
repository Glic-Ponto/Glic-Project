-- Atualiza um banco "glic" criado com a versão antiga do GLIC_BD.sql (commit 1e8c9da)
-- para o formato atual (commit 01b2992), sem apagar dados.
-- Rode UMA vez. Se der erro de coluna ou tabela duplicada, o banco já estava (parcialmente) atualizado.
-- Quem não precisa dos dados locais pode simplesmente recriar o banco:
--   DROP DATABASE glic;  e depois rodar o GLIC_BD.sql.

USE glic;

-- entrada_estoque: quem registrou e chave de idempotência
ALTER TABLE entrada_estoque
    ADD COLUMN id_usuario INT(10) NULL,
    ADD COLUMN chave_operacao VARCHAR(36) NULL,
    ADD CONSTRAINT uk_entrada_chave UNIQUE (chave_operacao),
    ADD CONSTRAINT fk_entrada_usuario FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario);

-- venda: status, cliente, veículo, parcelamento e confirmação de pagamento
ALTER TABLE venda
    MODIFY forma_pagamento VARCHAR(30),
    MODIFY observacao VARCHAR(300),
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
    ADD COLUMN pagamento_com_juros BOOLEAN NULL,
    ADD COLUMN data_pagamento DATETIME NULL,
    ADD COLUMN id_usuario_pagamento INT(10) NULL,
    ADD CONSTRAINT uk_venda_codigo UNIQUE (codigo),
    ADD CONSTRAINT fk_venda_usuario_pagamento FOREIGN KEY (id_usuario_pagamento) REFERENCES usuario(id_usuario);

-- Vendas antigas já estavam pagas. (O SQL_SAFE_UPDATES do Workbench bloquearia este UPDATE.)
SET SQL_SAFE_UPDATES = 0;
UPDATE venda SET status = 'finalizada', pagamento_confirmado = TRUE WHERE status IS NULL;
SET SQL_SAFE_UPDATES = 1;

-- item_venda: serviços (sem produto) e cópia dos dados do item no momento da venda
ALTER TABLE item_venda
    MODIFY id_produto INT(10) NULL,
    ADD COLUMN tipo VARCHAR(20) NULL,
    ADD COLUMN nome_snapshot VARCHAR(100) NULL,
    ADD COLUMN categoria_snapshot VARCHAR(100) NULL,
    ADD COLUMN detalhe VARCHAR(120) NULL,
    ADD COLUMN tipo_veiculo VARCHAR(40) NULL,
    ADD COLUMN area_aplicacao VARCHAR(100) NULL,
    ADD COLUMN configuracao_valor VARCHAR(30) NULL;

-- movimentacao_financeira: forma de pagamento livre (ex.: "CREDITO 8X")
ALTER TABLE movimentacao_financeira
    MODIFY forma_pagamento VARCHAR(30);

-- Baixas de estoque vinculadas a itens de vendas pagas.
CREATE TABLE IF NOT EXISTS saida_estoque (
    id_saida INT(10) AUTO_INCREMENT PRIMARY KEY,
    id_venda INT(10) NOT NULL,
    id_item_venda INT(10) NOT NULL,
    id_produto INT(10) NOT NULL,
    id_usuario INT(10) NOT NULL,
    data_saida DATETIME NOT NULL,
    quantidade INT(10) NOT NULL,
    CONSTRAINT uk_saida_item UNIQUE (id_item_venda),
    CONSTRAINT fk_saida_venda FOREIGN KEY (id_venda) REFERENCES venda(id_venda),
    CONSTRAINT fk_saida_item FOREIGN KEY (id_item_venda) REFERENCES item_venda(id_item_venda),
    CONSTRAINT fk_saida_produto FOREIGN KEY (id_produto) REFERENCES produto(id_produto),
    CONSTRAINT fk_saida_usuario FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario)
);

-- Ajustes manuais de inventário com chave de idempotência.
CREATE TABLE IF NOT EXISTS ajuste_estoque (
    id_ajuste INT(10) AUTO_INCREMENT PRIMARY KEY,
    id_produto INT(10) NOT NULL,
    id_usuario INT(10) NOT NULL,
    data_ajuste DATETIME NOT NULL,
    tipo VARCHAR(20) NOT NULL,
    quantidade_anterior INT(10) NOT NULL,
    quantidade_nova INT(10) NOT NULL,
    motivo VARCHAR(200) NOT NULL,
    chave_operacao VARCHAR(36) NOT NULL,
    CONSTRAINT uk_ajuste_chave UNIQUE (chave_operacao),
    CONSTRAINT fk_ajuste_produto FOREIGN KEY (id_produto) REFERENCES produto(id_produto),
    CONSTRAINT fk_ajuste_usuario FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario)
);
