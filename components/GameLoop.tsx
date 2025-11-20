
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { PlayerData, FallingItem, ScratchCategory, QuizQuestion } from '../types';
import { SCRATCH_COLORS, STATIC_BLOCK_DATA } from '../constants';
import { generateScratchQuiz } from '../services/geminiService';
import { Loader2, Zap, Award, AlertCircle, LogOut, Bomb, Ghost, Lock } from 'lucide-react';

interface GameLoopProps {
  playerData: PlayerData;
  onGameOver: (score: number, level: number, collectedBlocks: string[]) => void;
}

const PLAYER_WIDTH_PERCENT = 12;
const PLAYER_HITBOX_PERCENT = 10;
const INITIAL_SPAWN_RATE = 1500;

const GameLoop: React.FC<GameLoopProps> = ({ playerData, onGameOver }) => {
  // --- UI State (for rendering) ---
  const [score, setScore] = useState(0);
  const [level, setLevel] = useState(1);
  const [playerX, setPlayerX] = useState(50);
  const [items, setItems] = useState<FallingItem[]>([]);
  const [isPaused, setIsPaused] = useState(false);
  const [currentQuiz, setCurrentQuiz] = useState<QuizQuestion | null>(null);
  const [quizLoading, setQuizLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; type: 'good' | 'bad' | 'level' } | null>(null);
  const [isShaking, setIsShaking] = useState(false);
  const [isStunned, setIsStunned] = useState(false); // New State for Monster Stun

  const gameAreaRef = useRef<HTMLDivElement>(null);
  const requestRef = useRef<number>(0);

  // --- Game Logic Refs (Mutable source of truth for loop) ---
  const stateRef = useRef({
    score: 0,
    level: 1,
    speedMultiplier: 1.0,
    lastSpawnTime: 0,
    collectedBlocks: [] as string[],
    items: [] as FallingItem[],
    isGameOver: false,
    isStunned: false, // Ref to sync with loop
  });

  // --- Helpers ---
  const triggerFeedback = (text: string, type: 'good' | 'bad' | 'level') => {
    setFeedback({ text, type });
    setTimeout(() => setFeedback(null), 1500);
  };

  const triggerShake = () => {
    setIsShaking(true);
    setTimeout(() => setIsShaking(false), 500);
  };

  const updateLevel = () => {
    const { score, level } = stateRef.current;
    // Level up every 100 points
    const calculatedLevel = Math.floor(score / 100) + 1;
    
    if (calculatedLevel > level) {
      stateRef.current.level = calculatedLevel;
      // Increase speed by 0.15 per level
      stateRef.current.speedMultiplier = 1.0 + (calculatedLevel - 1) * 0.15; 
      
      setLevel(calculatedLevel);
      triggerFeedback(`LEVEL UP! Speed x${stateRef.current.speedMultiplier.toFixed(1)}`, 'level');
    }
  };

  const spawnItem = (time: number) => {
    const { lastSpawnTime, level } = stateRef.current;
    // Spawn rate gets faster as level increases
    const spawnRate = Math.max(300, INITIAL_SPAWN_RATE - (level * 120));

    if (time - lastSpawnTime > spawnRate) {
      const rand = Math.random();
      let category: ScratchCategory;
      let text: string;
      let isBonus = false;
      let speed = 0.3;

      if (rand > 0.93) { 
        // 7% Bonus Quiz
        const randomBlock = STATIC_BLOCK_DATA[Math.floor(Math.random() * STATIC_BLOCK_DATA.length)];
        category = randomBlock.category;
        text = randomBlock.text;
        isBonus = true;
        speed = 0.4;
      } else if (rand > 0.85) {
        // 8% Monster (Bug)
        category = ScratchCategory.MONSTER;
        text = "BUG!";
        speed = 0.25; // Monsters fall slower but chase you
      } else if (rand > 0.70) { 
        // 15% Bomb
        category = ScratchCategory.BOMB;
        text = "ระเบิด!!";
        speed = 0.45; // Bombs fall faster
      } else {
        // Normal Block
        const randomBlock = STATIC_BLOCK_DATA[Math.floor(Math.random() * STATIC_BLOCK_DATA.length)];
        category = randomBlock.category;
        text = randomBlock.text;
      }
      
      const newItem: FallingItem = {
        id: Date.now() + Math.random(),
        x: Math.random() * (100 - 15), // Random X between 0 and 85%
        y: -10, // Start slightly above screen
        category,
        text,
        speed,
        isBonus
      };

      stateRef.current.items.push(newItem);
      stateRef.current.lastSpawnTime = time;
    }
  };

  // --- Core Game Loop ---
  const updateGame = useCallback((time: number) => {
    if (isPaused || stateRef.current.isGameOver) return;

    spawnItem(time);

    // 1. Move Items
    // Delta speed based on multiplier
    const moveAmount = 0.5 * stateRef.current.speedMultiplier;
    const currentPlayerX = playerX; // Use current state playerX for monster tracking

    const nextItems: FallingItem[] = [];
    const currentItems = stateRef.current.items;

    currentItems.forEach(item => {
      // Apply individual item speed characteristic relative to global game speed
      const itemMove = moveAmount * (item.speed / 0.3); 
      const nextY = item.y + itemMove;
      let nextX = item.x;

      // Monster Tracking Logic
      if (item.category === ScratchCategory.MONSTER) {
        // Move towards player
        const direction = currentPlayerX > item.x ? 1 : -1;
        // Move speed horizontal
        nextX += direction * 0.15 * stateRef.current.speedMultiplier;
      }

      let shouldKeep = true;

      // 2. Collision Detection
      const playerTop = 82; 
      const playerBottom = 98;
      const itemBottom = nextY + 10; 

      // Check Y overlap
      if (itemBottom >= playerTop && nextY <= playerBottom) {
        // Check X overlap
        const playerLeft = currentPlayerX - (PLAYER_HITBOX_PERCENT / 2);
        const playerRight = currentPlayerX + PLAYER_WIDTH_PERCENT - (PLAYER_HITBOX_PERCENT / 2);
        
        const itemLeft = nextX;
        const itemRight = nextX + 12; 

        if (playerRight > itemLeft && playerLeft < itemRight) {
          // COLLISION!
          handleCollect(item);
          shouldKeep = false;
        }
      }

      // 3. Missed Item Logic
      if (shouldKeep && nextY > 100) {
        // Only penalize regular blocks. Avoiding bombs and monsters is good!
        if (item.category !== ScratchCategory.BOMB && item.category !== ScratchCategory.MONSTER) {
            handleMiss(item);
        }
        shouldKeep = false;
      }

      if (shouldKeep) {
        nextItems.push({ ...item, x: nextX, y: nextY });
      }
    });

    stateRef.current.items = nextItems;
    setItems(nextItems); // Sync for render

    requestRef.current = requestAnimationFrame(updateGame);
  }, [playerX, isPaused]);

  // --- Handlers ---

  const handleCollect = (item: FallingItem) => {
    if (item.category === ScratchCategory.MONSTER) {
        // Hit a Monster!
        stateRef.current.score -= 30;
        stateRef.current.isStunned = true;
        setIsStunned(true);
        triggerShake();
        triggerFeedback("โดนปีศาจบัก! ติดสตั๊น!", 'bad');
        setScore(stateRef.current.score);

        // Un-stun after 1.5s
        setTimeout(() => {
            stateRef.current.isStunned = false;
            setIsStunned(false);
        }, 1500);

    } else if (item.category === ScratchCategory.BOMB) {
        // Hit a bomb!
        stateRef.current.score -= 50;
        triggerShake();
        triggerFeedback("ระเบิด!! -50", 'bad');
        setScore(stateRef.current.score);
    } else if (item.isBonus) {
        triggerQuiz();
    } else {
        stateRef.current.score += 10;
        stateRef.current.collectedBlocks.push(item.text);
        updateLevel();
        setScore(stateRef.current.score);
        triggerFeedback("+10", 'good');
    }
  };

  const handleMiss = (item: FallingItem) => {
    // Penalty for missing a regular block
    stateRef.current.score -= 20;
    setScore(stateRef.current.score);
    triggerFeedback("พลาด! -20", 'bad');
  };

  const triggerQuiz = async () => {
    setIsPaused(true);
    setQuizLoading(true);
    const difficulty = stateRef.current.level > 3 ? 'hard' : 'easy';
    const q = await generateScratchQuiz(difficulty);
    setQuizLoading(false);
    if (q) setCurrentQuiz(q);
    else setIsPaused(false); 
  };

  const handleQuizAnswer = (option: string) => {
    if (!currentQuiz) return;
    
    if (option === currentQuiz.correctAnswer) {
      // Correct
      const bonus = 50;
      stateRef.current.score += bonus;
      stateRef.current.level += 1; 
      stateRef.current.speedMultiplier += 0.20; 
      setScore(stateRef.current.score);
      setLevel(stateRef.current.level);
      triggerFeedback("ยอดเยี่ยม! +50 (Level Up)", 'good');
    } else {
      // Wrong
      stateRef.current.score -= 20;
      setScore(stateRef.current.score);
      triggerFeedback("ตอบผิด! -20", 'bad');
    }

    setCurrentQuiz(null);
    setIsPaused(false);
    requestRef.current = requestAnimationFrame(updateGame);
  };

  const finishGame = () => {
    stateRef.current.isGameOver = true;
    if (requestRef.current) cancelAnimationFrame(requestRef.current);
    onGameOver(stateRef.current.score, stateRef.current.level, stateRef.current.collectedBlocks);
  };

  // --- Input Handling ---
  const handleMove = (clientX: number) => {
    if (isPaused || !gameAreaRef.current || stateRef.current.isStunned) return;
    const rect = gameAreaRef.current.getBoundingClientRect();
    const rawX = ((clientX - rect.left) / rect.width) * 100;
    const clampedX = Math.max(0, Math.min(100 - PLAYER_WIDTH_PERCENT, rawX));
    setPlayerX(clampedX);
  };

  // --- Lifecycle ---
  useEffect(() => {
    requestRef.current = requestAnimationFrame(updateGame);
    return () => cancelAnimationFrame(requestRef.current);
  }, [updateGame]);

  return (
    <div className={`fixed inset-0 overflow-hidden flex flex-col bg-slate-900/10 ${isShaking ? 'animate-shake bg-red-500/20' : ''} transition-colors duration-300`}>
      {/* Header HUD */}
      <div className="absolute top-0 left-0 right-0 p-4 flex justify-between items-start z-20 pointer-events-none">
        <div className="bg-white/90 backdrop-blur rounded-2xl p-3 shadow-xl border-2 border-blue-200 flex flex-col gap-1 min-w-[120px]">
          <div className="flex items-center gap-2 text-blue-600 font-bold">
            <Award size={20} />
            <span>คะแนน: {score}</span>
          </div>
          <div className="flex items-center gap-2 text-purple-600 font-bold text-sm">
            <Zap size={16} />
            <span>Level: {level}</span>
          </div>
          <div className="h-1.5 w-full bg-gray-200 rounded-full mt-1 overflow-hidden">
             <div 
               className="h-full bg-purple-500 transition-all duration-300"
               style={{ width: `${(score % 100)}%` }}
             />
          </div>
        </div>
        
        <button 
          onClick={finishGame}
          className="pointer-events-auto bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-full font-bold shadow-lg flex items-center gap-2 transition-transform hover:scale-105"
        >
          <LogOut size={18} /> จบเกม
        </button>
      </div>

      {/* Feedback Overlay */}
      {feedback && (
        <div className={`absolute top-1/4 left-1/2 -translate-x-1/2 z-30 font-black text-4xl drop-shadow-lg animate-bounce whitespace-nowrap pointer-events-none
          ${feedback.type === 'good' ? 'text-green-400' : feedback.type === 'bad' ? 'text-red-600' : 'text-yellow-400'}`}>
          {feedback.text}
        </div>
      )}

      {/* Stunned Overlay Effect */}
      {isStunned && (
        <div className="absolute inset-0 z-40 flex items-center justify-center pointer-events-none">
            <div className="bg-indigo-900/40 w-full h-full absolute top-0 left-0 backdrop-blur-sm animate-pulse"></div>
            <div className="relative text-white text-5xl font-black drop-shadow-lg animate-bounce flex flex-col items-center">
                <Lock size={64} className="mb-2 text-red-400" />
                STUNNED!
            </div>
        </div>
      )}

      {/* Game Area */}
      <div 
        ref={gameAreaRef}
        className="flex-1 relative w-full max-w-2xl mx-auto cursor-none touch-none"
        onMouseMove={(e) => handleMove(e.clientX)}
        onTouchMove={(e) => handleMove(e.touches[0].clientX)}
      >
        {/* Falling Items */}
        {items.map(item => (
          <div
            key={item.id}
            className={`absolute px-3 py-2 rounded-lg shadow-md border-2 text-white font-bold text-xs whitespace-nowrap transition-transform flex items-center gap-1
              ${item.isBonus 
                ? 'bg-gradient-to-r from-yellow-400 to-orange-500 border-white animate-pulse scale-110' 
                : SCRATCH_COLORS[item.category] || 'bg-gray-500'}
            `}
            style={{
              left: `${item.x}%`,
              top: `${item.y}%`,
              transform: `translateX(-50%) ${item.isBonus || item.category === ScratchCategory.BOMB || item.category === ScratchCategory.MONSTER ? 'scale(1.1)' : 'scale(1)'}`,
              zIndex: item.category === ScratchCategory.MONSTER ? 10 : 1
            }}
          >
            {item.isBonus ? (
                <><AlertCircle size={14}/> BONUS</>
            ) : item.category === ScratchCategory.BOMB ? (
                <><Bomb size={16} className="text-red-500 fill-current" /> <span className="text-red-100">ระเบิด</span></>
            ) : item.category === ScratchCategory.MONSTER ? (
                <><Ghost size={16} className="text-indigo-300" /> <span className="text-indigo-100">BUG!</span></>
            ) : (
                item.text
            )}
          </div>
        ))}

        {/* Player */}
        <div 
          className={`absolute bottom-[5%] transition-all duration-75 ease-out will-change-transform ${isStunned ? 'grayscale opacity-70' : ''}`}
          style={{ 
            left: `${playerX}%`,
            width: `${PLAYER_WIDTH_PERCENT}%`
          }}
        >
          {playerData.imageSrc ? (
             <img 
               src={playerData.imageSrc} 
               alt="Player" 
               className="w-full h-auto drop-shadow-2xl filter hover:brightness-110"
             />
          ) : (
            <div className="w-16 h-16 bg-orange-500 rounded-full border-4 border-white shadow-xl" />
          )}
          <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 bg-black/50 text-white text-[10px] px-2 py-0.5 rounded-full whitespace-nowrap">
            {playerData.name}
          </div>
        </div>
      </div>

      {/* Quiz Modal */}
      {(currentQuiz || quizLoading) && (
        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 w-full max-w-lg shadow-2xl border-4 border-indigo-500 animate-float">
            {quizLoading ? (
              <div className="flex flex-col items-center py-8">
                <Loader2 className="w-12 h-12 text-indigo-500 animate-spin mb-4" />
                <p className="text-lg text-indigo-800 font-bold">กำลังสร้างคำถามท้าทายสมอง...</p>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-center mb-4">
                   <span className="bg-indigo-100 text-indigo-700 px-4 py-1 rounded-full text-sm font-bold border border-indigo-200">
                     คำถามชิงโบนัส!
                   </span>
                </div>
                <h3 className="text-xl md:text-2xl font-bold text-gray-800 text-center mb-6 leading-relaxed">
                  {currentQuiz?.question}
                </h3>
                <div className="grid grid-cols-1 gap-3">
                  {currentQuiz?.options.map((opt, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleQuizAnswer(opt)}
                      className="w-full text-left px-6 py-4 rounded-xl bg-gray-50 hover:bg-indigo-50 border-2 border-gray-200 hover:border-indigo-400 transition-all active:scale-98 text-gray-700 font-semibold text-lg"
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default GameLoop;
