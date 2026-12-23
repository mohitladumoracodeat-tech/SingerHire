import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import sharp from 'sharp';
import {
  compressImageBuffer,
  optimizeImageInput,
} from '../src/services/imageCompressionService.js';

async function makeTestImage({ width, height, format = 'png' }) {
  const raw = crypto.randomBytes(width * height * 3);
  const s = sharp(raw, { raw: { width, height, channels: 3 } });
  return format === 'jpeg' ? s.jpeg({ quality: 95 }).toBuffer() : s.png().toBuffer();
}

test('ImageCompressionService: resizes oversized PNG to WebP within profile preset (800x800)', async () => {
  const bigPng = await makeTestImage({ width: 1200, height: 900, format: 'png' });
  const res = await compressImageBuffer(bigPng, 'profile');
  assert.equal(res.format, 'webp');
  assert.ok(res.width <= 800 && res.height <= 800);
  assert.equal(res.width, 800);
  assert.equal(res.height, 600); // aspect ratio preserved (4:3)
  assert.ok(res.compressedBytes < res.originalBytes);
  assert.ok(res.dataUrl.startsWith('data:image/webp;base64,'));
});

test('ImageCompressionService: compresses JPEG to WebP within cover preset (1600x900)', async () => {
  const bigJpeg = await makeTestImage({ width: 2400, height: 1600, format: 'jpeg' });
  const res = await compressImageBuffer(bigJpeg, 'cover');
  assert.equal(res.format, 'webp');
  assert.ok(res.width <= 1600 && res.height <= 900);
  assert.ok(res.compressedBytes < res.originalBytes);
});

test('ImageCompressionService: compresses portfolio preset (1600x1600) and passes through external URLs', async () => {
  const portJpeg = await makeTestImage({ width: 1800, height: 1800, format: 'jpeg' });
  const res = await optimizeImageInput(`data:image/jpeg;base64,${portJpeg.toString('base64')}`, 'portfolio');
  assert.equal(res.format, 'webp');
  assert.equal(res.width, 1600);
  assert.equal(res.height, 1600);

  const ext = await optimizeImageInput('https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&q=80', 'profile');
  assert.equal(ext.skipped, true);
  assert.equal(ext.value, 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&q=80');

  const empty = await optimizeImageInput('', 'profile');
  assert.equal(empty.value, null);
});

test('ImageCompressionService: rejects corrupted, unsupported, and oversized (>5MB decoded) inputs', async () => {
  // Corrupted
  await assert.rejects(
    () => compressImageBuffer(Buffer.from('not-an-image-at-all'), 'profile'),
    (err) => err.statusCode === 400
  );

  // Oversized decoded (>5MB)
  await assert.rejects(
    () => compressImageBuffer(Buffer.alloc(5 * 1024 * 1024 + 1, 1), 'profile'),
    (err) => err.statusCode === 413
  );

  // Invalid format string
  await assert.rejects(
    () => optimizeImageInput('javascript:alert(1)', 'profile'),
    (err) => err.statusCode === 400
  );
});
