import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { Request, Response } from 'express';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  ArchetypeProfile,
  StepHistoryItem,
  StepSceneData,
} from './src/types/corridor.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT ?? 3000);
const STEP_MODEL_NAME = 'gemini-3.5-flash-lite';
const REVEAL_MODEL_NAME = 'gemini-4-hydrogen';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 3): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      const status =
        typeof error === 'object' && error !== null && 'status' in error
          ? Number((error as { status?: unknown }).status)
          : undefined;
      const isRetryable = status === undefined || status === 429 || status >= 500;
      if (!isRetryable || attempt === maxAttempts) {
        break;
      }
      const delayMs = 450 * 2 ** (attempt - 1);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastError;
}

function getFloorLabel(step: number): string {
  const labels: Record<number, string> = {
    1: 'Threshold 01 · Late-Night Pull',
    2: 'Threshold 02 · Sound & Ritual',
    3: 'Threshold 03 · Stories & Taste',
    4: 'Threshold 04 · Floor 4 Mirror',
    5: 'Threshold 05 · Secret Craft',
    6: 'Threshold 06 · Magnetic Detail',
    7: 'Threshold 07 · The Unrefused',
  };
  return labels[step] ?? `Threshold 0${step}`;
}

function getStepInterestPromptGuide(step: number): string {
  const guides: Record<number, string> = {
    2: 'Ask a sharp, intriguing question about their late-night music, soundscape, or solitary ritual interest (how they spend quiet hours alone), directly riffing on their Step 1 interest.',
    3: 'Ask a compelling question about their taste in stories, films, books, or creative aesthetics—specifically what kind of tension or beauty hooks them.',
    4: 'Frame the Floor 4 Mirror question around social curiosity: what unconventional topic, hobby, or subtle clue about a stranger makes them lean in immediately at a gathering.',
    5: 'Ask about a secret craft, obsession, or weird rabbit hole they would spend a whole year mastering in private with zero applause.',
    6: 'Ask a subtle, magnetic question connecting personal tastes to romantic attraction: what shared interest, habit, or unspoken detail in someone else makes their guard drop.',
    7: 'Ask the final decisive question: what kind of unexpected invitation—creative, mysterious, or intimate—they could never bring themselves to turn down.',
  };
  return guides[step] ?? 'Ask an intriguing question about their personal interests and tastes.';
}

const STEP_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    instant_read: {
      type: Type.STRING,
      description:
        '1 crisp, perceptive sentence (max 18 words) reacting specifically to their previous choice. Second person ("You..."). Insightful, witty, slightly disarming.',
    },
    scene_title: {
      type: Type.STRING,
      description: 'An evocative 2 to 4 word title for this threshold.',
    },
    story_segment: {
      type: Type.STRING,
      description:
        'A tight 1-to-2 sentence prompt (max 32 words) weaving the Velvet Corridor mood into a direct, intriguing question about their personal interests, tastes, or curiosities.',
    },
    options: {
      type: Type.ARRAY,
      description:
        'Exactly 4 concrete, relatable MCQ options about real-world interests/tastes (8-15 words each) mapping to bold, observant, empathetic, and chaotic instincts.',
      items: {
        type: Type.OBJECT,
        properties: {
          id: {
            type: Type.STRING,
            description: 'One of A, B, C, or D.',
          },
          instinct: {
            type: Type.STRING,
            description: 'One of bold, observant, empathetic, or chaotic.',
          },
          text: {
            type: Type.STRING,
            description: 'Specific, relatable 8-15 word answer about an interest, habit, or preference.',
          },
        },
        required: ['id', 'instinct', 'text'],
      },
    },
  },
  required: ['instant_read', 'scene_title', 'story_segment', 'options'],
};

const REVEAL_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    final_instant_read: {
      type: Type.STRING,
      description:
        'A sharp 1-sentence psychological observation on the player’s 7th and final choice.',
    },
    archetype_title: {
      type: Type.STRING,
      description:
        'A poetic, memorable 2 to 3 word psychological archetype title (e.g., "The Velvet Sentinel", "The Glass Cartographer").',
    },
    archetype_subtitle: {
      type: Type.STRING,
      description: 'A refined 3 to 6 word subtitle describing their core essence.',
    },
    viral_callout: {
      type: Type.STRING,
      description:
        'A razor-sharp 1-sentence paradox that flatters their intuition while gently calling out one subtle flaw (e.g., "You read everyone in the room within five seconds, yet you rarely let anyone close enough to read you.").',
    },
    tarot_spread: {
      type: Type.ARRAY,
      description: 'Exactly 3 tarot cards forming a romantic & psychological spread.',
      items: {
        type: Type.OBJECT,
        properties: {
          position: {
            type: Type.STRING,
            description: 'Must be "The Mask", "The Pull", or "The Shadow".',
          },
          card_name: {
            type: Type.STRING,
            description: 'Tarot-inspired card title with Roman numeral, e.g. "IX · The Hermit in Amber".',
          },
          meaning: {
            type: Type.STRING,
            description: 'A crisp 1-sentence reading connecting their mystery choices to this card.',
          },
        },
        required: ['position', 'card_name', 'meaning'],
      },
    },
    hidden_traits: {
      type: Type.ARRAY,
      description: 'Exactly 3 hidden personality traits uncovered from their 7 choices.',
      items: {
        type: Type.OBJECT,
        properties: {
          trait: {
            type: Type.STRING,
            description: 'Short 2 to 3 word trait name.',
          },
          insight: {
            type: Type.STRING,
            description: 'Sharp 1-sentence psychological observation explaining this trait.',
          },
        },
        required: ['trait', 'insight'],
      },
    },
    decision_style: {
      type: Type.STRING,
      description: '2 crisp sentences analyzing how they navigate tension, mystery, and risk.',
    },
    relationship_pattern: {
      type: Type.STRING,
      description:
        '2 evocative sentences revealing their hidden romantic and relational pattern—how they guard closeness, test loyalty, or build unspoken tension.',
    },
    corridor_epilogue: {
      type: Type.STRING,
      description: '1 haunting, cinematic closing sentence as the corridor releases them.',
    },
  },
  required: [
    'final_instant_read',
    'archetype_title',
    'archetype_subtitle',
    'viral_callout',
    'tarot_spread',
    'hidden_traits',
    'decision_style',
    'relationship_pattern',
    'corridor_epilogue',
  ],
};

function formatHistoryForPrompt(history: StepHistoryItem[]): string {
  return history
    .map(
      (item) =>
        `Step ${item.step} (${item.sceneTitle}):\nScene: ${item.storySegment}\nChoice [${item.chosenId} · ${item.chosenInstinct}]: "${item.chosenText}"`
    )
    .join('\n\n');
}

function normalizeOptions(
  rawOptions: Array<{ id?: string; instinct?: string; text?: string }>
): StepSceneData['options'] {
  const fallbackIds: Array<'A' | 'B' | 'C' | 'D'> = ['A', 'B', 'C', 'D'];
  const fallbackInstincts: Array<'bold' | 'observant' | 'empathetic' | 'chaotic'> = [
    'bold',
    'observant',
    'empathetic',
    'chaotic',
  ];

  return fallbackIds.map((id, idx) => {
    const item = rawOptions[idx] ?? {};
    const instinctRaw = String(item.instinct ?? '').toLowerCase();
    const instinct =
      instinctRaw === 'bold' ||
      instinctRaw === 'observant' ||
      instinctRaw === 'empathetic' ||
      instinctRaw === 'chaotic'
        ? instinctRaw
        : fallbackInstincts[idx];

    return {
      id,
      instinct,
      text: String(item.text ?? '').trim() || 'Step closer into the amber light and test the silence.',
    };
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/corridor/step', async (req: Request, res: Response) => {
    try {
      const { nextStep, history } = req.body as {
        nextStep?: number;
        history?: StepHistoryItem[];
      };

      if (
        typeof nextStep !== 'number' ||
        nextStep < 2 ||
        nextStep > 7 ||
        !Array.isArray(history) ||
        history.length === 0
      ) {
        res.status(400).json({ error: 'Invalid step transition payload.' });
        return;
      }

      const latestChoice = history[history.length - 1];
      const ai = getAiClient();

      const prompt = [
        `You run "The Velvet Corridor", a fast, razor-sharp dark-mode personality & interest mystery.`,
        `The user just answered Step ${latestChoice.step} of 7 with: "${latestChoice.chosenText}" (${latestChoice.chosenInstinct}).`,
        `Previous trail:\n${formatHistoryForPrompt(history)}`,
        `Now craft Step ${nextStep} of 7:`,
        `- Theme: ${getStepInterestPromptGuide(nextStep)}`,
        `- Keep "instant_read" to 1 sharp sentence (under 18 words) that reads their mind based on "${latestChoice.chosenText}".`,
        `- Keep "story_segment" punchy (1–2 sentences, under 32 words) ending with an engaging question about their real-world interests, tastes, or curiosity—never slow wandering prose.`,
        `- Provide 4 distinct, relatable interest-based options (A=bold, B=observant, C=empathetic, D=chaotic), 8–15 words each.`,
      ].join('\n\n');

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: STEP_MODEL_NAME,
          contents: prompt,
          config: {
            systemInstruction:
              'Be fast, witty, psychologically sharp, and deeply engaging. Ask concrete questions about human interests, aesthetics, culture, habits, and connection inside a sleek midnight mood. No filler prose, emojis, or clichés.',
            responseMimeType: 'application/json',
            responseSchema: STEP_RESPONSE_SCHEMA,
            thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
          },
        })
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new Error('Empty response received from Gemini.');
      }

      const parsed = JSON.parse(rawText) as {
        instant_read?: string;
        scene_title?: string;
        story_segment?: string;
        options?: Array<{ id?: string; instinct?: string; text?: string }>;
      };

      const stepData: StepSceneData = {
        step: nextStep,
        floorLabel: getFloorLabel(nextStep),
        sceneTitle: String(parsed.scene_title ?? 'The Shifting Corridor').trim(),
        instantRead: String(parsed.instant_read ?? '').trim(),
        storySegment: String(parsed.story_segment ?? '').trim(),
        options: normalizeOptions(Array.isArray(parsed.options) ? parsed.options : []),
      };

      res.json(stepData);
    } catch (error) {
      console.error('Error in /api/corridor/step:', error);
      const message =
        error instanceof Error ? error.message : 'Unable to advance the corridor right now.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/corridor/reveal', async (req: Request, res: Response) => {
    try {
      const { history } = req.body as { history?: StepHistoryItem[] };

      if (!Array.isArray(history) || history.length < 7) {
        res.status(400).json({ error: 'All 7 steps are required for the archetype reveal.' });
        return;
      }

      const latestChoice = history[history.length - 1];
      const ai = getAiClient();

      const prompt = [
        `The traveler has completed all 7 thresholds of "The Velvet Corridor".`,
        `Full 7-step psychological decision trail:\n${formatHistoryForPrompt(history)}`,
        `Craft their final Psychological Profile & Romantic Tarot Archetype Reading:`,
        `1. "final_instant_read": One sharp closing observation about their 7th choice ("${latestChoice.chosenText}").`,
        `2. "archetype_title" & "archetype_subtitle": A memorable, poetic archetype name and 3–6 word subtitle.`,
        `3. "viral_callout": One unforgettable sentence that flatters their intuition while calling out one subtle flaw—something people immediately screenshot or copy for Instagram Stories (example vibe: "You read everyone in the room within five seconds, yet you rarely let anyone close enough to read you."). Make it tailored to their actual 7 choices.`,
        `4. "tarot_spread": Exactly 3 cards with positions "The Mask", "The Pull", and "The Shadow", each with a classic-feeling esoteric card name (e.g., "XI · Justice in Velvet") and a 1-sentence meaning tied to their choices.`,
        `5. "hidden_traits": Exactly 3 hidden personality traits uncovered from their pattern.`,
        `6. "decision_style": 2 crisp sentences on how they navigate uncertainty and tension.`,
        `7. "relationship_pattern": 2 deeply resonant sentences revealing their hidden relationship pattern—how they build intimacy, test trust, or protect themselves in love.`,
        `8. "corridor_epilogue": 1 cinematic closing sentence.`,
      ].join('\n\n');

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: REVEAL_MODEL_NAME,
          contents: prompt,
          config: {
            systemInstruction:
              'You are a master psychological profiler and literary tarot reader. Connect their real-world interests and choices to razor-sharp emotional truths. Be concise, honest, and evocative. Never use generic horoscope fluff, clichés, or emojis.',
            responseMimeType: 'application/json',
            responseSchema: REVEAL_RESPONSE_SCHEMA,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        })
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new Error('Empty reveal response received from Gemini.');
      }

      const parsed = JSON.parse(rawText) as {
        final_instant_read?: string;
        archetype_title?: string;
        archetype_subtitle?: string;
        viral_callout?: string;
        tarot_spread?: Array<{ position?: string; card_name?: string; meaning?: string }>;
        hidden_traits?: Array<{ trait?: string; insight?: string }>;
        decision_style?: string;
        relationship_pattern?: string;
        corridor_epilogue?: string;
      };

      const positions: Array<'The Mask' | 'The Pull' | 'The Shadow'> = [
        'The Mask',
        'The Pull',
        'The Shadow',
      ];

      const profile: ArchetypeProfile = {
        finalInstantRead: String(parsed.final_instant_read ?? '').trim(),
        archetypeTitle: String(parsed.archetype_title ?? 'The Velvet Sentinel').trim(),
        archetypeSubtitle: String(parsed.archetype_subtitle ?? 'Keeper of Measured Distance').trim(),
        viralCallout: String(parsed.viral_callout ?? '').trim(),
        tarotSpread: positions.map((pos, idx) => {
          const card = parsed.tarot_spread?.[idx] ?? {};
          return {
            position: pos,
            cardName: String(card.card_name ?? `Arcana ${idx + 1}`).trim(),
            meaning: String(card.meaning ?? '').trim(),
          };
        }),
        hiddenTraits: (Array.isArray(parsed.hidden_traits) ? parsed.hidden_traits : [])
          .slice(0, 3)
          .map((item) => ({
            trait: String(item.trait ?? '').trim(),
            insight: String(item.insight ?? '').trim(),
          })),
        decisionStyle: String(parsed.decision_style ?? '').trim(),
        relationshipPattern: String(parsed.relationship_pattern ?? '').trim(),
        corridorEpilogue: String(parsed.corridor_epilogue ?? '').trim(),
      };

      res.json(profile);
    } catch (error) {
      console.error('Error in /api/corridor/reveal:', error);
      const message =
        error instanceof Error ? error.message : 'Unable to reveal your archetype right now.';
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`The Velvet Corridor listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
