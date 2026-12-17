import { createHiringRequestService } from '../services/hiringRequestService.js';
import { AppError } from '../utils/errors.js';
import {
  validateAdminStatusUpdate,
  validateCancelHiringRequest,
  validateCreateHiringRequest,
  validatePositiveId,
  validateSingerAction,
} from '../validators/hiringRequestValidators.js';

export function createHiringRequestController(
  service = createHiringRequestService()
) {
  async function create(req, res, next) {
    try {
      const parsed = validateCreateHiringRequest(req.body);
      if (!parsed.ok) {
        return next(new AppError(parsed.error, 400));
      }
      const request = await service.createRequest(req.auth.user.id, parsed.data);
      return res.status(201).json({ ok: true, request });
    } catch (err) {
      return next(err);
    }
  }

  async function listMine(req, res, next) {
    try {
      const requests = await service.listMyRequests(req.auth.user.id);
      return res.status(200).json({ ok: true, requests });
    } catch (err) {
      return next(err);
    }
  }

  async function listEnquiries(req, res, next) {
    try {
      const requests = await service.listSingerEnquiries(req.auth.user.id);
      return res.status(200).json({ ok: true, requests });
    } catch (err) {
      return next(err);
    }
  }

  async function getById(req, res, next) {
    try {
      const idCheck = validatePositiveId(req.params.id);
      if (!idCheck.ok) {
        return next(new AppError(idCheck.error, 400));
      }
      const request = await service.getRequestByIdForActor(
        idCheck.id,
        req.auth.user
      );
      return res.status(200).json({ ok: true, request });
    } catch (err) {
      return next(err);
    }
  }

  async function cancelMine(req, res, next) {
    try {
      const idCheck = validatePositiveId(req.params.id);
      if (!idCheck.ok) {
        return next(new AppError(idCheck.error, 400));
      }
      const parsed = validateCancelHiringRequest(req.body);
      if (!parsed.ok) {
        return next(new AppError(parsed.error, 400));
      }
      const request = await service.cancelByUser(
        idCheck.id,
        req.auth.user.id,
        parsed.data.reason
      );
      return res.status(200).json({ ok: true, request });
    } catch (err) {
      return next(err);
    }
  }

  async function singerAction(req, res, next) {
    try {
      const idCheck = validatePositiveId(req.params.id);
      if (!idCheck.ok) {
        return next(new AppError(idCheck.error, 400));
      }
      const parsed = validateSingerAction(req.body);
      if (!parsed.ok) {
        return next(new AppError(parsed.error, 400));
      }
      const request = await service.updateBySinger(
        idCheck.id,
        req.auth.user.id,
        parsed.data
      );
      return res.status(200).json({ ok: true, request });
    } catch (err) {
      return next(err);
    }
  }

  async function listAllAdmin(_req, res, next) {
    try {
      const requests = await service.listAllForAdmin();
      return res.status(200).json({ ok: true, requests });
    } catch (err) {
      return next(err);
    }
  }

  async function updateAdminStatus(req, res, next) {
    try {
      const idCheck = validatePositiveId(req.params.id);
      if (!idCheck.ok) {
        return next(new AppError(idCheck.error, 400));
      }
      const parsed = validateAdminStatusUpdate(req.body);
      if (!parsed.ok) {
        return next(new AppError(parsed.error, 400));
      }
      const request = await service.updateStatusByAdmin(
        idCheck.id,
        parsed.data.status,
        parsed.data.reason
      );
      return res.status(200).json({ ok: true, request });
    } catch (err) {
      return next(err);
    }
  }

  return {
    create,
    listMine,
    listEnquiries,
    getById,
    cancelMine,
    singerAction,
    listAllAdmin,
    updateAdminStatus,
  };
}
