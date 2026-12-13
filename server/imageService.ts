import type { SlideImage } from '../src/types/presentation.ts';

const ALLOWED_IMAGE_HOSTS = new Set([
  'upload.wikimedia.org',
  'thumb.wikimedia.org',
  'commons.wikimedia.org',
  'api.openverse.org',
  'live.staticflickr.com',
]);

const ALLOWED_PROXY_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const MAX_PROXY_IMAGE_BYTES = 8 * 1024 * 1024;

const FALLBACK_STUDIO_IMAGES: SlideImage[] = [
  {
    url: '/src/assets/images/hero_presentation_stage_1797147265053.jpg',
    thumbnailUrl: '/src/assets/images/hero_presentation_stage_1797147265053.jpg',
    title: 'Executive Strategy Briefing Room',
    author: 'SlideCraft Studio',
    license: 'Built-in Studio Asset',
    sourceName: 'SlideCraft Studio',
    sourceUrl: 'https://commons.wikimedia.org',
    alt: 'Modern executive strategy briefing room with navy paneling and natural light',
  },
  {
    url: '/src/assets/images/slide_sample_architecture_1797147265489.jpg',
    thumbnailUrl: '/src/assets/images/slide_sample_architecture_1797147265489.jpg',
    title: 'Modular Architecture Data Sculpture',
    author: 'SlideCraft Studio',
    license: 'Built-in Studio Asset',
    sourceName: 'SlideCraft Studio',
    sourceUrl: 'https://commons.wikimedia.org',
    alt: 'Isometric layered frosted glass and navy aluminum geometric blocks',
  },
  {
    url: '/src/assets/images/slide_sample_collaboration_1797147266526.jpg',
    thumbnailUrl: '/src/assets/images/slide_sample_collaboration_1797147266526.jpg',
    title: 'Strategy Storyboard Workshop',
    author: 'SlideCraft Studio',
    license: 'Built-in Studio Asset',
    sourceName: 'SlideCraft Studio',
    sourceUrl: 'https://commons.wikimedia.org',
    alt: 'Two strategists reviewing presentation storyboards at an oak table',
  },
  {
    url: '/src/assets/images/layout_studio_preview_1797147266184.jpg',
    thumbnailUrl: '/src/assets/images/layout_studio_preview_1797147266184.jpg',
    title: 'Editorial Layout Desk',
    author: 'SlideCraft Studio',
    license: 'Built-in Studio Asset',
    sourceName: 'SlideCraft Studio',
    sourceUrl: 'https://commons.wikimedia.org',
    alt: 'Minimalist designer workspace with architectural storyboard cards',
  },
];

function stripHtmlTags(input: string): string {
  return input
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function isSafeHttpsUrl(rawUrl: string | undefined): boolean {
  if (!rawUrl) return false;
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

interface WikimediaPage {
  title?: string;
  imageinfo?: Array<{
    url?: string;
    thumburl?: string;
    descriptionurl?: string;
    mime?: string;
    width?: number;
    height?: number;
    extmetadata?: {
      Artist?: { value?: string };
      LicenseShortName?: { value?: string };
      ObjectName?: { value?: string };
      ImageDescription?: { value?: string };
    };
  }>;
}

export async function searchWikimediaImages(
  query: string,
  limit = 6
): Promise<{ images: SlideImage[]; source: 'wikimedia' | 'fallback' }> {
  const cleanQuery = query.trim().slice(0, 120) || 'modern architecture technology';
  const safeLimit = Math.max(1, Math.min(12, limit));

  try {
    const endpoint = new URL('https://commons.wikimedia.org/w/api.php');
    endpoint.searchParams.set('action', 'query');
    endpoint.searchParams.set('generator', 'search');
    endpoint.searchParams.set('gsrnamespace', '6');
    endpoint.searchParams.set('gsrsearch', `${cleanQuery} filetype:bitmap`);
    endpoint.searchParams.set('gsrlimit', String(Math.min(20, safeLimit * 3)));
    endpoint.searchParams.set('prop', 'imageinfo');
    endpoint.searchParams.set('iiprop', 'url|extmetadata|mime|size');
    endpoint.searchParams.set('iiurlwidth', '1280');
    endpoint.searchParams.set('format', 'json');
    endpoint.searchParams.set('origin', '*');

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);

    const res = await fetch(endpoint.toString(), {
      signal: controller.signal,
      headers: {
        'User-Agent': 'SlideCraftAI/1.0 (https://commons.wikimedia.org)',
      },
    });
    clearTimeout(timeout);

    if (!res.ok) {
      throw new Error(`Wikimedia responded with ${res.status}`);
    }

    const data = (await res.json()) as {
      query?: { pages?: Record<string, WikimediaPage> };
    };

    const pages = Object.values(data.query?.pages || {});
    const results: SlideImage[] = [];

    for (const page of pages) {
      const info = page.imageinfo?.[0];
      if (!info) continue;
      const mime = info.mime || '';
      if (!mime.startsWith('image/jpeg') && !mime.startsWith('image/png') && !mime.startsWith('image/webp')) {
        continue;
      }
      if ((info.width || 0) < 400 || (info.height || 0) < 250) {
        continue;
      }

      const imageUrl = info.thumburl || info.url;
      if (!isSafeHttpsUrl(imageUrl)) continue;

      const meta = info.extmetadata || {};
      const license = stripHtmlTags(meta.LicenseShortName?.value || 'CC BY-SA 4.0');
      const rawAuthor = stripHtmlTags(meta.Artist?.value || 'Wikimedia Commons Contributor');
      const author = rawAuthor.length > 60 ? `${rawAuthor.slice(0, 57)}...` : rawAuthor;
      const rawTitle = stripHtmlTags(
        meta.ObjectName?.value || (page.title || '').replace(/^File:/i, '').replace(/\.[a-z0-9]+$/i, '')
      );
      const title = rawTitle.length > 80 ? `${rawTitle.slice(0, 77)}...` : rawTitle || cleanQuery;
      const sourceUrl = isSafeHttpsUrl(info.descriptionurl)
        ? String(info.descriptionurl)
        : 'https://commons.wikimedia.org';

      results.push({
        url: String(imageUrl),
        thumbnailUrl: String(imageUrl),
        title,
        author: author || 'Wikimedia Commons Contributor',
        license: license || 'CC BY-SA',
        sourceName: 'Wikimedia Commons',
        sourceUrl,
        alt: title,
      });

      if (results.length >= safeLimit) break;
    }

    if (results.length > 0) {
      return { images: results, source: 'wikimedia' };
    }
  } catch {
    // Fall back to curated studio assets if external Wikimedia API is unreachable
  }

  return {
    images: FALLBACK_STUDIO_IMAGES.slice(0, safeLimit),
    source: 'fallback',
  };
}

export async function attachLicensedImagesToSlides<
  T extends { layout: string; imageQuery: string; image?: SlideImage | null }
>(slides: T[]): Promise<T[]> {
  const imageLayouts = new Set(['introduction', 'explanation', 'example', 'conclusion']);
  const usedUrls = new Set<string>();

  const enriched = await Promise.all(
    slides.map(async (slide, idx) => {
      if (!imageLayouts.has(slide.layout) && idx !== 0) {
        return slide;
      }
      const { images } = await searchWikimediaImages(slide.imageQuery, 4);
      const candidate =
        images.find((img) => !usedUrls.has(img.url)) || images[idx % images.length] || FALLBACK_STUDIO_IMAGES[0];
      usedUrls.add(candidate.url);
      return {
        ...slide,
        image: candidate,
      };
    })
  );

  return enriched;
}

export function isAllowedProxyUrl(rawUrl: string): URL | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return null;
    if (parsed.username || parsed.password) return null;

    const host = parsed.hostname.toLowerCase();
    // Reject raw IPv4/IPv6 addresses and local domains
    if (
      /^\d+\.\d+\.\d+\.\d+$/.test(host) ||
      host.includes(':') ||
      host === 'localhost' ||
      host.endsWith('.local') ||
      host.endsWith('.internal')
    ) {
      return null;
    }

    if (!ALLOWED_IMAGE_HOSTS.has(host)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function fetchSafeProxyImage(initialUrl: URL): Promise<{
  ok: boolean;
  status: number;
  dataUri?: string;
  error?: string;
}> {
  let currentUrl: URL = initialUrl;

  for (let redirectHop = 0; redirectHop <= 2; redirectHop++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7000);

    try {
      const upstream = await fetch(currentUrl.toString(), {
        signal: controller.signal,
        redirect: 'manual',
        headers: {
          'User-Agent': 'SlideCraftAI/1.0',
        },
      });
      clearTimeout(timeout);

      if (upstream.status >= 300 && upstream.status < 400) {
        const location = upstream.headers.get('location');
        if (!location) {
          return { ok: false, status: 502, error: 'Upstream redirect missing Location header.' };
        }
        const resolved = new URL(location, currentUrl).toString();
        const nextAllowed = isAllowedProxyUrl(resolved);
        if (!nextAllowed) {
          return { ok: false, status: 400, error: 'Redirect target is not an allowed image host.' };
        }
        currentUrl = nextAllowed;
        continue;
      }

      if (!upstream.ok) {
        return { ok: false, status: 502, error: `Upstream image host returned ${upstream.status}.` };
      }

      const rawContentType = (upstream.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
      if (!ALLOWED_PROXY_MIME_TYPES.has(rawContentType)) {
        return {
          ok: false,
          status: 400,
          error: 'Unsupported image format. Only JPEG, PNG, WebP, and GIF images are supported.',
        };
      }

      const contentLength = Number(upstream.headers.get('content-length') || 0);
      if (contentLength > MAX_PROXY_IMAGE_BYTES) {
        return { ok: false, status: 413, error: 'Image exceeds 8MB limit.' };
      }

      const arrayBuffer = await upstream.arrayBuffer();
      if (arrayBuffer.byteLength > MAX_PROXY_IMAGE_BYTES) {
        return { ok: false, status: 413, error: 'Image exceeds 8MB limit.' };
      }

      const base64 = Buffer.from(arrayBuffer).toString('base64');
      return {
        ok: true,
        status: 200,
        dataUri: `data:${rawContentType};base64,${base64}`,
      };
    } catch {
      clearTimeout(timeout);
      return { ok: false, status: 504, error: 'Timed out or failed fetching remote image.' };
    }
  }

  return { ok: false, status: 502, error: 'Too many redirects from image host.' };
}
