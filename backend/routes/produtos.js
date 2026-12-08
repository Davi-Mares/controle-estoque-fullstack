import { Router } from 'express';
import { listar, buscarPorId, criar } from '../controllers/produtos.js';
import { exigirLogin } from '../middlewares/auth.js';

const router = Router();

// Rotas de leitura (públicas)
router.get('/', listar);
router.get('/:id', buscarPorId);

// Rotas de escrita (🔒 exigem token)
router.post('/', exigirLogin, criar);

export default router;
