import PptxGenJS from 'pptxgenjs';
import { SLIDE_THEMES } from '../constants/themes.ts';
import type { PresentationDeck, Slide } from '../types/presentation.ts';

function stripHash(hex: string): string {
  return hex.replace(/^#/, '').toUpperCase();
}

async function resolveImageDataUri(url: string): Promise<string | null> {
  try {
    if (url.startsWith('data:image/')) {
      return url;
    }

    if (url.startsWith('/')) {
      const response = await fetch(url);
      if (!response.ok) return null;
      const blob = await response.blob();
      return await new Promise<string | null>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : null);
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(blob);
      });
    }

    if (url.startsWith('https://')) {
      const proxyRes = await fetch(`/api/images/proxy?url=${encodeURIComponent(url)}`);
      if (!proxyRes.ok) return null;
      const json = (await proxyRes.json()) as { dataUri?: string };
      return json.dataUri || null;
    }

    return null;
  } catch {
    return null;
  }
}

function addSlideHeader(
  pptSlide: PptxGenJS.Slide,
  slide: Slide,
  palette: ReturnType<typeof getHexPalette>,
  slideIndex: number,
  totalSlides: number,
  deckTitle: string
) {
  // Subtle top accent bar
  pptSlide.addShape('rect', {
    x: 0.6,
    y: 0.38,
    w: 0.55,
    h: 0.05,
    fill: { color: palette.accent },
    line: { color: palette.accent, width: 0 },
  });

  if (slide.kicker) {
    pptSlide.addText(slide.kicker, {
      x: 1.25,
      y: 0.28,
      w: 6.5,
      h: 0.25,
      fontFace: 'Plus Jakarta Sans',
      fontSize: 10,
      bold: true,
      color: palette.accent,
    });
  }

  pptSlide.addText(slide.title, {
    x: 0.6,
    y: 0.58,
    w: 8.8,
    h: 0.65,
    fontFace: 'Plus Jakarta Sans',
    fontSize: 24,
    bold: true,
    color: palette.title,
    valign: 'top',
  });

  if (slide.subtitle) {
    pptSlide.addText(slide.subtitle, {
      x: 0.6,
      y: 1.18,
      w: 8.8,
      h: 0.45,
      fontFace: 'DM Sans',
      fontSize: 12.5,
      color: palette.muted,
      valign: 'top',
    });
  }

  // Quiet footer
  pptSlide.addShape('line', {
    x: 0.6,
    y: 5.22,
    w: 8.8,
    h: 0,
    line: { color: palette.border, width: 0.75 },
  });

  pptSlide.addText(`${deckTitle} · SlideCraft AI`, {
    x: 0.6,
    y: 5.28,
    w: 6.5,
    h: 0.25,
    fontFace: 'DM Sans',
    fontSize: 9,
    color: palette.muted,
  });

  pptSlide.addText(`${slideIndex + 1} / ${totalSlides}`, {
    x: 7.5,
    y: 5.28,
    w: 1.9,
    h: 0.25,
    align: 'right',
    fontFace: 'JetBrains Mono',
    fontSize: 9,
    color: palette.muted,
  });
}

function getHexPalette(style: PresentationDeck['config']['designStyle']) {
  const theme = SLIDE_THEMES[style] || SLIDE_THEMES['Executive Navy'];
  return {
    bg: stripHash(theme.bgHex),
    surface: stripHash(theme.surfaceHex),
    title: stripHash(theme.titleHex),
    body: stripHash(theme.bodyHex),
    muted: stripHash(theme.mutedHex),
    accent: stripHash(theme.accentHex),
    accentSoft: stripHash(theme.accentSoftHex),
    border: stripHash(theme.borderHex),
    heroBg: stripHash(theme.heroBgHex),
    heroText: stripHash(theme.heroTextHex),
    isDark: theme.isDarkCanvas,
  };
}

function nonEmpty(items: string[] | undefined): string[] {
  return Array.isArray(items) ? items.map((item) => item.trim()).filter(Boolean) : [];
}

export interface PptxExportResult {
  fileName: string;
  skippedImages: number;
}

export async function buildPptxDeck(deck: PresentationDeck): Promise<{
  pptx: PptxGenJS;
  fileName: string;
  skippedImages: number;
}> {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_16x9';
  pptx.title = deck.title;
  pptx.subject = deck.config.topic;
  pptx.author = 'SlideCraft AI';

  const palette = getHexPalette(deck.config.designStyle);
  const totalSlides = deck.slides.length;

  // Pre-fetch image data URIs concurrently
  const imageUris = await Promise.all(
    deck.slides.map((s) => (s.image?.url ? resolveImageDataUri(s.image.url) : Promise.resolve(null)))
  );

  let skippedImages = 0;
  deck.slides.forEach((s, idx) => {
    if (s.image?.url && !imageUris[idx]) {
      skippedImages += 1;
    }
  });

  for (let i = 0; i < deck.slides.length; i++) {
    const slide = deck.slides[i];
    const pptSlide = pptx.addSlide();
    const imgData = imageUris[i];

    // Speaker notes attached to every slide
    if (slide.speakerNotes) {
      pptSlide.addNotes(slide.speakerNotes);
    }

    if (slide.layout === 'introduction') {
      pptSlide.background = { color: palette.heroBg };

      // Electric blue top-left rule
      pptSlide.addShape('rect', {
        x: 0.7,
        y: 0.85,
        w: 0.75,
        h: 0.06,
        fill: { color: palette.accent },
        line: { color: palette.accent, width: 0 },
      });

      pptSlide.addText(slide.kicker || `${deck.config.audience} · ${deck.config.knowledgeLevel}`, {
        x: 0.7,
        y: 1.05,
        w: imgData ? 5.1 : 8.5,
        h: 0.3,
        fontFace: 'DM Sans',
        fontSize: 11,
        bold: true,
        color: '93C5FD',
      });

      pptSlide.addText(slide.title, {
        x: 0.7,
        y: 1.45,
        w: imgData ? 5.1 : 8.6,
        h: 1.4,
        fontFace: 'Plus Jakarta Sans',
        fontSize: 30,
        bold: true,
        color: palette.heroText,
        valign: 'top',
      });

      if (slide.subtitle) {
        pptSlide.addText(slide.subtitle, {
          x: 0.7,
          y: 2.95,
          w: imgData ? 5.1 : 8.2,
          h: 0.7,
          fontFace: 'DM Sans',
          fontSize: 13.5,
          color: 'CBD5E1',
          valign: 'top',
        });
      }

      const introBullets = nonEmpty(slide.bullets).slice(0, 3);
      if (introBullets.length > 0) {
        pptSlide.addText(
          introBullets.map((b) => ({
            text: b,
            options: { bullet: { code: '2022' }, breakLine: true, color: 'E2E8F0', fontSize: 11.5 },
          })),
          {
            x: 0.7,
            y: 3.72,
            w: imgData ? 5.1 : 8.4,
            h: 1.25,
            fontFace: 'DM Sans',
            paraSpaceAfter: 6,
            valign: 'top',
          }
        );
      }

      if (imgData && slide.image) {
        pptSlide.addImage({
          data: imgData,
          x: 6.1,
          y: 0.85,
          w: 3.3,
          h: 3.75,
          sizing: { type: 'cover', w: 3.3, h: 3.75 },
        });
        pptSlide.addText(
          `Image: ${slide.image.author} · ${slide.image.license} (${slide.image.sourceName})`,
          {
            x: 6.1,
            y: 4.68,
            w: 3.3,
            h: 0.35,
            fontFace: 'DM Sans',
            fontSize: 8,
            color: '94A3B8',
          }
        );
      }

      pptSlide.addText(`${deck.config.duration} · ${deck.config.language}`, {
        x: 0.7,
        y: 5.15,
        w: 5.0,
        h: 0.25,
        fontFace: 'JetBrains Mono',
        fontSize: 9,
        color: '94A3B8',
      });
      continue;
    }

    // Standard canvas for remaining layouts
    pptSlide.background = { color: palette.bg };
    addSlideHeader(pptSlide, slide, palette, i, totalSlides, deck.title);

    if (slide.layout === 'comparison' && slide.comparison) {
      const { leftTitle, leftPoints, rightTitle, rightPoints } = slide.comparison;
      // Left card
      pptSlide.addShape('rect', {
        x: 0.6,
        y: 1.75,
        w: 4.2,
        h: 3.25,
        fill: { color: palette.surface },
        line: { color: palette.border, width: 1 },
      });
      pptSlide.addText(leftTitle, {
        x: 0.85,
        y: 1.92,
        w: 3.7,
        h: 0.4,
        fontFace: 'Plus Jakarta Sans',
        fontSize: 15,
        bold: true,
        color: palette.title,
      });
      const cleanLeft = nonEmpty(leftPoints).slice(0, 5);
      if (cleanLeft.length > 0) {
        pptSlide.addText(
          cleanLeft.map((pt) => ({
            text: pt,
            options: { bullet: { code: '2022' }, breakLine: true, color: palette.body, fontSize: 12 },
          })),
          {
            x: 0.85,
            y: 2.4,
            w: 3.7,
            h: 2.4,
            fontFace: 'DM Sans',
            paraSpaceAfter: 8,
            valign: 'top',
          }
        );
      }

      // Right card
      pptSlide.addShape('rect', {
        x: 5.2,
        y: 1.75,
        w: 4.2,
        h: 3.25,
        fill: { color: palette.isDark ? palette.surface : palette.accentSoft },
        line: { color: palette.accent, width: 1.25 },
      });
      pptSlide.addText(rightTitle, {
        x: 5.45,
        y: 1.92,
        w: 3.7,
        h: 0.4,
        fontFace: 'Plus Jakarta Sans',
        fontSize: 15,
        bold: true,
        color: palette.accent,
      });
      const cleanRight = nonEmpty(rightPoints).slice(0, 5);
      if (cleanRight.length > 0) {
        pptSlide.addText(
          cleanRight.map((pt) => ({
            text: pt,
            options: { bullet: { code: '2022' }, breakLine: true, color: palette.body, fontSize: 12 },
          })),
          {
            x: 5.45,
            y: 2.4,
            w: 3.7,
            h: 2.4,
            fontFace: 'DM Sans',
            paraSpaceAfter: 8,
            valign: 'top',
          }
        );
      }
    } else if (slide.layout === 'statistics' && slide.stats && slide.stats.length > 0) {
      const stats = slide.stats.slice(0, 3);
      const cardW = 2.78;
      const gap = 0.23;

      stats.forEach((stat, idx) => {
        const xPos = 0.6 + idx * (cardW + gap);
        pptSlide.addShape('rect', {
          x: xPos,
          y: 1.78,
          w: cardW,
          h: 2.1,
          fill: { color: palette.surface },
          line: { color: palette.border, width: 1 },
        });
        pptSlide.addText(stat.value, {
          x: xPos + 0.22,
          y: 1.98,
          w: cardW - 0.44,
          h: 0.72,
          fontFace: 'Plus Jakarta Sans',
          fontSize: 32,
          bold: true,
          color: palette.accent,
        });
        pptSlide.addText(stat.label, {
          x: xPos + 0.22,
          y: 2.72,
          w: cardW - 0.44,
          h: 0.35,
          fontFace: 'Plus Jakarta Sans',
          fontSize: 13,
          bold: true,
          color: palette.title,
        });
        pptSlide.addText(stat.context, {
          x: xPos + 0.22,
          y: 3.08,
          w: cardW - 0.44,
          h: 0.68,
          fontFace: 'DM Sans',
          fontSize: 10.5,
          color: palette.muted,
          valign: 'top',
        });
      });

      const statBullets = nonEmpty(slide.bullets).slice(0, 2);
      if (statBullets.length > 0) {
        pptSlide.addText(
          statBullets.map((b) => ({
            text: b,
            options: { bullet: { code: '2022' }, breakLine: true, color: palette.body, fontSize: 11.5 },
          })),
          {
            x: 0.6,
            y: 4.1,
            w: 8.8,
            h: 0.95,
            fontFace: 'DM Sans',
            paraSpaceAfter: 5,
          }
        );
      }
    } else if (slide.layout === 'process' && slide.steps && slide.steps.length > 0) {
      const steps = slide.steps.slice(0, 4);
      const colW = (8.8 - (steps.length - 1) * 0.22) / steps.length;

      steps.forEach((step, idx) => {
        const xPos = 0.6 + idx * (colW + 0.22);
        pptSlide.addShape('rect', {
          x: xPos,
          y: 1.85,
          w: colW,
          h: 2.85,
          fill: { color: palette.surface },
          line: { color: palette.border, width: 1 },
        });
        pptSlide.addShape('rect', {
          x: xPos + 0.2,
          y: 2.05,
          w: 0.42,
          h: 0.42,
          fill: { color: palette.accent },
          line: { color: palette.accent, width: 0 },
        });
        pptSlide.addText(String(step.stepNumber || idx + 1).padStart(2, '0'), {
          x: xPos + 0.2,
          y: 2.07,
          w: 0.42,
          h: 0.38,
          align: 'center',
          valign: 'middle',
          fontFace: 'JetBrains Mono',
          fontSize: 11,
          bold: true,
          color: 'FFFFFF',
        });
        pptSlide.addText(step.title, {
          x: xPos + 0.2,
          y: 2.62,
          w: colW - 0.4,
          h: 0.5,
          fontFace: 'Plus Jakarta Sans',
          fontSize: 13.5,
          bold: true,
          color: palette.title,
          valign: 'top',
        });
        pptSlide.addText(step.description, {
          x: xPos + 0.2,
          y: 3.16,
          w: colW - 0.4,
          h: 1.35,
          fontFace: 'DM Sans',
          fontSize: 11,
          color: palette.body,
          valign: 'top',
        });
      });
    } else if (slide.layout === 'example' && slide.example) {
      const hasImg = Boolean(imgData);
      const textW = hasImg ? 5.15 : 8.8;

      pptSlide.addShape('rect', {
        x: 0.6,
        y: 1.78,
        w: textW,
        h: 3.22,
        fill: { color: palette.surface },
        line: { color: palette.border, width: 1 },
      });
      pptSlide.addText(slide.example.organizationOrContext, {
        x: 0.85,
        y: 1.96,
        w: textW - 0.5,
        h: 0.35,
        fontFace: 'Plus Jakarta Sans',
        fontSize: 13,
        bold: true,
        color: palette.accent,
      });
      pptSlide.addText(`Scenario: ${slide.example.scenario}`, {
        x: 0.85,
        y: 2.4,
        w: textW - 0.5,
        h: 1.0,
        fontFace: 'DM Sans',
        fontSize: 11.5,
        color: palette.body,
        valign: 'top',
      });
      pptSlide.addText(`Outcome: ${slide.example.outcome}`, {
        x: 0.85,
        y: 3.45,
        w: textW - 0.5,
        h: 0.9,
        fontFace: 'DM Sans',
        fontSize: 11.5,
        bold: true,
        color: palette.title,
        valign: 'top',
      });
      if (slide.example.quote) {
        pptSlide.addText(`"${slide.example.quote}"`, {
          x: 0.85,
          y: 4.35,
          w: textW - 0.5,
          h: 0.5,
          fontFace: 'DM Sans',
          fontSize: 10.5,
          italic: true,
          color: palette.muted,
        });
      }

      if (imgData && slide.image) {
        pptSlide.addImage({
          data: imgData,
          x: 6.05,
          y: 1.78,
          w: 3.35,
          h: 2.85,
          sizing: { type: 'cover', w: 3.35, h: 2.85 },
        });
        pptSlide.addText(
          `Image: ${slide.image.author} · ${slide.image.license} (${slide.image.sourceName})`,
          {
            x: 6.05,
            y: 4.7,
            w: 3.35,
            h: 0.32,
            fontFace: 'DM Sans',
            fontSize: 8,
            color: palette.muted,
          }
        );
      }
    } else {
      // Explanation & Conclusion layouts (2-column if image exists, full width otherwise)
      const hasImg = Boolean(imgData);
      const bulletW = hasImg ? 5.15 : 8.8;

      const bodyBullets = nonEmpty(slide.bullets).slice(0, 5);
      if (bodyBullets.length > 0) {
        pptSlide.addText(
          bodyBullets.map((b) => ({
            text: b,
            options: { bullet: { code: '2022' }, breakLine: true, color: palette.body, fontSize: 14 },
          })),
          {
            x: 0.6,
            y: 1.85,
            w: bulletW,
            h: 3.1,
            fontFace: 'DM Sans',
            paraSpaceAfter: 12,
            valign: 'top',
          }
        );
      }

      if (imgData && slide.image) {
        pptSlide.addImage({
          data: imgData,
          x: 6.05,
          y: 1.8,
          w: 3.35,
          h: 2.85,
          sizing: { type: 'cover', w: 3.35, h: 2.85 },
        });
        pptSlide.addText(
          `Image: ${slide.image.author} · ${slide.image.license} (${slide.image.sourceName})`,
          {
            x: 6.05,
            y: 4.72,
            w: 3.35,
            h: 0.35,
            fontFace: 'DM Sans',
            fontSize: 8,
            color: palette.muted,
          }
        );
      }
    }
  }

  const safeFileName =
    deck.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 50) || 'slidecraft-presentation';

  return {
    pptx,
    fileName: `${safeFileName}.pptx`,
    skippedImages,
  };
}

export async function exportDeckToPptx(deck: PresentationDeck): Promise<PptxExportResult> {
  const { pptx, fileName, skippedImages } = await buildPptxDeck(deck);
  await pptx.writeFile({ fileName });
  return { fileName, skippedImages };
}
