import { Router, Request, Response } from 'express';
import { getGraphAction } from '../controllers/nodeController';

const router = Router();

router.get('/', getGraphAction);

export default router;
