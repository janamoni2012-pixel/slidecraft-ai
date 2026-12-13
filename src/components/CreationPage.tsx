import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Clock,
  Globe,
  Layers,
  Loader2,
  Palette,
  Sparkles,
  Users,
} from 'lucide-react';
import { DURATIONS, LANGUAGES, SAMPLE_TOPICS, SLIDE_THEMES } from '../constants/themes.ts';
import type {
  ApiCapabilities,
  DesignStyle,
  KnowledgeLevel,
  PresentationConfig,
  PresentationDeck,
} from '../types/presentation.ts';

interface CreationPageProps {
  capabilities: ApiCapabilities | null;
  onBack: () => void;
  onDeckCreated: (deck: PresentationDeck) => void;
}

const GENERATION_STAGES = [
  'Analyzing topic, audience, and knowledge depth',
  'Structuring slide narrative and intelligent layouts',
  'Drafting concise slide points and speaker notes',
  'Matching licensed photography and attribution metadata',
];

export const CreationPage: React.FC<CreationPageProps> = ({
  capabilities,
  onBack,
  onDeckCreated,
}) => {
  const [topic, setTopic] = useState('');
  const [audience, setAudience] = useState('Executive Leadership & Product Teams');
  const [knowledgeLevel, setKnowledgeLevel] = useState<KnowledgeLevel>('Intermediate');
  const [slideCount, setSlideCount] = useState<number>(8);
  const [duration, setDuration] = useState<string>('15 min');
  const [language, setLanguage] = useState<string>('English');
  const [designStyle, setDesignStyle] = useState<DesignStyle>('Executive Navy');
  const [additionalNotes, setAdditionalNotes] = useState('');

  const geminiAvailable = capabilities?.geminiConfigured ?? true;
  const [useDemoMode, setUseDemoMode] = useState<boolean>(
    capabilities ? !capabilities.geminiConfigured : false
  );

  const [isGenerating, setIsGenerating] = useState(false);
  const [stageIndex, setStageIndex] = useState(0);
  const [errorState, setErrorState] = useState<{
    message: string;
    canUseDemoMode?: boolean;
  } | null>(null);

  const handleApplyPreset = (preset: (typeof SAMPLE_TOPICS)[number]) => {
    setTopic(preset.topic);
    setAudience(preset.audience);
    setKnowledgeLevel(preset.knowledgeLevel);
    setSlideCount(preset.slideCount);
    setDuration(preset.duration);
    setDesignStyle(preset.designStyle);
    setErrorState(null);
  };

  const runGeneration = async (forceDemo: boolean) => {
    if (!topic.trim()) {
      setErrorState({ message: 'Please enter a presentation topic before generating.' });
      return;
    }

    setErrorState(null);
    setIsGenerating(true);
    setStageIndex(0);

    const stageTimer = window.setInterval(() => {
      setStageIndex((prev) => (prev < GENERATION_STAGES.length - 1 ? prev + 1 : prev));
    }, 1100);

    const config: PresentationConfig = {
      topic: topic.trim(),
      audience: audience.trim() || 'General Audience',
      knowledgeLevel,
      slideCount,
      duration,
      language,
      designStyle,
      additionalNotes: additionalNotes.trim() || undefined,
    };

    try {
      const response = await fetch('/api/presentations/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ config, useDemoMode: forceDemo }),
      });

      const data = (await response.json()) as {
        deck?: PresentationDeck;
        error?: string;
        canUseDemoMode?: boolean;
      };

      if (!response.ok || !data.deck) {
        setErrorState({
          message: data.error || 'Unable to generate presentation right now.',
          canUseDemoMode: data.canUseDemoMode,
        });
        return;
      }

      onDeckCreated(data.deck);
    } catch {
      setErrorState({
        message: 'Network error while reaching the presentation generator.',
        canUseDemoMode: true,
      });
    } finally {
      window.clearInterval(stageTimer);
      setIsGenerating(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runGeneration(useDemoMode);
  };

  const designStyles = Object.values(SLIDE_THEMES);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-6 px-6 py-4">
          <div className="flex items-center gap-4 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#0B162C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </button>
            <span className="text-slate-300" aria-hidden="true">/</span>
            <span className="font-display text-base font-bold text-[#0B162C] truncate">
              New Presentation
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setUseDemoMode((prev) => !prev)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                useDemoMode
                  ? 'bg-amber-50 border-amber-300 text-amber-900'
                  : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
              }`}
              title="Toggle between Live Gemini AI and offline Demo Mode"
            >
              {useDemoMode ? 'Demo Mode Active' : 'Live Gemini AI'}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-[1100px] px-6 py-10 md:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Creation Form */}
          <form onSubmit={handleSubmit} className="lg:col-span-8 space-y-6">
            <div>
              <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight text-[#0B162C]">
                Configure your presentation
              </h1>
              <p className="mt-1.5 text-sm text-slate-600">
                Better ideas. Better slides. Better presentations. Tailor every detail before generating your deck.
              </p>
            </div>

            {!geminiAvailable && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div className="text-sm text-amber-900">
                  <p className="font-semibold">Gemini API key is not configured on the server.</p>
                  <p className="mt-0.5 text-amber-800">
                    Demo Mode is enabled so you can generate, edit, source images, and export real `.pptx` files right
                    away, or configure `GEMINI_API_KEY` in Settings &gt; Secrets.
                  </p>
                </div>
              </div>
            )}

            {errorState && (
              <div className="rounded-xl border border-red-300 bg-red-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
                  <p className="text-sm text-red-900">{errorState.message}</p>
                </div>
                {errorState.canUseDemoMode && (
                  <button
                    type="button"
                    onClick={() => {
                      setUseDemoMode(true);
                      void runGeneration(true);
                    }}
                    className="px-3.5 py-2 rounded-lg bg-[#0B162C] text-white text-xs font-semibold hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Generate in Demo Mode
                  </button>
                )}
              </div>
            )}

            {/* Topic & Quick Presets */}
            <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
              <div>
                <label htmlFor="topic-input" className="block text-sm font-semibold text-[#0B162C] mb-2">
                  Presentation Topic
                </label>
                <textarea
                  id="topic-input"
                  rows={2}
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g., Zero-Trust Cloud Security Architecture for Fintech Platforms"
                  className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  required
                />
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <span className="text-xs text-slate-500">Quick examples:</span>
                  {SAMPLE_TOPICS.map((preset) => (
                    <button
                      key={preset.topic}
                      type="button"
                      onClick={() => handleApplyPreset(preset)}
                      className="text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8] hover:underline cursor-pointer text-left"
                    >
                      {preset.topic.split(' ').slice(0, 4).join(' ')}…
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="audience-input" className="flex items-center gap-1.5 text-sm font-semibold text-[#0B162C] mb-2">
                    <Users className="w-4 h-4 text-slate-500" />
                    Target Audience
                  </label>
                  <input
                    id="audience-input"
                    type="text"
                    value={audience}
                    onChange={(e) => setAudience(e.target.value)}
                    placeholder="e.g., Engineering Leaders, Investors, Students"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>

                <div>
                  <span className="block text-sm font-semibold text-[#0B162C] mb-2">Knowledge Level</span>
                  <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 border border-slate-200">
                    {(['Beginner', 'Intermediate', 'Advanced'] as KnowledgeLevel[]).map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setKnowledgeLevel(lvl)}
                        className={`py-2 px-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          knowledgeLevel === lvl
                            ? 'bg-[#0B162C] text-white'
                            : 'text-slate-600 hover:text-[#0B162C]'
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <div>
                  <label htmlFor="slide-count" className="flex items-center justify-between text-sm font-semibold text-[#0B162C] mb-2">
                    <span className="inline-flex items-center gap-1.5">
                      <Layers className="w-4 h-4 text-slate-500" />
                      Slide Count
                    </span>
                    <span className="font-mono text-xs text-[#2563EB] tabular-nums">{slideCount} slides</span>
                  </label>
                  <input
                    id="slide-count"
                    type="range"
                    min={4}
                    max={15}
                    value={slideCount}
                    onChange={(e) => setSlideCount(Number(e.target.value))}
                    className="w-full accent-[#2563EB] cursor-pointer mt-2"
                  />
                  <div className="flex justify-between text-[11px] font-mono text-slate-400 tabular-nums mt-1">
                    <span>4</span>
                    <span>10</span>
                    <span>15</span>
                  </div>
                </div>

                <div>
                  <label htmlFor="duration-select" className="flex items-center gap-1.5 text-sm font-semibold text-[#0B162C] mb-2">
                    <Clock className="w-4 h-4 text-slate-500" />
                    Duration
                  </label>
                  <select
                    id="duration-select"
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  >
                    {DURATIONS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="language-select" className="flex items-center gap-1.5 text-sm font-semibold text-[#0B162C] mb-2">
                    <Globe className="w-4 h-4 text-slate-500" />
                    Language
                  </label>
                  <select
                    id="language-select"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  >
                    {LANGUAGES.map((lang) => (
                      <option key={lang} value={lang}>
                        {lang}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Design Style Picker */}
              <div>
                <span className="flex items-center gap-1.5 text-sm font-semibold text-[#0B162C] mb-2.5">
                  <Palette className="w-4 h-4 text-slate-500" />
                  Design Style
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {designStyles.map((theme) => {
                    const selected = designStyle === theme.name;
                    return (
                      <button
                        key={theme.name}
                        type="button"
                        onClick={() => setDesignStyle(theme.name)}
                        className={`text-left rounded-lg border p-3.5 transition-colors cursor-pointer ${
                          selected
                            ? 'border-[#2563EB] bg-blue-50/60 ring-1 ring-[#2563EB]'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span className="font-display text-sm font-bold text-[#0B162C]">{theme.name}</span>
                          <div className="flex items-center gap-1 shrink-0">
                            <span
                              className="h-3.5 w-3.5 rounded-sm border border-slate-300"
                              style={{ backgroundColor: theme.heroBgHex }}
                            />
                            <span
                              className="h-3.5 w-3.5 rounded-sm border border-slate-300"
                              style={{ backgroundColor: theme.bgHex }}
                            />
                            <span
                              className="h-3.5 w-3.5 rounded-sm"
                              style={{ backgroundColor: theme.accentHex }}
                            />
                          </div>
                        </div>
                        <p className="mt-1 text-xs text-slate-600 leading-snug">{theme.description}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Optional Context */}
              <div>
                <label htmlFor="notes-input" className="block text-sm font-semibold text-[#0B162C] mb-1.5">
                  Key Points or Focus Areas <span className="font-normal text-slate-500">(optional)</span>
                </label>
                <textarea
                  id="notes-input"
                  rows={2}
                  value={additionalNotes}
                  onChange={(e) => setAdditionalNotes(e.target.value)}
                  placeholder="Include specific metrics, case studies, or constraints you want covered..."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <p className="text-xs text-slate-500">
                {useDemoMode
                  ? 'Mode: Demo Mode (deterministic sample generator + live Wikimedia Commons search)'
                  : 'Mode: Live Gemini AI (server-side generation + live Wikimedia Commons search)'}
              </p>

              <button
                type="submit"
                disabled={isGenerating}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Generating Presentation…
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    Generate Presentation
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Right Column: Live Generation Plan & Preview */}
          <aside className="lg:col-span-4 space-y-5">
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <p className="text-xs font-semibold text-[#2563EB] mb-2">Deck Blueprint</p>
              <h2 className="font-display text-lg font-bold text-[#0B162C]">
                {topic.trim() || 'Your Presentation Title'}
              </h2>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span>{audience || 'General Audience'}</span>
                <span aria-hidden="true">·</span>
                <span>{knowledgeLevel}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{slideCount} slides</span>
                <span aria-hidden="true">·</span>
                <span>{duration}</span>
              </div>

              <div className="mt-6 pt-5 border-t border-slate-100 space-y-3">
                <p className="text-xs font-semibold text-slate-700">Included in every generated deck</p>
                <ul className="space-y-2 text-xs text-slate-600">
                  <li>01. Narrative structure matched to {knowledgeLevel.toLowerCase()} depth</li>
                  <li>02. Automatic layout pairing across 7 archetypes</li>
                  <li>03. Natural speaker notes calibrated to {duration}</li>
                  <li>04. Licensed Wikimedia Commons imagery with attribution</li>
                  <li>05. Editable `.pptx` export with PowerPoint notes</li>
                </ul>
              </div>
            </div>

            {isGenerating && (
              <div className="rounded-xl border border-blue-200 bg-blue-50 p-5">
                <div className="flex items-center gap-2.5 text-sm font-semibold text-[#0B162C]">
                  <Loader2 className="w-4 h-4 animate-spin text-[#2563EB]" />
                  <span>Building your presentation…</span>
                </div>
                <ol className="mt-4 space-y-2.5">
                  {GENERATION_STAGES.map((label, idx) => (
                    <li
                      key={label}
                      className={`flex items-center gap-2.5 text-xs ${
                        idx <= stageIndex ? 'text-[#0B162C] font-medium' : 'text-slate-400'
                      }`}
                    >
                      <span className="font-mono tabular-nums text-[#2563EB]">
                        {idx < stageIndex ? '✓' : `0${idx + 1}`}
                      </span>
                      <span>{label}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </aside>
        </div>
      </main>
    </div>
  );
};
