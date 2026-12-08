import jwt from 'jsonwebtoken';

// Protege as rotas que exigem login.
// Espera o cabeçalho:  Authorization: Bearer <token>
export const exigirLogin = (req, res, next) => {
  const [tipo, token] = (req.headers.authorization ?? '').split(' ');

  // O "return" é obrigatório: sem ele o código continuaria até o next()
  if (tipo !== 'Bearer' || !token) {
    return res.status(401).json({ erro: 'Token não informado' });
  }

  // jwt.verify não devolve false: ele LANÇA uma exceção se o token
  // for inválido ou estiver expirado — por isso o try/catch.
  try {
    req.usuario = jwt.verify(token, process.env.JWT_SECRET); // { id, nome, email, iat, exp }
    return next();
  } catch {
    return res.status(401).json({ erro: 'Token inválido ou expirado' });
  }
};
