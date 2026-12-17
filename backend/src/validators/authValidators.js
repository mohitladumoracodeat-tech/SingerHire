export function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export function normalizeMobile(mobile) {
  return String(mobile || '').replace(/\D/g, '').trim();
}

export function validateUserRegistration(body) {
  const name = String(body?.name || '').trim();
  const email = normalizeEmail(body?.email);
  const mobile = normalizeMobile(body?.mobile);
  const password = String(body?.password || '');
  const city = String(body?.city || '').trim();

  if (!name) return { ok: false, error: 'Full name is required.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: 'Valid email is required.' };
  }
  if (!/^\d{10}$/.test(mobile)) {
    return { ok: false, error: 'Valid 10-digit mobile number is required.' };
  }
  if (password.length < 6) {
    return { ok: false, error: 'Password must be at least 6 characters.' };
  }
  if (!city) return { ok: false, error: 'City is required.' };

  return {
    ok: true,
    data: { name, email, mobile, password, city },
  };
}

export function validateSingerRegistration(body) {
  const fullName = String(body?.fullName || body?.name || '').trim();
  const stageName = String(body?.stageName || fullName).trim();
  const email = normalizeEmail(body?.email);
  const mobile = normalizeMobile(body?.mobile);
  const password = String(body?.password || '');
  const city = String(body?.city || '').trim();
  const primaryGenre = String(body?.primaryGenre || '').trim();
  const languages = Array.isArray(body?.languages) ? body.languages : [];

  if (!fullName) return { ok: false, error: 'Full name is required.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: 'Valid email is required.' };
  }
  if (!/^\d{10}$/.test(mobile)) {
    return { ok: false, error: 'Valid 10-digit mobile number is required.' };
  }
  if (password.length < 6) {
    return { ok: false, error: 'Password must be at least 6 characters.' };
  }
  if (!city) return { ok: false, error: 'City is required.' };
  if (!primaryGenre) return { ok: false, error: 'Primary genre is required.' };
  if (languages.length === 0) {
    return { ok: false, error: 'At least one language is required.' };
  }

  return {
    ok: true,
    data: {
      fullName,
      stageName,
      email,
      mobile,
      password,
      city,
      primaryGenre,
      additionalGenres: Array.isArray(body?.additionalGenres) ? body.additionalGenres : [],
      languages,
      performanceType: String(body?.performanceType || 'Solo').trim(),
      experienceYears: Math.max(0, Number(body?.experienceYears || 0) || 0),
      bio: String(body?.bio || '').trim(),
      location: String(body?.location || '').trim(),
      socialLink: String(body?.socialLink || '').trim(),
      eventTypes: Array.isArray(body?.eventTypes) ? body.eventTypes : [],
      startingPrice: Math.max(0, Number(body?.startingPrice || 0) || 0),
      pricingUnit: String(body?.pricingUnit || 'Per Event').trim(),
      serviceDescription: String(body?.serviceDescription || '').trim(),
    },
  };
}

export function validateLogin(body) {
  const rawIdentifier = String(body?.identifier || '').trim();
  const password = String(body?.password || '');

  if (!rawIdentifier || !password) {
    return { ok: false, error: 'Identifier and password are required.' };
  }

  const isEmail = rawIdentifier.includes('@');
  const identifier = isEmail
    ? normalizeEmail(rawIdentifier)
    : normalizeMobile(rawIdentifier);

  if (!identifier) {
    return { ok: false, error: 'Valid email or mobile number is required.' };
  }

  return { ok: true, data: { identifier, password } };
}

export function validateForgotPassword(body) {
  const rawIdentifier = String(body?.identifier || '').trim();
  if (!rawIdentifier) {
    return { ok: false, error: 'Email or mobile number is required.' };
  }

  const isEmail = rawIdentifier.includes('@');
  if (isEmail) {
    const email = normalizeEmail(rawIdentifier);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { ok: false, error: 'Please enter a valid email address.' };
    }
    return { ok: true, data: { isEmail: true, identifier: email } };
  }

  const mobile = normalizeMobile(rawIdentifier);
  if (!/^\d{10}$/.test(mobile) || /[a-zA-Z]/.test(rawIdentifier)) {
    return {
      ok: false,
      error: 'Please enter a valid email address or 10-digit mobile number.',
    };
  }
  return { ok: true, data: { isEmail: false, identifier: mobile } };
}

export function validateOtpRequest(body) {
  const email = normalizeEmail(body?.email || body?.identifier);
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: 'Please enter a valid registered email address.' };
  }
  return { ok: true, data: { email } };
}

export function validateOtpVerify(body) {
  const email = normalizeEmail(body?.email);
  const otp = String(body?.otp || '').trim();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: 'Valid email is required.' };
  }
  if (!/^\d{6}$/.test(otp)) {
    return { ok: false, error: 'Enter the 6-digit verification code.' };
  }
  return { ok: true, data: { email, otp } };
}

export function validateOtpResetPassword(body) {
  const email = normalizeEmail(body?.email);
  const resetToken = String(body?.resetToken || '').trim();
  const newPassword = String(body?.newPassword || '');
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: 'Valid email is required.' };
  }
  if (!resetToken) {
    return { ok: false, error: 'OTP verification token is required.' };
  }
  if (newPassword.length < 6) {
    return { ok: false, error: 'New password must be at least 6 characters.' };
  }
  return { ok: true, data: { email, resetToken, newPassword } };
}
