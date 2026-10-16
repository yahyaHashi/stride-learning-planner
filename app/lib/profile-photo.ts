export const maxPhotoBytes = 5 * 1024 * 1024;
export const photoTypes = ['image/jpeg', 'image/png', 'image/webp'] as const;

export function photoContentType(bytes: Uint8Array): typeof photoTypes[number] | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  if (bytes.length >= 8 && [137,80,78,71,13,10,26,10].every((value,index) => bytes[index] === value)) return 'image/png';
  if (bytes.length >= 12 && String.fromCharCode(...bytes.slice(0,4)) === 'RIFF' && String.fromCharCode(...bytes.slice(8,12)) === 'WEBP') return 'image/webp';
  return null;
}

// Bound multipart parsing even when Content-Length is absent or inaccurate.
export async function boundedPhotoBody(request: Request): Promise<ArrayBuffer> {
  const limit = maxPhotoBytes + 64 * 1024;
  if (Number(request.headers.get('content-length')) > limit) throw new Error('Photo request is too large.');
  const reader = request.body?.getReader();
  if (!reader) throw new Error('Choose a photo to upload.');
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    while (true) {
      const {value,done} = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > limit) { await reader.cancel(); throw new Error('Photo request is too large.'); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const result = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) { result.set(chunk,offset); offset += chunk.byteLength; }
  return result.buffer;
}
