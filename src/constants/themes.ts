import type { DesignStyle, SlideLayout } from '../types/presentation.ts';

export interface SlideThemePalette {
  name: DesignStyle;
  description: string;
  bgHex: string;
  surfaceHex: string;
  titleHex: string;
  bodyHex: string;
  mutedHex: string;
  accentHex: string;
  accentSoftHex: string;
  borderHex: string;
  heroBgHex: string;
  heroTextHex: string;
  isDarkCanvas: boolean;
}

export const SLIDE_THEMES: Record<DesignStyle, SlideThemePalette> = {
  'Executive Navy': {
    name: 'Executive Navy',
    description: 'Deep navy authority with crisp white content slides and electric blue accents.',
    bgHex: '#FFFFFF',
    surfaceHex: '#F1F5F9',
    titleHex: '#0B162C',
    bodyHex: '#334155',
    mutedHex: '#64748B',
    accentHex: '#2563EB',
    accentSoftHex: '#DBEAFE',
    borderHex: '#E2E8F0',
    heroBgHex: '#0B162C',
    heroTextHex: '#FFFFFF',
    isDarkCanvas: false,
  },
  'Clean Editorial': {
    name: 'Clean Editorial',
    description: 'High-contrast alabaster canvas with slate typography and precision cobalt rules.',
    bgHex: '#F8FAFC',
    surfaceHex: '#FFFFFF',
    titleHex: '#0F172A',
    bodyHex: '#334155',
    mutedHex: '#64748B',
    accentHex: '#1D4ED8',
    accentSoftHex: '#EFF6FF',
    borderHex: '#CBD5E1',
    heroBgHex: '#0F172A',
    heroTextHex: '#F8FAFC',
    isDarkCanvas: false,
  },
  'Electric Slate': {
    name: 'Electric Slate',
    description: 'Dark navy-slate stage built for keynotes, demos, and illuminated rooms.',
    bgHex: '#0B162C',
    surfaceHex: '#132240',
    titleHex: '#F8FAFC',
    bodyHex: '#CBD5E1',
    mutedHex: '#94A3B8',
    accentHex: '#3B82F6',
    accentSoftHex: '#1E3A8A',
    borderHex: '#1E293B',
    heroBgHex: '#060D1B',
    heroTextHex: '#FFFFFF',
    isDarkCanvas: true,
  },
  'Minimalist White': {
    name: 'Minimalist White',
    description: 'Pure white gallery canvas with generous breathing room and sharp navy ink.',
    bgHex: '#FFFFFF',
    surfaceHex: '#F8FAFC',
    titleHex: '#0B162C',
    bodyHex: '#1E293B',
    mutedHex: '#64748B',
    accentHex: '#2563EB',
    accentSoftHex: '#EFF6FF',
    borderHex: '#E2E8F0',
    heroBgHex: '#1E3A8A',
    heroTextHex: '#FFFFFF',
    isDarkCanvas: false,
  },
};

export const LAYOUT_LABELS: Record<SlideLayout, { label: string; summary: string }> = {
  introduction: {
    label: 'Introduction',
    summary: 'Cover thesis, framing context, and executive hook',
  },
  explanation: {
    label: 'Explanation',
    summary: 'Core concepts paired with concise bullets and visual support',
  },
  comparison: {
    label: 'Comparison',
    summary: 'Side-by-side contrast of options, states, or approaches',
  },
  statistics: {
    label: 'Statistics',
    summary: 'Quantitative benchmarks, metrics, and supporting insight',
  },
  process: {
    label: 'Process',
    summary: 'Sequential stages, timeline, or implementation workflow',
  },
  example: {
    label: 'Example',
    summary: 'Concrete case study with scenario, action, and outcome',
  },
  conclusion: {
    label: 'Conclusion',
    summary: 'Synthesis of takeaways and immediate next steps',
  },
};

export const LANGUAGES = [
  'English',
  'Spanish',
  'French',
  'German',
  'Portuguese',
  'Japanese',
  'Hindi',
  'Mandarin Chinese',
];

export const DURATIONS = ['5 min', '10 min', '15 min', '20 min', '30 min', '45 min'];

export const SAMPLE_TOPICS = [
  {
    topic: 'AI Adoption Strategy for Mid-Market Healthcare Systems',
    audience: 'Hospital Executives & Clinical Directors',
    knowledgeLevel: 'Intermediate' as const,
    slideCount: 8,
    duration: '15 min',
    designStyle: 'Executive Navy' as const,
  },
  {
    topic: 'Grid-Scale Battery Storage & Renewable Integration',
    audience: 'Energy Policy Analysts & Infrastructure Investors',
    knowledgeLevel: 'Advanced' as const,
    slideCount: 8,
    duration: '20 min',
    designStyle: 'Electric Slate' as const,
  },
  {
    topic: 'Product-Led Growth Onboarding for B2B SaaS',
    audience: 'Product Managers & Growth Designers',
    knowledgeLevel: 'Beginner' as const,
    slideCount: 7,
    duration: '10 min',
    designStyle: 'Clean Editorial' as const,
  },
];
