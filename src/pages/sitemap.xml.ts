import type { APIRoute } from 'astro';

import { brand } from '@/data/brand';
import { listActiveMenuProducts } from '@/lib/db/products';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export const GET: APIRoute = async () => {
  const baseUrl = brand.siteUrl.replace(/\/$/, '');

  let productEntries: Array<{ loc: string; lastmod?: string }> = [];
  try {
    const products = await listActiveMenuProducts();
    productEntries = products
      .filter((product) => product.category !== 'adicionales')
      .map((product) => ({
        loc: `${baseUrl}/producto/${encodeURIComponent(product.slug || product.id)}`,
        lastmod: product.updated_at ? new Date(product.updated_at).toISOString().split('T')[0] : undefined,
      }));
  } catch {
    productEntries = [];
  }

  const today = new Date().toISOString().split('T')[0];

  const urls = [
    `  <url>\n    <loc>${escapeXml(`${baseUrl}/`)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>1.0</priority>\n  </url>`,
    ...productEntries.map(
      (entry) =>
        `  <url>\n    <loc>${escapeXml(entry.loc)}</loc>${entry.lastmod ? `\n    <lastmod>${entry.lastmod}</lastmod>` : ''}\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>`,
    ),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;

  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
