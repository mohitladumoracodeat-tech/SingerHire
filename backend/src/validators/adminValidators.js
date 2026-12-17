export const VALID_APPROVAL_STATUSES = [
  'Approved',
  'Changes Requested',
  'Rejected',
  'Suspended',
];

export function validatePositiveUserId(rawId) {
  const num = Number(rawId);
  if (!Number.isInteger(num) || num <= 0) {
    return { ok: false, error: 'Invalid user ID.' };
  }
  return { ok: true, id: num };
}

export function validateSingerApprovalUpdate(body) {
  const status = String(body?.status || '').trim();
  const reason = String(body?.reason || '').trim();

  if (!VALID_APPROVAL_STATUSES.includes(status)) {
    return { ok: false, error: 'Invalid singer approval status.' };
  }

  if (
    ['Changes Requested', 'Rejected', 'Suspended'].includes(status) &&
    !reason
  ) {
    return {
      ok: false,
      error: `A reason is required when marking a singer as ${status}.`,
    };
  }

  return {
    ok: true,
    data: { status, reason: reason.slice(0, 500) },
  };
}
