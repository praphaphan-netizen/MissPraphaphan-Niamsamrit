
export enum GameScreen {
  START = 'START',
  PLAYING = 'PLAYING',
  GAME_OVER = 'GAME_OVER',
}

export interface PlayerData {
  name: string;
  surname: string;
  room: string;
  imageSrc: string | null;
}

export interface GameStats {
  score: number;
  level: number;
  collectedBlocks: string[];
}

export enum ScratchCategory {
  MOTION = 'Motion',
  LOOKS = 'Looks',
  SOUND = 'Sound',
  EVENTS = 'Events',
  CONTROL = 'Control',
  SENSING = 'Sensing',
  OPERATORS = 'Operators',
  VARIABLES = 'Variables',
  MY_BLOCKS = 'My Blocks',
  BOMB = 'Bomb',
  MONSTER = 'Monster', // Added Monster
}

export interface FallingItem {
  id: number;
  x: number; // Percentage 0-100
  y: number; // Percentage 0-100
  category: ScratchCategory;
  text: string;
  speed: number;
  isBonus?: boolean;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswer: string;
}
