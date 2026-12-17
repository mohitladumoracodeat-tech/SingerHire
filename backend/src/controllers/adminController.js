import { createAdminService } from '../services/adminService.js';
import { AppError } from '../utils/errors.js';
import {
  validatePositiveUserId,
  validateSingerApprovalUpdate,
} from '../validators/adminValidators.js';

export function createAdminController(service = createAdminService()) {
  async function listSingers(_req, res, next) {
    try {
      const singers = await service.listSingers();
      return res.status(200).json({ ok: true, singers });
    } catch (err) {
      return next(err);
    }
  }

  async function updateSingerApproval(req, res, next) {
    try {
      const idCheck = validatePositiveUserId(req.params.singerUserId);
      if (!idCheck.ok) {
        return next(new AppError(idCheck.error, 400));
      }
      const parsed = validateSingerApprovalUpdate(req.body);
      if (!parsed.ok) {
        return next(new AppError(parsed.error, 400));
      }
      const singer = await service.updateSingerApproval(
        idCheck.id,
        req.auth.user.id,
        parsed.data.status,
        parsed.data.reason
      );
      return res.status(200).json({ ok: true, singer });
    } catch (err) {
      return next(err);
    }
  }

  return {
    listSingers,
    updateSingerApproval,
  };
}
