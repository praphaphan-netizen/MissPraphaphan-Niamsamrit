import React from 'react';
import { PlayerData, GameStats } from '../types';
import { Trophy, RotateCcw } from 'lucide-react';

interface GameOverProps {
  playerData: PlayerData;
  stats: GameStats;
  onRestart: () => void;
}

const GameOver: React.FC<GameOverProps> = ({ playerData, stats, onRestart }) => {
  return (
    <div className="min-h-screen flex items-center justify-center px-4 relative z-10">
      <div className="bg-white/95 backdrop-blur-xl p-8 rounded-[2rem] shadow-2xl border-4 border-red-400 max-w-md w-full text-center animate-float">
        
        <div className="flex justify-center mb-6">
            <div className="bg-yellow-100 p-4 rounded-full">
                <Trophy className="w-16 h-16 text-yellow-500" />
            </div>
        </div>

        <h1 className="text-4xl font-black text-gray-800 mb-2">จบเกม!</h1>
        <p className="text-gray-500 mb-8">ยอดเยี่ยมมากครับ</p>

        <div className="bg-gray-50 rounded-xl p-6 mb-6 border border-gray-100">
            <div className="grid grid-cols-2 gap-y-4 text-left">
                <div>
                    <p className="text-xs text-gray-400 uppercase">ผู้เล่น</p>
                    <p className="font-bold text-gray-800">{playerData.name} {playerData.surname}</p>
                </div>
                <div>
                    <p className="text-xs text-gray-400 uppercase">ห้อง</p>
                    <p className="font-bold text-gray-800">{playerData.room}</p>
                </div>
                <div>
                    <p className="text-xs text-gray-400 uppercase">คะแนนรวม</p>
                    <p className="text-3xl font-black text-blue-600">{stats.score}</p>
                </div>
                <div>
                    <p className="text-xs text-gray-400 uppercase">ไปถึงด่าน</p>
                    <p className="text-3xl font-black text-purple-600">{stats.level}</p>
                </div>
            </div>
        </div>

        <button
            onClick={onRestart}
            className="w-full flex items-center justify-center gap-2 bg-blue-500 hover:bg-blue-600 text-white font-bold py-3 px-4 rounded-full shadow-lg transition-transform active:scale-95 mb-6"
        >
            <RotateCcw className="w-5 h-5" /> เล่นใหม่อีกครั้ง
        </button>

        <div className="border-t pt-4">
            <p className="text-xs text-gray-400">ผู้จัดทำ</p>
            <p className="font-bold text-pink-500">KruPraphaphan Niamsamrit</p>
        </div>
      </div>
    </div>
  );
};

export default GameOver;
