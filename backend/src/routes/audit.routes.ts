import { Router } from 'express';
import {
  getAdminAuditHandler,
  getMyActivityHandler,
  verifyAuditHandler,
} from '../controllers/audit.controller';
import { requireAdmin, requireAuth } from '../middleware/auth';

export function createAuditRouter(): Router {
  const router = Router();

  router.get('/my-activity', requireAuth, getMyActivityHandler);
  router.get('/verify', requireAuth, verifyAuditHandler);
  router.get('/admin', requireAuth, requireAdmin, getAdminAuditHandler);

  return router;
}
