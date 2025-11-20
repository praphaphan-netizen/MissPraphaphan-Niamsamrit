import React, { useState } from 'react';
import { GameScreen, PlayerData } from './types';
import StartScreen from './components/StartScreen';
import GameLoop from './components/GameLoop';
import GameOver from './components/GameOver';

// Scratch-style Cat (fallback if user doesn't upload)
// Using a generic cat image url that is reliable
const DEFAULT_CAT_URL = "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b1/Scratch_Cat_smiling_and_thumbs_up.svg/338px-Scratch_Cat_smiling_and_thumbs_up.svg.png";

const App: React.FC = () => {
  const [screen, setScreen] = useState<GameScreen>(GameScreen.START);
  const [playerData, setPlayerData] = useState<PlayerData | null>(null);
  const [finalStats, setFinalStats] = useState({ score: 0, level: 1, collectedBlocks: [] as string[] });

  const handleStart = (data: PlayerData) => {
    setPlayerData({
        ...data,
        imageSrc: data.imageSrc || DEFAULT_CAT_URL
    });
    setScreen(GameScreen.PLAYING);
  };

  const handleGameOver = (score: number, level: number, collectedBlocks: string[]) => {
    setFinalStats({ score, level, collectedBlocks });
    setScreen(GameScreen.GAME_OVER);
  };

  const handleRestart = () => {
    setScreen(GameScreen.START);
    setPlayerData(null);
  };

  return (
    <div className="game-bg min-h-screen w-full relative">
        {/* Optional: Floating Clouds or Background Elements for aesthetic */}
        <div className="fixed top-10 left-10 w-20 h-10 bg-white/30 rounded-full blur-xl animate-pulse" />
        <div className="fixed top-20 right-20 w-32 h-16 bg-white/20 rounded-full blur-xl animate-pulse delay-700" />

      {screen === GameScreen.START && (
        <StartScreen onStart={handleStart} />
      )}

      {screen === GameScreen.PLAYING && playerData && (
        <GameLoop playerData={playerData} onGameOver={handleGameOver} />
      )}

      {screen === GameScreen.GAME_OVER && playerData && (
        <GameOver 
            playerData={playerData} 
            stats={finalStats} 
            onRestart={handleRestart} 
        />
      )}
    </div>
  );
};

export default App;
