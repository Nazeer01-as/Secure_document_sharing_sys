import { Router } from 'express';
import {
  getAdminAuditHandler,
  getAdminUsersHandler,
  getMyActivityHandler,
  verifyAuditHandler,
} from '../controllers/audit.controller';
import { requireAdmin, requireAuth } from '../middleware/auth';

export function createAuditRouter(): Router {
  const router = Router();

  router.get('/my-activity', requireAuth, getMyActivityHandler);
  router.get('/verify', requireAuth, verifyAuditHandler);
  router.get('/admin', requireAuth, requireAdmin, getAdminAuditHandler);
  router.get('/admin/users', requireAuth, requireAdmin, getAdminUsersHandler);

  return router;
}
