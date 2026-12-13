import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, KeyRound, RotateCcw } from 'lucide-react';
import { getSceneImageForStep } from '../data/openingScene';
import type { MysteryOption, StepSceneData } from '../types/corridor';

interface CorridorStageProps {
  scene: StepSceneData;
  isLoading: boolean;
  errorMessage: string | null;
  onSelectOption: (option: MysteryOption) => void;
  onRetry: () => void;
}

export function CorridorStage({
  scene,
  isLoading,
  errorMessage,
  onSelectOption,
  onRetry,
}: CorridorStageProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const media = getSceneImageForStep(scene.step);

  useEffect(() => {
    setImageFailed(false);
    setSelectedId(null);
  }, [scene.step, scene.sceneTitle]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (isLoading) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      const key = event.key.toUpperCase();
      const map: Record<string, number> = {
        '1': 0,
        '2': 1,
        '3': 2,
        '4': 3,
        A: 0,
        B: 1,
        C: 2,
        D: 3,
      };
      const index = map[key];
      if (index !== undefined && scene.options[index]) {
        const chosen = scene.options[index];
        setSelectedId(chosen.id);
        onSelectOption(chosen);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isLoading, onSelectOption, scene.options]);

  const handleChoose = (option: MysteryOption) => {
    if (isLoading) return;
    setSelectedId(option.id);
    onSelectOption(option);
  };

  return (
    <section
      aria-label={`Step ${scene.step} of 7`}
      className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-stretch">
        {/* Left Atmospheric Frame */}
        <div className="lg:col-span-5 flex flex-col">
          <div className="relative flex-1 min-h-[240px] sm:min-h-[320px] lg:min-h-[540px] rounded-2xl overflow-hidden bg-[#13101C] border border-white/[0.08]">
            {!imageFailed ? (
              <img
                src={media.src}
                alt={media.alt}
                referrerPolicy="no-referrer"
                onError={() => setImageFailed(true)}
                className="absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-300"
              />
            ) : (
              <div className="absolute inset-0 w-full h-full flex flex-col items-center justify-center p-8 bg-gradient-to-b from-[#1A1428] via-[#100D18] to-[#07060B]">
                <KeyRound className="w-8 h-8 text-[#D4AF37]/80 mb-3" strokeWidth={1.5} />
                <p className="font-display text-xl text-[#F3EFE6] text-center">
                  {scene.sceneTitle}
                </p>
              </div>
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-[#07060B] via-[#07060B]/45 to-transparent pointer-events-none" />

            <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-4 text-xs tracking-wide text-[#B5AEC4]">
                <span className="truncate">{scene.floorLabel}</span>
                <span className="tabular-nums text-[#D4AF37] whitespace-nowrap shrink-0 font-medium">
                  {scene.step} of 7
                </span>
              </div>

              {/* 7-threshold corridor progress track */}
              <div
                className="grid grid-cols-7 gap-1.5"
                role="progressbar"
                aria-valuenow={scene.step}
                aria-valuemin={1}
                aria-valuemax={7}
                aria-label={`Progress: step ${scene.step} of 7`}
              >
                {Array.from({ length: 7 }, (_, i) => {
                  const threshold = i + 1;
                  const isCompleted = threshold < scene.step;
                  const isCurrent = threshold === scene.step;
                  return (
                    <div
                      key={threshold}
                      className={`h-1 rounded-full transition-colors duration-200 ${
                        isCurrent
                          ? 'bg-[#D4AF37]'
                          : isCompleted
                          ? 'bg-[#9F86D9]/80'
                          : 'bg-white/15'
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Right Narrative & Instinct Choices */}
        <div className="lg:col-span-7 flex flex-col justify-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${scene.step}-${scene.sceneTitle}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="bg-[#110E19] border border-white/[0.08] rounded-2xl p-6 sm:p-8 lg:p-10 flex flex-col gap-6"
            >
              {scene.instantRead && (
                <div className="pb-5 border-b border-white/[0.08]">
                  <p className="text-xs font-medium tracking-wide text-[#D4AF37] mb-1.5">
                    Instant Read
                  </p>
                  <p className="font-display italic text-xl sm:text-2xl leading-snug text-[#EAE3D5]">
                    “{scene.instantRead}”
                  </p>
                </div>
              )}

              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-2 text-xs text-[#B5AEC4]">
                  <span className="tabular-nums">Threshold {scene.step}</span>
                  <span aria-hidden="true">·</span>
                  <span>Floor 04</span>
                </div>
                <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F3EFE6] leading-tight">
                  {scene.sceneTitle}
                </h1>
                <p className="text-base sm:text-[17px] leading-relaxed text-[#D8D2DF] tracking-[0.005em]">
                  {scene.storySegment}
                </p>
              </div>

              {errorMessage && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-400/30 bg-rose-950/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <p className="text-sm text-rose-200">{errorMessage}</p>
                  <button
                    type="button"
                    onClick={onRetry}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 min-h-[44px] rounded-lg bg-[#D4AF37] text-[#07060B] text-sm font-semibold hover:bg-[#E5C158] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Retry Step
                  </button>
                </div>
              )}

              <div className="flex flex-col gap-3 pt-1">
                <div className="flex items-center justify-between text-xs text-[#9D94AE]">
                  <span>What draws you in?</span>
                  <span className="hidden sm:inline">Press A–D or 1–4</span>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  {scene.options.map((option) => {
                    const isSelected = selectedId === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        disabled={isLoading}
                        onClick={() => handleChoose(option)}
                        className={`group w-full text-left rounded-xl border px-4 sm:px-5 py-3.5 min-h-[56px] flex items-center justify-between gap-4 transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] disabled:cursor-wait ${
                          isSelected
                            ? 'bg-[#D4AF37]/12 border-[#D4AF37]/70 text-[#F3EFE6]'
                            : 'bg-[#171323] border-white/[0.08] text-[#EAE4D7] hover:bg-[#1E192D] hover:border-[#D4AF37]/45 active:scale-[0.99]'
                        }`}
                      >
                        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                          <span
                            className={`tabular-nums text-xs font-semibold w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 sm:mt-0 transition-colors ${
                              isSelected
                                ? 'bg-[#D4AF37] text-[#07060B]'
                                : 'bg-white/[0.06] text-[#D4AF37] group-hover:bg-[#D4AF37]/20'
                            }`}
                          >
                            {option.id}
                          </span>
                          <span className="text-sm sm:text-[15px] leading-snug font-normal">
                            {option.text}
                          </span>
                        </div>
                        <ArrowRight
                          className={`w-4 h-4 shrink-0 transition-transform duration-150 ${
                            isSelected
                              ? 'text-[#D4AF37] translate-x-0.5'
                              : 'text-[#8B829E] group-hover:text-[#D4AF37] group-hover:translate-x-0.5'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              {isLoading && (
                <div
                  aria-live="polite"
                  className="pt-2 flex items-center justify-between text-xs text-[#9F86D9]"
                >
                  <span>
                    {scene.step === 7
                      ? 'Revealing your archetype & tarot spread…'
                      : 'Reading your answer…'}
                  </span>
                  <span className="tabular-nums text-[#B5AEC4]">
                    {scene.step === 7 ? 'Reveal' : `${scene.step + 1} of 7`}
                  </span>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
