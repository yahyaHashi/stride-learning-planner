import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { hasSupabaseConfig } from '@/lib/supabase/config';
import { requestOrigin } from '@/lib/api';
import { boundedPhotoBody, maxPhotoBytes, photoContentType } from '@/lib/profile-photo';

export const dynamic = 'force-dynamic';
const headers = {'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
const respond = (error: string, status: number) => NextResponse.json({error},{status,headers});
async function authenticatedClient() {
  if (!hasSupabaseConfig()) return {error:respond('Database is not configured.',503)};
  const supabase = await createClient();
  const {data:{user},error} = await supabase.auth.getUser();
  if (error || !user) return {error:respond('Sign in to manage your profile photo.',401)};
  return {supabase,user};
}

export async function GET(request: Request) {
  const auth = await authenticatedClient();
  if (auth.error) return auth.error;
  // Never accept another account's path from the request. Storage applies owner RLS too.
  const {data,error} = await auth.supabase.storage.from('avatars').download(`${auth.user.id}/avatar`);
  if (error || !data) {
    if (error && 'statusCode' in error && ['404','400'].includes(String(error.statusCode))) {
      return new Response(null,{status:307,headers:{...headers,Location:new URL('/assets/screens/40-your-profile/ui/avatar-placeholder.svg',request.url).href}});
    }
    return respond('Your profile photo could not be loaded.',503);
  }
  if (!['image/jpeg','image/png','image/webp'].includes(data.type)) return respond('Unsupported profile photo.',415);
  return new Response(data,{headers:{...headers,'Content-Type':data.type}});
}

export async function POST(request: Request) {
  if (request.headers.get('origin') !== requestOrigin(request)) return respond('This request must come from your learning space.',403);
  const auth = await authenticatedClient();
  if (auth.error) return auth.error;
  if (!request.headers.get('content-type')?.startsWith('multipart/form-data;')) return respond('Choose a photo to upload.',400);
  let form: FormData;
  try {
    const body = await boundedPhotoBody(request);
    form = await new Response(body,{headers:{'Content-Type':request.headers.get('content-type')!}}).formData();
  } catch (cause) {
    if (cause instanceof Error && cause.message.includes('too large')) return respond('Choose a photo smaller than 5 MB.',413);
    return respond('Your photo could not be read.',400);
  }
  const photo = form.get('photo');
  if (!(photo instanceof File) || photo.size === 0) return respond('Choose a photo to upload.',400);
  if (photo.size > maxPhotoBytes) return respond('Choose a photo smaller than 5 MB.',413);
  const bytes = new Uint8Array(await photo.arrayBuffer());
  const contentType = photoContentType(bytes);
  if (!contentType || contentType !== photo.type) return respond('Choose a JPG, PNG or WebP photo.',415);
  const {error} = await auth.supabase.storage.from('avatars').upload(`${auth.user.id}/avatar`,bytes,{contentType,upsert:true,cacheControl:'0'});
  if (error) return respond('Your photo could not be saved. Please try again.',503);
  return NextResponse.json({saved:true},{headers});
}
