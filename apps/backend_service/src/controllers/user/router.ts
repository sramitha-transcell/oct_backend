import express from 'express';
import Handler from './handler';
import { validateLogin, validateCreateUser, validateUpdateUser } from './validation';
import { authentication } from '@oct-backend/shared-utils';

const router = express.Router();
const newHandler = new Handler();

router.post('/login', validateLogin, newHandler.login);
router.post('/create', validateCreateUser, newHandler.create);
router.post('/:id/update', authentication, validateUpdateUser, newHandler.update);
router.post('/upsert', authentication, validateCreateUser, newHandler.upsert);
router.delete('/:id/delete', authentication, newHandler.delete);
router.get('/:id', authentication, newHandler.get);
router.get('', authentication, newHandler.list);

export default router;
