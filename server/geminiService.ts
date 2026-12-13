import { GoogleGenAI, Type } from '@google/genai';
import type {
  PresentationConfig,
  PresentationDeck,
  Slide,
  SlideLayout,
} from '../src/types/presentation.ts';

const VALID_LAYOUTS: SlideLayout[] = [
  'introduction',
  'explanation',
  'comparison',
  'statistics',
  'process',
  'example',
  'conclusion',
];

export function redactSensitiveText(input: string): string {
  return input
    .replace(/AIza[0-9A-Za-z\-_]{20,}/g, '[REDACTED_KEY]')
    .replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, 'Bearer [REDACTED]')
    .replace(/sk-[A-Za-z0-9]{16,}/g, '[REDACTED_KEY]');
}

export function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key !== 'MY_GEMINI_API_KEY' && key.length > 10);
}

function createServiceError(message: string, status: number, code: string): Error & {
  status: number;
  code: string;
} {
  const err = new Error(redactSensitiveText(message)) as Error & {
    status: number;
    code: string;
  };
  err.status = status;
  err.code = code;
  return err;
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw createServiceError(
      'GEMINI_API_KEY is not configured in the server environment.',
      400,
      'MISSING_API_KEY'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function classifyGeminiError(err: unknown): Error & { status: number; code: string } {
  const rawMessage = redactSensitiveText(
    err instanceof Error ? err.message : String(err || 'Upstream AI service error')
  );
  const rawStatus = (err as { status?: number })?.status;

  if (rawStatus === 403 || /PERMISSION_DENIED/i.test(rawMessage)) {
    return createServiceError(
      'Gemini API access was denied. Verify the server GEMINI_API_KEY permissions.',
      403,
      'PERMISSION_DENIED'
    );
  }
  if (rawStatus === 400 && /API_KEY_INVALID|API key not valid/i.test(rawMessage)) {
    return createServiceError(
      'The configured Gemini API key is invalid. Please update GEMINI_API_KEY in server secrets.',
      400,
      'API_KEY_INVALID'
    );
  }
  if (rawStatus === 429 || /RESOURCE_EXHAUSTED|quota/i.test(rawMessage)) {
    return createServiceError(
      'Gemini API quota limit reached. Wait a moment or use Demo Mode to continue.',
      429,
      'RESOURCE_EXHAUSTED'
    );
  }
  if (rawStatus === 404 || /NOT_FOUND/i.test(rawMessage)) {
    return createServiceError(
      'Requested Gemini model was not found.',
      502,
      'MODEL_NOT_FOUND'
    );
  }

  return createServiceError(
    rawMessage || 'Failed to communicate with Gemini AI.',
    rawStatus && rawStatus >= 400 && rawStatus < 600 ? rawStatus : 502,
    (err as { code?: string })?.code || 'UPSTREAM_AI_ERROR'
  );
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const status = (err as { status?: number })?.status;
      if (status && status >= 400 && status < 500 && status !== 429) {
        throw classifyGeminiError(err);
      }
      if (attempt < maxRetries) {
        const delayMs = 600 * Math.pow(2, attempt);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }
  }
  throw classifyGeminiError(lastError);
}

const SLIDE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    layout: {
      type: Type.STRING,
      description:
        'Must be one of: introduction, explanation, comparison, statistics, process, example, conclusion',
    },
    kicker: {
      type: Type.STRING,
      description: 'Short 2-4 word section label above the slide title.',
    },
    title: {
      type: Type.STRING,
      description: 'Concise, high-impact slide headline (max 10 words).',
    },
    subtitle: {
      type: Type.STRING,
      description: 'One-sentence clarifying takeaway or thesis statement.',
    },
    bullets: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        '3 to 4 concise bullet points (10-18 words each) for introduction, explanation, or conclusion.',
    },
    comparison: {
      type: Type.OBJECT,
      description: 'Required when layout is comparison.',
      properties: {
        leftTitle: { type: Type.STRING },
        leftPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
        rightTitle: { type: Type.STRING },
        rightPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
      },
      required: ['leftTitle', 'leftPoints', 'rightTitle', 'rightPoints'],
    },
    stats: {
      type: Type.ARRAY,
      description: 'Required when layout is statistics. Provide 3 distinct quantitative data points.',
      items: {
        type: Type.OBJECT,
        properties: {
          value: { type: Type.STRING, description: 'Numeric figure with unit, e.g. "42%", "$3.8B", "2.4x"' },
          label: { type: Type.STRING, description: 'Metric name (2-5 words)' },
          context: { type: Type.STRING, description: 'Brief timeframe or benchmark context (6-12 words)' },
        },
        required: ['value', 'label', 'context'],
      },
    },
    steps: {
      type: Type.ARRAY,
      description: 'Required when layout is process. Provide 3 to 4 sequential steps.',
      items: {
        type: Type.OBJECT,
        properties: {
          stepNumber: { type: Type.INTEGER },
          title: { type: Type.STRING },
          description: { type: Type.STRING },
        },
        required: ['stepNumber', 'title', 'description'],
      },
    },
    example: {
      type: Type.OBJECT,
      description: 'Required when layout is example. Concrete real-world case study or scenario.',
      properties: {
        organizationOrContext: { type: Type.STRING },
        scenario: { type: Type.STRING },
        outcome: { type: Type.STRING },
        quote: { type: Type.STRING },
      },
      required: ['organizationOrContext', 'scenario', 'outcome'],
    },
    imageQuery: {
      type: Type.STRING,
      description: '2-4 descriptive English keywords for finding a relevant Wikimedia Commons photograph.',
    },
    speakerNotes: {
      type: Type.STRING,
      description: 'Natural, conversational presenter script (60-110 words) tailored to the audience and duration.',
    },
  },
  required: ['layout', 'title', 'subtitle', 'bullets', 'imageQuery', 'speakerNotes'],
};

const DECK_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING, description: 'Compelling presentation title.' },
    subtitle: { type: Type.STRING, description: 'Presentation subtitle aligned with audience and level.' },
    slides: {
      type: Type.ARRAY,
      items: SLIDE_SCHEMA,
    },
  },
  required: ['title', 'subtitle', 'slides'],
};

function normalizeLayout(raw: string, index: number, total: number): SlideLayout {
  const cleaned = raw?.toLowerCase().trim() as SlideLayout;
  if (VALID_LAYOUTS.includes(cleaned)) {
    return cleaned;
  }
  if (index === 0) return 'introduction';
  if (index === total - 1) return 'conclusion';
  return 'explanation';
}

function sanitizeSlide(raw: Partial<Slide>, index: number, total: number, topic: string): Slide {
  const layout = normalizeLayout(String(raw.layout || ''), index, total);
  const bullets = Array.isArray(raw.bullets)
    ? raw.bullets.filter((b) => typeof b === 'string' && b.trim().length > 0).slice(0, 5)
    : [];

  return {
    id: `slide-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 7)}`,
    layout,
    kicker: typeof raw.kicker === 'string' && raw.kicker.trim() ? raw.kicker.trim() : undefined,
    title: typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim() : `Slide ${index + 1}`,
    subtitle: typeof raw.subtitle === 'string' ? raw.subtitle.trim() : '',
    bullets: bullets.length > 0 ? bullets : [`Core insights on ${topic}`],
    comparison: raw.comparison && raw.comparison.leftTitle ? raw.comparison : undefined,
    stats: Array.isArray(raw.stats) && raw.stats.length > 0 ? raw.stats.slice(0, 4) : undefined,
    steps: Array.isArray(raw.steps) && raw.steps.length > 0 ? raw.steps.slice(0, 5) : undefined,
    example: raw.example && raw.example.scenario ? raw.example : undefined,
    imageQuery:
      typeof raw.imageQuery === 'string' && raw.imageQuery.trim()
        ? raw.imageQuery.trim()
        : topic.split(/\s+/).slice(0, 3).join(' '),
    image: null,
    speakerNotes:
      typeof raw.speakerNotes === 'string' && raw.speakerNotes.trim()
        ? raw.speakerNotes.trim()
        : `Walk the audience through ${raw.title || 'this slide'} with concrete context.`,
  };
}

export async function generatePresentationWithGemini(
  config: PresentationConfig
): Promise<PresentationDeck> {
  const ai = getAiClient();
  const count = Math.max(3, Math.min(16, Number(config.slideCount) || 8));

  const systemInstruction = `You are an expert presentation strategist and executive slide designer.
Create a tightly structured, high-clarity presentation tailored to the requested audience, knowledge level, language, and speaking duration.
Rules:
- Generate EXACTLY ${count} slides.
- Slide 1 MUST use layout "introduction".
- Slide ${count} MUST use layout "conclusion".
- Intelligently vary middle slides across "explanation", "comparison", "statistics", "process", and "example" depending on what teaches the topic best.
- Populate the layout-specific fields whenever using that layout (e.g., comparison object for "comparison", 3 stats for "statistics", 3-4 steps for "process", example object for "example"), while ALSO providing concise bullets for fallback/editing.
- Keep slide text crisp, scannable, and free of fluff. Avoid buzzwords.
- Write natural, spoken-word speakerNotes tailored to a ${config.duration} talk in ${config.language}.
- Output all visible text (titles, subtitles, bullets, stats, steps, examples, speakerNotes) in ${config.language}, while keeping imageQuery in concise English keywords suitable for searching stock/encyclopedic photography.`;

  const userPrompt = `Topic: ${config.topic}
Target Audience: ${config.audience}
Knowledge Level: ${config.knowledgeLevel}
Total Slides: ${count}
Presentation Duration: ${config.duration}
Language: ${config.language}
Design Style: ${config.designStyle}
${config.additionalNotes ? `Additional Context: ${config.additionalNotes}` : ''}`;

  const response = await withRetry(() =>
    ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: userPrompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: DECK_SCHEMA,
      },
    })
  );

  const rawText = response.text;
  if (!rawText) {
    throw createServiceError('Gemini returned an empty response.', 502, 'EMPTY_AI_RESPONSE');
  }

  let parsed: { title?: string; subtitle?: string; slides?: Partial<Slide>[] };
  try {
    parsed = JSON.parse(rawText) as {
      title?: string;
      subtitle?: string;
      slides?: Partial<Slide>[];
    };
  } catch {
    throw createServiceError(
      'Received malformed structured output from Gemini. Please try generating again.',
      502,
      'MALFORMED_AI_JSON'
    );
  }

  const rawSlides = Array.isArray(parsed.slides) ? parsed.slides : [];
  if (rawSlides.length === 0) {
    throw createServiceError('Gemini returned no slides for this topic.', 502, 'EMPTY_SLIDES');
  }

  const slides = rawSlides.map((s, idx) => sanitizeSlide(s, idx, rawSlides.length, config.topic));

  const now = new Date().toISOString();
  return {
    id: `deck-${Date.now()}`,
    title: parsed.title?.trim() || config.topic,
    subtitle: parsed.subtitle?.trim() || `${config.audience} · ${config.knowledgeLevel}`,
    config: { ...config, slideCount: slides.length },
    slides,
    mode: 'gemini',
    createdAt: now,
    updatedAt: now,
  };
}

export async function regenerateSlideWithGemini(params: {
  slide: Slide;
  deckTitle: string;
  config: PresentationConfig;
  instruction?: string;
}): Promise<Slide> {
  const ai = getAiClient();
  const { slide, deckTitle, config, instruction } = params;

  const systemInstruction = `You are revising a single slide within an existing presentation.
Keep the slide aligned with the presentation's language (${config.language}), audience (${config.audience}), and knowledge level (${config.knowledgeLevel}).
If the user provides a specific instruction (e.g., changing layout, adding a concrete example, simplifying, or adding metrics), honor it fully and populate the matching structured fields.
Keep imageQuery in concise English keywords.`;

  const prompt = `Presentation Title: ${deckTitle}
Topic: ${config.topic}
Current Slide JSON: ${JSON.stringify({
    layout: slide.layout,
    kicker: slide.kicker,
    title: slide.title,
    subtitle: slide.subtitle,
    bullets: slide.bullets,
    comparison: slide.comparison,
    stats: slide.stats,
    steps: slide.steps,
    example: slide.example,
    speakerNotes: slide.speakerNotes,
  })}
Revision Request: ${
    instruction?.trim() ||
    'Refresh and sharpen this slide with clearer structure, a stronger concrete example, and natural speaker notes.'
  }`;

  const response = await withRetry(() =>
    ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: SLIDE_SCHEMA,
      },
    })
  );

  const rawText = response.text;
  if (!rawText) {
    throw createServiceError('Gemini returned an empty response while regenerating slide.', 502, 'EMPTY_AI_RESPONSE');
  }

  let parsed: Partial<Slide>;
  try {
    parsed = JSON.parse(rawText) as Partial<Slide>;
  } catch {
    throw createServiceError(
      'Received malformed output while regenerating the slide. Please try again.',
      502,
      'MALFORMED_AI_JSON'
    );
  }

  const sanitized = sanitizeSlide(parsed, 1, 3, config.topic);
  return {
    ...sanitized,
    id: slide.id,
  };
}
