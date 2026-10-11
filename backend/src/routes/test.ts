import { Router } from 'express';
import { getTestData } from '../controllers/testController';

const router = Router();

router.get('/', getTestData);

export default router;
