export const VALID_HIRING_STATUSES = [
  'Pending',
  'Accepted',
  'Rejected',
  'Completed',
  'Cancelled',
];

export function validatePositiveId(rawId) {
  const num = Number(rawId);
  if (!Number.isInteger(num) || num <= 0) {
    return { ok: false, error: 'Invalid hiring request ID.' };
  }
  return { ok: true, id: num };
}

export function validateCreateHiringRequest(body) {
  const singerKey = String(body?.singerId || body?.singerKey || '').trim();
  const singerName = String(body?.singerName || '').trim();
  const singerCity = String(body?.singerCity || '').trim();
  const eventType = String(body?.eventType || '').trim() || 'Wedding';
  const eventDate = String(body?.eventDate || '').trim();
  const startTime = String(body?.startTime || '').trim();
  const duration = String(body?.duration || '').trim();
  const venueName = String(body?.venueName || '').trim();
  const city = String(body?.city || '').trim();
  const venueAddress = String(body?.venueAddress || '').trim();
  const expectedAudience = String(body?.expectedAudience || '').trim();
  const budgetRange = String(body?.budgetRange || '').trim();
  const requiredLanguage = String(body?.requiredLanguage || '').trim();
  const specialRequirements = String(body?.specialRequirements || '').trim();
  const contactDetails = String(body?.contactDetails || '').trim();

  if (!singerKey) {
    return { ok: false, error: 'Target singer is required.' };
  }
  if (!eventDate || !/^\d{4}-\d{2}-\d{2}$/.test(eventDate)) {
    return { ok: false, error: 'A valid event date (YYYY-MM-DD) is required.' };
  }
  const todayStr = new Date().toISOString().slice(0, 10);
  if (eventDate < todayStr) {
    return { ok: false, error: 'Event date cannot be in the past.' };
  }
  if (!venueName) {
    return { ok: false, error: 'Venue name is required.' };
  }
  if (!city) {
    return { ok: false, error: 'Event city is required.' };
  }
  if (!contactDetails) {
    return { ok: false, error: 'Contact details are required.' };
  }

  const rawPaymentMethod = String(body?.paymentMethod || '').trim() || 'offline';
  if (!['offline', 'online_demo'].includes(rawPaymentMethod)) {
    return {
      ok: false,
      error: 'Invalid payment method. Choose offline or online_demo.',
    };
  }

  return {
    ok: true,
    data: {
      singerKey,
      singerName,
      singerCity,
      eventType,
      eventDate,
      startTime,
      duration,
      venueName,
      city,
      venueAddress,
      expectedAudience,
      budgetRange,
      requiredLanguage,
      specialRequirements,
      contactDetails,
      paymentMethod: rawPaymentMethod,
    },
  };
}

export function validateCancelHiringRequest(body) {
  const reason = String(body?.reason || '').trim();
  if (!reason) {
    return { ok: false, error: 'Cancellation reason is required.' };
  }
  return { ok: true, data: { reason: reason.slice(0, 255) } };
}

export function validateSingerAction(body) {
  const hasStatus = body?.status !== undefined && body?.status !== null;
  const hasNote = body?.singerNote !== undefined;

  if (!hasStatus && !hasNote) {
    return { ok: false, error: 'No valid update fields provided.' };
  }

  const updates = {};
  if (hasStatus) {
    const status = String(body.status).trim();
    if (!['Accepted', 'Rejected', 'Completed'].includes(status)) {
      return {
        ok: false,
        error: 'Singers can only set status to Accepted, Rejected, or Completed.',
      };
    }
    updates.status = status;
    if (status === 'Rejected') {
      const rejectionReason = String(body?.rejectionReason || '').trim();
      if (!rejectionReason) {
        return { ok: false, error: 'Rejection reason is required.' };
      }
      updates.rejectionReason = rejectionReason.slice(0, 255);
    }
  }

  if (hasNote) {
    updates.singerNote = String(body.singerNote || '').trim();
  }

  return { ok: true, data: updates };
}

export function validateAdminStatusUpdate(body) {
  const status = String(body?.status || '').trim();
  const reason = String(body?.reason || '').trim();

  if (!VALID_HIRING_STATUSES.includes(status)) {
    return { ok: false, error: 'Invalid hiring request status.' };
  }
  if (!reason) {
    return {
      ok: false,
      error: 'A reason is required for administrative status changes.',
    };
  }

  return {
    ok: true,
    data: { status, reason: reason.slice(0, 255) },
  };
}
