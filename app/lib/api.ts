import { NextResponse } from 'next/server';
export const jsonResponse = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } });
export class RequestError extends Error { constructor(message: string, public status = 400) { super(message); } }
export function requestOrigin(request: Request) {
  const url = new URL(request.url);
  // Next's dev server can normalize request.url to localhost; Host retains the browser destination.
  return `${url.protocol}//${request.headers.get('host') ?? url.host}`;
}
export async function readMutation(request: Request, limit = 8192, format: 'json' | 'form' = 'json') {
  if (request.headers.get('origin') !== requestOrigin(request)) throw new RequestError('This request must come from your learning space.', 403);
  if (Number(request.headers.get('content-length')) > limit) throw new RequestError('Request is too large.', 413);
  const reader = request.body?.getReader();
  if (!reader) throw new RequestError('Supply a JSON body.');
  let bytes = 0;
  let text = '';
  const decoder = new TextDecoder();
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > limit) { await reader.cancel(); throw new RequestError('Request is too large.', 413); }
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
    return format === 'form' ? Object.fromEntries(new URLSearchParams(text)) : JSON.parse(text) as unknown;
  } catch (error) {
    if (error instanceof RequestError) throw error;
    throw new RequestError('Use a valid JSON body.');
  }
}
