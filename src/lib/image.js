import { supabase } from './supabaseClient.js';

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/avif']; // no SVG, ever
const MAX_BYTES = 5 * 1024 * 1024;

export function validateImage(file) {
  if (!ALLOWED.includes(file.type)) throw new Error('Only JPG, PNG, WebP or AVIF images are allowed.');
  if (file.size > MAX_BYTES) throw new Error('Each image must be 5 MB or smaller.');
}

// Re-encode through a canvas: converts to WebP, resizes, and strips EXIF/GPS metadata.
export async function compressToWebP(file, maxSide = 1600, quality = 0.82) {
  validateImage(file);
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  canvas.getContext('2d').drawImage(bitmap, 0, 0, w, h);
  const blob = await new Promise((res) => canvas.toBlob(res, 'image/webp', quality));
  if (!blob) throw new Error('Could not process image.');
  return { blob, width: w, height: h };
}

// Compress, upload to a public bucket, return the public URL.
export async function uploadImage(file, bucket, folder = '') {
  const { blob } = await compressToWebP(file);
  const name = `${folder ? `${folder}/` : ''}${crypto.randomUUID()}.webp`;
  const { error } = await supabase.storage.from(bucket).upload(name, blob, {
    contentType: 'image/webp',
    cacheControl: '31536000',
  });
  if (error) throw new Error('Upload failed. Check your permissions.');
  const { data } = supabase.storage.from(bucket).getPublicUrl(name);
  return { url: data.publicUrl, path: name };
}

export async function removeImage(bucket, url) {
  const marker = `/object/public/${bucket}/`;
  const i = url.indexOf(marker);
  if (i < 0) return;
  await supabase.storage.from(bucket).remove([decodeURIComponent(url.slice(i + marker.length))]);
}
