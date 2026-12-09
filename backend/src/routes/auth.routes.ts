import { Router, RequestHandler } from 'express';
import {
  changePasswordHandler,
  getCsrfTokenHandler,
  loginHandler,
  logoutHandler,
  meHandler,
  registerHandler,
  updateProfileHandler,
} from '../controllers/auth.controller';
import { requireAuth } from '../middleware/auth';
import { csrfProtection } from '../middleware/csrf';

export function createAuthRouter(authRateLimiter: RequestHandler): Router {
  const router = Router();

  router.get('/csrf-token', getCsrfTokenHandler);
  router.post('/register', authRateLimiter, csrfProtection, registerHandler);
  router.post('/login', authRateLimiter, csrfProtection, loginHandler);
  router.post('/logout', csrfProtection, requireAuth, logoutHandler);
  router.get('/me', requireAuth, meHandler);
  router.patch('/profile', csrfProtection, requireAuth, updateProfileHandler);
  router.post('/change-password', csrfProtection, requireAuth, changePasswordHandler);

  return router;
}
