import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Copy,
  ExternalLink,
  FileDown,
  Image as ImageIcon,
  Loader2,
  Play,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import { LAYOUT_LABELS, SLIDE_THEMES } from '../constants/themes.ts';
import type {
  ApiCapabilities,
  DesignStyle,
  PresentationDeck,
  Slide,
  SlideImage,
  SlideLayout,
} from '../types/presentation.ts';
import { fetchApiJson, safeExternalUrl } from '../utils/apiClient.ts';
import { exportDeckToPptx } from '../utils/exportPptx.ts';
import { PresentModal } from './PresentModal.tsx';
import { SlideCanvas } from './SlideCanvas.tsx';

interface EditorWorkspaceProps {
  deck: PresentationDeck;
  capabilities: ApiCapabilities | null;
  onUpdateDeck: (updated: PresentationDeck) => void;
  onNewPresentation: () => void;
  onBackHome: () => void;
}

type InspectorTab = 'content' | 'notes' | 'media' | 'regenerate';

function createBlankSlide(index: number): Slide {
  return {
    id: `slide-custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    layout: 'explanation',
    kicker: `Section ${index + 1}`,
    title: 'New Slide Title',
    subtitle: 'Add a concise clarifying takeaway for this slide.',
    bullets: [
      'Primary supporting insight or evidence point',
      'Concrete operational implication for your audience',
      'Recommended action or metric to track',
    ],
    imageQuery: 'modern architecture',
    image: null,
    speakerNotes: 'Introduce this slide by connecting it to the previous section and highlighting the main takeaway.',
  };
}

function ensureLayoutDefaults(slide: Slide, nextLayout: SlideLayout): Slide {
  const updated: Slide = { ...slide, layout: nextLayout };
  if (nextLayout === 'comparison' && !updated.comparison) {
    updated.comparison = {
      leftTitle: 'Option A / Current State',
      leftPoints: updated.bullets.slice(0, 2).length ? updated.bullets.slice(0, 2) : ['Current constraint', 'Manual overhead'],
      rightTitle: 'Option B / Proposed Approach',
      rightPoints: ['Structured workflow', 'Measurable improvement'],
    };
  }
  if (nextLayout === 'statistics' && (!updated.stats || updated.stats.length === 0)) {
    updated.stats = [
      { value: '42%', label: 'Efficiency Gain', context: 'Measured across Q1 pilot cohort' },
      { value: '2.3x', label: 'Faster Cycle', context: 'From kickoff to final review' },
      { value: '95%', label: 'Adoption Rate', context: 'Consistent team compliance' },
    ];
  }
  if (nextLayout === 'process' && (!updated.steps || updated.steps.length === 0)) {
    updated.steps = [
      { stepNumber: 1, title: 'Assess Baseline', description: 'Capture current performance and constraints.' },
      { stepNumber: 2, title: 'Design Pilot', description: 'Scope a targeted 30-day validation.' },
      { stepNumber: 3, title: 'Roll Out', description: 'Train core teams and publish shared standards.' },
    ];
  }
  if (nextLayout === 'example' && !updated.example) {
    updated.example = {
      organizationOrContext: 'Representative Case Study',
      scenario: 'Describe the real-world challenge or starting condition.',
      outcome: 'Summarize the measurable improvement achieved after implementation.',
      quote: '',
    };
  }
  return updated;
}

export const EditorWorkspace: React.FC<EditorWorkspaceProps> = ({
  deck,
  capabilities,
  onUpdateDeck,
  onNewPresentation,
  onBackHome,
}) => {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [activeTab, setActiveTab] = useState<InspectorTab>('content');
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [isPresenting, setIsPresenting] = useState(false);

  // Export state
  const [isExporting, setIsExporting] = useState(false);
  const [exportStatus, setExportStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // Image search state
  const [imageQuery, setImageQuery] = useState('');
  const [imageResults, setImageResults] = useState<SlideImage[]>([]);
  const [isSearchingImages, setIsSearchingImages] = useState(false);
  const [imageSearchNote, setImageSearchNote] = useState<string | null>(null);

  // AI Regenerate state
  const [regenInstruction, setRegenInstruction] = useState('');
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [regenError, setRegenError] = useState<{ message: string; canUseDemoMode?: boolean } | null>(null);

  const safeIndex = Math.max(0, Math.min(deck.slides.length - 1, selectedIndex));
  const activeSlide = deck.slides[safeIndex];

  const updateDeckMeta = (patch: Partial<PresentationDeck>) => {
    onUpdateDeck({
      ...deck,
      ...patch,
      updatedAt: new Date().toISOString(),
    });
  };

  const updateActiveSlide = (updater: (slide: Slide) => Slide) => {
    const nextSlides = deck.slides.map((s, idx) => (idx === safeIndex ? updater(s) : s));
    updateDeckMeta({ slides: nextSlides });
  };

  const moveSlide = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= deck.slides.length || fromIndex === toIndex) return;
    const nextSlides = [...deck.slides];
    const [moved] = nextSlides.splice(fromIndex, 1);
    nextSlides.splice(toIndex, 0, moved);
    updateDeckMeta({ slides: nextSlides });
    setSelectedIndex(toIndex);
  };

  const handleAddSlide = () => {
    const insertAt = safeIndex + 1;
    const nextSlides = [...deck.slides];
    nextSlides.splice(insertAt, 0, createBlankSlide(insertAt));
    updateDeckMeta({ slides: nextSlides });
    setSelectedIndex(insertAt);
  };

  const handleDuplicateSlide = (idx: number) => {
    const source = deck.slides[idx];
    if (!source) return;
    const clone: Slide = {
      ...JSON.parse(JSON.stringify(source)),
      id: `slide-copy-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: `${source.title} (Copy)`,
    };
    const nextSlides = [...deck.slides];
    nextSlides.splice(idx + 1, 0, clone);
    updateDeckMeta({ slides: nextSlides });
    setSelectedIndex(idx + 1);
  };

  const handleDeleteSlide = (idx: number) => {
    if (deck.slides.length <= 1) return;
    const nextSlides = deck.slides.filter((_, i) => i !== idx);
    updateDeckMeta({ slides: nextSlides });
    setSelectedIndex(Math.max(0, Math.min(nextSlides.length - 1, idx)));
  };

  const handleExportPptx = async () => {
    setIsExporting(true);
    setExportStatus(null);
    try {
      const result = await exportDeckToPptx(deck);
      const message =
        result.skippedImages > 0
          ? `Downloaded ${result.fileName} (${result.skippedImages} remote image(s) skipped due to host timeout)`
          : `Downloaded ${result.fileName}`;
      setExportStatus({ type: 'success', message });
      window.setTimeout(() => setExportStatus(null), 4000);
    } catch {
      setExportStatus({ type: 'error', message: 'PowerPoint export failed. Please try again.' });
    } finally {
      setIsExporting(false);
    }
  };

  const handleSearchImages = async (customQuery?: string) => {
    const q = (customQuery ?? imageQuery) || activeSlide?.imageQuery || deck.title;
    setIsSearchingImages(true);
    setImageSearchNote(null);
    const res = await fetchApiJson<{ images?: SlideImage[]; source?: string }>(
      `/api/images/search?q=${encodeURIComponent(q)}`
    );
    if (!res.ok || !res.data) {
      setImageSearchNote(res.error || 'Could not search images right now.');
      setIsSearchingImages(false);
      return;
    }

    const images = res.data.images || [];
    setImageResults(images);
    if (res.data.source === 'fallback') {
      setImageSearchNote('Showing built-in SlideCraft Studio assets (live Wikimedia search unavailable).');
    } else if (images.length === 0) {
      setImageSearchNote('No matching images found. Try broader keywords.');
    }
    setIsSearchingImages(false);
  };

  const handleRegenerateSlide = async (forceDemo = false) => {
    if (!activeSlide) return;
    setIsRegenerating(true);
    setRegenError(null);

    const shouldUseDemo = forceDemo || deck.mode === 'demo' || !(capabilities?.geminiConfigured ?? true);

    const res = await fetchApiJson<{ slide?: Slide; mode?: 'gemini' | 'demo' }>(
      '/api/slides/regenerate',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slide: activeSlide,
          deckTitle: deck.title,
          config: deck.config,
          instruction: regenInstruction,
          useDemoMode: shouldUseDemo,
        }),
      }
    );

    if (!res.ok || !res.data?.slide) {
      setRegenError({
        message: res.error || 'Could not regenerate slide.',
        canUseDemoMode: res.canUseDemoMode,
      });
      setIsRegenerating(false);
      return;
    }

    updateActiveSlide(() => res.data!.slide!);
    if (forceDemo && deck.mode !== 'demo') {
      updateDeckMeta({ mode: 'demo' });
    }
    setRegenInstruction('');
    setIsRegenerating(false);
  };

  const notesMetrics = useMemo(() => {
    const text = activeSlide?.speakerNotes?.trim() || '';
    const words = text ? text.split(/\s+/).length : 0;
    const seconds = Math.round((words / 135) * 60);
    const formatted = seconds >= 60 ? `${Math.floor(seconds / 60)}m ${seconds % 60}s` : `${seconds}s`;
    return { words, formatted };
  }, [activeSlide?.speakerNotes]);

  if (!activeSlide) return null;

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 flex flex-col">
      {/* Workspace Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white px-4 lg:px-6 py-3">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* Left: Breadcrumb + Editable Title */}
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#0B162C] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Home
            </button>
            <span className="text-slate-300 shrink-0" aria-hidden="true">/</span>
            <input
              type="text"
              value={deck.title}
              onChange={(e) => updateDeckMeta({ title: e.target.value })}
              aria-label="Presentation Title"
              className="font-display text-sm md:text-base font-bold text-[#0B162C] bg-transparent border border-transparent hover:border-slate-200 focus:border-[#2563EB] focus:bg-white rounded-md px-2 py-1 min-w-[160px] max-w-md w-full focus:outline-none"
            />
            {deck.mode === 'demo' && (
              <span className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded px-2 py-0.5 whitespace-nowrap shrink-0">
                Demo Mode
              </span>
            )}
          </div>

          {/* Right: Style Switcher + New + Present + Export PPTX */}
          <div className="flex items-center gap-2.5 shrink-0">
            <select
              aria-label="Design Style"
              value={deck.config.designStyle}
              onChange={(e) =>
                updateDeckMeta({
                  config: { ...deck.config, designStyle: e.target.value as DesignStyle },
                })
              }
              className="hidden sm:block rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 focus:border-[#2563EB] focus:outline-none cursor-pointer"
            >
              {Object.keys(SLIDE_THEMES).map((styleName) => (
                <option key={styleName} value={styleName}>
                  {styleName}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={onNewPresentation}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              New Deck
            </button>

            <button
              type="button"
              onClick={() => setIsPresenting(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0B162C] hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 text-[#2563EB]" />
              Present
            </button>

            <button
              type="button"
              onClick={handleExportPptx}
              disabled={isExporting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isExporting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : exportStatus?.type === 'success' ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <FileDown className="w-3.5 h-3.5" />
              )}
              {isExporting ? 'Exporting…' : 'Export .PPTX'}
            </button>
          </div>
        </div>

        {exportStatus && (
          <div
            className={`mt-2 text-xs font-medium text-right ${
              exportStatus.type === 'error' ? 'text-red-600' : 'text-[#2563EB]'
            }`}
          >
            {exportStatus.message}
          </div>
        )}
      </header>

      {/* Main 3-Pane Workspace */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12">
        {/* Left Sidebar: Slide List & Reordering */}
        <aside className="lg:col-span-3 xl:col-span-2 border-b lg:border-b-0 lg:border-r border-slate-200 bg-white flex flex-col max-h-[340px] lg:max-h-[calc(100vh-58px)]">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 shrink-0">
            <span className="text-xs font-semibold text-slate-600 tabular-nums">
              Slides ({deck.slides.length})
            </span>
            <button
              type="button"
              onClick={handleAddSlide}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8] cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Slide
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
            {deck.slides.map((slide, idx) => {
              const isSelected = idx === safeIndex;
              return (
                <div
                  key={slide.id}
                  draggable
                  onDragStart={() => setDraggedIndex(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (draggedIndex !== null) {
                      moveSlide(draggedIndex, idx);
                      setDraggedIndex(null);
                    }
                  }}
                  onClick={() => setSelectedIndex(idx)}
                  className={`group rounded-lg border p-2 transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#2563EB] bg-blue-50/50 ring-1 ring-[#2563EB]'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-mono text-[11px] font-bold text-[#0B162C] tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="text-[11px] text-slate-500 truncate">
                        {LAYOUT_LABELS[slide.layout]?.label || slide.layout}
                      </span>
                    </div>

                    <div
                      className="flex items-center gap-0.5 opacity-80 group-hover:opacity-100"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => moveSlide(idx, idx - 1)}
                        disabled={idx === 0}
                        aria-label={`Move slide ${idx + 1} up`}
                        className="p-1 rounded hover:bg-slate-200/70 disabled:opacity-25 cursor-pointer"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveSlide(idx, idx + 1)}
                        disabled={idx === deck.slides.length - 1}
                        aria-label={`Move slide ${idx + 1} down`}
                        className="p-1 rounded hover:bg-slate-200/70 disabled:opacity-25 cursor-pointer"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDuplicateSlide(idx)}
                        aria-label={`Duplicate slide ${idx + 1}`}
                        className="p-1 rounded hover:bg-slate-200/70 cursor-pointer"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSlide(idx)}
                        disabled={deck.slides.length <= 1}
                        aria-label={`Delete slide ${idx + 1}`}
                        className="p-1 rounded hover:bg-red-100 text-slate-500 hover:text-red-700 disabled:opacity-25 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  <div className="pointer-events-none">
                    <SlideCanvas
                      slide={slide}
                      designStyle={deck.config.designStyle}
                      slideIndex={idx}
                      totalSlides={deck.slides.length}
                      deckTitle={deck.title}
                      compact
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </aside>

        {/* Center Stage: Live 16:9 Slide Preview */}
        <section className="lg:col-span-5 xl:col-span-6 p-5 md:p-8 flex flex-col justify-start overflow-y-auto">
          <div className="mx-auto w-full max-w-4xl space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
              <div className="flex items-center gap-2">
                <span className="font-mono font-semibold text-[#0B162C] tabular-nums">
                  Slide {safeIndex + 1} of {deck.slides.length}
                </span>
                <span aria-hidden="true">·</span>
                <span>{LAYOUT_LABELS[activeSlide.layout]?.label} layout</span>
                <span aria-hidden="true">·</span>
                <span>{deck.config.designStyle}</span>
              </div>

              <span className="text-slate-500">
                {deck.config.audience} · {deck.config.knowledgeLevel}
              </span>
            </div>

            <SlideCanvas
              slide={activeSlide}
              designStyle={deck.config.designStyle}
              slideIndex={safeIndex}
              totalSlides={deck.slides.length}
              deckTitle={deck.title}
            />

            {/* Quick Speaker Notes Strip below canvas */}
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between gap-4 mb-1.5">
                <span className="text-xs font-semibold text-[#0B162C]">Speaker Notes</span>
                <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                  {notesMetrics.words} words · ~{notesMetrics.formatted}
                </span>
              </div>
              <textarea
                rows={3}
                value={activeSlide.speakerNotes}
                onChange={(e) =>
                  updateActiveSlide((s) => ({ ...s, speakerNotes: e.target.value }))
                }
                placeholder="Write natural presenter talking points for this slide..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 focus:border-[#2563EB] focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </section>

        {/* Right Inspector: Content, Notes, Media & Attribution, Regenerate */}
        <aside className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-slate-200 bg-white flex flex-col lg:max-h-[calc(100vh-58px)]">
          {/* Inspector Tabs */}
          <div className="grid grid-cols-4 border-b border-slate-200 bg-slate-50 p-1.5 gap-1 shrink-0">
            {(
              [
                { id: 'content', label: 'Content' },
                { id: 'notes', label: 'Notes' },
                { id: 'media', label: 'Media' },
                { id: 'regenerate', label: 'AI Rewrite' },
              ] as { id: InspectorTab; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`py-2 px-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-[#0B162C] text-white'
                    : 'text-slate-600 hover:text-[#0B162C]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            {activeTab === 'content' && (
              <>
                <div>
                  <label htmlFor="layout-select" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Intelligent Layout
                  </label>
                  <select
                    id="layout-select"
                    value={activeSlide.layout}
                    onChange={(e) =>
                      updateActiveSlide((s) =>
                        ensureLayoutDefaults(s, e.target.value as SlideLayout)
                      )
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-none"
                  >
                    {(Object.keys(LAYOUT_LABELS) as SlideLayout[]).map((key) => (
                      <option key={key} value={key}>
                        {LAYOUT_LABELS[key].label} — {LAYOUT_LABELS[key].summary}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Section Kicker
                  </label>
                  <input
                    type="text"
                    value={activeSlide.kicker || ''}
                    onChange={(e) => updateActiveSlide((s) => ({ ...s, kicker: e.target.value }))}
                    placeholder="e.g., Core Architecture"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Slide Headline
                  </label>
                  <input
                    type="text"
                    value={activeSlide.title}
                    onChange={(e) => updateActiveSlide((s) => ({ ...s, title: e.target.value }))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold focus:border-[#2563EB] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Subtitle / Key Takeaway
                  </label>
                  <textarea
                    rows={2}
                    value={activeSlide.subtitle}
                    onChange={(e) => updateActiveSlide((s) => ({ ...s, subtitle: e.target.value }))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
                  />
                </div>

                {/* Comparison Editor */}
                {activeSlide.layout === 'comparison' && activeSlide.comparison && (
                  <div className="space-y-4 pt-2 border-t border-slate-100">
                    <div className="space-y-2">
                      <label className="block text-xs font-semibold text-slate-700">Left Column Title</label>
                      <input
                        type="text"
                        value={activeSlide.comparison.leftTitle}
                        onChange={(e) =>
                          updateActiveSlide((s) => ({
                            ...s,
                            comparison: { ...s.comparison!, leftTitle: e.target.value },
                          }))
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                      />
                      <label className="block text-xs font-semibold text-slate-700">Left Points (one per line)</label>
                      <textarea
                        rows={3}
                        value={activeSlide.comparison.leftPoints.join('\n')}
                        onChange={(e) =>
                          updateActiveSlide((s) => ({
                            ...s,
                            comparison: {
                              ...s.comparison!,
                              leftPoints: e.target.value.split('\n'),
                            },
                          }))
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="block text-xs font-semibold text-slate-700">Right Column Title</label>
                      <input
                        type="text"
                        value={activeSlide.comparison.rightTitle}
                        onChange={(e) =>
                          updateActiveSlide((s) => ({
                            ...s,
                            comparison: { ...s.comparison!, rightTitle: e.target.value },
                          }))
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                      />
                      <label className="block text-xs font-semibold text-slate-700">Right Points (one per line)</label>
                      <textarea
                        rows={3}
                        value={activeSlide.comparison.rightPoints.join('\n')}
                        onChange={(e) =>
                          updateActiveSlide((s) => ({
                            ...s,
                            comparison: {
                              ...s.comparison!,
                              rightPoints: e.target.value.split('\n'),
                            },
                          }))
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                      />
                    </div>
                  </div>
                )}

                {/* Statistics Editor */}
                {activeSlide.layout === 'statistics' && activeSlide.stats && (
                  <div className="space-y-3 pt-2 border-t border-slate-100">
                    <p className="text-xs font-semibold text-slate-700">Key Metrics</p>
                    {activeSlide.stats.map((stat, idx) => (
                      <div key={idx} className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2">
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={stat.value}
                            onChange={(e) =>
                              updateActiveSlide((s) => ({
                                ...s,
                                stats: s.stats!.map((st, i) =>
                                  i === idx ? { ...st, value: e.target.value } : st
                                ),
                              }))
                            }
                            placeholder="Value (e.g. 42%)"
                            className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono font-bold"
                          />
                          <input
                            type="text"
                            value={stat.label}
                            onChange={(e) =>
                              updateActiveSlide((s) => ({
                                ...s,
                                stats: s.stats!.map((st, i) =>
                                  i === idx ? { ...st, label: e.target.value } : st
                                ),
                              }))
                            }
                            placeholder="Metric label"
                            className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold"
                          />
                        </div>
                        <input
                          type="text"
                          value={stat.context}
                          onChange={(e) =>
                            updateActiveSlide((s) => ({
                              ...s,
                              stats: s.stats!.map((st, i) =>
                                i === idx ? { ...st, context: e.target.value } : st
                              ),
                            }))
                          }
                          placeholder="Context or timeframe"
                          className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                        />
                      </div>
                    ))}
                  </div>
                )}

                {/* Process Steps Editor */}
                {activeSlide.layout === 'process' && activeSlide.steps && (
                  <div className="space-y-3 pt-2 border-t border-slate-100">
                    <p className="text-xs font-semibold text-slate-700">Process Steps</p>
                    {activeSlide.steps.map((step, idx) => (
                      <div key={idx} className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2">
                        <input
                          type="text"
                          value={step.title}
                          onChange={(e) =>
                            updateActiveSlide((s) => ({
                              ...s,
                              steps: s.steps!.map((st, i) =>
                                i === idx ? { ...st, title: e.target.value } : st
                              ),
                            }))
                          }
                          placeholder={`Step ${idx + 1} title`}
                          className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold"
                        />
                        <textarea
                          rows={2}
                          value={step.description}
                          onChange={(e) =>
                            updateActiveSlide((s) => ({
                              ...s,
                              steps: s.steps!.map((st, i) =>
                                i === idx ? { ...st, description: e.target.value } : st
                              ),
                            }))
                          }
                          className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                        />
                      </div>
                    ))}
                  </div>
                )}

                {/* Example Case Study Editor */}
                {activeSlide.layout === 'example' && activeSlide.example && (
                  <div className="space-y-3 pt-2 border-t border-slate-100">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Organization / Context</label>
                      <input
                        type="text"
                        value={activeSlide.example.organizationOrContext}
                        onChange={(e) =>
                          updateActiveSlide((s) => ({
                            ...s,
                            example: { ...s.example!, organizationOrContext: e.target.value },
                          }))
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Scenario</label>
                      <textarea
                        rows={2}
                        value={activeSlide.example.scenario}
                        onChange={(e) =>
                          updateActiveSlide((s) => ({
                            ...s,
                            example: { ...s.example!, scenario: e.target.value },
                          }))
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Outcome</label>
                      <textarea
                        rows={2}
                        value={activeSlide.example.outcome}
                        onChange={(e) =>
                          updateActiveSlide((s) => ({
                            ...s,
                            example: { ...s.example!, outcome: e.target.value },
                          }))
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Quote (optional)</label>
                      <input
                        type="text"
                        value={activeSlide.example.quote || ''}
                        onChange={(e) =>
                          updateActiveSlide((s) => ({
                            ...s,
                            example: { ...s.example!, quote: e.target.value },
                          }))
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                      />
                    </div>
                  </div>
                )}

                {/* Bullet Points Editor */}
                {(activeSlide.layout === 'introduction' ||
                  activeSlide.layout === 'explanation' ||
                  activeSlide.layout === 'conclusion' ||
                  activeSlide.layout === 'statistics') && (
                  <div className="pt-2 border-t border-slate-100">
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-semibold text-slate-700">
                        Bullet Points (one per line)
                      </label>
                    </div>
                    <textarea
                      rows={5}
                      value={activeSlide.bullets.join('\n')}
                      onChange={(e) =>
                        updateActiveSlide((s) => ({
                          ...s,
                          bullets: e.target.value.split('\n'),
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm leading-relaxed focus:border-[#2563EB] focus:outline-none"
                    />
                  </div>
                )}
              </>
            )}

            {activeTab === 'notes' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700">Presenter Script</span>
                  <span className="font-mono text-xs text-slate-500 tabular-nums">
                    {notesMetrics.words} words · ~{notesMetrics.formatted}
                  </span>
                </div>
                <textarea
                  rows={10}
                  value={activeSlide.speakerNotes}
                  onChange={(e) =>
                    updateActiveSlide((s) => ({ ...s, speakerNotes: e.target.value }))
                  }
                  placeholder="Write natural spoken presenter notes..."
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm leading-relaxed focus:border-[#2563EB] focus:outline-none"
                />
                <p className="text-xs text-slate-500 leading-relaxed">
                  These notes appear in Presenter Mode and are automatically embedded into the PowerPoint Notes pane
                  when you export `.pptx`.
                </p>
              </div>
            )}

            {activeTab === 'media' && (
              <div className="space-y-5">
                {/* Current Slide Image & Attribution */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-slate-700">Current Slide Image</span>
                    {activeSlide.image && (
                      <button
                        type="button"
                        onClick={() => updateActiveSlide((s) => ({ ...s, image: null }))}
                        className="text-xs font-medium text-red-600 hover:underline cursor-pointer"
                      >
                        Remove image
                      </button>
                    )}
                  </div>

                  {activeSlide.image ? (
                    <div className="rounded-lg border border-slate-200 bg-slate-50 overflow-hidden">
                      <img
                        src={activeSlide.image.url}
                        alt={activeSlide.image.alt}
                        referrerPolicy="no-referrer"
                        className="w-full h-36 object-cover"
                      />
                      <div className="p-3 space-y-1 text-xs">
                        <p className="font-semibold text-[#0B162C] truncate">{activeSlide.image.title}</p>
                        <p className="text-slate-600">Author: {activeSlide.image.author}</p>
                        <p className="text-slate-600">License: {activeSlide.image.license}</p>
                        {safeExternalUrl(activeSlide.image.sourceUrl) ? (
                          <a
                            href={safeExternalUrl(activeSlide.image.sourceUrl)!}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#2563EB] hover:underline pt-1"
                          >
                            Source: {activeSlide.image.sourceName}
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          <span className="text-slate-500 pt-1 block">
                            Source: {activeSlide.image.sourceName}
                          </span>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-5 text-center text-xs text-slate-500">
                      <ImageIcon className="w-5 h-5 mx-auto mb-1.5 text-slate-400" />
                      No image attached to this slide. Search Wikimedia Commons below to add one.
                    </div>
                  )}
                </div>

                {/* Search Wikimedia Commons */}
                <div className="pt-4 border-t border-slate-200 space-y-3">
                  <label htmlFor="media-search" className="block text-xs font-semibold text-slate-700">
                    Search Properly Licensed Images (Wikimedia Commons)
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="media-search"
                      type="text"
                      value={imageQuery}
                      onChange={(e) => setImageQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          void handleSearchImages();
                        }
                      }}
                      placeholder={activeSlide.imageQuery || 'Search topic photos...'}
                      className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-[#2563EB] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => void handleSearchImages()}
                      disabled={isSearchingImages}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B162C] px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60 cursor-pointer shrink-0"
                    >
                      {isSearchingImages ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Search className="w-3.5 h-3.5" />
                      )}
                      Search
                    </button>
                  </div>

                  {imageSearchNote && <p className="text-xs text-slate-500">{imageSearchNote}</p>}

                  {imageResults.length > 0 && (
                    <div className="grid grid-cols-2 gap-2.5 pt-1">
                      {imageResults.map((img, i) => (
                        <button
                          key={`${img.url}-${i}`}
                          type="button"
                          onClick={() => updateActiveSlide((s) => ({ ...s, image: img }))}
                          className="group text-left rounded-lg border border-slate-200 overflow-hidden hover:border-[#2563EB] transition-colors cursor-pointer bg-white"
                        >
                          <img
                            src={img.thumbnailUrl || img.url}
                            alt={img.alt}
                            referrerPolicy="no-referrer"
                            className="w-full h-20 object-cover"
                          />
                          <div className="p-2">
                            <p className="text-[11px] font-medium text-[#0B162C] truncate">{img.title}</p>
                            <p className="text-[10px] text-slate-500 truncate">{img.license}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'regenerate' && (
              <div className="space-y-4">
                <div>
                  <p className="text-xs font-semibold text-[#0B162C] mb-1">Regenerate Active Slide</p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Provide optional guidance to rewrite this slide&apos;s headline, content, layout structure, and
                    speaker notes.
                  </p>
                </div>

                {regenError && (
                  <div className="rounded-lg border border-red-200 bg-red-50 p-3 space-y-2">
                    <div className="flex items-start gap-2 text-xs text-red-900">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{regenError.message}</span>
                    </div>
                    {regenError.canUseDemoMode && (
                      <button
                        type="button"
                        onClick={() => void handleRegenerateSlide(true)}
                        className="rounded bg-[#0B162C] px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
                      >
                        Regenerate in Demo Mode
                      </button>
                    )}
                  </div>
                )}

                <div>
                  <label htmlFor="regen-prompt" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Revision Instruction (optional)
                  </label>
                  <textarea
                    id="regen-prompt"
                    rows={4}
                    value={regenInstruction}
                    onChange={(e) => setRegenInstruction(e.target.value)}
                    placeholder="e.g., Turn this into a statistics slide with 3 concrete benchmarks, or add a healthcare case study..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {[
                    'Add concrete metrics & stats',
                    'Switch to comparison layout',
                    'Add a real-world example',
                    'Make notes more conversational',
                  ].map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => setRegenInstruction(chip)}
                      className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-[#2563EB] hover:text-[#2563EB] cursor-pointer"
                    >
                      {chip}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => void handleRegenerateSlide(false)}
                  disabled={isRegenerating}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {isRegenerating ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Regenerating Slide…
                    </>
                  ) : (
                    <>
                      <RefreshCw className="w-4 h-4" />
                      Regenerate Slide
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </aside>
      </div>

      {isPresenting && (
        <PresentModal
          deck={deck}
          initialIndex={safeIndex}
          onClose={() => setIsPresenting(false)}
        />
      )}
    </div>
  );
};
