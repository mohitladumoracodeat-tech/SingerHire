import { Router } from 'express';
import { getPool } from '../config/db.js';
import { createHiringRequestController } from '../controllers/hiringRequestController.js';
import { createAuthMiddleware } from '../middleware/auth.js';
import { createHiringRequestService } from '../services/hiringRequestService.js';

export function createHiringRequestRouter(dbPoolGetter = getPool) {
  const router = Router();
  const service = createHiringRequestService(dbPoolGetter);
  const controller = createHiringRequestController(service);
  const {
    authenticateJwt,
    requireActiveAccount,
    authorizeRoles,
    authorizeApprovedSinger,
  } = createAuthMiddleware(dbPoolGetter);

  router.use(authenticateJwt, requireActiveAccount);

  // User endpoints
  router.post('/', authorizeRoles('user'), controller.create);
  router.get('/my', authorizeRoles('user'), controller.listMine);
  router.patch('/:id/cancel', authorizeRoles('user'), controller.cancelMine);

  // Singer endpoints (Approved singers only)
  router.get(
    '/enquiries',
    authorizeRoles('singer'),
    authorizeApprovedSinger,
    controller.listEnquiries
  );
  router.patch(
    '/:id/singer-action',
    authorizeRoles('singer'),
    authorizeApprovedSinger,
    controller.singerAction
  );

  // Admin endpoints
  router.get('/admin/all', authorizeRoles('admin'), controller.listAllAdmin);
  router.patch(
    '/admin/:id/status',
    authorizeRoles('admin'),
    controller.updateAdminStatus
  );

  // Shared detail endpoint with strict role + ownership validation
  router.get('/:id', authorizeRoles('user', 'singer', 'admin'), controller.getById);

  return router;
}
