CREATE DATABASE IF NOT EXISTS glic
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE glic;

-- 1. Tabela usuario
CREATE TABLE IF NOT EXISTS usuario (
    id_usuario INT(10) AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    senha VARCHAR(255) NOT NULL,
    perfil ENUM('ADMIN', 'GERENTE', 'FUNCIONARIO') NOT NULL,
    ativo TINYINT(1) NOT NULL,
    data_criacao DATETIME NOT NULL,
    foto LONGTEXT
);

-- 2. Tabela produto
CREATE TABLE IF NOT EXISTS produto (
    id_produto INT(10) AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    descricao VARCHAR(200),
    categoria VARCHAR(100) NOT NULL,
    preco_venda DECIMAL(10,2) NOT NULL,
    quantidade_estoque INT(10) NOT NULL,
    estoque_minimo INT(10) NOT NULL,
    ativo TINYINT(1) NOT NULL,
    marca VARCHAR(80),
    fornecedor VARCHAR(100),
    unidade VARCHAR(20) DEFAULT 'un.',
    imagem LONGTEXT
);

-- 3. Tabela entrada_estoque
CREATE TABLE IF NOT EXISTS entrada_estoque (
    id_entrada INT(10) AUTO_INCREMENT PRIMARY KEY,
    id_produto INT(10) NOT NULL,
    data_entrada DATETIME NOT NULL,
    quantidade INT(10) NOT NULL,
    preco_unitario DECIMAL(10,2) NOT NULL,
    fornecedor VARCHAR(100),
    observacao VARCHAR(200),
    CONSTRAINT fk_entrada_produto
        FOREIGN KEY (id_produto) REFERENCES produto(id_produto)
);

-- 4. Tabela cliente
CREATE TABLE IF NOT EXISTS cliente (
    id_cliente INT(10) AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100),
    telefone VARCHAR(20),
    data_criacao DATETIME NOT NULL,
    INDEX idx_cliente_telefone (telefone)
);

-- 5. Tabela veiculo
CREATE TABLE IF NOT EXISTS veiculo (
    id_veiculo INT(10) AUTO_INCREMENT PRIMARY KEY,
    id_cliente INT(10),
    modelo VARCHAR(80),
    tipo VARCHAR(40),
    placa VARCHAR(8),
    ano VARCHAR(4),
    cor VARCHAR(30),
    INDEX idx_veiculo_placa (placa),
    CONSTRAINT fk_veiculo_cliente
        FOREIGN KEY (id_cliente) REFERENCES cliente(id_cliente)
);

-- 6. Tabela venda (também guarda os orçamentos: status = 'ORCAMENTO')
CREATE TABLE IF NOT EXISTS venda (
    id_venda INT(10) AUTO_INCREMENT PRIMARY KEY,
    id_usuario INT(10),
    id_cliente INT(10),
    id_veiculo INT(10),
    codigo_operacao VARCHAR(64) UNIQUE,
    status ENUM('FINALIZADA', 'ORCAMENTO') NOT NULL DEFAULT 'FINALIZADA',
    data_venda DATETIME NOT NULL,
    subtotal DECIMAL(10,2),
    valor_total DECIMAL(10,2) NOT NULL,
    desconto DECIMAL(10,2) NOT NULL,
    forma_pagamento ENUM('PIX', 'CREDITO', 'DEBITO', 'DINHEIRO', 'CARTAO', 'CREDIARIO'),
    status_pagamento ENUM('PAGO', 'AGUARDANDO'),
    data_pagamento DATETIME,
    parcelas INT(2),
    valor_parcela DECIMAL(10,2),
    total_cobrado DECIMAL(10,2),
    com_juros TINYINT(1),
    observacao VARCHAR(300),
    INDEX idx_venda_data (data_venda),
    CONSTRAINT fk_venda_usuario
        FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario),
    CONSTRAINT fk_venda_cliente
        FOREIGN KEY (id_cliente) REFERENCES cliente(id_cliente),
    CONSTRAINT fk_venda_veiculo
        FOREIGN KEY (id_veiculo) REFERENCES veiculo(id_veiculo)
);

-- 7. Tabela item_venda (produto do estoque ou serviço digitado na venda)
CREATE TABLE IF NOT EXISTS item_venda (
    id_item_venda INT(10) AUTO_INCREMENT PRIMARY KEY,
    id_venda INT(10) NOT NULL,
    tipo ENUM('PRODUTO', 'SERVICO') NOT NULL DEFAULT 'PRODUTO',
    id_produto INT(10),
    descricao VARCHAR(100),
    area VARCHAR(100),
    tipo_veiculo VARCHAR(40),
    quantidade INT(10) NOT NULL,
    preco_unitario DECIMAL(10,2) NOT NULL,
    desconto DECIMAL(10,2) NOT NULL,
    subtotal DECIMAL(10,2) NOT NULL,
    CONSTRAINT fk_item_venda
        FOREIGN KEY (id_venda) REFERENCES venda(id_venda) ON DELETE CASCADE,
    CONSTRAINT fk_item_produto
        FOREIGN KEY (id_produto) REFERENCES produto(id_produto)
);

-- 8. Tabela movimentacao_financeira
CREATE TABLE IF NOT EXISTS movimentacao_financeira (
    id_movimentacao INT(10) AUTO_INCREMENT PRIMARY KEY,
    id_venda INT(10),
    tipo ENUM('RECEITA', 'DESPESA') NOT NULL,
    data_movimentacao DATETIME NOT NULL,
    descricao VARCHAR(200) NOT NULL,
    forma_pagamento ENUM('PIX', 'CREDITO', 'DEBITO', 'DINHEIRO', 'TRANSFERENCIA', 'CARTAO'),
    valor DECIMAL(10,2) NOT NULL,
    observacao VARCHAR(200),
    CONSTRAINT fk_movimentacao_venda
        FOREIGN KEY (id_venda) REFERENCES venda(id_venda)
);

-- 9. Tabela despesa
CREATE TABLE IF NOT EXISTS despesa (
    id_despesa INT(10) AUTO_INCREMENT PRIMARY KEY,
    id_movimentacao INT(10),
    categoria VARCHAR(100) NOT NULL,
    fornecedor VARCHAR(100),
    data_vencimento DATE NOT NULL,
    valor DECIMAL(10,2) NOT NULL,
    status ENUM('PENDENTE', 'PAGA') NOT NULL,
    observacao VARCHAR(200),
    CONSTRAINT fk_despesa_movimentacao
        FOREIGN KEY (id_movimentacao) REFERENCES movimentacao_financeira(id_movimentacao)
);

-- 10. Tabela movimentacao_estoque (saída por venda, entrada e ajuste)
CREATE TABLE IF NOT EXISTS movimentacao_estoque (
    id_movimentacao_estoque INT(10) AUTO_INCREMENT PRIMARY KEY,
    id_produto INT(10) NOT NULL,
    id_venda INT(10),
    tipo ENUM('SAIDA_VENDA', 'ENTRADA', 'AJUSTE') NOT NULL,
    quantidade INT(10) NOT NULL,
    data_movimentacao DATETIME NOT NULL,
    observacao VARCHAR(200),
    INDEX idx_mov_estoque_produto (id_produto, data_movimentacao),
    CONSTRAINT fk_mov_estoque_produto
        FOREIGN KEY (id_produto) REFERENCES produto(id_produto),
    CONSTRAINT fk_mov_estoque_venda
        FOREIGN KEY (id_venda) REFERENCES venda(id_venda)
);

-- ---------------------------------------------------------------------------
-- MIGRAÇÃO: rode somente se o banco 'glic' foi criado com a versão anterior
-- deste script. Um banco novo já nasce correto pelos CREATE TABLE acima.
-- As tabelas novas (cliente, veiculo, movimentacao_estoque) são criadas acima
-- ou pelo próprio Hibernate ao iniciar a API.
-- ---------------------------------------------------------------------------
-- ALTER TABLE venda
--     MODIFY forma_pagamento ENUM('PIX', 'CREDITO', 'DEBITO', 'DINHEIRO', 'CARTAO', 'CREDIARIO'),
--     MODIFY observacao VARCHAR(300),
--     ADD COLUMN id_cliente INT(10),
--     ADD COLUMN id_veiculo INT(10),
--     ADD COLUMN codigo_operacao VARCHAR(64) UNIQUE,
--     ADD COLUMN status ENUM('FINALIZADA', 'ORCAMENTO') NOT NULL DEFAULT 'FINALIZADA',
--     ADD COLUMN subtotal DECIMAL(10,2),
--     ADD COLUMN status_pagamento ENUM('PAGO', 'AGUARDANDO'),
--     ADD COLUMN data_pagamento DATETIME,
--     ADD COLUMN parcelas INT(2),
--     ADD COLUMN valor_parcela DECIMAL(10,2),
--     ADD COLUMN total_cobrado DECIMAL(10,2),
--     ADD COLUMN com_juros TINYINT(1),
--     ADD CONSTRAINT fk_venda_cliente FOREIGN KEY (id_cliente) REFERENCES cliente(id_cliente),
--     ADD CONSTRAINT fk_venda_veiculo FOREIGN KEY (id_veiculo) REFERENCES veiculo(id_veiculo);
-- UPDATE venda SET status_pagamento = 'PAGO', data_pagamento = data_venda WHERE status_pagamento IS NULL;
-- ALTER TABLE item_venda
--     MODIFY id_produto INT(10) NULL,
--     ADD COLUMN tipo ENUM('PRODUTO', 'SERVICO') NOT NULL DEFAULT 'PRODUTO',
--     ADD COLUMN descricao VARCHAR(100),
--     ADD COLUMN area VARCHAR(100),
--     ADD COLUMN tipo_veiculo VARCHAR(40);
-- ALTER TABLE movimentacao_financeira
--     MODIFY forma_pagamento ENUM('PIX', 'CREDITO', 'DEBITO', 'DINHEIRO', 'TRANSFERENCIA', 'CARTAO');
