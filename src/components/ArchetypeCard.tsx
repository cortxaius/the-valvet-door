import { useState } from 'react';
import { motion } from 'motion/react';
import { Check, Copy, Download, RotateCcw, Share2, Sparkles } from 'lucide-react';
import { SCENE_IMAGES } from '../data/openingScene';
import type { ArchetypeProfile } from '../types/corridor';
import { buildShareText, downloadStoryCardImage } from '../utils/storyCardExport';

interface ArchetypeCardProps {
  profile: ArchetypeProfile;
  onRestart: () => void;
}

export function ArchetypeCard({ profile, onRestart }: ArchetypeCardProps) {
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  const shareUrl = typeof window !== 'undefined' ? window.location.href : '';

  const handleCopyResult = async () => {
    const text = buildShareText(profile, shareUrl);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2600);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2600);
    }
  };

  const handleNativeShare = async () => {
    const text = buildShareText(profile, shareUrl);
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `The Velvet Corridor — ${profile.archetypeTitle}`,
          text,
          url: shareUrl,
        });
        return;
      } catch {
        // User cancelled or share failed; fall back to copy
      }
    }
    await handleCopyResult();
  };

  const handleSaveCard = async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      await downloadStoryCardImage(profile);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <motion.section
      aria-label="Your Psychological Profile and Archetype Card"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-stretch">
        {/* Left Keepsake Tarot Card Visual */}
        <div className="lg:col-span-5 flex flex-col">
          <div className="relative flex-1 min-h-[380px] lg:min-h-[640px] rounded-2xl overflow-hidden bg-[#0E0B16] border border-[#D4AF37]/30 flex flex-col justify-end">
            {!imageFailed ? (
              <img
                src={SCENE_IMAGES.tarot}
                alt="Gold foil tarot emblem on obsidian textured paper"
                referrerPolicy="no-referrer"
                onError={() => setImageFailed(true)}
                className="absolute inset-0 w-full h-full object-cover object-center scale-[1.12] opacity-80"
              />
            ) : (
              <div className="absolute inset-0 bg-gradient-to-b from-[#1D1530] via-[#0F0C18] to-[#07060B] flex items-center justify-center">
                <Sparkles className="w-10 h-10 text-[#D4AF37]/60" strokeWidth={1.25} />
              </div>
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-[#07060B] via-[#07060B]/70 to-[#07060B]/25" />

            <div className="relative z-10 p-6 sm:p-8 flex flex-col gap-3">
              <div className="flex items-center gap-2 text-xs text-[#D4AF37] tracking-wide">
                <span>Archetype Reveal</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">7 of 7</span>
              </div>

              <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[#F3EFE6] leading-[1.08]">
                {profile.archetypeTitle}
              </h1>

              <p className="font-display italic text-xl text-[#C8B9E8]">
                {profile.archetypeSubtitle}
              </p>

              <p className="pt-3 border-t border-white/[0.1] text-sm leading-relaxed text-[#CFC8DA]">
                {profile.corridorEpilogue}
              </p>
            </div>
          </div>
        </div>

        {/* Right Psychological Profile & Tarot Spread */}
        <div className="lg:col-span-7 bg-[#110E19] border border-white/[0.08] rounded-2xl p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-8">
          <div className="flex flex-col gap-7">
            {/* Final Instant Read */}
            <div className="pb-5 border-b border-white/[0.08]">
              <p className="text-xs font-medium tracking-wide text-[#B5AEC4] mb-1.5">
                Final Threshold Read
              </p>
              <p className="text-sm sm:text-[15px] leading-relaxed text-[#DFD8E6]">
                {profile.finalInstantRead}
              </p>
            </div>

            {/* Viral Signature Paradox */}
            <div className="pb-6 border-b border-white/[0.08]">
              <p className="text-xs font-medium tracking-wide text-[#D4AF37] mb-2">
                Your Unspoken Truth
              </p>
              <blockquote className="font-display italic text-2xl sm:text-3xl leading-snug text-[#F3EFE6]">
                “{profile.viralCallout}”
              </blockquote>
            </div>

            {/* Romantic Tarot Spread (3-Card Hairline Grid) */}
            <div>
              <h2 className="text-xs font-semibold tracking-wide text-[#D4AF37] mb-4">
                Three-Card Tarot Resonance
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 sm:gap-6">
                {profile.tarotSpread.map((card, index) => (
                  <div
                    key={card.position}
                    className={`flex flex-col gap-1.5 ${
                      index > 0 ? 'sm:border-l sm:border-white/[0.08] sm:pl-5' : ''
                    }`}
                  >
                    <span className="text-xs text-[#9F86D9] font-medium">
                      {card.position}
                    </span>
                    <h3 className="font-display text-xl font-semibold text-[#F3EFE6] leading-tight">
                      {card.cardName}
                    </h3>
                    <p className="text-xs sm:text-[13px] leading-relaxed text-[#C4BCCF]">
                      {card.meaning}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Hidden Traits */}
            <div className="pt-6 border-t border-white/[0.08]">
              <h2 className="text-xs font-semibold tracking-wide text-[#D4AF37] mb-4">
                Hidden Personality Traits
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                {profile.hiddenTraits.map((item) => (
                  <div key={item.trait} className="flex flex-col gap-1">
                    <h3 className="text-sm font-semibold text-[#F3EFE6]">
                      {item.trait}
                    </h3>
                    <p className="text-xs sm:text-[13px] leading-relaxed text-[#C4BCCF]">
                      {item.insight}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Decision Style & Relationship Pattern */}
            <div className="pt-6 border-t border-white/[0.08] grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="flex flex-col gap-1.5">
                <h2 className="text-xs font-semibold tracking-wide text-[#9F86D9]">
                  Decision-Making Style
                </h2>
                <p className="text-sm leading-relaxed text-[#D8D2DF]">
                  {profile.decisionStyle}
                </p>
              </div>

              <div className="flex flex-col gap-1.5">
                <h2 className="text-xs font-semibold tracking-wide text-[#D4AF37]">
                  Hidden Relationship Pattern
                </h2>
                <p className="text-sm leading-relaxed text-[#D8D2DF]">
                  {profile.relationshipPattern}
                </p>
              </div>
            </div>
          </div>

          {/* Share & Replay Actions */}
          <div className="pt-6 border-t border-white/[0.08] flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3">
            <button
              type="button"
              onClick={handleCopyResult}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[46px] rounded-xl bg-[#D4AF37] text-[#07060B] text-sm font-semibold hover:bg-[#E5C158] active:scale-[0.99] transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4" />
                  Copied Result
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  Copy Result
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleSaveCard}
              disabled={downloading}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[46px] rounded-xl bg-[#1A1527] border border-white/[0.12] text-[#F3EFE6] text-sm font-medium hover:bg-[#241E35] hover:border-[#D4AF37]/40 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              <Download className="w-4 h-4 text-[#D4AF37]" />
              {downloading ? 'Saving Card…' : 'Save Story Card'}
            </button>

            <button
              type="button"
              onClick={handleNativeShare}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[46px] rounded-xl bg-[#1A1527] border border-white/[0.12] text-[#F3EFE6] text-sm font-medium hover:bg-[#241E35] hover:border-[#9F86D9]/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Share2 className="w-4 h-4 text-[#9F86D9]" />
              Share
            </button>

            <button
              type="button"
              onClick={onRestart}
              className="sm:ml-auto inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[46px] rounded-xl text-sm font-medium text-[#B5AEC4] hover:text-[#F3EFE6] hover:bg-white/[0.04] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Play Again
            </button>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
