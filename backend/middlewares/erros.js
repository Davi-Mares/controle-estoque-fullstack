// Qualquer rota que não existir cai aqui → 404
export const rotaNaoEncontrada = (req, res) => {
  res.status(404).json({ erro: 'Rota não encontrada' });
};

// Middleware de erro: o Express reconhece pelos 4 parâmetros (erro, req, res, next),
// por isso o "next" precisa estar na assinatura mesmo sem ser usado.
export const tratarErros = (erro, req, res, next) => {
  // Corpo da requisição com JSON mal formatado (ex.: vírgula sobrando)
  if (erro.type === 'entity.parse.failed') {
    return res.status(400).json({ erro: 'JSON inválido no corpo da requisição' });
  }
  console.error('Erro não tratado:', erro);
  return res.status(500).json({ erro: 'Erro interno do servidor' });
};
