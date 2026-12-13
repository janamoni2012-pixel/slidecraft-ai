import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, FileDown, Layers, Play } from 'lucide-react';
import { LAYOUT_LABELS } from '../constants/themes.ts';
import type { Slide, SlideLayout } from '../types/presentation.ts';
import { SlideCanvas } from './SlideCanvas.tsx';

interface LandingPageProps {
  onStartCreate: () => void;
  onOpenSampleDeck: () => void;
  hasSavedDraft: boolean;
  onResumeDraft: () => void;
}

const SHOWCASE_SLIDES: Record<SlideLayout, Slide> = {
  introduction: {
    id: 'showcase-intro',
    layout: 'introduction',
    kicker: 'Executive Strategy Briefing',
    title: 'Grid-Scale Battery Storage & Renewable Integration',
    subtitle: 'Technical and financial roadmap for utility infrastructure planners (15 min · Intermediate)',
    bullets: [
      'Why four-hour lithium-iron-phosphate storage crossed grid parity in 2025',
      'Interconnection queue bottlenecks and co-located solar strategies',
      'Capital allocation priorities for regional transmission operators',
    ],
    imageQuery: 'renewable energy solar power grid',
    image: {
      url: '/src/assets/images/hero_presentation_stage_1797147265053.jpg',
      title: 'Executive Strategy Briefing Room',
      author: 'SlideCraft Studio',
      license: 'Built-in Studio Asset',
      sourceName: 'SlideCraft Studio',
      sourceUrl: 'https://commons.wikimedia.org',
      alt: 'Executive strategy briefing room with navy paneling',
    },
    speakerNotes:
      'Welcome. Today we examine why utility-scale storage shifted from pilot projects to core grid reliability infrastructure.',
  },
  explanation: {
    id: 'showcase-explain',
    layout: 'explanation',
    kicker: 'Core Architecture',
    title: 'Three Mechanisms Driving Grid Stability',
    subtitle: 'How inverter-based storage replaces spinning thermal reserves in milliseconds.',
    bullets: [
      'Grid-forming inverters synthesize voltage and frequency without fossil turbines',
      'Sub-second synthetic inertia arrests frequency drops before load shedding triggers',
      'Modular containerized blocks compress site commissioning from 24 months to 9 months',
    ],
    imageQuery: 'modular hardware architecture',
    image: {
      url: '/src/assets/images/slide_sample_architecture_1797147265489.jpg',
      title: 'Modular Architecture Data Sculpture',
      author: 'SlideCraft Studio',
      license: 'Built-in Studio Asset',
      sourceName: 'SlideCraft Studio',
      sourceUrl: 'https://commons.wikimedia.org',
      alt: 'Layered frosted glass and navy aluminum geometric architecture',
    },
    speakerNotes:
      'Notice that modern storage does far more than shift energy from noon to evening—it actively stabilizes grid frequency.',
  },
  comparison: {
    id: 'showcase-compare',
    layout: 'comparison',
    kicker: 'Chemistry Tradeoffs',
    title: 'NMC vs. LFP Utility Storage Chemistry',
    subtitle: 'Comparing energy density against thermal stability and lifecycle economics.',
    bullets: [],
    comparison: {
      leftTitle: 'Nickel Manganese Cobalt (NMC)',
      leftPoints: [
        'Higher volumetric density for space-constrained substations',
        '3,000 to 4,000 full-depth cycles under standard cooling',
        'Requires stricter active thermal runaway suppression',
        'Exposed to cobalt and nickel supply chain volatility',
      ],
      rightTitle: 'Lithium Iron Phosphate (LFP)',
      rightPoints: [
        '6,000+ cycles delivering lower levelized cost of storage',
        'Higher thermal runaway threshold with zero cobalt',
        'Dominant standard for stationary 4-hour utility sites',
        'Predictable raw material pricing at gigawatt scale',
      ],
    },
    imageQuery: 'battery storage engineering',
    image: null,
    speakerNotes:
      'For stationary utility deployments where land is available, LFP wins decisively on cycle life and safety.',
  },
  statistics: {
    id: 'showcase-stats',
    layout: 'statistics',
    kicker: 'Deployment Benchmarks',
    title: 'Observed Grid Impact Across 14 Utility Pilots',
    subtitle: 'Measured operational gains over the first 12 months of commercial dispatch.',
    bullets: [
      'Curtailment recovery alone funded 28% of project debt service in high-solar corridors',
      'Automated ancillary market bidding outperformed manual dispatch across all regions',
    ],
    stats: [
      {
        value: '41%',
        label: 'Peak Curtailment Saved',
        context: 'Midday solar surplus captured and shifted to evening ramp',
      },
      {
        value: '140 ms',
        label: 'Frequency Response',
        context: 'Full active power injection following transmission fault events',
      },
      {
        value: '$24/MWh',
        label: 'LCOS Reduction',
        context: 'Three-year decline driven by pack integration and balance-of-plant',
      },
    ],
    imageQuery: 'energy statistics',
    image: null,
    speakerNotes:
      'These three figures summarize the economic inflection point: sub-second response paired with rapid cost compression.',
  },
  process: {
    id: 'showcase-process',
    layout: 'process',
    kicker: 'Deployment Sequence',
    title: 'Four-Stage Utility Commissioning Workflow',
    subtitle: 'Coordinating interconnection studies, procurement, and market registration.',
    bullets: [],
    steps: [
      {
        stepNumber: 1,
        title: 'Nodal Modeling',
        description: 'Identify congested transmission buses with high midday renewable curtailment.',
      },
      {
        stepNumber: 2,
        title: 'Queue Filing',
        description: 'Submit grid-forming inverter models and dynamic stability studies early.',
      },
      {
        stepNumber: 3,
        title: 'Modular Build',
        description: 'Pre-assemble containerized battery blocks and medium-voltage skids off-site.',
      },
      {
        stepNumber: 4,
        title: 'Market Dispatch',
        description: 'Co-optimize energy arbitrage with spinning reserve and capacity contracts.',
      },
    ],
    imageQuery: 'engineering workflow',
    image: null,
    speakerNotes:
      'Interconnection queue timing is the pacing item—filing accurate inverter models in Stage 2 prevents six-month delays.',
  },
  example: {
    id: 'showcase-example',
    layout: 'example',
    kicker: 'Field Case Study',
    title: 'Moss Corridor 300 MW Hybrid Substation',
    subtitle: 'Replacing an aging gas peaker plant with co-located LFP storage.',
    bullets: [],
    example: {
      organizationOrContext: 'Pacific Coast Transmission Authority · 300 MW / 1,200 MWh',
      scenario:
        'A retired coastal gas unit left evening peak capacity constrained while adjacent solar farms curtailed 180 GWh annually.',
      outcome:
        'Reused the existing 230 kV substation tap to bring 1.2 GWh of LFP storage online in 14 months, eliminating local peaker dispatch.',
      quote: 'Reusing existing substation interconnection cut our timeline nearly in half.',
    },
    imageQuery: 'team engineering planning',
    image: {
      url: '/src/assets/images/slide_sample_collaboration_1797147266526.jpg',
      title: 'Strategy Storyboard Workshop',
      author: 'SlideCraft Studio',
      license: 'Built-in Studio Asset',
      sourceName: 'SlideCraft Studio',
      sourceUrl: 'https://commons.wikimedia.org',
      alt: 'Strategists planning infrastructure deployment at an oak table',
    },
    speakerNotes:
      'Brownfield substation reuse is the fastest path to capacity—skipping new transmission right-of-way permitting.',
  },
  conclusion: {
    id: 'showcase-conclusion',
    layout: 'conclusion',
    kicker: 'Decision Checklist',
    title: 'Next-Quarter Infrastructure Priorities',
    subtitle: 'Immediate actions for engineering, regulatory, and capital teams.',
    bullets: [
      'Prioritize brownfield substation sites with existing 115 kV+ interconnection rights',
      'Require IEEE 2800 grid-forming compliance in all Q3 storage RFPs',
      'Establish dual-use revenue stacking across capacity and frequency markets',
    ],
    imageQuery: 'modern conference room',
    image: {
      url: '/src/assets/images/layout_studio_preview_1797147266184.jpg',
      title: 'Editorial Layout Desk',
      author: 'SlideCraft Studio',
      license: 'Built-in Studio Asset',
      sourceName: 'SlideCraft Studio',
      sourceUrl: 'https://commons.wikimedia.org',
      alt: 'Minimalist workspace with structured storyboard layouts',
    },
    speakerNotes:
      'To close: focus capital on brownfield sites, mandate grid-forming capability up front, and export this deck for board review.',
  },
};

export const LandingPage: React.FC<LandingPageProps> = ({
  onStartCreate,
  onOpenSampleDeck,
  hasSavedDraft,
  onResumeDraft,
}) => {
  const [activeLayout, setActiveLayout] = useState<SlideLayout>('statistics');
  const layouts: SlideLayout[] = [
    'introduction',
    'explanation',
    'comparison',
    'statistics',
    'process',
    'example',
    'conclusion',
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Three-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-8 px-6 py-4">
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-[#0B162C] whitespace-nowrap shrink-0"
          >
            SlideCraft AI
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#capabilities" className="hover:text-[#0B162C] transition-colors whitespace-nowrap shrink-0">
              Capabilities
            </a>
            <a href="#layouts" className="hover:text-[#0B162C] transition-colors whitespace-nowrap shrink-0">
              Layouts
            </a>
            <a href="#workflow" className="hover:text-[#0B162C] transition-colors whitespace-nowrap shrink-0">
              Workflow
            </a>
            <button
              type="button"
              onClick={onOpenSampleDeck}
              className="hover:text-[#0B162C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sample Deck
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onStartCreate}
              className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Create Deck
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Section */}
        <section className="bg-[#0B162C] text-white border-b border-slate-800">
          <div className="mx-auto max-w-[1200px] px-6 py-16 md:py-22">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-center">
                <p className="text-sm font-medium text-blue-300 tracking-wide mb-3">
                  Better ideas. Better slides. Better presentations.
                </p>
                <h1
                  className="font-display font-extrabold tracking-tight text-white leading-[1.08]"
                  style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', textWrap: 'balance' }}
                >
                  Turn raw topics into structured, editable PowerPoint decks.
                </h1>
                <p className="mt-5 text-base md:text-lg text-slate-300 leading-relaxed max-w-xl">
                  SlideCraft AI is a free AI presentation maker for school assignments, college lectures, and
                  professional decks. Generate structured slides across seven intelligent layouts with natural speaker
                  notes, licensed Wikimedia Commons imagery, and editable PowerPoint (`.pptx`) export.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={onStartCreate}
                    className="inline-flex items-center gap-2.5 rounded-lg bg-[#2563EB] px-6 py-3 text-sm font-semibold text-white hover:bg-[#3B82F6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Create a Presentation
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={hasSavedDraft ? onResumeDraft : onOpenSampleDeck}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/60 px-5 py-3 text-sm font-medium text-slate-100 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Play className="w-4 h-4 text-blue-400" />
                    {hasSavedDraft ? 'Resume Saved Draft' : 'Open Sample Workspace'}
                  </button>
                </div>

                <div className="mt-8 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                  <span>7 intelligent layouts</span>
                  <span aria-hidden="true">·</span>
                  <span>Wikimedia Commons attribution</span>
                  <span aria-hidden="true">·</span>
                  <span>Editable .pptx export</span>
                </div>
              </div>

              <div className="lg:col-span-6 flex flex-col">
                <div className="relative flex-1 min-h-[280px] lg:min-h-0 overflow-hidden rounded-xl border border-slate-700/80 bg-slate-900">
                  <img
                    src="/src/assets/images/hero_presentation_stage_1797147265053.jpg"
                    alt="Executive briefing room configured for modern strategic presentations"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0B162C]/95 via-[#0B162C]/55 to-transparent p-6">
                    <p className="text-xs font-medium text-blue-300">Structured Output</p>
                    <p className="mt-1 text-sm font-medium text-white">
                      Every deck balances narrative pacing, visual density, and spoken delivery notes.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Capabilities Section */}
        <section id="capabilities" className="mx-auto max-w-[1200px] px-6 py-16 md:py-20">
          <div className="max-w-3xl mb-12">
            <p className="text-sm font-semibold text-[#2563EB] mb-2">Architecture</p>
            <h2
              className="font-display text-3xl md:text-4xl font-bold tracking-tight text-[#0B162C]"
              style={{ textWrap: 'balance' }}
            >
              Built for school, college, and professional presentations from outline to `.pptx`.
            </h2>
            <p className="mt-3 text-base text-slate-600 leading-relaxed">
              Whether you are a student preparing a class report, a university researcher presenting findings, or a
              team lead building an executive briefing, SlideCraft AI turns any topic into an editable slide deck you
              can refine in the workspace, deliver in Presenter Mode, and export to PowerPoint.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 rounded-xl border border-slate-200 bg-white p-8 flex flex-col justify-between">
              <div>
                <p className="font-mono text-xs font-semibold text-[#2563EB] tabular-nums mb-3">01.</p>
                <h3 className="font-display text-xl font-bold text-[#0B162C]">
                  Audience-Calibrated Structure & Pacing
                </h3>
                <p className="mt-3 text-slate-600 leading-relaxed max-w-xl">
                  Specify your audience, knowledge level (Beginner, Intermediate, or Advanced), duration, language, and
                  slide count. SlideCraft AI calibrates conceptual depth, examples, and spoken word count to fit your
                  exact room and time slot.
                </p>
              </div>
              <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                <span>Beginner / Intermediate / Advanced</span>
                <span aria-hidden="true">·</span>
                <span>Multilingual generation</span>
                <span aria-hidden="true">·</span>
                <span>Duration-matched speaker notes</span>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-8 flex flex-col justify-between">
              <div>
                <p className="font-mono text-xs font-semibold text-[#2563EB] tabular-nums mb-3">02.</p>
                <h3 className="font-display text-xl font-bold text-[#0B162C]">
                  Properly Licensed Imagery
                </h3>
                <p className="mt-3 text-slate-600 leading-relaxed">
                  Automatically matches visual slides with Creative Commons and Public Domain photography from Wikimedia
                  Commons, complete with author and license attribution.
                </p>
              </div>
              <div className="mt-6 pt-5 border-t border-slate-100 text-xs text-slate-500">
                Attribution preserved in `.pptx` slides
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-8 flex flex-col justify-between">
              <div>
                <p className="font-mono text-xs font-semibold text-[#2563EB] tabular-nums mb-3">03.</p>
                <h3 className="font-display text-xl font-bold text-[#0B162C]">
                  Interactive Slide Editor
                </h3>
                <p className="mt-3 text-slate-600 leading-relaxed">
                  Edit any headline, metric, comparison column, or speaker note directly. Drag to reorder slides, swap
                  layouts, search images, or regenerate individual slides with custom instructions.
                </p>
              </div>
              <div className="mt-6 pt-5 border-t border-slate-100 text-xs text-slate-500">
                Drag-and-drop sequence control
              </div>
            </div>

            <div className="md:col-span-2 rounded-xl border border-slate-200 bg-white p-8 flex flex-col justify-between">
              <div>
                <p className="font-mono text-xs font-semibold text-[#2563EB] tabular-nums mb-3">04.</p>
                <h3 className="font-display text-xl font-bold text-[#0B162C]">
                  Real Editable PowerPoint (.pptx) Export
                </h3>
                <p className="mt-3 text-slate-600 leading-relaxed max-w-xl">
                  Powered by PptxGenJS, every slide exports with native editable text boxes, vector cards, speaker notes
                  in the PowerPoint notes pane, and embedded imagery—never flattened screenshots.
                </p>
              </div>
              <div className="mt-6 pt-5 border-t border-slate-100 flex items-center justify-between gap-4">
                <span className="text-xs text-slate-500">16:9 widescreen · Native PowerPoint, Keynote & Google Slides</span>
                <button
                  type="button"
                  onClick={onOpenSampleDeck}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8] cursor-pointer whitespace-nowrap shrink-0"
                >
                  <FileDown className="w-4 h-4" />
                  Try export on sample deck
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive 7-Layout Showcase */}
        <section id="layouts" className="border-y border-slate-200 bg-white py-16 md:py-20">
          <div className="mx-auto max-w-[1200px] px-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
              <div>
                <p className="text-sm font-semibold text-[#2563EB] mb-2">Layout Intelligence</p>
                <h2 className="font-display text-3xl font-bold tracking-tight text-[#0B162C]">
                  Seven layout archetypes chosen by content intent.
                </h2>
              </div>
              <p className="text-sm text-slate-600 max-w-md">
                Select any layout below to inspect how SlideCraft AI formats introductions, metrics, comparisons,
                processes, examples, and conclusions.
              </p>
            </div>

            {/* Interactive Segmented Selector */}
            <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-slate-100 border border-slate-200 mb-8">
              {layouts.map((layout) => {
                const isSelected = activeLayout === layout;
                return (
                  <button
                    key={layout}
                    type="button"
                    onClick={() => setActiveLayout(layout)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isSelected
                        ? 'bg-[#0B162C] text-white'
                        : 'text-slate-600 hover:text-[#0B162C] hover:bg-white/70'
                    }`}
                  >
                    {LAYOUT_LABELS[layout].label}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-8">
                <SlideCanvas
                  slide={SHOWCASE_SLIDES[activeLayout]}
                  designStyle="Executive Navy"
                  slideIndex={layouts.indexOf(activeLayout)}
                  totalSlides={layouts.length}
                  deckTitle="Grid-Scale Battery Storage Briefing"
                />
              </div>

              <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-slate-50 p-6 flex flex-col justify-between h-full">
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#2563EB] mb-2">
                    <Layers className="w-4 h-4" />
                    <span>{LAYOUT_LABELS[activeLayout].label} Layout</span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#0B162C]">
                    {LAYOUT_LABELS[activeLayout].summary}
                  </h3>
                  <div className="mt-5 pt-5 border-t border-slate-200">
                    <p className="text-xs font-semibold text-slate-500 mb-2">Generated Speaker Notes</p>
                    <p className="text-sm text-slate-700 leading-relaxed">
                      “{SHOWCASE_SLIDES[activeLayout].speakerNotes}”
                    </p>
                  </div>
                </div>

                <div className="mt-6 pt-5 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={onStartCreate}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors cursor-pointer"
                  >
                    Generate Your Own Deck
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Workflow & Proof Section */}
        <section id="workflow" className="mx-auto max-w-[1200px] px-6 py-16 md:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 overflow-hidden rounded-xl border border-slate-200 bg-white">
              <img
                src="/src/assets/images/layout_studio_preview_1797147266184.jpg"
                alt="Editorial presentation storyboard desk"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover min-h-[260px]"
              />
            </div>

            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-semibold text-[#2563EB] mb-2">Three-Step Workflow</p>
              <h2 className="font-display text-3xl font-bold tracking-tight text-[#0B162C]">
                From prompt to boardroom-ready `.pptx` in minutes.
              </h2>

              <div className="mt-8 space-y-6">
                <div className="flex items-start gap-4">
                  <span className="font-mono text-sm font-bold text-[#2563EB] tabular-nums pt-0.5">01</span>
                  <div>
                    <h3 className="font-display text-base font-bold text-[#0B162C]">Define Audience & Parameters</h3>
                    <p className="mt-1 text-sm text-slate-600 leading-relaxed">
                      Enter your topic, target audience, knowledge depth, slide count, language, and visual theme.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <span className="font-mono text-sm font-bold text-[#2563EB] tabular-nums pt-0.5">02</span>
                  <div>
                    <h3 className="font-display text-base font-bold text-[#0B162C]">Refine Slides & Attributed Media</h3>
                    <p className="mt-1 text-sm text-slate-600 leading-relaxed">
                      Edit copy inline, reorder slides, swap Wikimedia Commons photos, or ask AI to regenerate a single
                      slide.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <span className="font-mono text-sm font-bold text-[#2563EB] tabular-nums pt-0.5">03</span>
                  <div>
                    <h3 className="font-display text-base font-bold text-[#0B162C]">Present Live or Export `.pptx`</h3>
                    <p className="mt-1 text-sm text-slate-600 leading-relaxed">
                      Deliver straight from Presenter Mode with speaker notes, or download an editable PowerPoint file.
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={onStartCreate}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#0B162C] px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4 text-blue-400" />
                  Start Building Now
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-[1200px] px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-500">
          <div className="flex items-center gap-3">
            <span className="font-display font-bold text-[#0B162C]">SlideCraft AI</span>
            <span aria-hidden="true">·</span>
            <span>Better ideas. Better slides. Better presentations.</span>
          </div>
          <div className="flex items-center gap-6 text-xs">
            <button type="button" onClick={onStartCreate} className="hover:text-[#0B162C] cursor-pointer">
              Create Presentation
            </button>
            <button type="button" onClick={onOpenSampleDeck} className="hover:text-[#0B162C] cursor-pointer">
              Sample Workspace
            </button>
            <span>© {new Date().getFullYear()} SlideCraft AI</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
