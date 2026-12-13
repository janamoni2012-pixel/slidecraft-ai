import 'dotenv/config';
import crypto from 'crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  buildRobotsTxt,
  buildSitemapXml,
  injectSeoIntoHtml,
  resolvePublicBaseUrl,
} from './server/seo.ts';
import {
  generatePresentationWithGemini,
  isGeminiConfigured,
  redactSensitiveText,
  regenerateSlideWithGemini,
} from './server/geminiService.ts';
import {
  attachLicensedImagesToSlides,
  fetchSafeProxyImage,
  isAllowedProxyUrl,
  searchWikimediaImages,
} from './server/imageService.ts';
import { generateDemoDeck, regenerateDemoSlide } from './server/demoDeckGenerator.ts';
import { createRateLimiter } from './server/middleware/rateLimiter.ts';
import {
  validateGenerateRequest,
  validateImageSearchQuery,
  validateRegenerateRequest,
} from './server/validation/schemas.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const isProduction = process.env.NODE_ENV === 'production';

const app = express();
const PORT = Number(process.env.PORT) || 3000;

// Cloud Run sits behind Google's load balancer; trust first proxy hop for accurate rate-limit client IPs
app.set('trust proxy', 1);
app.disable('x-powered-by');

// Production security headers (preserve iframe embed compatibility for AI Studio preview)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

// Request ID + structured access logging
app.use((req, res, next) => {
  const requestId = req.header('x-request-id') || crypto.randomUUID();
  res.setHeader('X-Request-Id', requestId);
  const startedAt = Date.now();

  res.on('finish', () => {
    if (!req.path.startsWith('/api')) return;
    const durationMs = Date.now() - startedAt;
    if (isProduction) {
      console.log(
        JSON.stringify({
          severity: res.statusCode >= 500 ? 'ERROR' : res.statusCode >= 400 ? 'WARNING' : 'INFO',
          requestId,
          method: req.method,
          path: req.path,
          status: res.statusCode,
          durationMs,
        })
      );
    }
  });

  next();
});

app.use(express.json({ limit: '1mb' }));

// Tiered API rate limiters
const generalApiLimiter = createRateLimiter({
  name: 'api-general',
  windowMs: 60_000,
  maxRequests: 120,
});

const aiGenerationLimiter = createRateLimiter({
  name: 'ai-generation',
  windowMs: 60_000,
  maxRequests: 12,
});

const imageApiLimiter = createRateLimiter({
  name: 'image-api',
  windowMs: 60_000,
  maxRequests: 45,
});

// Cloud Run health check (un-throttled)
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'slidecraft-ai',
    uptimeSeconds: Math.round(process.uptime()),
    geminiConfigured: isGeminiConfigured(),
    timestamp: new Date().toISOString(),
  });
});

app.use('/api', generalApiLimiter);

app.get('/api/capabilities', (_req, res) => {
  res.json({
    geminiConfigured: isGeminiConfigured(),
    imageSources: ['Wikimedia Commons', 'SlideCraft Studio'],
  });
});

app.post('/api/presentations/generate', aiGenerationLimiter, async (req, res, next) => {
  try {
    const validation = validateGenerateRequest(req.body);
    if (!validation.ok || !validation.data) {
      res.status(400).json({
        error: validation.errors?.[0] || 'Invalid presentation parameters.',
        details: validation.errors,
        code: 'VALIDATION_ERROR',
      });
      return;
    }

    const { config, useDemoMode } = validation.data;

    if (useDemoMode) {
      const demoDeck = generateDemoDeck(config);
      demoDeck.slides = await attachLicensedImagesToSlides(demoDeck.slides);
      res.json({ deck: demoDeck, mode: 'demo' });
      return;
    }

    if (!isGeminiConfigured()) {
      res.status(400).json({
        error:
          'Gemini API key is not configured on the server. Enable Demo Mode to test the complete workflow, or configure GEMINI_API_KEY in server secrets.',
        code: 'MISSING_API_KEY',
        canUseDemoMode: true,
      });
      return;
    }

    const deck = await generatePresentationWithGemini(config);
    deck.slides = await attachLicensedImagesToSlides(deck.slides);
    res.json({ deck, mode: 'gemini' });
  } catch (error: unknown) {
    const err = error as { status?: number; code?: string; message?: string };
    if (err.status && err.status >= 400 && err.status < 600) {
      res.status(err.status).json({
        error: redactSensitiveText(err.message || 'Failed to generate presentation with Gemini.'),
        code: err.code || 'GENERATION_FAILED',
        canUseDemoMode: true,
      });
      return;
    }
    next(error);
  }
});

app.post('/api/slides/regenerate', aiGenerationLimiter, async (req, res, next) => {
  try {
    const validation = validateRegenerateRequest(req.body);
    if (!validation.ok || !validation.data) {
      res.status(400).json({
        error: validation.errors?.[0] || 'Invalid slide regeneration payload.',
        details: validation.errors,
        code: 'VALIDATION_ERROR',
      });
      return;
    }

    const { slide, deckTitle, config, instruction, useDemoMode } = validation.data;

    if (useDemoMode) {
      const updated = regenerateDemoSlide(slide, instruction);
      res.json({ slide: updated, mode: 'demo' });
      return;
    }

    if (!isGeminiConfigured()) {
      res.status(400).json({
        error:
          'Gemini API key is not configured. Switch to Demo Mode or configure GEMINI_API_KEY in server secrets.',
        code: 'MISSING_API_KEY',
        canUseDemoMode: true,
      });
      return;
    }

    const regenerated = await regenerateSlideWithGemini({
      slide,
      deckTitle,
      config,
      instruction,
    });

    const [withImage] = await attachLicensedImagesToSlides([regenerated]);
    res.json({ slide: withImage, mode: 'gemini' });
  } catch (error: unknown) {
    const err = error as { status?: number; code?: string; message?: string };
    if (err.status && err.status >= 400 && err.status < 600) {
      res.status(err.status).json({
        error: redactSensitiveText(err.message || 'Failed to regenerate slide.'),
        code: err.code || 'REGENERATE_FAILED',
        canUseDemoMode: true,
      });
      return;
    }
    next(error);
  }
});

app.get('/api/images/search', imageApiLimiter, async (req, res, next) => {
  try {
    const { query, limit } = validateImageSearchQuery(req.query.q, req.query.limit);
    const result = await searchWikimediaImages(query, limit);
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.json(result);
  } catch (error) {
    next(error);
  }
});

app.get('/api/images/proxy', imageApiLimiter, async (req, res, next) => {
  try {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
    const parsedUrl = isAllowedProxyUrl(rawUrl);

    if (!parsedUrl) {
      res.status(400).json({
        error: 'URL is not an allowed HTTPS image host.',
        code: 'INVALID_IMAGE_HOST',
      });
      return;
    }

    const result = await fetchSafeProxyImage(parsedUrl);
    if (!result.ok || !result.dataUri) {
      res.status(result.status).json({
        error: result.error || 'Unable to fetch remote image for export.',
        code: 'IMAGE_PROXY_ERROR',
      });
      return;
    }

    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.json({ dataUri: result.dataUri });
  } catch (error) {
    next(error);
  }
});

// Explicit 404 for unknown API endpoints
app.use('/api', (_req, res) => {
  res.status(404).json({
    error: 'API endpoint not found.',
    code: 'NOT_FOUND',
  });
});

// Production error handler (never leaks stack traces or secrets)
app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
  const errorObj = err as { type?: string; status?: number; message?: string };
  if (errorObj.type === 'entity.parse.failed') {
    res.status(400).json({
      error: 'Malformed JSON in request body.',
      code: 'INVALID_JSON',
    });
    return;
  }
  if (errorObj.type === 'entity.too.large') {
    res.status(413).json({
      error: 'Request payload exceeds the 1MB limit.',
      code: 'PAYLOAD_TOO_LARGE',
    });
    return;
  }

  const requestId = res.getHeader('X-Request-Id');
  console.error(
    JSON.stringify({
      severity: 'ERROR',
      requestId,
      path: req.path,
      message: redactSensitiveText(errorObj.message || 'Unhandled server error'),
    })
  );

  res.status(500).json({
    error: 'An unexpected server error occurred. Please try again.',
    code: 'INTERNAL_SERVER_ERROR',
    requestId,
  });
});

// Public SEO endpoints (registered before static and SPA handlers)
app.get('/robots.txt', (req, res) => {
  const baseUrl = resolvePublicBaseUrl(req);
  res
    .status(200)
    .type('text/plain; charset=utf-8')
    .setHeader('Cache-Control', 'public, max-age=3600')
    .send(buildRobotsTxt(baseUrl));
});

app.get('/sitemap.xml', (req, res) => {
  const baseUrl = resolvePublicBaseUrl(req);
  if (!baseUrl) {
    res.status(503).type('text/plain; charset=utf-8').send('Canonical site URL unavailable');
    return;
  }
  res
    .status(200)
    .type('application/xml; charset=utf-8')
    .setHeader('Cache-Control', 'public, max-age=3600')
    .send(buildSitemapXml(baseUrl));
});

async function startServer() {
  if (isProduction) {
    const distDir = path.resolve(__dirname, 'dist');
    const prodHtmlTemplate = fs.readFileSync(path.join(distDir, 'index.html'), 'utf-8');

    app.use(
      express.static(distDir, {
        index: false,
        maxAge: '1d',
      })
    );
    app.get('*', (req, res) => {
      const html = injectSeoIntoHtml(prodHtmlTemplate, resolvePublicBaseUrl(req));
      res
        .status(200)
        .type('text/html; charset=utf-8')
        .setHeader('Cache-Control', 'no-cache')
        .send(html);
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });

    app.get('/', async (req, res, next) => {
      try {
        const rawHtml = await fs.promises.readFile(path.resolve(__dirname, 'index.html'), 'utf-8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawHtml);
        const html = injectSeoIntoHtml(transformed, resolvePublicBaseUrl(req));
        res.status(200).type('text/html; charset=utf-8').send(html);
      } catch (err) {
        next(err);
      }
    });

    app.use(vite.middlewares);
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`SlideCraft AI server running on http://0.0.0.0:${PORT} (${isProduction ? 'production' : 'development'})`);
  });

  // Graceful Cloud Run shutdown
  const shutdown = (signal: string) => {
    console.log(`Received ${signal}. Draining HTTP connections...`);
    server.close(() => {
      console.log('HTTP server closed cleanly.');
      process.exit(0);
    });
    setTimeout(() => {
      console.error('Force exiting after 10s shutdown timeout.');
      process.exit(1);
    }, 10_000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
