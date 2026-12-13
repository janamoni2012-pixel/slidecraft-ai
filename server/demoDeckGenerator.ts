import type { PresentationConfig, PresentationDeck, Slide } from '../src/types/presentation.ts';

export function generateDemoDeck(config: PresentationConfig): PresentationDeck {
  const topic = config.topic.trim() || 'Modern Strategy & Execution';
  const audience = config.audience.trim() || 'Decision Makers';
  const count = Math.max(4, Math.min(14, Number(config.slideCount) || 8));
  const now = new Date().toISOString();

  const levelTone =
    config.knowledgeLevel === 'Beginner'
      ? 'foundational concepts and clear analogies'
      : config.knowledgeLevel === 'Advanced'
        ? 'architectural tradeoffs, edge cases, and quantitative rigor'
        : 'practical frameworks, operational trade-offs, and measurable adoption';

  const templateSlides: Slide[] = [
    {
      id: `demo-slide-1-${Date.now()}`,
      layout: 'introduction',
      kicker: 'Executive Briefing',
      title: topic,
      subtitle: `Structured for ${audience} (${config.knowledgeLevel} level · ${config.duration})`,
      bullets: [
        `Why ${topic} demands immediate strategic focus right now`,
        `Core framing built around ${levelTone}`,
        `Actionable roadmap designed for a ${config.duration} walkthrough`,
      ],
      imageQuery: topic.split(/\s+/).slice(0, 3).join(' '),
      image: {
        url: '/src/assets/images/hero_presentation_stage_1797147265053.jpg',
        title: 'Executive Strategy Briefing Room',
        author: 'SlideCraft Studio',
        license: 'Built-in Studio Asset',
        sourceName: 'SlideCraft Studio',
        sourceUrl: 'https://commons.wikimedia.org',
        alt: `Briefing overview for ${topic}`,
      },
      speakerNotes: `Welcome everyone. Over the next ${config.duration}, we will unpack ${topic} specifically through the lens of ${audience}. Notice this deck is tuned for an ${config.knowledgeLevel} audience, moving from core principles into concrete tradeoffs, benchmarks, and a practical implementation sequence.`,
    },
    {
      id: `demo-slide-2-${Date.now()}`,
      layout: 'explanation',
      kicker: 'Core Context',
      title: `Understanding the Core Pillars of ${topic.split(' ').slice(0, 4).join(' ')}`,
      subtitle: 'Three structural forces reshaping how modern teams evaluate and deliver results.',
      bullets: [
        'Alignment between technical capability and measurable organizational outcomes',
        'Standardized workflows that reduce manual coordination overhead by design',
        'Continuous feedback loops connecting frontline execution to leadership metrics',
      ],
      imageQuery: 'modern architecture glass building',
      image: {
        url: '/src/assets/images/slide_sample_architecture_1797147265489.jpg',
        title: 'Modular Architecture Data Sculpture',
        author: 'SlideCraft Studio',
        license: 'Built-in Studio Asset',
        sourceName: 'SlideCraft Studio',
        sourceUrl: 'https://commons.wikimedia.org',
        alt: 'Geometric architectural model representing core system pillars',
      },
      speakerNotes: `Before diving into tactics, let's establish a shared baseline. Most initiatives around ${topic} stall not because of missing tools, but because teams optimize isolated steps without connecting execution back to clear decision metrics.`,
    },
    {
      id: `demo-slide-3-${Date.now()}`,
      layout: 'comparison',
      kicker: 'Strategic Shift',
      title: 'Legacy Approach vs. Modern Practice',
      subtitle: 'Moving from fragmented ad-hoc efforts to cohesive, repeatable systems.',
      bullets: [
        'Clear contrast in cycle time, governance, and maintainability',
        'Reduces onboarding friction for cross-functional stakeholders',
      ],
      comparison: {
        leftTitle: 'Traditional Ad-Hoc Model',
        leftPoints: [
          'Siloed spreadsheets and disconnected regional workflows',
          'Reactive troubleshooting after bottlenecks surface',
          'Inconsistent quality standards across teams',
          'Slow multi-week review and approval cycles',
        ],
        rightTitle: 'Structured Modern Framework',
        rightPoints: [
          'Unified operating cadence with shared source metrics',
          'Proactive instrumentation with early leading indicators',
          'Modular templates and repeatable quality gates',
          'Same-day iteration with transparent ownership',
        ],
      },
      imageQuery: 'business team meeting planning',
      image: null,
      speakerNotes: `This side-by-side comparison highlights why status-quo workflows struggle under scale. On the left, disconnected handoffs create hidden latency. On the right, a structured framework replaces guesswork with clear accountability and faster feedback.`,
    },
    {
      id: `demo-slide-4-${Date.now()}`,
      layout: 'statistics',
      kicker: 'Performance Benchmarks',
      title: 'Measured Impact & Operational Benchmarks',
      subtitle: 'Representative outcome ranges observed across structured rollouts.',
      bullets: [
        'Cycle-time compression delivers the earliest return within 60 days',
        'Error reduction compounds as teams standardize review criteria',
      ],
      stats: [
        {
          value: '38%',
          label: 'Faster Delivery Cycle',
          context: 'Average reduction from kickoff to review-ready output in Q1-Q2',
        },
        {
          value: '2.4x',
          label: 'Stakeholder Alignment',
          context: 'Fewer revision rounds required prior to executive sign-off',
        },
        {
          value: '94%',
          label: 'Framework Consistency',
          context: 'Adherence across distributed cross-functional contributor teams',
        },
      ],
      imageQuery: 'data analytics chart',
      image: null,
      speakerNotes: `Let's anchor this in concrete numbers. When teams adopt clear structure around ${topic}, the primary win is speed without sacrificing rigor—cutting cycle time by roughly 38% while boosting cross-team consistency.`,
    },
    {
      id: `demo-slide-5-${Date.now()}`,
      layout: 'process',
      kicker: 'Execution Roadmap',
      title: 'Four-Phase Implementation Sequence',
      subtitle: 'A pragmatic rollout sequence designed to minimize operational disruption.',
      bullets: [
        'Start with a scoped pilot before scaling org-wide',
        'Measure baseline metrics in Week 1 to validate gains',
      ],
      steps: [
        {
          stepNumber: 1,
          title: 'Audit & Baseline',
          description: 'Map current bottlenecks, audience expectations, and baseline cycle times.',
        },
        {
          stepNumber: 2,
          title: 'Pilot Design',
          description: 'Select one high-visibility workflow and define clear success criteria.',
        },
        {
          stepNumber: 3,
          title: 'Team Enablement',
          description: 'Equip contributors with shared templates, checklists, and review norms.',
        },
        {
          stepNumber: 4,
          title: 'Scale & Govern',
          description: 'Codify quarterly KPI reviews and expand across remaining business units.',
        },
      ],
      imageQuery: 'workflow roadmap design',
      image: null,
      speakerNotes: `Implementation succeeds when it is sequenced. Rather than overhauling every team on day one, start with a tightly scoped pilot in Phase 2, prove measurable gains, and then scale governance in Phase 4.`,
    },
    {
      id: `demo-slide-6-${Date.now()}`,
      layout: 'example',
      kicker: 'Case Study',
      title: 'Applied Example: Cross-Functional Rollout',
      subtitle: 'How a 180-person operating group put this model into practice in 90 days.',
      bullets: [
        'Eliminated duplicate status decks across four regional leads',
        'Standardized executive briefing prep from 6 hours to 45 minutes',
      ],
      example: {
        organizationOrContext: 'Northstar Operations Group (180 Staff · Multi-Region)',
        scenario:
          'Regional directors spent Friday afternoons manually reconciling disparate updates ahead of Monday leadership briefings, causing inconsistent framing and delayed decisions.',
        outcome:
          'Adopted a unified 8-slide briefing structure with standardized KPI definitions, cutting prep effort by 75% and accelerating resource allocation approvals.',
        quote: 'Standardizing our narrative structure turned weekly status meetings into actual decision sessions.',
      },
      imageQuery: 'team collaboration workshop office',
      image: {
        url: '/src/assets/images/slide_sample_collaboration_1797147266526.jpg',
        title: 'Strategy Storyboard Workshop',
        author: 'SlideCraft Studio',
        license: 'Built-in Studio Asset',
        sourceName: 'SlideCraft Studio',
        sourceUrl: 'https://commons.wikimedia.org',
        alt: 'Two strategists reviewing storyboards at a sunlit oak table',
      },
      speakerNotes: `Here is how this looks in practice. Northstar Operations faced a classic coordination bottleneck. By standardizing both the structure and the metrics presented, leadership regained hours every week and made faster, better-informed calls.`,
    },
    {
      id: `demo-slide-7-${Date.now()}`,
      layout: 'explanation',
      kicker: 'Risk & Governance',
      title: 'Key Risks & Practical Safeguards',
      subtitle: 'Anticipating common adoption pitfalls before they slow momentum.',
      bullets: [
        'Over-engineering early templates: keep initial workflows lightweight and adaptable',
        'Metric drift: review core KPIs monthly to ensure numbers drive real behavior',
        'Change fatigue: pair every new standard with a visible time-saving win for contributors',
      ],
      imageQuery: 'minimalist desk workspace',
      image: {
        url: '/src/assets/images/layout_studio_preview_1797147266184.jpg',
        title: 'Editorial Layout Desk',
        author: 'SlideCraft Studio',
        license: 'Built-in Studio Asset',
        sourceName: 'SlideCraft Studio',
        sourceUrl: 'https://commons.wikimedia.org',
        alt: 'Minimalist designer workspace with architectural storyboard cards',
      },
      speakerNotes: `Every strong plan accounts for friction. Watch out for template bloat and change fatigue—if a new workflow feels heavier than the old one, adoption will lag. Tie every change to an immediate time saver.`,
    },
    {
      id: `demo-slide-8-${Date.now()}`,
      layout: 'conclusion',
      kicker: 'Next Steps',
      title: 'Summary & Immediate Action Plan',
      subtitle: `Recommended 14-day kickoff priorities for ${audience}.`,
      bullets: [
        'Confirm pilot owner, target workflow, and baseline metrics this week',
        'Schedule a 30-day review checkpoint to evaluate cycle-time and quality gains',
        'Export and share this deck with core stakeholders for asynchronous feedback',
      ],
      imageQuery: 'modern conference room skyline',
      image: {
        url: '/src/assets/images/hero_presentation_stage_1797147265053.jpg',
        title: 'Executive Strategy Briefing Room',
        author: 'SlideCraft Studio',
        license: 'Built-in Studio Asset',
        sourceName: 'SlideCraft Studio',
        sourceUrl: 'https://commons.wikimedia.org',
        alt: 'Modern executive briefing room overlooking city skyline',
      },
      speakerNotes: `To wrap up: we have a clear case for change, proven benchmarks, and a low-risk four-phase sequence. Our immediate next step is confirming our pilot owner this week and setting a 30-day review checkpoint. Thank you—I would welcome your questions.`,
    },
  ];

  // Expand or trim to exact requested slideCount while keeping introduction first and conclusion last
  let slides: Slide[];
  if (count <= templateSlides.length) {
    const middle = templateSlides.slice(1, count - 1);
    slides = [templateSlides[0], ...middle, templateSlides[templateSlides.length - 1]];
  } else {
    slides = [...templateSlides.slice(0, -1)];
    let extraIndex = 1;
    while (slides.length < count - 1) {
      slides.push({
        id: `demo-slide-extra-${extraIndex}-${Date.now()}`,
        layout: extraIndex % 2 === 1 ? 'explanation' : 'example',
        kicker: `Deep Dive ${extraIndex}`,
        title: `${topic.split(' ').slice(0, 3).join(' ')}: Operational Focus ${extraIndex}`,
        subtitle: `Extending ${config.knowledgeLevel.toLowerCase()} coverage for ${audience}.`,
        bullets: [
          'Detailed capability checklist mapped to team roles and ownership',
          'Practical milestone criteria for quarterly reviews',
          'Clear escalation path when cross-team dependencies arise',
        ],
        example:
          extraIndex % 2 === 0
            ? {
                organizationOrContext: `Pilot Cohort ${extraIndex}`,
                scenario: `Focused implementation sprint applying ${topic} principles to a core deliverable.`,
                outcome: 'Delivered measurable clarity and faster cross-team sign-off within two weeks.',
              }
            : undefined,
        imageQuery: 'modern office architecture',
        image: null,
        speakerNotes: `This section expands on practical execution details for ${audience}, ensuring everyone understands ownership and review checkpoints.`,
      });
      extraIndex++;
    }
    slides.push(templateSlides[templateSlides.length - 1]);
  }

  return {
    id: `deck-demo-${Date.now()}`,
    title: topic,
    subtitle: `${audience} · ${config.knowledgeLevel} · ${config.language}`,
    config: { ...config, slideCount: slides.length },
    slides,
    mode: 'demo',
    createdAt: now,
    updatedAt: now,
  };
}

export function regenerateDemoSlide(slide: Slide, instruction?: string): Slide {
  const hint = instruction?.trim();
  return {
    ...slide,
    title: hint ? `${slide.title} (Updated)` : slide.title,
    subtitle: hint
      ? `Refined in Demo Mode based on: "${hint}"`
      : `${slide.subtitle} — tightened for executive clarity.`,
    bullets: slide.bullets.map((b, i) => (i === 0 && hint ? `${b} (${hint})` : b)),
    speakerNotes: `${slide.speakerNotes}${hint ? ` Note: Emphasize "${hint}" during delivery.` : ''}`,
  };
}
