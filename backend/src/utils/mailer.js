import { AppError } from './errors.js';

export function getSmtpConfig() {
  return {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT || 587),
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || process.env.SMTP_USER || '',
  };
}

export function isSmtpConfigured() {
  const cfg = getSmtpConfig();
  return Boolean(cfg.host && cfg.user && cfg.pass && cfg.from);
}

export async function sendResetOtpEmail({ to, otp }) {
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
  const transporter = nodemailer.default.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.port === 465,
    auth: { user: cfg.user, pass: cfg.pass },
  });

  await transporter.sendMail({
    from: cfg.from,
    to,
    subject: 'SingerHire Password Reset Verification Code',
    text: `Your SingerHire password reset OTP is ${otp}. It expires in 10 minutes. Do not share this code with anyone.`,
  });
}
