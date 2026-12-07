-- =====================================================================
-- Banco de dados do sistema Controle de Estoque
-- Como usar:  mysql -u root -p < banco.sql
--        ou:  abrir no MySQL Workbench e executar o script inteiro (⚡)
-- ATENÇÃO: o script recria as tabelas, apagando os dados existentes.
-- =====================================================================

CREATE DATABASE IF NOT EXISTS controle_estoque
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE controle_estoque;

-- Apaga primeiro a tabela que depende da outra (por causa da chave estrangeira)
DROP TABLE IF EXISTS produtos;
DROP TABLE IF EXISTS usuarios;

-- ---------------------------------------------------------------------
-- Usuários que podem fazer login no sistema
-- A senha NUNCA é guardada em texto puro: só o hash gerado pelo bcrypt
-- ---------------------------------------------------------------------
CREATE TABLE usuarios (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  nome        VARCHAR(100) NOT NULL,
  email       VARCHAR(150) NOT NULL UNIQUE,
  senha_hash  VARCHAR(255) NOT NULL,
  criado_em   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------------------
-- Produtos do estoque (recurso principal)
-- usuario_id aponta para quem cadastrou o produto
-- ---------------------------------------------------------------------
CREATE TABLE produtos (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  codigo          VARCHAR(30)   NOT NULL UNIQUE,
  nome            VARCHAR(120)  NOT NULL,
  categoria       VARCHAR(60)   NOT NULL,
  quantidade      INT           NOT NULL DEFAULT 0,
  estoque_minimo  INT           NOT NULL DEFAULT 0,
  localizacao     VARCHAR(30)   NULL,
  preco_unitario  DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  usuario_id      INT           NOT NULL,
  criado_em       TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em   TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_produtos_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id),
  CONSTRAINT chk_produtos_quantidade CHECK (quantidade >= 0),
  CONSTRAINT chk_produtos_minimo CHECK (estoque_minimo >= 0),
  CONSTRAINT chk_produtos_preco CHECK (preco_unitario >= 0)
);

-- ---------------------------------------------------------------------
-- Dados de exemplo
-- Usuário de teste:  e-mail: admin@estoque.com   senha: 123456
-- ---------------------------------------------------------------------
INSERT INTO usuarios (nome, email, senha_hash) VALUES
  ('Administrador', 'admin@estoque.com', '$2b$10$aIbuHHPnpUxlqBX89FtgkOfrb13RiW.YzGcEq5fb24JVXzrqBqiL.');

INSERT INTO produtos (codigo, nome, categoria, quantidade, estoque_minimo, localizacao, preco_unitario, usuario_id) VALUES
  ('ROL-6205', 'Rolamento 6205 2RS',             'Rolamentos',    48, 20, 'A1-P2',  32.90, 1),
  ('COR-A42',  'Correia em V A-42',              'Transmissão',   12, 15, 'B2-P1',  45.50, 1),
  ('PAR-M1240','Parafuso sextavado M12 x 40',    'Fixação',      350, 100,'C1-G3',   1.20, 1),
  ('DIS-24',   'Disco de grade recortado 24"',   'Implementos',    6, 10, 'D3-CH',  389.00, 1),
  ('PIN-25',   'Pino de engate 25 mm',           'Implementos',   30, 10, 'D1-P4',  27.80, 1),
  ('GRA-LI1',  'Graxa de lítio 1 kg',            'Lubrificantes', 18,  8, 'E1-P1',  39.90, 1),
  ('RET-4062', 'Retentor 40 x 62 x 10',          'Vedação',        4, 12, 'A2-G1',  14.75, 1),
  ('COR-RO60', 'Corrente de rolos ASA 60',       'Transmissão',    9,  5, 'B1-P3',  156.00, 1);
