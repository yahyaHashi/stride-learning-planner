import type { MetadataRoute } from 'next';

// Stride is an account workspace. This is crawl guidance, not access control.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', disallow: '/' } };
}
