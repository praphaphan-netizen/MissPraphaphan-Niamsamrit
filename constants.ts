
import { ScratchCategory } from './types';

export const SCRATCH_COLORS: Record<ScratchCategory, string> = {
  [ScratchCategory.MOTION]: 'bg-blue-500 border-blue-700',
  [ScratchCategory.LOOKS]: 'bg-purple-500 border-purple-700',
  [ScratchCategory.SOUND]: 'bg-pink-500 border-pink-700',
  [ScratchCategory.EVENTS]: 'bg-yellow-400 border-yellow-600 text-yellow-900',
  [ScratchCategory.CONTROL]: 'bg-orange-400 border-orange-600',
  [ScratchCategory.SENSING]: 'bg-cyan-400 border-cyan-600 text-cyan-900',
  [ScratchCategory.OPERATORS]: 'bg-green-500 border-green-700',
  [ScratchCategory.VARIABLES]: 'bg-orange-600 border-orange-800',
  [ScratchCategory.MY_BLOCKS]: 'bg-red-400 border-red-600',
  [ScratchCategory.BOMB]: 'bg-gray-800 border-red-600 text-red-500 animate-pulse',
  [ScratchCategory.MONSTER]: 'bg-indigo-900 border-indigo-500 text-indigo-200 shadow-[0_0_15px_rgba(79,70,229,0.6)]',
};

// Fallback static content to ensure game runs even if API is slow/fails initially
export const STATIC_BLOCK_DATA: { category: ScratchCategory; text: string }[] = [
  { category: ScratchCategory.MOTION, text: "Move 10 Steps" },
  { category: ScratchCategory.MOTION, text: "Turn 15 deg" },
  { category: ScratchCategory.LOOKS, text: "Say Hello" },
  { category: ScratchCategory.LOOKS, text: "Next Costume" },
  { category: ScratchCategory.SOUND, text: "Play Meow" },
  { category: ScratchCategory.EVENTS, text: "When Clicked" },
  { category: ScratchCategory.CONTROL, text: "Forever" },
  { category: ScratchCategory.CONTROL, text: "If / Then" },
  { category: ScratchCategory.SENSING, text: "Touching Mouse?" },
  { category: ScratchCategory.OPERATORS, text: "Pick Random" },
  { category: ScratchCategory.VARIABLES, text: "Set MyVar" },
  { category: ScratchCategory.MY_BLOCKS, text: "Define Jump" },
];

export const ROOMS = Array.from({ length: 12 }, (_, i) => `ม.3/${i + 1}`);
