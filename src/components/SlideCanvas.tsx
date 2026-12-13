import React, { useState } from 'react';
import { ImageOff } from 'lucide-react';
import { SLIDE_THEMES } from '../constants/themes.ts';
import type { DesignStyle, Slide } from '../types/presentation.ts';

interface SlideCanvasProps {
  slide: Slide;
  designStyle: DesignStyle;
  slideIndex: number;
  totalSlides: number;
  deckTitle: string;
  compact?: boolean;
}

function SlideImageBox({
  slide,
  isDark,
  borderColor,
  mutedColor,
  compact,
}: {
  slide: Slide;
  isDark: boolean;
  borderColor: string;
  mutedColor: string;
  compact?: boolean;
}) {
  const [failed, setFailed] = useState(false);

  if (!slide.image) return null;

  return (
    <div className="flex flex-col h-full min-h-0">
      <div
        className="relative flex-1 min-h-0 overflow-hidden rounded-lg border"
        style={{
          borderColor,
          backgroundColor: isDark ? '#0F172A' : '#E2E8F0',
        }}
      >
        {!failed ? (
          <img
            src={slide.image.url}
            alt={slide.image.alt || slide.title}
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center p-4 text-center bg-gradient-to-br from-slate-800 to-slate-900 text-slate-300">
            <ImageOff className="w-6 h-6 mb-2 opacity-70" />
            <span className="text-xs font-medium">{slide.image.title}</span>
          </div>
        )}
      </div>
      {!compact && (
        <p
          className="mt-1.5 text-[10px] leading-tight truncate"
          style={{ color: mutedColor }}
          title={`${slide.image.author} · ${slide.image.license} · ${slide.image.sourceName}`}
        >
          Image: {slide.image.author} · {slide.image.license} ({slide.image.sourceName})
        </p>
      )}
    </div>
  );
}

export const SlideCanvas: React.FC<SlideCanvasProps> = ({
  slide,
  designStyle,
  slideIndex,
  totalSlides,
  deckTitle,
  compact = false,
}) => {
  const theme = SLIDE_THEMES[designStyle] || SLIDE_THEMES['Executive Navy'];

  if (slide.layout === 'introduction') {
    return (
      <div
        className="relative aspect-video w-full overflow-hidden rounded-xl border shadow-sm select-none"
        style={{
          backgroundColor: theme.heroBgHex,
          borderColor: theme.borderHex,
          color: theme.heroTextHex,
        }}
      >
        <div className={`flex h-full flex-col justify-between ${compact ? 'p-4' : 'p-8 md:p-10'}`}>
          <div className={`grid h-full min-h-0 items-stretch ${slide.image ? 'grid-cols-12 gap-6' : 'grid-cols-1'}`}>
            <div className={`${slide.image ? 'col-span-7' : 'col-span-12 max-w-3xl'} flex flex-col justify-center min-h-0`}>
              <div
                className="mb-3 h-1 w-12 rounded-full"
                style={{ backgroundColor: theme.accentHex }}
              />
              <p className={`${compact ? 'text-[10px]' : 'text-xs'} font-semibold tracking-wide text-blue-300 mb-2`}>
                {slide.kicker || 'Presentation Overview'}
              </p>
              <h2
                className={`font-display font-bold tracking-tight leading-[1.12] ${
                  compact ? 'text-base' : 'text-2xl md:text-3xl lg:text-4xl'
                }`}
                style={{ color: theme.heroTextHex, textWrap: 'balance' }}
              >
                {slide.title}
              </h2>
              {slide.subtitle && (
                <p
                  className={`mt-3 text-slate-300 leading-relaxed ${
                    compact ? 'text-[10px] line-clamp-2' : 'text-sm md:text-base'
                  }`}
                >
                  {slide.subtitle}
                </p>
              )}

              {!compact && slide.bullets.filter((b) => b.trim().length > 0).length > 0 && (
                <ul className="mt-5 space-y-2 border-t border-white/15 pt-4">
                  {slide.bullets
                    .filter((b) => b.trim().length > 0)
                    .slice(0, 3)
                    .map((b, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-xs md:text-sm text-slate-200">
                        <span
                          className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                          style={{ backgroundColor: theme.accentHex }}
                        />
                        <span>{b}</span>
                      </li>
                    ))}
                </ul>
              )}
            </div>

            {slide.image && (
              <div className="col-span-5 flex flex-col min-h-0 py-2">
                <SlideImageBox
                  slide={slide}
                  isDark={true}
                  borderColor="rgba(255,255,255,0.16)"
                  mutedColor="#94A3B8"
                  compact={compact}
                />
              </div>
            )}
          </div>

          {!compact && (
            <div className="mt-3 flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-400">
              <span>{deckTitle}</span>
              <span>
                {String(slideIndex + 1).padStart(2, '0')} / {String(totalSlides).padStart(2, '0')}
              </span>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative aspect-video w-full overflow-hidden rounded-xl border shadow-sm select-none"
      style={{
        backgroundColor: theme.bgHex,
        borderColor: theme.borderHex,
        color: theme.titleHex,
      }}
    >
      <div className={`flex h-full flex-col justify-between ${compact ? 'p-4' : 'p-7 md:p-9'}`}>
        {/* Slide Header */}
        <div className="shrink-0">
          <div className="flex items-center gap-2.5 mb-1.5">
            <span
              className="h-1 w-8 rounded-full shrink-0"
              style={{ backgroundColor: theme.accentHex }}
            />
            {slide.kicker && (
              <span
                className={`${compact ? 'text-[9px]' : 'text-xs'} font-semibold tracking-wide`}
                style={{ color: theme.accentHex }}
              >
                {slide.kicker}
              </span>
            )}
          </div>
          <h2
            className={`font-display font-bold tracking-tight leading-tight ${
              compact ? 'text-sm line-clamp-1' : 'text-xl md:text-2xl'
            }`}
            style={{ color: theme.titleHex, textWrap: 'balance' }}
          >
            {slide.title}
          </h2>
          {slide.subtitle && !compact && (
            <p className="mt-1 text-xs md:text-sm leading-snug" style={{ color: theme.mutedHex }}>
              {slide.subtitle}
            </p>
          )}
        </div>

        {/* Slide Body by Intelligent Layout */}
        <div className="my-3 flex-1 min-h-0 flex flex-col justify-center">
          {slide.layout === 'comparison' && slide.comparison ? (
            <div className="grid grid-cols-2 gap-4 h-full min-h-0">
              <div
                className={`rounded-lg border flex flex-col ${compact ? 'p-2.5' : 'p-4 md:p-5'}`}
                style={{ backgroundColor: theme.surfaceHex, borderColor: theme.borderHex }}
              >
                <h3
                  className={`font-display font-semibold mb-2.5 ${compact ? 'text-[11px]' : 'text-sm md:text-base'}`}
                  style={{ color: theme.titleHex }}
                >
                  {slide.comparison.leftTitle}
                </h3>
                <ul className={`space-y-1.5 ${compact ? 'text-[9px]' : 'text-xs md:text-sm'}`} style={{ color: theme.bodyHex }}>
                  {slide.comparison.leftPoints
                    .filter((pt) => pt.trim().length > 0)
                    .slice(0, 4)
                    .map((pt, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 rounded-full shrink-0 bg-slate-400" />
                        <span className={compact ? 'line-clamp-2' : ''}>{pt}</span>
                      </li>
                    ))}
                </ul>
              </div>

              <div
                className={`rounded-lg border flex flex-col ${compact ? 'p-2.5' : 'p-4 md:p-5'}`}
                style={{
                  backgroundColor: theme.isDarkCanvas ? theme.surfaceHex : theme.accentSoftHex,
                  borderColor: theme.accentHex,
                }}
              >
                <h3
                  className={`font-display font-semibold mb-2.5 ${compact ? 'text-[11px]' : 'text-sm md:text-base'}`}
                  style={{ color: theme.accentHex }}
                >
                  {slide.comparison.rightTitle}
                </h3>
                <ul className={`space-y-1.5 ${compact ? 'text-[9px]' : 'text-xs md:text-sm'}`} style={{ color: theme.bodyHex }}>
                  {slide.comparison.rightPoints
                    .filter((pt) => pt.trim().length > 0)
                    .slice(0, 4)
                    .map((pt, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span
                          className="mt-1.5 h-1.5 w-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: theme.accentHex }}
                        />
                        <span className={compact ? 'line-clamp-2' : ''}>{pt}</span>
                      </li>
                    ))}
                </ul>
              </div>
            </div>
          ) : slide.layout === 'statistics' && slide.stats && slide.stats.length > 0 ? (
            <div className="flex flex-col justify-between h-full gap-3">
              <div className="grid grid-cols-3 gap-3.5 flex-1 min-h-0">
                {slide.stats.slice(0, 3).map((stat, idx) => (
                  <div
                    key={idx}
                    className={`rounded-lg border flex flex-col justify-center ${compact ? 'p-2' : 'p-4'}`}
                    style={{ backgroundColor: theme.surfaceHex, borderColor: theme.borderHex }}
                  >
                    <div
                      className={`font-display font-extrabold tabular-nums tracking-tight ${
                        compact ? 'text-base' : 'text-2xl md:text-3xl'
                      }`}
                      style={{ color: theme.accentHex }}
                    >
                      {stat.value}
                    </div>
                    <div
                      className={`font-display font-semibold mt-1 ${compact ? 'text-[10px]' : 'text-xs md:text-sm'}`}
                      style={{ color: theme.titleHex }}
                    >
                      {stat.label}
                    </div>
                    {!compact && (
                      <p className="mt-1.5 text-xs leading-snug" style={{ color: theme.mutedHex }}>
                        {stat.context}
                      </p>
                    )}
                  </div>
                ))}
              </div>
              {!compact && slide.bullets.filter((b) => b.trim().length > 0).length > 0 && (
                <ul className="space-y-1 pt-1">
                  {slide.bullets
                    .filter((b) => b.trim().length > 0)
                    .slice(0, 2)
                    .map((b, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-xs" style={{ color: theme.bodyHex }}>
                        <span className="mt-1.5 h-1.5 w-1.5 rounded-full shrink-0" style={{ backgroundColor: theme.accentHex }} />
                        <span>{b}</span>
                      </li>
                    ))}
                </ul>
              )}
            </div>
          ) : slide.layout === 'process' && slide.steps && slide.steps.length > 0 ? (
            <div
              className="grid gap-3 h-full min-h-0"
              style={{ gridTemplateColumns: `repeat(${Math.min(4, slide.steps.length)}, minmax(0, 1fr))` }}
            >
              {slide.steps.slice(0, 4).map((step, idx) => (
                <div
                  key={idx}
                  className={`rounded-lg border flex flex-col ${compact ? 'p-2' : 'p-4'}`}
                  style={{ backgroundColor: theme.surfaceHex, borderColor: theme.borderHex }}
                >
                  <span
                    className={`inline-flex items-center justify-center rounded font-mono font-semibold tabular-nums text-white ${
                      compact ? 'h-5 w-5 text-[9px] mb-1.5' : 'h-7 w-7 text-xs mb-3'
                    }`}
                    style={{ backgroundColor: theme.accentHex }}
                  >
                    {String(step.stepNumber || idx + 1).padStart(2, '0')}
                  </span>
                  <h4
                    className={`font-display font-semibold leading-snug ${compact ? 'text-[10px]' : 'text-xs md:text-sm'}`}
                    style={{ color: theme.titleHex }}
                  >
                    {step.title}
                  </h4>
                  {!compact && (
                    <p className="mt-1.5 text-xs leading-relaxed" style={{ color: theme.bodyHex }}>
                      {step.description}
                    </p>
                  )}
                </div>
              ))}
            </div>
          ) : slide.layout === 'example' && slide.example ? (
            <div className={`grid h-full min-h-0 gap-5 ${slide.image ? 'grid-cols-12' : 'grid-cols-1'}`}>
              <div
                className={`${slide.image ? 'col-span-7' : 'col-span-12'} rounded-lg border flex flex-col justify-between ${
                  compact ? 'p-2.5' : 'p-5'
                }`}
                style={{ backgroundColor: theme.surfaceHex, borderColor: theme.borderHex }}
              >
                <div className="space-y-2.5">
                  <p
                    className={`font-display font-semibold ${compact ? 'text-[10px]' : 'text-xs md:text-sm'}`}
                    style={{ color: theme.accentHex }}
                  >
                    {slide.example.organizationOrContext}
                  </p>
                  <div className={compact ? 'text-[9px] line-clamp-2' : 'text-xs md:text-sm'} style={{ color: theme.bodyHex }}>
                    <span className="font-semibold" style={{ color: theme.titleHex }}>Scenario: </span>
                    {slide.example.scenario}
                  </div>
                  <div className={compact ? 'text-[9px] line-clamp-2' : 'text-xs md:text-sm'} style={{ color: theme.bodyHex }}>
                    <span className="font-semibold" style={{ color: theme.titleHex }}>Outcome: </span>
                    {slide.example.outcome}
                  </div>
                </div>
                {!compact && slide.example.quote && (
                  <p
                    className="mt-3 border-t pt-2.5 text-xs italic"
                    style={{ borderColor: theme.borderHex, color: theme.mutedHex }}
                  >
                    “{slide.example.quote}”
                  </p>
                )}
              </div>

              {slide.image && (
                <div className="col-span-5 min-h-0">
                  <SlideImageBox
                    slide={slide}
                    isDark={theme.isDarkCanvas}
                    borderColor={theme.borderHex}
                    mutedColor={theme.mutedHex}
                    compact={compact}
                  />
                </div>
              )}
            </div>
          ) : (
            /* Explanation & Conclusion layouts */
            <div className={`grid h-full min-h-0 items-stretch gap-5 ${slide.image ? 'grid-cols-12' : 'grid-cols-1'}`}>
              <div className={`${slide.image ? 'col-span-7' : 'col-span-12'} flex flex-col justify-center`}>
                <ul className={`space-y-2.5 ${compact ? 'text-[9px]' : 'text-xs md:text-sm lg:text-[15px]'}`}>
                  {slide.bullets
                    .filter((b) => b.trim().length > 0)
                    .slice(0, 5)
                    .map((bullet, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 leading-relaxed" style={{ color: theme.bodyHex }}>
                        <span
                          className="mt-2 h-1.5 w-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: theme.accentHex }}
                        />
                        <span className={compact ? 'line-clamp-2' : ''}>{bullet}</span>
                      </li>
                    ))}
                </ul>
              </div>

              {slide.image && (
                <div className="col-span-5 min-h-0">
                  <SlideImageBox
                    slide={slide}
                    isDark={theme.isDarkCanvas}
                    borderColor={theme.borderHex}
                    mutedColor={theme.mutedHex}
                    compact={compact}
                  />
                </div>
              )}
            </div>
          )}
        </div>

        {/* Slide Footer */}
        {!compact && (
          <div
            className="shrink-0 flex items-center justify-between border-t pt-2 text-[11px]"
            style={{ borderColor: theme.borderHex, color: theme.mutedHex }}
          >
            <span className="truncate max-w-[70%]">{deckTitle}</span>
            <span className="font-mono tabular-nums">
              {String(slideIndex + 1).padStart(2, '0')} / {String(totalSlides).padStart(2, '0')}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
