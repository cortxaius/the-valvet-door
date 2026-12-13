export type InstinctType = 'bold' | 'observant' | 'empathetic' | 'chaotic';

export type OptionId = 'A' | 'B' | 'C' | 'D';

export interface MysteryOption {
  id: OptionId;
  instinct: InstinctType;
  text: string;
}

export interface StepSceneData {
  step: number;
  floorLabel: string;
  sceneTitle: string;
  instantRead: string | null;
  storySegment: string;
  options: MysteryOption[];
}

export interface StepHistoryItem {
  step: number;
  sceneTitle: string;
  storySegment: string;
  chosenId: OptionId;
  chosenInstinct: InstinctType;
  chosenText: string;
  instantRead?: string | null;
}

export interface TarotSpreadCard {
  position: 'The Mask' | 'The Pull' | 'The Shadow';
  cardName: string;
  meaning: string;
}

export interface HiddenTrait {
  trait: string;
  insight: string;
}

export interface ArchetypeProfile {
  finalInstantRead: string;
  archetypeTitle: string;
  archetypeSubtitle: string;
  viralCallout: string;
  tarotSpread: TarotSpreadCard[];
  hiddenTraits: HiddenTrait[];
  decisionStyle: string;
  relationshipPattern: string;
  corridorEpilogue: string;
}
