import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  generatePresentationWithGemini,
  isGeminiConfigured,
  regenerateSlideWithGemini,
} from './server/geminiService.ts';
import {
  attachLicensedImagesToSlides,
  isAllowedProxyUrl,
  searchWikimediaImages,
} from './server/imageService.ts';
import { generateDemoDeck, regenerateDemoSlide } from './server/demoDeckGenerator.ts';
import type { PresentationConfig, Slide } from './src/types/presentation.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '2mb' }));

app.get('/api/capabilities', (_req, res) => {
  res.json({
    geminiConfigured: isGeminiConfigured(),
    imageSources: ['Wikimedia Commons', 'SlideCraft Studio'],
  });
});

app.post('/api/presentations/generate', async (req, res) => {
  try {
    const body = req.body as { config?: PresentationConfig; useDemoMode?: boolean };
    const config = body?.config;

    if (!config || typeof config.topic !== 'string' || !config.topic.trim()) {
      res.status(400).json({ error: 'Please provide a presentation topic.' });
      return;
    }

    const sanitizedConfig: PresentationConfig = {
      topic: config.topic.trim().slice(0, 300),
      audience: (config.audience || 'General Audience').trim().slice(0, 150),
      knowledgeLevel: config.knowledgeLevel || 'Intermediate',
      slideCount: Math.max(3, Math.min(16, Number(config.slideCount) || 8)),
      duration: (config.duration || '15 min').trim().slice(0, 40),
      language: (config.language || 'English').trim().slice(0, 60),
      designStyle: config.designStyle || 'Executive Navy',
      additionalNotes: typeof config.additionalNotes === 'string' ? config.additionalNotes.trim().slice(0, 800) : undefined,
    };

    if (body.useDemoMode) {
      const demoDeck = generateDemoDeck(sanitizedConfig);
      demoDeck.slides = await attachLicensedImagesToSlides(demoDeck.slides);
      res.json({ deck: demoDeck, mode: 'demo' });
      return;
    }

    if (!isGeminiConfigured()) {
      res.status(400).json({
        error: 'Gemini API key is not configured on the server. Enable Demo Mode to test the complete workflow, or configure GEMINI_API_KEY in Settings > Secrets.',
        code: 'MISSING_API_KEY',
        canUseDemoMode: true,
      });
      return;
    }

    const deck = await generatePresentationWithGemini(sanitizedConfig);
    deck.slides = await attachLicensedImagesToSlides(deck.slides);
    res.json({ deck, mode: 'gemini' });
  } catch (error: unknown) {
    const err = error as { status?: number; code?: string; message?: string };
    const status = err.status && err.status >= 400 && err.status < 600 ? err.status : 500;
    res.status(status).json({
      error: err.message || 'Failed to generate presentation with Gemini.',
      code: err.code || 'GENERATION_FAILED',
      canUseDemoMode: true,
    });
  }
});

app.post('/api/slides/regenerate', async (req, res) => {
  try {
    const body = req.body as {
      slide?: Slide;
      deckTitle?: string;
      config?: PresentationConfig;
      instruction?: string;
      useDemoMode?: boolean;
    };

    if (!body?.slide || !body?.config) {
      res.status(400).json({ error: 'Slide and presentation config are required.' });
      return;
    }

    if (body.useDemoMode) {
      const updated = regenerateDemoSlide(body.slide, body.instruction);
      res.json({ slide: updated, mode: 'demo' });
      return;
    }

    if (!isGeminiConfigured()) {
      res.status(400).json({
        error: 'Gemini API key is not configured. Switch to Demo Mode or configure GEMINI_API_KEY in Settings > Secrets.',
        code: 'MISSING_API_KEY',
        canUseDemoMode: true,
      });
      return;
    }

    const regenerated = await regenerateSlideWithGemini({
      slide: body.slide,
      deckTitle: body.deckTitle || body.config.topic,
      config: body.config,
      instruction: body.instruction,
    });

    const [withImage] = await attachLicensedImagesToSlides([regenerated]);
    res.json({ slide: withImage, mode: 'gemini' });
  } catch (error: unknown) {
    const err = error as { status?: number; code?: string; message?: string };
    const status = err.status && err.status >= 400 && err.status < 600 ? err.status : 500;
    res.status(status).json({
      error: err.message || 'Failed to regenerate slide.',
      code: err.code || 'REGENERATE_FAILED',
      canUseDemoMode: true,
    });
  }
});

app.get('/api/images/search', async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q : 'architecture technology';
  const result = await searchWikimediaImages(q, 8);
  res.json(result);
});

app.get('/api/images/proxy', async (req, res) => {
  const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
  const parsedUrl = isAllowedProxyUrl(rawUrl);

  if (!parsedUrl) {
    res.status(400).json({ error: 'URL is not an allowed HTTPS image host.' });
    return;
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7000);
    const upstream = await fetch(parsedUrl.toString(), {
      signal: controller.signal,
      headers: {
        'User-Agent': 'SlideCraftAI/1.0',
      },
    });
    clearTimeout(timeout);

    if (!upstream.ok) {
      res.status(502).json({ error: `Upstream image host returned ${upstream.status}` });
      return;
    }

    const contentType = upstream.headers.get('content-type') || '';
    if (!contentType.startsWith('image/')) {
      res.status(400).json({ error: 'Upstream response is not an image.' });
      return;
    }

    const arrayBuffer = await upstream.arrayBuffer();
    if (arrayBuffer.byteLength > 8 * 1024 * 1024) {
      res.status(413).json({ error: 'Image exceeds 8MB limit.' });
      return;
    }

    const base64 = Buffer.from(arrayBuffer).toString('base64');
    res.json({ dataUri: `data:${contentType.split(';')[0]};base64,${base64}` });
  } catch {
    res.status(502).json({ error: 'Unable to fetch remote image for export.' });
  }
});

async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SlideCraft AI server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
