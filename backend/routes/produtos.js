import { Router } from 'express';
import {
  listar, buscarPorId, criar, atualizar, excluir,
} from '../controllers/produtos.js';
import { exigirLogin } from '../middlewares/auth.js';

const router = Router();

// Rotas de leitura (públicas)
router.get('/', listar);
router.get('/:id', buscarPorId);

// Rotas de escrita (🔒 exigem token)
router.post('/', exigirLogin, criar);
router.put('/:id', exigirLogin, atualizar);
router.delete('/:id', exigirLogin, excluir);

export default router;
