import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import db from '../db/mysql.js';

// POST /auth/login   corpo: { "email": "...", "senha": "..." }
export const login = async (req, res) => {
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const senha = String(req.body?.senha ?? '');

  if (!email || !senha) {
    return res.status(400).json({ erro: 'Informe e-mail e senha' });
  }

  try {
    const [linhas] = await db.query(
      'SELECT id, nome, email, senha_hash FROM usuarios WHERE email = ?',
      [email],
    );
    const usuario = linhas[0];

    // Compara a senha digitada com o hash salvo no banco.
    // A mesma mensagem serve para e-mail inexistente e senha errada,
    // assim a API não revela quais e-mails estão cadastrados.
    const senhaConfere = usuario && (await bcrypt.compare(senha, usuario.senha_hash));
    if (!senhaConfere) {
      return res.status(401).json({ erro: 'E-mail ou senha inválidos' });
    }

    // Dados que vão dentro do token (nunca coloque a senha aqui)
    const dados = { id: usuario.id, nome: usuario.nome, email: usuario.email };
    const token = jwt.sign(dados, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || '2h',
    });

    return res.status(200).json({ token, usuario: dados });
  } catch (erro) {
    console.error('Erro no login:', erro);
    return res.status(500).json({ erro: 'Erro interno ao fazer login' });
  }
};

// GET /auth/perfil  🔒  — devolve o usuário que está dentro do token
export const perfil = (req, res) => {
  const { id, nome, email } = req.usuario;
  return res.status(200).json({ id, nome, email });
};
