import { Router } from 'express';
import { listTests } from '../controllers/labController.js';
import { testSearchRules } from '../validators/labValidators.js';
import { validate } from '../middleware/validate.js';

const router = Router();

// Public: the list of tests patients can search and labs can price
router.get('/', testSearchRules, validate, listTests);

export default router;
