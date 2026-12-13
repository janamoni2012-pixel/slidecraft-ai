import type {
  DesignStyle,
  KnowledgeLevel,
  PresentationConfig,
  Slide,
  SlideLayout,
} from '../../src/types/presentation.ts';

const VALID_LEVELS: ReadonlySet<KnowledgeLevel> = new Set([
  'Beginner',
  'Intermediate',
  'Advanced',
]);

const VALID_STYLES: ReadonlySet<DesignStyle> = new Set([
  'Executive Navy',
  'Clean Editorial',
  'Electric Slate',
  'Minimalist White',
]);

const VALID_LAYOUTS: ReadonlySet<SlideLayout> = new Set([
  'introduction',
  'explanation',
  'comparison',
  'statistics',
  'process',
  'example',
  'conclusion',
]);

export interface ValidationResult<T> {
  ok: boolean;
  data?: T;
  errors?: string[];
}

function cleanText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  // Strip control characters except newlines/tabs
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, maxLength);
}

export function validateGenerateRequest(body: unknown): ValidationResult<{
  config: PresentationConfig;
  useDemoMode: boolean;
}> {
  if (!body || typeof body !== 'object') {
    return { ok: false, errors: ['Request body must be a JSON object.'] };
  }

  const record = body as Record<string, unknown>;
  const rawConfig = record.config;
  if (!rawConfig || typeof rawConfig !== 'object') {
    return { ok: false, errors: ['Missing presentation configuration object.'] };
  }

  const cfg = rawConfig as Record<string, unknown>;
  const errors: string[] = [];

  const topic = cleanText(cfg.topic, 300);
  if (topic.length < 3) {
    errors.push('Topic must be at least 3 characters long.');
  }

  const audience = cleanText(cfg.audience, 150) || 'General Audience';

  const rawLevel = cfg.knowledgeLevel;
  const knowledgeLevel: KnowledgeLevel =
    typeof rawLevel === 'string' && VALID_LEVELS.has(rawLevel as KnowledgeLevel)
      ? (rawLevel as KnowledgeLevel)
      : 'Intermediate';
  if (rawLevel !== undefined && (typeof rawLevel !== 'string' || !VALID_LEVELS.has(rawLevel as KnowledgeLevel))) {
    errors.push('knowledgeLevel must be Beginner, Intermediate, or Advanced.');
  }

  const rawCount = Number(cfg.slideCount ?? 8);
  if (!Number.isFinite(rawCount) || rawCount < 3 || rawCount > 16) {
    errors.push('slideCount must be an integer between 3 and 16.');
  }
  const slideCount = Math.max(3, Math.min(16, Math.round(rawCount || 8)));

  const duration = cleanText(cfg.duration, 40) || '15 min';
  const language = cleanText(cfg.language, 60) || 'English';

  const rawStyle = cfg.designStyle;
  const designStyle: DesignStyle =
    typeof rawStyle === 'string' && VALID_STYLES.has(rawStyle as DesignStyle)
      ? (rawStyle as DesignStyle)
      : 'Executive Navy';
  if (rawStyle !== undefined && (typeof rawStyle !== 'string' || !VALID_STYLES.has(rawStyle as DesignStyle))) {
    errors.push('designStyle must be a supported SlideCraft theme.');
  }

  const additionalNotes = cleanText(cfg.additionalNotes, 800) || undefined;
  const useDemoMode = Boolean(record.useDemoMode);

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    data: {
      config: {
        topic,
        audience,
        knowledgeLevel,
        slideCount,
        duration,
        language,
        designStyle,
        additionalNotes,
      },
      useDemoMode,
    },
  };
}

export function validateRegenerateRequest(body: unknown): ValidationResult<{
  slide: Slide;
  deckTitle: string;
  config: PresentationConfig;
  instruction?: string;
  useDemoMode: boolean;
}> {
  if (!body || typeof body !== 'object') {
    return { ok: false, errors: ['Request body must be a JSON object.'] };
  }

  const record = body as Record<string, unknown>;
  const configValidation = validateGenerateRequest({
    config: record.config,
    useDemoMode: record.useDemoMode,
  });

  if (!configValidation.ok || !configValidation.data) {
    return {
      ok: false,
      errors: configValidation.errors || ['Invalid presentation configuration.'],
    };
  }

  const rawSlide = record.slide;
  if (!rawSlide || typeof rawSlide !== 'object') {
    return { ok: false, errors: ['Slide payload is required.'] };
  }

  const s = rawSlide as Record<string, unknown>;
  const title = cleanText(s.title, 200);
  if (!title) {
    return { ok: false, errors: ['Slide title is required.'] };
  }

  const layout: SlideLayout =
    typeof s.layout === 'string' && VALID_LAYOUTS.has(s.layout as SlideLayout)
      ? (s.layout as SlideLayout)
      : 'explanation';

  const bullets = Array.isArray(s.bullets)
    ? s.bullets
        .map((b) => cleanText(b, 400))
        .filter((b) => b.length > 0)
        .slice(0, 8)
    : [];

  const sanitizedSlide: Slide = {
    id: cleanText(s.id, 100) || `slide-${Date.now()}`,
    layout,
    kicker: cleanText(s.kicker, 100) || undefined,
    title,
    subtitle: cleanText(s.subtitle, 400),
    bullets,
    comparison:
      s.comparison && typeof s.comparison === 'object'
        ? (s.comparison as Slide['comparison'])
        : undefined,
    stats: Array.isArray(s.stats) ? (s.stats.slice(0, 4) as Slide['stats']) : undefined,
    steps: Array.isArray(s.steps) ? (s.steps.slice(0, 5) as Slide['steps']) : undefined,
    example:
      s.example && typeof s.example === 'object' ? (s.example as Slide['example']) : undefined,
    imageQuery: cleanText(s.imageQuery, 120) || 'modern presentation',
    image: null,
    speakerNotes: cleanText(s.speakerNotes, 2000),
  };

  return {
    ok: true,
    data: {
      slide: sanitizedSlide,
      deckTitle: cleanText(record.deckTitle, 300) || configValidation.data.config.topic,
      config: configValidation.data.config,
      instruction: cleanText(record.instruction, 500) || undefined,
      useDemoMode: configValidation.data.useDemoMode,
    },
  };
}

export function validateImageSearchQuery(rawQuery: unknown, rawLimit: unknown): {
  query: string;
  limit: number;
} {
  const query = cleanText(rawQuery, 120) || 'modern architecture technology';
  const parsedLimit = Number(rawLimit ?? 8);
  const limit = Number.isFinite(parsedLimit) ? Math.max(1, Math.min(12, Math.round(parsedLimit))) : 8;
  return { query, limit };
}
