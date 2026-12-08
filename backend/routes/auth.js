import { Router } from 'express';
import { login, perfil } from '../controllers/auth.js';
import { exigirLogin } from '../middlewares/auth.js';

const router = Router();

router.post('/login', login);
router.get('/perfil', exigirLogin, perfil); // 🔒 exige token

export default router;
