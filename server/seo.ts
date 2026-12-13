import type { Request } from 'express';

const SAFE_HOST_REGEX = /^[a-zA-Z0-9.-]+(:\d{1,5})?$/;

function normalizeOrigin(rawUrl: string | undefined): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed === 'MY_APP_URL') return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

export function resolvePublicBaseUrl(req?: Request): string | null {
  const envOrigin =
    normalizeOrigin(process.env.RENDER_EXTERNAL_URL) ||
    normalizeOrigin(process.env.SITE_URL) ||
    normalizeOrigin(process.env.PUBLIC_URL) ||
    normalizeOrigin(process.env.APP_URL);

  if (envOrigin) {
    return envOrigin;
  }

  if (!req) return null;

  const rawHost = (req.get('x-forwarded-host') || req.get('host') || '').split(',')[0].trim();
  if (!rawHost || !SAFE_HOST_REGEX.test(rawHost)) {
    return null;
  }

  const forwardedProto = (req.get('x-forwarded-proto') || '').split(',')[0].trim().toLowerCase();
  const isHttps =
    forwardedProto === 'https' ||
    req.secure ||
    rawHost.endsWith('.onrender.com') ||
    rawHost.endsWith('.run.app');

  return `${isHttps ? 'https' : 'http'}://${rawHost}`;
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeXml(value: string): string {
  return escapeHtmlAttr(value).replace(/'/g, '&apos;');
}

export function buildRobotsTxt(baseUrl: string | null): string {
  const lines = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /api/',
  ];

  if (baseUrl) {
    lines.push('', `Sitemap: ${baseUrl}/sitemap.xml`);
  }

  return `${lines.join('\n')}\n`;
}

export function buildSitemapXml(baseUrl: string): string {
  const canonicalHome = `${baseUrl}/`;
  const lastMod = new Date().toISOString().split('T')[0];

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${escapeXml(canonicalHome)}</loc>
    <lastmod>${lastMod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>
`;
}

export function injectSeoIntoHtml(html: string, baseUrl: string | null): string {
  if (!baseUrl) return html;

  const canonicalUrl = `${baseUrl}/`;
  const ogImageUrl = `${baseUrl}/src/assets/images/hero_presentation_stage_1797147265053.jpg`;
  const safeCanonical = escapeHtmlAttr(canonicalUrl);
  const safeImage = escapeHtmlAttr(ogImageUrl);

  const dynamicHeadTags = [
    `    <link rel="canonical" href="${safeCanonical}" />`,
    `    <meta property="og:url" content="${safeCanonical}" />`,
    `    <meta property="og:image" content="${safeImage}" />`,
    `    <meta name="twitter:image" content="${safeImage}" />`,
  ].join('\n');

  let output = html.replace('    <!-- SEO_DYNAMIC_CANONICAL_TAGS -->', dynamicHeadTags);

  // Also add url to Schema.org JSON-LD safely
  output = output.replace(
    '"isAccessibleForFree": true',
    `"url": ${JSON.stringify(canonicalUrl)},\n      "isAccessibleForFree": true`
  );

  return output;
}
