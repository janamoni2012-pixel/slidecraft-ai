import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, FileText, X } from 'lucide-react';
import type { PresentationDeck } from '../types/presentation.ts';
import { SlideCanvas } from './SlideCanvas.tsx';

interface PresentModalProps {
  deck: PresentationDeck;
  initialIndex: number;
  onClose: () => void;
}

export const PresentModal: React.FC<PresentModalProps> = ({
  deck,
  initialIndex,
  onClose,
}) => {
  const [index, setIndex] = useState(
    Math.max(0, Math.min(deck.slides.length - 1, initialIndex))
  );
  const [showNotes, setShowNotes] = useState(true);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        setIndex((prev) => Math.min(deck.slides.length - 1, prev + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setIndex((prev) => Math.max(0, prev - 1));
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [deck.slides.length, onClose]);

  const currentSlide = deck.slides[index];
  if (!currentSlide) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#060D1B] text-white flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-label="Presentation Mode"
    >
      {/* Top Controls */}
      <div className="flex items-center justify-between gap-4 px-6 py-3.5 border-b border-slate-800 bg-[#0B162C]">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-display text-sm font-bold truncate">{deck.title}</span>
          <span className="text-slate-500" aria-hidden="true">·</span>
          <span className="font-mono text-xs text-slate-300 tabular-nums shrink-0">
            Slide {index + 1} of {deck.slides.length}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowNotes((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showNotes
                ? 'bg-blue-600/20 border-blue-500 text-blue-200'
                : 'border-slate-700 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            {showNotes ? 'Hide Notes' : 'Show Notes'}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            Exit
          </button>
        </div>
      </div>

      {/* Main Stage */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row items-center justify-center gap-6 p-6 overflow-y-auto">
        <div className="w-full max-w-5xl flex items-center gap-3">
          <button
            type="button"
            onClick={() => setIndex((prev) => Math.max(0, prev - 1))}
            disabled={index === 0}
            aria-label="Previous slide"
            className="p-2.5 rounded-lg border border-slate-700 bg-slate-900/80 text-white hover:bg-slate-800 disabled:opacity-30 transition-colors shrink-0 cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <div className="flex-1 min-w-0">
            <SlideCanvas
              slide={currentSlide}
              designStyle={deck.config.designStyle}
              slideIndex={index}
              totalSlides={deck.slides.length}
              deckTitle={deck.title}
            />
          </div>

          <button
            type="button"
            onClick={() => setIndex((prev) => Math.min(deck.slides.length - 1, prev + 1))}
            disabled={index === deck.slides.length - 1}
            aria-label="Next slide"
            className="p-2.5 rounded-lg border border-slate-700 bg-slate-900/80 text-white hover:bg-slate-800 disabled:opacity-30 transition-colors shrink-0 cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {showNotes && (
          <aside className="w-full lg:w-80 shrink-0 rounded-xl border border-slate-800 bg-[#0B162C] p-5 self-stretch flex flex-col justify-between">
            <div>
              <p className="text-xs font-semibold text-blue-400 mb-2">Speaker Notes</p>
              <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-line">
                {currentSlide.speakerNotes || 'No speaker notes for this slide.'}
              </p>
            </div>
            <p className="mt-6 pt-4 border-t border-slate-800 text-[11px] text-slate-400">
              Use Left / Right arrow keys to navigate slides, or press Esc to return to the editor.
            </p>
          </aside>
        )}
      </div>
    </div>
  );
};
