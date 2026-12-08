import { Router } from 'express';
import { listar, buscarPorId } from '../controllers/produtos.js';

const router = Router();

// Rotas de leitura (públicas)
router.get('/', listar);
router.get('/:id', buscarPorId);

export default router;
