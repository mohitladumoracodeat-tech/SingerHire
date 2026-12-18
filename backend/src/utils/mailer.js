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

export function isSmtpConfigured() {
  const cfg = getSmtpConfig();
  return Boolean(cfg.host && cfg.user && cfg.pass && cfg.from);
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

export async function sendResetOtpEmail({ to, otp }) {
  const transporter = await createSmtpTransporter();
  const cfg = getSmtpConfig();

  try {
    const info = await transporter.sendMail({
      from: cfg.from,
      to,
      subject: 'SingerHire Password Reset Verification Code',
      text: `Your SingerHire password reset OTP is ${otp}. It expires in 5 minutes. Do not share this code with anyone.`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #E2E8F0; border-radius: 12px;">
          <h2 style="color: #0F172A; margin-top: 0;">SingerHire Password Reset</h2>
          <p style="color: #475569; font-size: 14px;">Use the verification code below to reset your password. This code expires in <strong>5 minutes</strong>.</p>
          <div style="margin: 20px 0; padding: 14px; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; text-align: center; font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #2563EB;">
            ${otp}
          </div>
          <p style="color: #64748B; font-size: 12px; margin-bottom: 0;">If you did not request a password reset, you can safely ignore this email.</p>
        </div>
      `,
    });
    return { messageId: info?.messageId || '' };
  } catch {
    throw new AppError(
      'Unable to send verification email right now. Please try again later.',
      502
    );
  }
}
