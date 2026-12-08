import db from '../db/mysql.js';

// Consulta base: traz o produto junto com o nome de quem cadastrou (JOIN com usuarios)
const SELECT_PRODUTOS = `
  SELECT p.id, p.codigo, p.nome, p.categoria, p.quantidade, p.estoque_minimo,
         p.localizacao, p.preco_unitario, p.usuario_id, u.nome AS cadastrado_por,
         p.criado_em, p.atualizado_em
    FROM produtos p
    JOIN usuarios u ON u.id = p.usuario_id`;

// Lista fechada de colunas aceitas na ordenação.
// O ORDER BY não aceita o marcador "?", então o texto do usuário NUNCA entra direto no SQL:
// ele só escolhe uma das opções abaixo.
const COLUNAS_ORDENACAO = {
  nome: 'p.nome',
  codigo: 'p.codigo',
  categoria: 'p.categoria',
  quantidade: 'p.quantidade',
  preco: 'p.preco_unitario',
};

const LIMITE_NUMERICO = 1_000_000;

// Lê o :id da URL; devolve null se não for um inteiro positivo
const lerId = (req) => {
  const id = Number(req.params.id);
  return Number.isInteger(id) && id > 0 ? id : null;
};

const texto = (valor) => String(valor ?? '').trim();

// Campo vazio vira NaN (inválido), e não 0 — Number('') daria 0
const numero = (valor) => (valor === '' || valor === null || valor === undefined ? NaN : Number(valor));

// Confere os campos do corpo da requisição e devolve { erros, produto }
const validarProduto = (corpo) => {
  const dados = corpo ?? {};
  const produto = {
    codigo: texto(dados.codigo).toUpperCase(),
    nome: texto(dados.nome),
    categoria: texto(dados.categoria),
    quantidade: numero(dados.quantidade),
    estoque_minimo: dados.estoque_minimo === undefined || dados.estoque_minimo === ''
      ? 0
      : numero(dados.estoque_minimo),
    localizacao: texto(dados.localizacao) || null,
    preco_unitario: numero(dados.preco_unitario),
  };

  const inteiroValido = (n) => Number.isInteger(n) && n >= 0 && n <= LIMITE_NUMERICO;
  const erros = [];

  if (!produto.codigo || produto.codigo.length > 30) {
    erros.push('código é obrigatório (até 30 caracteres)');
  }
  if (!produto.nome || produto.nome.length > 120) {
    erros.push('nome é obrigatório (até 120 caracteres)');
  }
  if (!produto.categoria || produto.categoria.length > 60) {
    erros.push('categoria é obrigatória (até 60 caracteres)');
  }
  if (!inteiroValido(produto.quantidade)) {
    erros.push('quantidade deve ser um número inteiro de 0 a 1.000.000');
  }
  if (!inteiroValido(produto.estoque_minimo)) {
    erros.push('estoque mínimo deve ser um número inteiro de 0 a 1.000.000');
  }
  if (produto.localizacao && produto.localizacao.length > 30) {
    erros.push('localização deve ter até 30 caracteres');
  }
  if (!Number.isFinite(produto.preco_unitario) || produto.preco_unitario < 0
      || produto.preco_unitario > LIMITE_NUMERICO) {
    erros.push('preço unitário deve ser um número de 0 a 1.000.000');
  }

  return { erros, produto };
};

// Busca um produto completo (com o JOIN) pelo id; devolve undefined se não existir
const buscarProduto = async (id) => {
  const [linhas] = await db.query(`${SELECT_PRODUTOS} WHERE p.id = ?`, [id]);
  return linhas[0];
};

// Traduz erros conhecidos do MySQL para respostas amigáveis
const responderErroBanco = (res, erro, produto, acao) => {
  if (erro.code === 'ER_DUP_ENTRY') {
    return res.status(400).json({ erro: `Já existe um produto com o código ${produto.codigo}` });
  }
  if (erro.code === 'ER_NO_REFERENCED_ROW_2') {
    return res.status(401).json({ erro: 'Usuário do token não existe mais. Faça login novamente.' });
  }
  console.error(`Erro ao ${acao} produto:`, erro);
  return res.status(500).json({ erro: `Erro interno ao ${acao} produto` });
};

// GET /produtos?busca=rolamento&ordenar=quantidade&ordem=desc
export const listar = async (req, res) => {
  try {
    const busca = `%${req.query.busca ?? ''}%`;
    const coluna = Object.hasOwn(COLUNAS_ORDENACAO, req.query.ordenar)
      ? COLUNAS_ORDENACAO[req.query.ordenar]
      : COLUNAS_ORDENACAO.nome;
    const ordem = req.query.ordem === 'desc' ? 'DESC' : 'ASC';

    const [produtos] = await db.query(
      `${SELECT_PRODUTOS}
        WHERE p.nome LIKE ? OR p.codigo LIKE ? OR p.categoria LIKE ?
        ORDER BY ${coluna} ${ordem}`,
      [busca, busca, busca],
    );
    return res.status(200).json(produtos);
  } catch (erro) {
    console.error('Erro ao listar produtos:', erro);
    return res.status(500).json({ erro: 'Erro interno ao listar produtos' });
  }
};

// GET /produtos/:id
export const buscarPorId = async (req, res) => {
  const id = lerId(req);
  if (!id) {
    return res.status(400).json({ erro: 'id inválido' });
  }

  try {
    const produto = await buscarProduto(id);
    if (!produto) {
      return res.status(404).json({ erro: 'Produto não encontrado' });
    }
    return res.status(200).json(produto);
  } catch (erro) {
    console.error('Erro ao buscar produto:', erro);
    return res.status(500).json({ erro: 'Erro interno ao buscar produto' });
  }
};

// POST /produtos  🔒
export const criar = async (req, res) => {
  const { erros, produto } = validarProduto(req.body);
  if (erros.length) {
    return res.status(400).json({ erro: erros.join('; '), erros });
  }

  try {
    const [resultado] = await db.query(
      `INSERT INTO produtos
         (codigo, nome, categoria, quantidade, estoque_minimo, localizacao, preco_unitario, usuario_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        produto.codigo, produto.nome, produto.categoria, produto.quantidade,
        produto.estoque_minimo, produto.localizacao, produto.preco_unitario,
        req.usuario.id, // o dono vem do TOKEN, nunca do req.body
      ],
    );
    return res.status(201).json(await buscarProduto(resultado.insertId));
  } catch (erro) {
    return responderErroBanco(res, erro, produto, 'cadastrar');
  }
};

// PUT /produtos/:id  🔒
export const atualizar = async (req, res) => {
  const id = lerId(req);
  if (!id) {
    return res.status(400).json({ erro: 'id inválido' });
  }

  const { erros, produto } = validarProduto(req.body);
  if (erros.length) {
    return res.status(400).json({ erro: erros.join('; '), erros });
  }

  try {
    const [resultado] = await db.query(
      `UPDATE produtos
          SET codigo = ?, nome = ?, categoria = ?, quantidade = ?,
              estoque_minimo = ?, localizacao = ?, preco_unitario = ?
        WHERE id = ?`,
      [
        produto.codigo, produto.nome, produto.categoria, produto.quantidade,
        produto.estoque_minimo, produto.localizacao, produto.preco_unitario, id,
      ],
    );
    if (resultado.affectedRows === 0) {
      return res.status(404).json({ erro: 'Produto não encontrado' });
    }
    return res.status(200).json(await buscarProduto(id));
  } catch (erro) {
    return responderErroBanco(res, erro, produto, 'atualizar');
  }
};

// DELETE /produtos/:id  🔒
export const excluir = async (req, res) => {
  const id = lerId(req);
  if (!id) {
    return res.status(400).json({ erro: 'id inválido' });
  }

  try {
    const [resultado] = await db.query('DELETE FROM produtos WHERE id = ?', [id]);
    if (resultado.affectedRows === 0) {
      return res.status(404).json({ erro: 'Produto não encontrado' });
    }
    return res.status(204).send(); // 204 = deu certo, sem conteúdo para devolver
  } catch (erro) {
    console.error('Erro ao excluir produto:', erro);
    return res.status(500).json({ erro: 'Erro interno ao excluir produto' });
  }
};
