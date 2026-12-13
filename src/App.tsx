import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CreationPage } from './components/CreationPage.tsx';
import { EditorWorkspace } from './components/EditorWorkspace.tsx';
import { LandingPage } from './components/LandingPage.tsx';
import type { ApiCapabilities, PresentationDeck } from './types/presentation.ts';

type AppView = 'landing' | 'create' | 'workspace';

const DRAFT_STORAGE_KEY = 'slidecraft_active_deck_v1';

export default function App() {
  const [view, setView] = useState<AppView>('landing');
  const [capabilities, setCapabilities] = useState<ApiCapabilities | null>(null);
  const [activeDeck, setActiveDeck] = useState<PresentationDeck | null>(() => {
    try {
      const saved = window.localStorage.getItem(DRAFT_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as PresentationDeck) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    fetch('/api/capabilities')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: ApiCapabilities | null) => {
        if (data) setCapabilities(data);
      })
      .catch(() => {
        setCapabilities({ geminiConfigured: false, imageSources: ['SlideCraft Studio'] });
      });
  }, []);

  const persistDeck = (deck: PresentationDeck) => {
    setActiveDeck(deck);
    try {
      window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(deck));
    } catch {
      // Ignore storage quota errors
    }
  };

  const handleOpenSampleDeck = async () => {
    try {
      const res = await fetch('/api/presentations/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          useDemoMode: true,
          config: {
            topic: 'AI Adoption Strategy for Mid-Market Healthcare Systems',
            audience: 'Hospital Executives & Clinical Directors',
            knowledgeLevel: 'Intermediate',
            slideCount: 8,
            duration: '15 min',
            language: 'English',
            designStyle: 'Executive Navy',
          },
        }),
      });
      const data = (await res.json()) as { deck?: PresentationDeck };
      if (data.deck) {
        persistDeck(data.deck);
        setView('workspace');
      }
    } catch {
      setView('create');
    }
  };

  return (
    <AnimatePresence mode="wait">
      {view === 'landing' && (
        <motion.div
          key="landing"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
        >
          <LandingPage
            onStartCreate={() => setView('create')}
            onOpenSampleDeck={() => void handleOpenSampleDeck()}
            hasSavedDraft={Boolean(activeDeck)}
            onResumeDraft={() => {
              if (activeDeck) setView('workspace');
            }}
          />
        </motion.div>
      )}

      {view === 'create' && (
        <motion.div
          key="create"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
        >
          <CreationPage
            capabilities={capabilities}
            onBack={() => setView('landing')}
            onDeckCreated={(deck) => {
              persistDeck(deck);
              setView('workspace');
            }}
          />
        </motion.div>
      )}

      {view === 'workspace' && activeDeck && (
        <motion.div
          key="workspace"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
        >
          <EditorWorkspace
            deck={activeDeck}
            capabilities={capabilities}
            onUpdateDeck={persistDeck}
            onNewPresentation={() => setView('create')}
            onBackHome={() => setView('landing')}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
