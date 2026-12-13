import {Router} from 'express';
import {loginAdmin} from '../middleware/adminAuth.js';
const router=Router();
router.post('/login',loginAdmin);
export default router;
