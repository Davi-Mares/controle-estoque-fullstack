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
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ erro: 'id inválido' });
  }

  try {
    const [linhas] = await db.query(`${SELECT_PRODUTOS} WHERE p.id = ?`, [id]);
    if (linhas.length === 0) {
      return res.status(404).json({ erro: 'Produto não encontrado' });
    }
    return res.status(200).json(linhas[0]);
  } catch (erro) {
    console.error('Erro ao buscar produto:', erro);
    return res.status(500).json({ erro: 'Erro interno ao buscar produto' });
  }
};
