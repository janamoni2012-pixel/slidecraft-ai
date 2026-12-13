export type KnowledgeLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type DesignStyle =
  | 'Executive Navy'
  | 'Clean Editorial'
  | 'Electric Slate'
  | 'Minimalist White';

export type SlideLayout =
  | 'introduction'
  | 'explanation'
  | 'comparison'
  | 'statistics'
  | 'process'
  | 'example'
  | 'conclusion';

export interface SlideImage {
  url: string;
  thumbnailUrl?: string;
  title: string;
  author: string;
  license: string;
  sourceName: string;
  sourceUrl: string;
  alt: string;
}

export interface ComparisonData {
  leftTitle: string;
  leftPoints: string[];
  rightTitle: string;
  rightPoints: string[];
}

export interface StatItem {
  value: string;
  label: string;
  context: string;
}

export interface ProcessStep {
  stepNumber: number;
  title: string;
  description: string;
}

export interface ExampleData {
  organizationOrContext: string;
  scenario: string;
  outcome: string;
  quote?: string;
}

export interface Slide {
  id: string;
  layout: SlideLayout;
  title: string;
  subtitle: string;
  kicker?: string;
  bullets: string[];
  comparison?: ComparisonData;
  stats?: StatItem[];
  steps?: ProcessStep[];
  example?: ExampleData;
  imageQuery: string;
  image?: SlideImage | null;
  speakerNotes: string;
}

export interface PresentationConfig {
  topic: string;
  audience: string;
  knowledgeLevel: KnowledgeLevel;
  slideCount: number;
  duration: string;
  language: string;
  designStyle: DesignStyle;
  additionalNotes?: string;
}

export interface PresentationDeck {
  id: string;
  title: string;
  subtitle: string;
  config: PresentationConfig;
  slides: Slide[];
  mode: 'gemini' | 'demo';
  createdAt: string;
  updatedAt: string;
}

export interface ApiCapabilities {
  geminiConfigured: boolean;
  imageSources: string[];
}
