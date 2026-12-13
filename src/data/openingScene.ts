import type { StepSceneData } from '../types/corridor';

export const SCENE_IMAGES = {
  elevator: '/src/assets/images/elevator_threshold_1797176625933.jpg',
  envelope: '/src/assets/images/unmarked_envelope_1797176625854.jpg',
  corridor: '/src/assets/images/corridor_backdrop_1797176624997.jpg',
  tarot: '/src/assets/images/tarot_velvet_emblem_1797176626168.jpg',
} as const;

export function getSceneImageForStep(step: number): { src: string; alt: string } {
  if (step === 1) {
    return {
      src: SCENE_IMAGES.envelope,
      alt: 'Unmarked matte black envelope sealed with antique gold wax under warm candlelight',
    };
  }
  if (step === 2) {
    return {
      src: SCENE_IMAGES.elevator,
      alt: 'Vintage brass and smoked glass midnight elevator illuminated in warm amber',
    };
  }
  return {
    src: SCENE_IMAGES.corridor,
    alt: 'Dimly lit velvet hotel corridor with antique brass sconces and deep violet shadows',
  };
}

export const OPENING_SCENE: StepSceneData = {
  step: 1,
  floorLabel: 'Threshold 01 · The First Door',
  sceneTitle: 'What Pulls You After Midnight',
  instantRead: null,
  storySegment:
    'Seven velvet doors stand ajar, each humming with a different obsession people rarely admit in daylight. Which rabbit hole could steal three hours of your night before you even check the clock?',
  options: [
    {
      id: 'A',
      instinct: 'bold',
      text: 'Uncovering hidden motives—true crime timelines, power plays, and how people bend the truth.',
    },
    {
      id: 'B',
      instinct: 'observant',
      text: 'Curating sensory worlds—film scores, moody architecture, rare vinyl, or obsessive design details.',
    },
    {
      id: 'C',
      instinct: 'empathetic',
      text: 'Diving into raw human stories—unfiltered memoirs, psychology, and what makes people stay or leave.',
    },
    {
      id: 'D',
      instinct: 'chaotic',
      text: 'Chasing strange experiments—fringe subcultures, midnight drives without a map, or weird passion projects.',
    },
  ],
};
