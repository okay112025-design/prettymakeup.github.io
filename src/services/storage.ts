import { apiRequest } from './api';

export interface UploadedImageResult {
  url: string;
  path: string;
}

const MAX_BYTES_AFTER_COMPRESSION = 5 * 1024 * 1024; // 5 MB

/**
 * Compresses an image file in the browser using an offscreen canvas.
 * Resizes proportionally to maxDimension (1200px) and encodes as JPEG 0.8.
 */
export async function compressImageFile(
  file: File,
  maxDimension = 1200,
  quality = 0.8
): Promise<{ blob: Blob; dataUrl: string }> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not read that image. Please try another photo.'));
      el.src = objectUrl;
    });

    let { width, height } = img;
    if (width > maxDimension || height > maxDimension) {
      if (width >= height) {
        height = Math.round((height * maxDimension) / width);
        width = maxDimension;
      } else {
        width = Math.round((width * maxDimension) / height);
        height = maxDimension;
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, width);
    canvas.height = Math.max(1, height);
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Your browser could not process this photo.');
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => {
          if (result) resolve(result);
          else reject(new Error('Image compression failed.'));
        },
        'image/jpeg',
        quality
      );
    });

    if (blob.size > MAX_BYTES_AFTER_COMPRESSION) {
      throw new Error('Image is still larger than 5 MB after compression. Please pick a smaller photo.');
    }

    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    return { blob, dataUrl };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function uploadImageAsset(
  file: File,
  folder: 'products' | 'gallery' | 'hero',
  onProgress?: (percent: number) => void
): Promise<UploadedImageResult> {
  onProgress?.(20);
  const { dataUrl } = await compressImageFile(file, 1200, 0.8);
  onProgress?.(60);

  const uploaded = await apiRequest<UploadedImageResult>(
    '/api/uploads',
    {
      method: 'POST',
      body: JSON.stringify({
        folder,
        mimeType: 'image/jpeg',
        dataBase64: dataUrl,
      }),
    },
    true
  );

  onProgress?.(100);
  return uploaded;
}
