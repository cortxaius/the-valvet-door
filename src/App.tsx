import { useCallback, useRef, useState } from 'react';
import { ArchetypeCard } from './components/ArchetypeCard';
import { CorridorStage } from './components/CorridorStage';
import { OPENING_SCENE } from './data/openingScene';
import type {
  ArchetypeProfile,
  MysteryOption,
  StepHistoryItem,
  StepSceneData,
} from './types/corridor';

export default function App() {
  const [scene, setScene] = useState<StepSceneData>(OPENING_SCENE);
  const [history, setHistory] = useState<StepHistoryItem[]>([]);
  const [profile, setProfile] = useState<ArchetypeProfile | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const pendingActionRef = useRef<{
    nextHistory: StepHistoryItem[];
    isFinal: boolean;
    nextStep: number;
  } | null>(null);

  const executeTransition = useCallback(
    async (nextHistory: StepHistoryItem[], isFinal: boolean, nextStep: number) => {
      setIsLoading(true);
      setErrorMessage(null);
      pendingActionRef.current = { nextHistory, isFinal, nextStep };

      try {
        if (isFinal) {
          const response = await fetch('/api/corridor/reveal', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ history: nextHistory }),
          });
          const data = (await response.json()) as ArchetypeProfile & { error?: string };
          if (!response.ok) {
            throw new Error(data.error || 'Could not reveal your archetype.');
          }
          setHistory(nextHistory);
          setProfile(data);
        } else {
          const response = await fetch('/api/corridor/step', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ nextStep, history: nextHistory }),
          });
          const data = (await response.json()) as StepSceneData & { error?: string };
          if (!response.ok) {
            throw new Error(data.error || 'Could not advance to the next threshold.');
          }
          setHistory(nextHistory);
          setScene(data);
        }
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : 'The corridor paused unexpectedly. Please try again.';
        setErrorMessage(message);
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const handleSelectOption = useCallback(
    (option: MysteryOption) => {
      if (isLoading) return;

      const entry: StepHistoryItem = {
        step: scene.step,
        sceneTitle: scene.sceneTitle,
        storySegment: scene.storySegment,
        chosenId: option.id,
        chosenInstinct: option.instinct,
        chosenText: option.text,
        instantRead: scene.instantRead,
      };

      const nextHistory = [...history, entry];
      const isFinal = scene.step >= 7;
      const nextStep = scene.step + 1;

      void executeTransition(nextHistory, isFinal, nextStep);
    },
    [executeTransition, history, isLoading, scene]
  );

  const handleRetry = useCallback(() => {
    const pending = pendingActionRef.current;
    if (!pending || isLoading) return;
    void executeTransition(pending.nextHistory, pending.isFinal, pending.nextStep);
  }, [executeTransition, isLoading]);

  const handleRestart = useCallback(() => {
    pendingActionRef.current = null;
    setScene(OPENING_SCENE);
    setHistory([]);
    setProfile(null);
    setErrorMessage(null);
    setIsLoading(false);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#07060B] text-[#F3EFE6] relative overflow-x-hidden">
      {/* Subtle midnight radial illumination */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(159,134,217,0.10),_transparent_55%),radial-gradient(ellipse_at_bottom_right,_rgba(212,175,55,0.06),_transparent_50%)]"
      />

      {/* 3-Zone Top Header Bar */}
      <header className="sticky top-0 z-30 h-14 bg-[#07060B]/85 backdrop-blur-md border-b border-white/[0.08]">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              handleRestart();
            }}
            className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#F3EFE6] whitespace-nowrap shrink-0"
          >
            The Velvet Corridor
          </a>

          <nav
            aria-label="Corridor progress"
            className="hidden md:flex items-center gap-4 text-xs text-[#B5AEC4]"
          >
            <span className="whitespace-nowrap shrink-0">Floor 04</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums whitespace-nowrap shrink-0">
              {profile ? 'Reading Complete' : `Step ${scene.step} of 7`}
            </span>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleRestart}
              className="px-4 py-2 min-h-[40px] rounded-lg border border-white/[0.12] text-xs font-medium text-[#EAE3D5] hover:border-[#D4AF37]/50 hover:text-[#D4AF37] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Restart
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="relative z-10 flex-1 flex items-center">
        {profile ? (
          <ArchetypeCard profile={profile} onRestart={handleRestart} />
        ) : (
          <CorridorStage
            scene={scene}
            isLoading={isLoading}
            errorMessage={errorMessage}
            onSelectOption={handleSelectOption}
            onRetry={handleRetry}
          />
        )}
      </main>
    </div>
  );
}
