export type PhotoPosition = { x: number; y: number };
export type PhotoCrop = { x: number; y: number; size: number; center: PhotoPosition };

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** Source-pixel coordinates, shared by the visible preview and exported image. */
export function getPhotoCrop(width: number, height: number, zoom: number, position: PhotoPosition): PhotoCrop {
  const size = Math.min(width, height) / clamp(zoom, 1, 3);
  const centerX = clamp(position.x * width, size / 2, width - size / 2);
  const centerY = clamp(position.y * height, size / 2, height - size / 2);
  return { x: centerX - size / 2, y: centerY - size / 2, size, center: { x: centerX / width, y: centerY / height } };
}

export async function exportPhotoCrop(image: HTMLImageElement, crop: PhotoCrop): Promise<File> {
  const canvas = document.createElement('canvas');
  // Keep small photos at their source resolution; cap large avatars at 1024px.
  canvas.width = canvas.height = Math.max(1, Math.min(1024, Math.round(crop.size)));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Your browser could not prepare this photo. Try another browser.');
  context.imageSmoothingQuality = 'high';
  context.drawImage(image, crop.x, crop.y, crop.size, crop.size, 0, 0, canvas.width, canvas.height);
  // PNG preserves transparency and avoids introducing another lossy encode.
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(value => {
    if (value) resolve(value);
    else reject(new Error('This photo could not be prepared. Choose another photo.'));
  }, 'image/png'));
  return new File([blob], 'profile-photo.png', { type: 'image/png' });
}
