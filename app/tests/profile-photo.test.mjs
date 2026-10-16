import test from 'node:test';
import assert from 'node:assert/strict';
import { boundedPhotoBody, maxPhotoBytes, photoContentType } from '../lib/profile-photo.ts';

test('photo signatures reject SVG/HTML and mismatched formats', () => {
  assert.equal(photoContentType(new TextEncoder().encode('<svg onload="alert(1)">')),null);
  assert.equal(photoContentType(new TextEncoder().encode('<html>not a photo</html>')),null);
  assert.equal(photoContentType(Uint8Array.from([137,80,78,71,13,10,26,10])),'image/png');
  assert.equal(photoContentType(Uint8Array.from([255,216,255])),'image/jpeg');
  assert.equal(photoContentType(new TextEncoder().encode('RIFF1234WEBP')),'image/webp');
  assert.equal(photoContentType(new TextEncoder().encode('RIFF1234WAVE')),null);
});

test('body limit applies to streaming requests without Content-Length', async () => {
  let cancelled = false;
  const stream = new ReadableStream({
    start(controller) { controller.enqueue(new Uint8Array(maxPhotoBytes + 64 * 1024 + 1)); },
    cancel() { cancelled = true; },
  });
  const request = new Request('http://127.0.0.1/api/profile/photo',{method:'POST',body:stream,duplex:'half'});
  await assert.rejects(boundedPhotoBody(request),/too large/);
  assert.equal(cancelled,true);
});

test('multipart body is preserved and rejects declared oversized requests', async () => {
  const request = new Request('http://127.0.0.1/api/profile/photo',{method:'POST',body:'photo content'});
  assert.equal(new TextDecoder().decode(await boundedPhotoBody(request)),'photo content');
  const oversized = new Request('http://127.0.0.1/api/profile/photo',{method:'POST',body:'x',headers:{'content-length':String(maxPhotoBytes * 2)}});
  await assert.rejects(boundedPhotoBody(oversized),/too large/);
});
