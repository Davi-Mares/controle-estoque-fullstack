import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import db from './db/mysql.js';
import produtosRoutes from './routes/produtos.js';

const app = express();
const PORTA = process.env.PORT ?? 3000;

// CORS: origens do frontend liberadas no .env (separadas por vírgula).
// Se CORS_ORIGIN estiver vazio, libera qualquer origem (útil em desenvolvimento).
const origens = (process.env.CORS_ORIGIN ?? '')
  .split(',')
  .map((origem) => origem.trim())
  .filter(Boolean);

app.use(cors({ origin: origens.length ? origens : '*' }));
app.use(express.json());

app.get('/', (req, res) => {
  res.status(200).json({ mensagem: 'API do Controle de Estoque funcionando' });
});

app.use('/produtos', produtosRoutes);

// Qualquer rota que não existir cai aqui
app.use((req, res) => {
  res.status(404).json({ erro: 'Rota não encontrada' });
});

app.listen(PORTA, async () => {
  console.log(`API rodando em http://localhost:${PORTA}`);
  try {
    await db.query('SELECT 1');
    console.log('Conectado ao MySQL');
  } catch (erro) {
    console.error('Erro ao conectar no MySQL — confira o .env:', erro.message);
  }
});
