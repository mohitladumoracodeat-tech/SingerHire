import { AppError } from './errors.js';

export function getSmtpConfig() {
  return {
    host: String(process.env.SMTP_HOST || '').trim(),
    port: Number(process.env.SMTP_PORT || 587),
    user: String(process.env.SMTP_USER || '').trim(),
    pass: String(process.env.SMTP_PASS || '').trim(),
    from: String(process.env.SMTP_FROM || process.env.SMTP_USER || '').trim(),
  };
}

export function getBrevoConfig() {
  return {
    apiKey: String(process.env.BREVO_API_KEY || '').trim(),
    fromEmail: String(
      process.env.MAIL_FROM || process.env.SMTP_FROM || process.env.SMTP_USER || ''
    ).trim(),
    fromName: String(process.env.MAIL_FROM_NAME || 'SingerHire').trim(),
  };
}

export function getEmailProvider() {
  return String(process.env.EMAIL_PROVIDER || 'smtp').trim().toLowerCase();
}

export function isSmtpConfigured() {
  const cfg = getSmtpConfig();
  return Boolean(cfg.host && cfg.user && cfg.pass && cfg.from);
}

export function isBrevoConfigured() {
  const cfg = getBrevoConfig();
  return Boolean(cfg.apiKey && cfg.fromEmail);
}

async function createSmtpTransporter() {
  if (!isSmtpConfigured()) {
    throw new AppError(
      'Email OTP delivery is not configured on this server (missing SMTP_HOST, SMTP_USER, SMTP_PASS, SMTP_FROM).',
      503
    );
  }

  let nodemailer;
  try {
    nodemailer = await import('nodemailer');
  } catch {
    throw new AppError(
      'Email transport package (nodemailer) is not installed on the server.',
      503
    );
  }

  const cfg = getSmtpConfig();
  return nodemailer.default.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.port === 465,
    requireTLS: cfg.port === 587,
    auth: {
      user: cfg.user,
      pass: cfg.pass,
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
  });
}

export async function verifySmtpConnection() {
  const transporter = await createSmtpTransporter();
  try {
    await transporter.verify();
    const cfg = getSmtpConfig();
    return { ok: true, host: cfg.host, port: cfg.port };
  } catch {
    throw new AppError(
      'SMTP server connection verification failed. Check SMTP host, port, and credentials.',
      502
    );
  }
}

async function sendViaBrevoApi({ to, subject, textContent, htmlContent }) {
  if (!isBrevoConfigured()) {
    throw new AppError(
      'Email OTP delivery is not configured on this server (missing BREVO_API_KEY or MAIL_FROM).',
      503
    );
  }

  const cfg = getBrevoConfig();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);

  let res;
  try {
    res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'api-key': cfg.apiKey,
      },
      body: JSON.stringify({
        sender: {
          email: cfg.fromEmail,
          name: cfg.fromName || 'SingerHire',
        },
        to: [{ email: to }],
        subject,
        textContent,
        htmlContent,
      }),
      signal: controller.signal,
    });
  } catch {
    throw new AppError(
      'Unable to send verification email right now. Please try again later.',
      502
    );
  } finally {
    clearTimeout(timer);
  }

  if (res.status === 401 || res.status === 403) {
    throw new AppError(
      'Email delivery authentication failed on this server. Please try again later.',
      502
    );
  }

  if (res.status === 429) {
    throw new AppError(
      'Email service is temporarily rate-limited. Please try again shortly.',
      503
    );
  }

  if (!res.ok) {
    throw new AppError(
      'Unable to send verification email right now. Please try again later.',
      502
    );
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  return { messageId: data?.messageId || '' };
}

export async function sendResetOtpEmail({ to, otp }) {
  const subject = 'SingerHire Password Reset Verification Code';
  const textContent = `Your SingerHire password reset OTP is ${otp}. It expires in 5 minutes. Do not share this code with anyone.`;
  const htmlContent = `
        <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #E2E8F0; border-radius: 12px;">
          <h2 style="color: #0F172A; margin-top: 0;">SingerHire Password Reset</h2>
          <p style="color: #475569; font-size: 14px;">Use the verification code below to reset your password. This code expires in <strong>5 minutes</strong>.</p>
          <div style="margin: 20px 0; padding: 14px; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; text-align: center; font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #2563EB;">
            ${otp}
          </div>
          <p style="color: #64748B; font-size: 12px; margin-bottom: 0;">If you did not request a password reset, you can safely ignore this email.</p>
        </div>
      `;

  if (getEmailProvider() === 'brevo') {
    return sendViaBrevoApi({ to, subject, textContent, htmlContent });
  }

  const transporter = await createSmtpTransporter();
  const cfg = getSmtpConfig();

  try {
    const info = await transporter.sendMail({
      from: cfg.from,
      to,
      subject,
      text: textContent,
      html: htmlContent,
    });
    return { messageId: info?.messageId || '' };
  } catch {
    throw new AppError(
      'Unable to send verification email right now. Please try again later.',
      502
    );
  }
}
