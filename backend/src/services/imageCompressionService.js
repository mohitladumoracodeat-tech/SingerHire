import sharp from 'sharp';
import { AppError } from '../utils/errors.js';

export const IMAGE_PRESETS = {
  profile: { width: 800, height: 800, quality: 80, effort: 4 },
  cover: { width: 1600, height: 900, quality: 80, effort: 4 },
  portfolio: { width: 1600, height: 1600, quality: 80, effort: 4 },
  default: { width: 1200, height: 1200, quality: 80, effort: 4 },
};

const ALLOWED_FORMATS = new Set(['jpeg', 'png', 'webp']);
const MAX_DECODED_BYTES = 5 * 1024 * 1024; // 5 MB raw decoded image limit
const MAX_INPUT_PIXELS = 25_000_000; // Decompression-bomb guard

const DATA_URL_RE = /^data:([^;,]+);base64,([A-Za-z0-9+/=\s]+)$/;

export async function compressImageBuffer(inputBuffer, presetName = 'default') {
  if (!Buffer.isBuffer(inputBuffer) || inputBuffer.length === 0) {
    throw new AppError('Invalid image data.', 400);
  }
  if (inputBuffer.length > MAX_DECODED_BYTES) {
    throw new AppError('Image exceeds the maximum allowed size of 5 MB.', 413);
  }

  const preset = IMAGE_PRESETS[presetName] || IMAGE_PRESETS.default;

  let meta;
  try {
    meta = await sharp(inputBuffer, { limitInputPixels: MAX_INPUT_PIXELS }).metadata();
  } catch {
    throw new AppError('Corrupted or unsupported image file.', 400);
  }

  if (!meta?.format || !ALLOWED_FORMATS.has(meta.format)) {
    throw new AppError(
      'Unsupported image format. Only JPEG, PNG, and WebP images are allowed.',
      400
    );
  }

  try {
    const { data, info } = await sharp(inputBuffer, {
      limitInputPixels: MAX_INPUT_PIXELS,
    })
      .rotate()
      .resize({
        width: preset.width,
        height: preset.height,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .webp({
        quality: preset.quality,
        effort: preset.effort,
      })
      .toBuffer({ resolveWithObject: true });

    return {
      buffer: data,
      dataUrl: `data:image/webp;base64,${data.toString('base64')}`,
      originalBytes: inputBuffer.length,
      compressedBytes: data.length,
      width: info.width,
      height: info.height,
      format: info.format,
      inputFormat: meta.format,
      skipped: false,
    };
  } catch {
    throw new AppError('Unable to process and optimize the uploaded image.', 400);
  }
}

export async function optimizeImageInput(rawValue, presetName = 'default') {
  const value = String(rawValue || '').trim();
  if (!value) {
    return { value: null, skipped: true };
  }

  // Pass through existing external URLs untouched
  if (/^https?:\/\//i.test(value)) {
    return { value, skipped: true };
  }

  const match = value.match(DATA_URL_RE);
  if (!match) {
    throw new AppError('Invalid image format. Provide a JPEG, PNG, or WebP image.', 400);
  }

  let inputBuffer;
  try {
    inputBuffer = Buffer.from(match[2], 'base64');
  } catch {
    throw new AppError('Invalid Base64 image encoding.', 400);
  }

  const result = await compressImageBuffer(inputBuffer, presetName);
  return { ...result, value: result.dataUrl };
}

export async function compressImageOrPassthrough(rawValue, presetName = 'default') {
  const result = await optimizeImageInput(rawValue, presetName);
  return result.value;
}
