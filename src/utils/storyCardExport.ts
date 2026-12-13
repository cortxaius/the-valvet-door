import type { ArchetypeProfile } from '../types/corridor';

export function buildShareText(profile: ArchetypeProfile, appUrl: string): string {
  const spreadSummary = profile.tarotSpread
    .map((card) => `${card.position}: ${card.cardName}`)
    .join(' · ');

  return [
    `The Velvet Corridor — ${profile.archetypeTitle}`,
    `"${profile.viralCallout}"`,
    '',
    `Spread: ${spreadSummary}`,
    `Pattern: ${profile.relationshipPattern}`,
    '',
    `Most people hesitate on Floor 4. See what archetype you get:`,
    appUrl,
  ].join('\n');
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
): number {
  const words = text.split(' ');
  let line = '';
  let currentY = y;

  for (let i = 0; i < words.length; i += 1) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && line) {
      ctx.fillText(line, x, currentY);
      line = words[i];
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, currentY);
    currentY += lineHeight;
  }
  return currentY;
}

export async function downloadStoryCardImage(profile: ArchetypeProfile): Promise<void> {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Obsidian backdrop gradient with subtle dusk violet glow
  const bg = ctx.createLinearGradient(0, 0, 0, 1920);
  bg.addColorStop(0, '#07060B');
  bg.addColorStop(0.45, '#110D1C');
  bg.addColorStop(1, '#07060B');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1080, 1920);

  const glow = ctx.createRadialGradient(540, 420, 60, 540, 420, 620);
  glow.addColorStop(0, 'rgba(159, 134, 217, 0.16)');
  glow.addColorStop(0.55, 'rgba(212, 175, 55, 0.06)');
  glow.addColorStop(1, 'rgba(7, 6, 11, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1080, 1920);

  // Outer fine gold hairline frame
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(64, 64, 952, 1792);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 1;
  ctx.strokeRect(82, 82, 916, 1756);

  // Header kicker
  ctx.fillStyle = '#D4AF37';
  ctx.font = '500 26px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('THE VELVET CORRIDOR · FLOOR 04', 540, 168);

  // Thin divider
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.25)';
  ctx.beginPath();
  ctx.moveTo(340, 206);
  ctx.lineTo(740, 206);
  ctx.stroke();

  // Archetype Title
  ctx.fillStyle = '#F3EFE6';
  ctx.font = '600 84px "Cormorant Garamond", Georgia, serif';
  let nextY = wrapText(ctx, profile.archetypeTitle, 540, 320, 820, 92);

  // Archetype Subtitle
  ctx.fillStyle = '#9F86D9';
  ctx.font = 'italic 500 38px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(profile.archetypeSubtitle, 540, nextY + 12);

  // Viral Callout Quote
  ctx.fillStyle = '#F3EFE6';
  ctx.font = 'italic 500 44px "Cormorant Garamond", Georgia, serif';
  nextY = wrapText(ctx, `“${profile.viralCallout}”`, 540, nextY + 115, 820, 60);

  // Hairline separator
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.beginPath();
  ctx.moveTo(140, nextY + 36);
  ctx.lineTo(940, nextY + 36);
  ctx.stroke();

  // Tarot Spread section
  let cardY = nextY + 108;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#D4AF37';
  ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('TAROT RESONANCE', 140, cardY);
  cardY += 54;

  for (const card of profile.tarotSpread) {
    ctx.fillStyle = '#B5AEC4';
    ctx.font = '500 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`${card.position} · ${card.cardName}`, 140, cardY);
    cardY += 38;

    ctx.fillStyle = '#E4DFD5';
    ctx.font = '400 27px "Plus Jakarta Sans", sans-serif';
    cardY = wrapText(ctx, card.meaning, 140, cardY, 800, 38);
    cardY += 28;
  }

  // Relationship Pattern
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.beginPath();
  ctx.moveTo(140, cardY + 8);
  ctx.lineTo(940, cardY + 8);
  ctx.stroke();

  cardY += 64;
  ctx.fillStyle = '#D4AF37';
  ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('HIDDEN RELATIONSHIP PATTERN', 140, cardY);

  ctx.fillStyle = '#F3EFE6';
  ctx.font = '400 30px "Plus Jakarta Sans", sans-serif';
  wrapText(ctx, profile.relationshipPattern, 140, cardY + 48, 800, 44);

  // Footer
  ctx.textAlign = 'center';
  ctx.fillStyle = '#9F86D9';
  ctx.font = '500 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('7 Thresholds · Uncover Your Archetype', 540, 1775);

  const link = document.createElement('a');
  const slug = profile.archetypeTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  link.download = `velvet-corridor-${slug}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
