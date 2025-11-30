
export interface Vector2 {
  x: number;
  y: number;
}

export interface Particle {
  id: number;
  position: Vector2;
  velocity: Vector2;
  radius: number;
  color: string;
  type: 'soil' | 'worm' | 'butterfly';
  wigglePhase: number; // For worm/butterfly animation
  vertices?: Vector2[]; // For irregular soil shape
}

export interface GameState {
  score: number;
  isPlaying: boolean;
  plantLevel: number; // Determines complexity of the fractal tree
  gameOver: boolean;
}

export enum GameActionType {
  START_GAME,
  END_GAME,
  SCORE_POINT,
  RESET,
}

export type PlantMood = 'happy' | 'philosophical' | 'hungry' | 'excited';

export type PlantType = 'classic' | 'sakura' | 'cactus' | 'alien' | 'pine' | 'willow' | 'bamboo' | 'succulent' | 'christmas' | 'halloween';
