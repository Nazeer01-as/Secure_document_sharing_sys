import { Router } from 'express';
import multer from 'multer';
import { getDocumentAuditHandler } from '../controllers/audit.controller';
import { createDocumentController } from '../controllers/document.controller';
import { requireAuth } from '../middleware/auth';
import { csrfProtection } from '../middleware/csrf';
import { StorageService } from '../services/storage.service';
import { MAX_FILE_SIZE_BYTES } from '../utils/fileValidation';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1,
  },
});

export function createDocumentRouter(storageService: StorageService): Router {
  const router = Router();
  const controller = createDocumentController(storageService);

  router.post(
    '/upload',
    requireAuth,
    csrfProtection,
    upload.single('file'),
    controller.uploadDocument
  );
  router.get('/owned', requireAuth, controller.listOwnedDocuments);
  router.get('/shared', requireAuth, controller.listSharedDocuments);
  router.get('/:id', requireAuth, controller.getDocumentMetadata);
  router.get('/:id/view', requireAuth, controller.viewDocument);
  router.get('/:id/download', requireAuth, controller.downloadDocument);
  router.delete('/:id', requireAuth, csrfProtection, controller.deleteDocument);

  router.post('/:id/share', requireAuth, csrfProtection, controller.shareDocument);
  router.get('/:id/permissions', requireAuth, controller.listDocumentPermissions);
  router.delete(
    '/:id/share/:recipientId',
    requireAuth,
    csrfProtection,
    controller.revokeDocumentPermission
  );
  router.get('/:id/audit', requireAuth, getDocumentAuditHandler);

  return router;
}
